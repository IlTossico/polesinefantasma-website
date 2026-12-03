import type { Collection, Field, Model, Relation, Row } from './types.ts';
import { slugCollections } from './flows.ts';

export const photoTemplate = '{{file}} {{file.filename_download}}';
export const retiredFieldCollections = ['pf_articoli','pf_luoghi','pf_fotografie','pf_gallerie','pf_video','pf_fonti'] as const;

export const articleColumns = ['hero_image','title','date','status','localita_id','authors','lastmod'];

export function editorialPresets(): Row[] {
  return [
    {collection:'pf_articoli',layout:'tabular',
      layout_query:{tabular:{fields:articleColumns,sort:['-date'],limit:25}},
      layout_options:{tabular:{spacing:'comfortable',widths:{hero_image:180,title:360,date:180,status:180,localita_id:260,authors:260,lastmod:190}}}},
    {collection:'pf_fotografie',layout:'cards',
      layout_query:{cards:{sort:['title'],limit:50}},
      layout_options:{cards:{imageSource:'file',title:'{{file.filename_download}}',subtitle:'{{title}}',size:6,imageFit:'contain',icon:'photo'}}},
  ];
}

export function articleBookmarks(): Row[] {
  const all=editorialPresets().find(p => p.collection === 'pf_articoli')!;
  return [
    {...all,bookmark:'Tutti gli articoli',icon:'view_agenda'},
    {...all,bookmark:'Compatta',icon:'view_headline',
      layout_query:{tabular:{fields:articleColumns.filter(f => f !== 'hero_image'),sort:['-date'],limit:50}},
      layout_options:{tabular:{...((all.layout_options as Row).tabular as Row),spacing:'compact'}}},
    {collection:'pf_articoli',bookmark:'Mappa',icon:'map',layout:'map',
      layout_query:{map:{sort:['-date'],limit:1000}},
      layout_options:{map:{geometryField:'posizione_mappa',displayTemplate:'{{title}} — {{localita_id.title}}',clusterData:true}}},
    {collection:'pf_articoli',bookmark:'Workflow editoriale',icon:'view_kanban',layout:'kanban',
      filter:{_or:[{status:{_in:['draft','review']}},{_and:[{status:{_eq:'published'}},{date:{_gte:'$NOW(-3 months)',_lte:'$NOW'}}]}]},
      layout_query:{kanban:{limit:1000}},
      layout_options:{kanban:{groupField:'status',titleField:'title',dateField:'date',textField:'localita_id',
        imageSource:null,tagsField:null,userField:null,showUngrouped:false,
        groupOrder:{groupField:'status',sortMap:{draft:0,review:1,published:2}}}}},
  ];
}

