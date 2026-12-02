// Configurazione pubblica: nessun token, client secret o altro segreto in questo file.
const id = { name: 'id', label: 'ID stabile', widget: 'string', pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', 'Usare minuscole, numeri e trattini, senza spazi.'], hint: 'Non rinominare gli ID esistenti: sono usati da collegamenti e URL.' };
const title = { name: 'title', label: 'Nome', widget: 'string' };
const published = { name: 'published', label: 'Pubblicato', widget: 'boolean', default: false };
const description = { name: 'description', label: 'Descrizione', widget: 'text', required: false };
const image = (name, label, folders) => ({ name, label, widget: 'image', required: false, accept: 'image/webp', choose_url: false,
  ...(folders ? { media_libraries: { default: { config: { folders } } } } : {}),
});
const reference = (name, label, sources, required = true) => ({ name, label, widget: 'pf-reference', sources, required });
const list = (name, label, fields, extra = {}) => ({ name, label, widget: 'list', fields, required: false, collapsed: true, summary: '{{fields.title}} — {{fields.id}}', ...extra });
const placeReference = reference('luogo_id', 'Luogo documentato', ['luoghi']);
const url = { name: 'url', label: 'Collegamento esterno', widget: 'string', pattern: ['^https://[^\\s]+$', 'Inserire un URL completo che inizi con https://.'] };
const crestCredits = {
  name: 'stemma_crediti', label: 'Fonti e diritti dello stemma', widget: 'object', required: false, collapsed: true,
  fields: Object.entries({ autore: 'Autore', provenienza: 'Provenienza', url_provenienza: 'URL della fonte', url_originale: 'URL del file originale', licenza: 'Licenza', url_licenza: 'URL della licenza', modifiche: 'Modifiche effettuate', note: 'Note' }).map(([name, label]) => ({ name, label, widget: 'string', required: false })),
};
const territoryFields = tipo => [
  id, title, published,
  { name: 'tipo', label: 'Tipo di territorio', widget: 'hidden', default: tipo },
  reference('comune_id', 'Comune di appartenenza', ['comuni'], tipo !== 'comune'),
  { name: 'subtitle', label: 'Sottotitolo', widget: 'string', required: false },
  description, image('hero_image', 'Preferenza hero (solo immagini degli articoli associati)'),
  { ...image('stemma', 'Stemma proprio'), accept: 'image/webp,image/svg+xml', media_folder: '/static/images/comuni', public_folder: '/images/comuni' },
  reference('simbolo_comune_id', 'Eredita lo stemma dal comune', ['comuni'], false),
  crestCredits,
  { name: 'codice_istat', label: 'Codice ISTAT', widget: 'string', required: false },
  { name: 'fonte_amministrativa', label: 'Fonte amministrativa', widget: 'string', required: false },
  { name: 'note_simbolo', label: 'Note sul simbolo', widget: 'text', required: false },
  { name: 'stemma_viewbox', label: 'ViewBox SVG (avanzato)', widget: 'string', required: false },
  { name: 'stemma_width', label: 'Larghezza SVG (avanzato)', widget: 'number', required: false },
  { name: 'stemma_height', label: 'Altezza SVG (avanzato)', widget: 'number', required: false },
];

export const config = {
  load_config_file: false,
  backend: {
    name: 'github',
    repo: 'IlTossico/polesinefantasma-website',
    branch: 'feat/sveltia-cms',
    base_url: 'https://configurare-authenticator.invalid',
    auth_methods: ['oauth'],
  },
  publish_mode: 'simple',
  app_title: 'Polesine Fantasma — Amministrazione',
  media_folder: '/assets/images/articoli',
  public_folder: '/images/articoli',
  asset_collections: [
    { name: 'hero', label: 'Hero (WebP)', media_folder: '/assets/images/hero', public_folder: '/images/hero' },
    { name: 'preesistenti', label: 'Fotografie preesistenti in static', media_folder: '/static/images/articoli', public_folder: '/images/articoli', readonly: true },
    { name: 'stemmi', label: 'Stemmi territoriali', media_folder: '/static/images/comuni', public_folder: '/images/comuni' },
  ],
  collections: [{
    name: 'articoli',
    label: 'Articoli',
    label_singular: 'Articolo',
    icon: 'article',
    description: '[Fotografie dell’Archivio](#/collections/archivio/entries/catalogo)',
    folder: 'content/articoli',
    media_folder: '/static/images/articoli',
    public_folder: '/images/articoli',
    format: 'toml-frontmatter',
    extension: 'md',
    create: true,
    delete: true,
    slug: { template: '{{title}}', editable: ['create'] },
    index_file: false,
    preview_path: 'articoli/{{slug}}/',
    fields: [
      { name: 'title', label: 'Titolo', widget: 'string' },
      { name: 'date', label: 'Data di pubblicazione', widget: 'datetime', time_format: false, format: 'YYYY-MM-DD' },
      { name: 'draft', label: 'Bozza', widget: 'boolean', default: true },
      { name: 'description', label: 'Descrizione dell’anteprima', widget: 'text', required: false },
      { name: 'comune', label: 'Comune o località per la mappa', widget: 'string', required: false, hint: 'Conservare il nome riconosciuto dalla mappa; per gli omonimi usare Nome (Comune). Non inserire un ID territoriale.' },
      image('hero_image', 'Fotografia della hero', ['global', 'assets:hero']),
      { name: 'hero_title', label: 'Titolo nella hero', widget: 'string', required: false },
      { name: 'hero_subtitle', label: 'Sottotitolo nella hero', widget: 'string', required: false },
      image('thumbnail', 'Fotografia dell’anteprima', ['global', 'assets:hero']),
      { name: 'hero_position', label: 'Inquadratura desktop', widget: 'string', required: false, hint: 'Ad esempio center 35%.' },
      { name: 'hero_position_mobile', label: 'Inquadratura mobile', widget: 'string', required: false },
      { name: 'photographers', label: 'Fotografi', widget: 'list', required: false },
      { name: 'photo_date', label: 'Periodo delle fotografie', widget: 'string', required: false },
      { name: 'authors', label: 'Autori del testo e della ricerca', widget: 'list', required: false },
      { name: 'lastmod', label: 'Data di aggiornamento', widget: 'datetime', time_format: false, format: 'YYYY-MM-DD', required: false },
      { name: 'publishDate', label: 'Pubblicazione programmata', widget: 'datetime', required: false },
      { name: 'expiryDate', label: 'Scadenza', widget: 'datetime', required: false },
      { name: 'tags', label: 'Tag', widget: 'list', required: false },
      { name: 'demo', label: 'Contenuto dimostrativo', widget: 'boolean', required: false, default: false },
      { name: 'body', label: 'Testo Markdown', widget: 'markdown', media_folder: '/assets/images/articoli', public_folder: '/images/articoli', modes: ['raw'], hint: 'Includere il titolo visibile con #. Conservare attributi Hugo, shortcode e sezione finale ## Fonti e riferimenti {.article-sources}.' },
    ],
  }, {
    name: 'archivio', label: 'Archivio del Polesine',
    editor: { preview: false },
    files: [{
      name: 'catalogo', label: 'Luoghi, materiali e territori', file: 'data/archivio.json', format: 'json',
      fields: [
        { name: '_fotografie', label: 'Fotografie', widget: 'pf-photo-library', required: false },
        list('luoghi', 'Luoghi documentati', [
          id, title, published,
          reference('territorio_id', 'Comune, frazione o località', ['comuni', 'frazioni', 'localita']),
          image('cover', 'Fotografia dell’anteprima'), description,
          image('hero_image', 'Preferenza hero (solo immagini degli articoli associati)'),
        ], { hint: 'Un luogo compare sul sito solo con almeno una risorsa pubblicata valida e il territorio pubblicato. Senza fotografie usare una fonte esterna o un video.' }),
        list('articoli', 'Articoli associati ai luoghi', [
          id, placeReference, published,
          // Il riferimento obbligatorio impedisce a Sveltia di eliminare un articolo ancora associato.
          { name: 'page', label: 'Articolo', widget: 'relation', collection: 'articoli', value_field: '/articoli/{{slug}}', display_fields: ['title'], search_fields: ['title'], hint: 'Creare prima l’articolo. Le bozze, le pubblicazioni future e quelle scadute non rendono visibile il luogo.' },
        ], { summary: '{{fields.page}} — {{fields.luogo_id}}' }),
        list('gallerie', 'Gallerie fotografiche', [
          id, placeReference, { ...title, default: 'Fotografie' }, published, description,
          { name: 'credits', label: 'Crediti generali della galleria', widget: 'text', required: false },
          // I sottocampi rendono visibili i riferimenti al controllo nativo di eliminazione.
          // La validazione editoriale resta in pf-gallery: thumbnail e metadati sono facoltativi.
          { name: 'images', label: 'Fotografie', widget: 'pf-gallery', fields: [{ name: 'src', widget: 'image', required: true }, { name: 'thumbnail', widget: 'image', required: true }], default: [], required: false, accept: 'image/webp', hint: 'Aggiungere più fotografie insieme. Solo il file è obbligatorio per ciascuno scatto; tutti i dettagli sono facoltativi.' },
        ]),
        list('video', 'Video', [id, placeReference, { ...title, default: 'Video' }, published, description, url]),
        list('fonti', 'Fonti esterne', [id, placeReference, { ...title, default: 'Fonti esterne' }, published, description, url]),
        list('comuni', 'Catalogo dei comuni', territoryFields('comune'), { hint: 'Non eliminare territori usati dai luoghi. La mappa Home ha un catalogo geografico separato.' }),
        list('frazioni', 'Catalogo delle frazioni', territoryFields('frazione')),
        list('localita', 'Catalogo delle altre località', territoryFields('localita')),
      ],
    }],
  }, {
    name: 'hero', label: 'Fotografie delle hero',
    files: [{
      name: 'didascalie', label: 'Nomi dei luoghi nelle fotografie', file: 'assets/images/hero/captions.json', format: 'json',
      media_folder: '/assets/images/hero', public_folder: '/images/hero',
      fields: [{ name: 'didascalie', label: 'Didascalie', widget: 'keyvalue', root: true, required: false, key_label: 'Percorso della foto, ad esempio images/hero/nome.webp', value_label: 'Solo nome del luogo (facoltativo)', hint: 'Caricare le foto WebP nella libreria Hero. Le chiavi sono i percorsi sorgenti senza / iniziale. Vuoto = nessuna didascalia. Dopo una rinomina aggiornare la chiave.' }],
    }],
  }, {
    name: 'pagine', label: 'Pagine statiche',
    files: ['privacy', 'disclaimer', 'crediti'].map(name => ({
      name, label: { privacy: 'Privacy', disclaimer: 'Disclaimer', crediti: 'Crediti' }[name],
      file: `content/${name}.md`, format: 'toml-frontmatter',
      preview_path: `${name}/`,
      fields: [
        { name: 'title', label: 'Titolo', widget: 'string' },
        { name: 'layout', widget: 'hidden', default: 'informational' },
        { name: 'body', label: 'Testo Markdown', widget: 'markdown', modes: ['raw'], hint: 'Conservare gli shortcode Hugo, in particolare {{< crediti-stemmi >}} nella pagina Crediti.' },
      ],
    })),
  }, {
    name: 'home', label: 'Testi della Home',
    files: [{
      name: 'testi', label: 'Chi sono e Contatti', file: 'data/home.json', format: 'json', preview_path: '/',
      fields: [
        { name: 'about', label: 'Chi sono', widget: 'object', fields: [
          { name: 'title', label: 'Titolo della sezione', widget: 'string' },
          { name: 'paragraphs', label: 'Paragrafi', widget: 'list', field: { name: 'text', label: 'Testo', widget: 'text' } },
        ] },
        { name: 'contacts', label: 'Contatti', widget: 'object', fields: [
          { name: 'title', label: 'Titolo della sezione', widget: 'string' },
          { name: 'paragraphs', label: 'Paragrafi', widget: 'list', field: { name: 'text', label: 'Testo', widget: 'text' } },
          { name: 'email', label: 'Indirizzo email', widget: 'string', pattern: ['^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$', 'Inserire un indirizzo email valido.'] },
          ...['facebook', 'instagram', 'youtube'].map(name => ({ ...url, name, label: `Profilo ${name}` })),
        ] },
      ],
    }],
  }],
};