export function buildModel(template: string): Model {
  const collections: Collection[] = [], fields: Field[] = [], relations: Relation[] = [];
  const label = (name: string): Row[] => [{ language: 'it-IT', translation: name }];
  function field(c: string, n: string, title: string, type = 'string', meta: Row = {}, schema: Row = {}): Field {
    const f: Field = { collection: c, field: n, type, schema: type === 'alias' ? null : schema,
      meta: { translations: label(title), interface: ({ boolean: 'boolean', text: 'input-multiline',
        json: 'input-code', date: 'datetime', timestamp: 'datetime' } as Record<string, string>)[type] ?? 'input',
      sort: fields.filter(x => x.collection === c).length, ...meta } };
    fields.push(f); return f;
  }
  function collection(c: string, title: string, group: string | null = null, hidden = false, singleton = false, folder = false): void {
    collections.push({ collection: c, schema: folder ? null : {}, meta: { translations: label(title),
      group, hidden, singleton, sort: collections.length, icon: folder ? 'folder' : 'article',
      display_template: folder ? null : '{{title}}' } });
    if (!folder) {
      field(c, 'id', 'ID tecnico', 'uuid', {note:'UUID tecnico generato automaticamente; non modificare.'},
        {is_primary_key:true,is_nullable:false,data_type:'uuid'});
      field(c,'source_id','Identificativo originale','string',{hidden:true,readonly:true,
        note:'Identificativo storico preservato dall’importazione; indipendente dallo slug.'},
        {is_unique:true,is_nullable:true});
    }
  }
  function ref(c: string, n: string, title: string, target: string, inverse: string | null = null,
    required = false, meta: Row = {}): Field {
    const file = target === 'directus_files';
    const f = field(c, n, title, 'uuid', { interface: file ? 'file-image' : 'select-dropdown-m2o',
      special: [file ? 'file' : 'm2o'], required,
      options: { enableCreate: true, enableSelect: true, template: target === 'pf_fotografie' ? photoTemplate : '{{title}}',
        ...(target === 'pf_fotografie' ? {enableLink:true}:{}) },
      ...(target === 'pf_fotografie' ? {display:'related-values',display_options:{template:'{{file}}'}}:{}),
      ...(file && c === 'pf_fotografie' ? {display:'image',display_options:{circle:false}}:{}), ...meta }, { is_nullable: !required,data_type:'uuid' });
    relations.push({ collection: c, field: n, related_collection: target, schema: { on_delete: 'RESTRICT' },
      meta: { many_collection: c, many_field: n, one_collection: target, one_field: inverse, one_deselect_action: 'nullify' } });
    if (inverse) field(target, inverse, title, 'alias', { interface: 'list-o2m', special: ['o2m'],
      options: { enableCreate: true, enableSelect: true, template: '{{title}}' } });
    return f;
  }
  function many(c: string, n: string, title: string, target: string, group: string | null = null): void {
    const j = `${c}_${n}`;
    collection(j, title, null, true);
    ref(j, 'owner', 'Contenuto', c);
    const owner = relations.at(-1)!;
    ref(j, 'item', title, target, null, true);
    const item = relations.at(-1)!;
    field(j, 'sort', 'Ordine', 'integer');
    owner.meta = { ...owner.meta, one_field: n, junction_field: 'item', sort_field: 'sort', one_deselect_action:'delete' };
    item.meta.junction_field = 'owner';
    field(c, n, title, 'alias', { interface: 'list-m2m', special: ['m2m'], group,
      options: { enableCreate: true, enableSelect: true, template: '{{item.title}}', allowDuplicates: false } });
  }
  function published(c: string): void { field(c, 'published', 'Pubblicato', 'boolean', {}, { default_value: false }); }
  function descriptive(c: string): void {
    field(c, 'title', 'Nome'); published(c); field(c, 'description', 'Descrizione', 'text');
  }
  collection('pf_archivio', 'Archivio Polesine', null, false, false, true);
  collection('pf_cataloghi', 'Cataloghi', null, false, false, true);
  collection('pf_gestione', 'Gestione sito', null, false, false, true);
  const specs: [string, string, string | null, boolean][] = [
    ['pf_articoli', 'Articoli', null, false], ['pf_comuni', 'Catalogo territoriale', 'pf_archivio', false],
    ['pf_frazioni', 'Frazioni', null, true], ['pf_luoghi', 'Luoghi documentati', 'pf_archivio', false],
    ['pf_geografia', 'Repertorio geografico tecnico', null, true],
    ['pf_fotografie', 'Fotografie', 'pf_cataloghi', false], ['pf_fotografi', 'Fotografi', 'pf_cataloghi', false],
    ['pf_autori', 'Autori', 'pf_cataloghi', false], ['pf_tag', 'Tag', 'pf_cataloghi', false],
    ['pf_gallerie', 'Gallerie fotografiche', null, true], ['pf_video', 'Video', null, true],
    ['pf_fonti', 'Fonti esterne', null, true], ['pf_pagine', 'Pagine statiche', 'pf_gestione', false],
    ['pf_hero', 'Hero', 'pf_gestione', false],
  ];
  for (const [c, t, g, h] of specs) collection(c, t, g, h);
  collection('pf_home', 'Home', 'pf_gestione', false, true);
  collection('pf_impostazioni', 'Impostazioni globali', 'pf_gestione', false, true);
  for (const c of ['pf_autori', 'pf_fotografi', 'pf_tag']) {
    field(c, 'title', 'Nome salvato', 'string', { note: 'Nome stabile. Per la sola visualizzazione modificare Nome visualizzato.' }, { is_unique: true });
    field(c, 'label', 'Nome visualizzato');
  }
  for (const c of ['pf_comuni', 'pf_frazioni']) {
    descriptive(c);
    for (const [n, t] of [['subtitle', 'Sottotitolo'], ['tipo', 'Tipo di territorio'], ['codice_istat', 'Codice ISTAT'],
      ['fonte_amministrativa', 'Fonte amministrativa'], ['note_simbolo', 'Note sul simbolo'],
      ['stemma_viewbox', 'ViewBox SVG (avanzato)']]) field(c, n!, t!);
    ref(c, 'stemma', 'Stemma proprio', 'directus_files');
    ref(c, 'hero_image', 'Preferenza hero', 'pf_fotografie', null, false,
      { note: 'Solo immagini degli articoli associati; mai dalle gallerie.' });
    ref(c, 'simbolo_comune_id', 'Eredita lo stemma dal comune', 'pf_comuni');
    for (const [n, t] of Object.entries({ autore: 'Autore', provenienza: 'Provenienza', url_provenienza: 'URL della fonte',
      url_originale: 'URL del file originale', licenza: 'Licenza', url_licenza: 'URL della licenza', modifiche: 'Modifiche effettuate', note: 'Note' }))
      field(c, `stemma_${n}`, t, 'text');
    for (const n of ['stemma_width', 'stemma_height']) field(c, n, 'Dimensione SVG (avanzato)', 'integer');
  }
  ref('pf_frazioni', 'comune_id', 'Frazioni del comune', 'pf_comuni', 'frazioni', true);
  for (const c of ['pf_luoghi', 'pf_fotografie']) {
    field(c, 'title', 'Nome');
    ref(c, 'comune_id', 'Comune', 'pf_comuni', null, c === 'pf_luoghi');
    const f = ref(c, 'frazione_id', 'Frazione (facoltativa)', 'pf_frazioni', null, false,
      { note: 'Selezionare prima il comune. Cambiandolo rimuovere la frazione precedente.' });
    f.meta.options = { enableCreate: false, enableSelect: true, template: '{{title}}',
      filter: { comune_id: { _eq: '{{comune_id}}' } } };
  }
  published('pf_luoghi');
  field('pf_luoghi', 'description', 'Descrizione', 'text');
  field('pf_luoghi', 'territorio_originale', 'ID territoriale originale', 'string', { hidden: true });
  for (const [n, t] of [['cover', 'Fotografia dell’anteprima'], ['hero_image', 'Preferenza hero']]) ref('pf_luoghi', n!, t!, 'pf_fotografie');
  for (const [n, t] of [['name', 'Nome geografico'], ['comune', 'Comune'], ['place', 'Tipo geografico'], ['title', 'Località / Comune']]) field('pf_geografia', n!, t!);
  field('pf_geografia', 'latitude', 'Latitudine', 'float', {}, {data_type:'real'});
  field('pf_geografia', 'longitude', 'Longitudine', 'float', {}, {data_type:'real'});
  field('pf_geografia', 'originale', 'Dati geografici e fonti originali', 'json');
  ref('pf_fotografie', 'file', 'File originale', 'directus_files', null, true);
  fields.at(-1)!.schema!.is_unique = true;
  field('pf_fotografie', 'caricamento', 'Caricamento multiplo', 'alias', {interface:'presentation-notice',special:['alias','no-data'],
    options:{text:'Caricare o trascinare 40–100 fotografie nella cartella “Fotografie Polesine Fantasma” della libreria File. Il catalogo si aggiorna automaticamente. Selezionare più record per catalogarli insieme; poi aggiungerli dalla galleria con Seleziona esistenti.',color:'info'}});
  ref('pf_fotografie', 'luogo_id', 'Luogo documentato', 'pf_luoghi', null, false,
    { note: 'Se comune/frazione sono vuoti, il territorio effettivo è quello del luogo collegato.' });
  for (const [n, t] of [['alt', 'Testo alternativo'], ['caption', 'Didascalia'], ['credits', 'Crediti']]) field('pf_fotografie', n!, t!, 'text');
  field('pf_fotografie', 'source_path', 'Percorso sorgente originale', 'string', { hidden: true });
  field('pf_fotografie', 'sha256', 'Impronta del file', 'string', { hidden: true });
  field('pf_fotografie', 'photo_date', 'Data scatto', 'date');
  many('pf_fotografie', 'fotografi', 'Fotografi', 'pf_fotografi'); many('pf_fotografie', 'tags', 'Tag', 'pf_tag');
  many('pf_fotografie', 'luoghi', 'Luoghi associati', 'pf_luoghi');
  many('pf_fotografie', 'comuni', 'Comuni associati', 'pf_comuni');
  many('pf_fotografie', 'frazioni', 'Frazioni associate', 'pf_frazioni');
  for (const c of ['pf_gallerie', 'pf_video', 'pf_fonti']) {
    descriptive(c); ref(c, 'luogo_id', ({ pf_gallerie: 'Gallerie fotografiche', pf_video: 'Video', pf_fonti: 'Fonti esterne' } as Record<string,string>)[c]!, 'pf_luoghi', c.slice(3), true);
    if (c !== 'pf_gallerie') field(c, 'url', 'Collegamento esterno', 'string', { note: 'Inserire un URL completo HTTPS.' });
  }
  field('pf_gallerie', 'credits', 'Crediti generali della galleria', 'text');
  many('pf_gallerie', 'fotografie', 'Fotografie ordinate', 'pf_fotografie');
  for (const [n, t] of [['alt', 'Testo alternativo contestuale'], ['caption', 'Didascalia contestuale'], ['credits', 'Crediti contestuali'], ['author', 'Autore originale dello scatto']])
    field('pf_gallerie_fotografie', n!, t!, 'text', { note: 'Facoltativo. Se vuoto utilizzare i metadati generali della fotografia.' });
  ref('pf_gallerie_fotografie', 'thumbnail', 'Miniatura separata', 'pf_fotografie');
  for (const [n, t] of [['generali', 'Informazioni generali'], ['hero', 'Hero e anteprima'], ['crediti', 'Crediti e catalogazione'], ['programmazione', 'Programmazione'], ['contenuto', 'Contenuto articolo']])
    field('pf_articoli', n!, t!, 'alias', { interface: 'group-detail', special: ['alias', 'group', 'no-data'] });
  function article(n: string, t: string, type = 'string', group = 'generali', meta: Row = {}, schema: Row = {}): void {
    field('pf_articoli', n, t, type, { group, ...meta }, schema);
  }
  article('title', 'Titolo');
  article('status', 'Stato', 'string', 'generali', { interface: 'select-dropdown', options: {
    choices: [{ text: 'Bozza', value: 'draft' }, { text: 'Da revisionare', value: 'review' }, { text: 'Pubblicato', value: 'published' }] } }, { default_value: 'draft' });
  article('date', 'Data articolo', 'date', 'generali', {display:'datetime',display_options:{format:'dd/MM/yyyy',relative:false}});
  fields.find(f => f.collection === 'pf_articoli' && f.field === 'status')!.meta.display = 'labels';
  fields.find(f => f.collection === 'pf_articoli' && f.field === 'status')!.meta.display_options = {
    choices:[{text:'Bozza',value:'draft',color:'#A2B5CD'},{text:'Da revisionare',value:'review',color:'#FFC23B'},{text:'Pubblicato',value:'published',color:'#2ECDA7'}]};
  ref('pf_articoli', 'localita_id', 'Località', 'pf_geografia', null, false,
    { group: 'generali',display:'related-values',display_options:{template:'{{title}}'} });
  article('description', 'Descrizione anteprima', 'text');
  for (const [n,t] of [['hero_image', 'Immagine Hero'], ['thumbnail', 'Miniatura (facoltativo)']])
    ref('pf_articoli', n!, t!, 'pf_fotografie', null, false, { group: 'hero', width:'full', note: 'La miniatura vuota utilizza l’immagine Hero. Aprire la fotografia per l’anteprima grande del file.' });
  article('hero_title', 'Titolo Hero', 'string', 'hero'); article('hero_subtitle', 'Sottotitolo Hero', 'string', 'hero');
  many('pf_articoli', 'authors', 'Autori', 'pf_autori', 'crediti'); many('pf_articoli', 'photographers', 'Fotografi', 'pf_fotografi', 'crediti');
  article('photo_year', 'Anno scatto (facoltativo)', 'integer', 'crediti', { interface:'select-dropdown',
    options:{ allowOther:true, choices:Array.from({length:228},(_,i) => ({text:String(1800+i),value:1800+i})).reverse() },
    note: 'Anno indipendente dal mese; è consentito indicare solo l’anno.' });
  article('photo_month', 'Mese scatto (facoltativo)', 'integer', 'crediti', { interface: 'select-dropdown', options: {
    choices: ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'].map((m,i) => ({ text:m, value:i+1 })) } });
  many('pf_articoli', 'tags', 'Tag', 'pf_tag', 'crediti');
  article('lastmod', 'Ultima modifica', 'date', 'crediti', {display:'datetime',display_options:{format:'dd/MM/yyyy',relative:false},
    note:'Data dell’ultima modifica editoriale; campo esistente, non aggiornato automaticamente da Directus.'});
  const authors=fields.find(f => f.collection === 'pf_articoli' && f.field === 'authors')!;
  authors.meta.display='related-values'; authors.meta.display_options={template:'{{item.label}}'};
  many('pf_articoli', 'fotografie_corpo', 'Fotografie nel contenuto', 'pf_fotografie', 'crediti');
  article('publish_date', 'Pubblicazione programmata (facoltativo)', 'timestamp', 'programmazione');
  article('expiry_date', 'Scadenza (facoltativo)', 'timestamp', 'programmazione', { note: 'Esclude dalla pubblicazione senza cancellare il contenuto.' });
  article('body', 'Testo Markdown', 'text', 'contenuto', { interface: 'input-rich-text-md',
    options:{defaultView:'editor',editorFont:'monospace'},
    note: 'Includere il titolo visibile con #. Conservare attributi Hugo, shortcode e ## Fonti e riferimenti {.article-sources}. Collegare le immagini anche in Fotografie nel contenuto per proteggerne i riferimenti; riutilizzare i file con /assets/ID.' }, { default_value: template });
  article('source_path', 'Percorso originale', 'string', 'generali', { hidden: true });
  article('legacy', 'Metadati originali', 'json', 'generali', { hidden: true });
  article('posizione_mappa', 'Posizione mappa (derivata)', 'json', 'generali', {hidden:true,readonly:true,
    interface:'map',options:{geometryType:'Point'},
    note:'GeoJSON tecnico sincronizzato dalla località del repertorio geografico; non modificare direttamente.'});
  many('pf_luoghi', 'articoli', 'Articoli associati', 'pf_articoli');
  field('pf_luoghi_articoli', 'published', 'Associazione pubblicata', 'boolean');
  for (const [n,t] of [['title','Titolo'], ['body','Testo Markdown'], ['layout','Layout originale']]) field('pf_pagine', n!, t!, n === 'body' ? 'text' : 'string',
    n === 'body' ? { interface: 'input-rich-text-md', note: 'Conservare gli shortcode Hugo, in particolare {{< crediti-stemmi >}} nei Crediti.' } : {});
  ref('pf_hero', 'fotografia', 'Fotografia Hero', 'pf_fotografie', null, true);
  field('pf_hero', 'title', 'Nome della fotografia'); field('pf_hero', 'caption', 'Solo nome del luogo (facoltativo)'); published('pf_hero');
  field('pf_home', 'title', 'Nome');
  field('pf_home', 'about_title', 'Titolo Chi sono'); field('pf_home', 'contacts_title', 'Titolo Contatti');
  for (const [n,t] of [['about_paragraphs','Paragrafi Chi sono'], ['contacts_paragraphs','Paragrafi Contatti']]) field('pf_home', n!, t!, 'json', {
    interface: 'list', options: { template: '{{text}}', fields: [{ field:'text', name:'Testo', type:'text', meta:{interface:'input-multiline'} }] } });
  for (const [n,t] of [['title','Nome del sito'], ['description','Descrizione globale'], ['email','Indirizzo email'], ['facebook','Profilo Facebook'], ['instagram','Profilo Instagram'], ['youtube','Profilo YouTube']]) field('pf_impostazioni', n!, t!, n === 'description' ? 'text' : 'string');
  field('pf_impostazioni', 'wikipedia_triangle', 'Abilita La Storia', 'boolean', {}, { default_value:false });
  // Protegge i riferimenti originali e impedisce campi tecnici nelle sezioni editoriali.
  for (const f of fields) if (f.field === 'legacy' || f.field === 'source_path') f.meta.readonly = true;
  for (const f of fields) {
    if (['source_id','source_path','sha256','legacy','originale','territorio_originale'].includes(f.field))
      f.meta = {...f.meta,hidden:true,readonly:true};
    if (f.field === 'id')
      f.meta = {...f.meta,special:['uuid'],hidden:true,readonly:true};
    if (f.field === 'title' && !['pf_geografia','pf_hero'].includes(f.collection)) f.meta.required = true;
  }
  for (const c of slugCollections) {
    const title = fields.find(f => f.collection === c && f.field === 'title')!;
    field(c,'slug','Slug / indirizzo personalizzato','string',{
      sort:Number(title.meta.sort)+0.5,...(c === 'pf_articoli' ? {group:'generali'}:{}),
      note:'Se vuoto alla creazione, viene generato dal titolo al salvataggio. Si può personalizzare. Cambiare il titolo non modifica lo slug già assegnato; cambiare uno slug pubblicato richiede un redirect.'},
      {is_unique:true,is_nullable:true});
  }
  for (const c of collections) {
    const rootOrder = ['pf_articoli','pf_archivio','pf_cataloghi','pf_gestione'];
    if (rootOrder.includes(c.collection)) c.meta.sort = rootOrder.indexOf(c.collection);
    if (c.meta.group === 'pf_gestione') c.meta.sort = ['pf_home','pf_hero','pf_pagine','pf_impostazioni'].indexOf(c.collection);
    if (['pf_autori','pf_fotografi','pf_tag'].includes(c.collection)) c.meta.display_template = '{{label}}';
    if (c.collection === 'pf_fotografie') c.meta.display_template = photoTemplate;
    fields.filter(f => f.collection === c.collection).sort((a,b) => Number(a.meta.sort)-Number(b.meta.sort))
      .forEach((f,i) => { f.meta.sort=i; });
  }
  return { collections, fields, relations };
}
