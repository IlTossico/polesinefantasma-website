// Pagine della stessa bozza: il backend nativo salva sempre un solo archivio.json.
const plain = value => value?.toJS ? value.toJS() : value;
const groups = ['comuni', 'frazioni', 'localita', 'luoghi', 'articoli', 'gallerie', 'video', 'fonti'];
const labels = { comuni: 'Comuni', frazioni: 'Frazioni', localita: 'Località', luoghi: 'Luoghi documentati', articoli: 'Articoli associati', gallerie: 'Gallerie fotografiche', video: 'Video', fonti: 'Fonti esterne' };

export function newArchiveId(title, data) {
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'voce';
  const used = new Set(groups.flatMap(g => (data[g] || []).map(x => x.id)));
  let id = base, n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  return id;
}

export function registerArchive(CMS, schema, validateArchive) {
  const { createElement: h, useState, useImperativeHandle, useEffect, useRef } = CMS.React;
  const Gallery = CMS.getFieldType('pf-gallery').control;
  const PhotoBrowser = CMS.getFieldType('pf-photo-library').control;
  const widgetField = config => ({ get: key => config[key] });
  const icon = name => h('span', { className: 'material-symbols-outlined', 'aria-hidden': true }, name);
  const button = (text, action, extra = {}) => h('button', { type: 'button', onClick: action, ...extra }, text);
  CMS.registerFieldType('pf-archive-route', ({ field }) => {
    useEffect(() => {
      window.__pfArchiveSection = field.get('section');
      window.location.replace('#/collections/archivio-dati/entries/catalogo');
    }, [field.get('section')]);
    return h('p', null, 'Apertura Archivio…');
  }, undefined, { properties: { section: { type: 'string', enum: ['territori', 'luoghi', 'foto'] } }, required: ['section'] });
  const legacyRoute = () => {
    if (window.location.hash === '#/collections/archivio/entries/catalogo') {
      window.__pfArchiveSection = 'home';
      window.location.replace('#/collections/archivio-dati/entries/catalogo');
    }
  };
  window.addEventListener('hashchange', legacyRoute);
  legacyRoute();

  function Workspace({ entry, value, onChange, getAsset, pickFile, ref }) {
    const root = plain(entry.get('data')) || {};
    const data = plain(value) && typeof plain(value) === 'object' ? plain(value) : root;
    const [page, setPage] = useState(() => ({ section: window.__pfArchiveSection || 'home' }));
    useEffect(() => { delete window.__pfArchiveSection; }, []);
    const [search, setSearch] = useState('');
    const [townFilter, setTownFilter] = useState('');
    const [fractionFilter, setFractionFilter] = useState('');
    const [newTitle, setNewTitle] = useState({});
    const [message, setMessage] = useState('');
    const heading = useRef();
    useEffect(() => { heading.current?.focus(); }, [page]);
    useImperativeHandle(ref, () => ({ isValid: () => {
      const errors = validateArchive(data);
      return !errors.length || { error: { message: errors.join('\n') } };
    } }), [data]);
    const view = next => { setPage(next); setSearch(''); setNewTitle({}); setMessage(''); };
    const commit = next => { const clean = { ...next }; delete clean._archive; delete clean._fotografie; onChange(clean); };
    const update = (group, id, patch) => commit({ ...data, [group]: (data[group] || []).map(item => item.id === id ? { ...item, ...patch } : item) });
    const remove = (group, item) => {
      const next = { ...data, [group]: data[group].filter(x => x.id !== item.id) };
      const previousErrors = new Set(validateArchive(data));
      const errors = validateArchive(next).filter(error => !previousErrors.has(error));
      if (errors.length) { setMessage(`Impossibile eliminare: ${errors.join(' ')}`); return; }
      if (window.confirm(`Eliminare «${item.title || item.page || item.id}»? I file fotografici non verranno eliminati.`)) {
        commit(next); setMessage('Voce rimossa dalla bozza. Salvare per confermare.');
        if (page.id === item.id) view({ section: group === 'comuni' || group === 'frazioni' || group === 'localita' ? 'territori' : 'luoghi' });
      }
    };
    const territories = [...(data.comuni || []), ...(data.frazioni || []), ...(data.localita || [])];
    const townOf = place => {
      const t = territories.find(x => x.id === place.territorio_id);
      return (data.comuni || []).some(x => x.id === t?.id) ? t?.id : t?.comune_id;
    };
    const sorted = items => [...items].sort((a, b) => a.title.localeCompare(b.title, 'it'));
    const matches = item => `${item.title} ${item.id}`.toLocaleLowerCase('it').includes(search.toLocaleLowerCase('it'));
    const image = (src, alt = '') => {
      const asset = src && getAsset?.(src);
      const url = asset?.url || (/^https:\/\//.test(src || '') ? src : undefined);
      return url ? h('img', { src: url, alt, width: 96, height: 72, loading: 'lazy' }) : icon('image');
    };
    const edit = (group, item) => view({ section: 'detail', group, id: item.id });
    const cards = (group, items) => h('div', { className: 'pf-archive-grid' }, ...sorted(items).map(item =>
      button(h('span', null, image(item.stemma || item.cover), h('strong', null, item.title)), () => edit(group, item), { key: item.id })));
    const searchBox = h('label', null, 'Cerca ', h('input', { type: 'search', value: search, onChange: e => setSearch(e.target.value) }));
    const select = (label, current, options, change, empty = 'Tutti') => h('label', null, label, h('select', { value: current || '', onChange: e => change(e.target.value) },
      h('option', { value: '' }, empty), ...sorted(options).map(x => h('option', { key: x.id, value: x.id }, x.title))));
    const create = (group, context = {}) => h('div', { className: 'pf-archive-create' },
      h('label', null, `Nome nuova voce (${labels[group]})`, h('input', { value: newTitle[group] || '', onChange: e => setNewTitle({ ...newTitle, [group]: e.target.value }) })),
      button('Aggiungi', () => {
        if (!newTitle[group]?.trim()) return;
        const item = { id: newArchiveId(newTitle[group], data), title: newTitle[group].trim(), published: false, ...context };
        if (group === 'comuni') item.tipo = 'comune';
        if (group === 'frazioni') item.tipo = 'frazione';
        commit({ ...data, [group]: [...(data[group] || []), item] }); edit(group, item);
      }));
    const proxyEntry = { get: key => key === 'data' ? data : entry.get(key) };

    function fields(group, item, configs) {
      return configs.filter(f => !['id', 'tipo', 'luogo_id'].includes(f.name)).map(f => {
        if (f.name === 'images') return h(Gallery, { key: f.name, forID: `pf-gallery-${item.id}`, value: item.images || [], entry: proxyEntry, field: widgetField(f), getAsset, pickFile,
          onChange: images => update(group, item.id, { images }) });
        const change = value => update(group, item.id, { [f.name]: value });
        const val = item[f.name];
        let control;
        if (f.widget === 'object') return h('details', { key: f.name }, h('summary', null, f.label), fieldsObject(group, item, f));
        if (f.widget === 'boolean') control = h('input', { type: 'checkbox', checked: !!val, onChange: e => change(e.target.checked) });
        else if (f.widget === 'image') return h('div', { key: f.name, className: 'pf-archive-image' }, h('p', null, f.label), val && image(val),
          h('input', { 'aria-label': f.label, value: val || '', onChange: e => change(e.target.value) }),
          button('Scegli fotografia', async () => { try {
            const picked = await pickFile({ kind: 'image', multiple: false, accept: f.accept || 'image/webp', allowURL: true });
            if (picked) change((Array.isArray(picked) ? picked[0] : picked).value);
          } catch { setMessage('Impossibile selezionare il file. Riprovare.'); } }), val && button('Rimuovi associazione', () => change('')));
        else if (f.widget === 'pf-reference') {
          const options = f.sources.flatMap(g => data[g] || []);
          control = select(f.label, val, options, change, 'Seleziona');
          return h('div', { key: f.name }, control);
        } else if (f.widget === 'relation') {
          const paths = [...new Set((data.articoli || []).map(x => x.page).filter(Boolean))];
          control = h('div', null, h('input', { value: val || '', list: `pf-articles-${item.id}`, onChange: e => change(e.target.value), placeholder: '/articoli/nome-articolo' }),
            h('datalist', { id: `pf-articles-${item.id}` }, ...paths.map(path => h('option', { key: path, value: path }))),
            h('small', null, 'Percorso dell’articolo senza / finale. Gli articoli si creano nella sezione Articoli.'));
        } else if (f.widget === 'text') control = h('textarea', { value: val || '', rows: 4, onChange: e => change(e.target.value) });
        else control = h('input', { type: f.widget === 'number' ? 'number' : 'text', value: val ?? '', onChange: e => change(f.widget === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value) });
        return h('label', { key: f.name, className: 'pf-archive-field' }, f.label || f.name, control);
      });
    }
    function fieldsObject(group, item, f) {
      const object = item[f.name] || {};
      return f.fields.map(sub => h('label', { key: sub.name, className: 'pf-archive-field' }, sub.label,
        h('input', { value: object[sub.name] || '', onChange: e => update(group, item.id, { [f.name]: { ...object, [sub.name]: e.target.value } }) })));
    }
    const schemaFor = group => schema.find(f => f.name === group)?.fields || [];
    function resourceList(group, place) {
      return h('section', { key: group }, h('h3', null, labels[group]),
        ...(data[group] || []).filter(r => r.luogo_id === place.id).map(item => h('details', { key: item.id }, h('summary', null, item.title || item.page || item.id),
          h('p', null, `ID: ${item.id}`), fields(group, item, schemaFor(group)), button('Elimina risorsa', () => remove(group, item)))),
        button(`Aggiungi ${labels[group]}`, () => {
          const item = { id: newArchiveId(`${place.id}-${group}`, data), luogo_id: place.id, published: false };
          if (group === 'gallerie') { item.title = 'Fotografie'; item.images = []; }
          if (group === 'video' || group === 'fonti') item.title = labels[group];
          commit({ ...data, [group]: [...(data[group] || []), item] });
        }));
    }
    let title = 'Archivio del Polesine', content;
    if (page.section === 'home') content = h('div', { className: 'pf-archive-grid' },
      ...[['territori', 'Catalogo territoriale', 'map'], ['luoghi', 'Luoghi documentati', 'location_on'], ['foto', 'Libreria fotografica', 'photo_library']].map(([section, label, symbol]) =>
        button(h('span', null, icon(symbol), h('strong', null, label)), () => view({ section }), { key: section })));
    if (page.section === 'territori') {
      title = 'Catalogo territoriale';
      content = h('div', null, searchBox, cards('comuni', (data.comuni || []).filter(matches)), create('comuni'));
    }
    if (page.section === 'luoghi') {
      title = 'Luoghi documentati';
      content = h('div', null, searchBox,
        select('Comune', townFilter, data.comuni || [], value => { setTownFilter(value); setFractionFilter(''); }),
        select('Frazione', fractionFilter, (data.frazioni || []).filter(f => !townFilter || f.comune_id === townFilter), setFractionFilter),
        cards('luoghi', (data.luoghi || []).filter(p => matches(p) && (!townFilter || townOf(p) === townFilter) && (!fractionFilter || p.territorio_id === fractionFilter))),
        create('luoghi', { territorio_id: fractionFilter || townFilter }));
    }
    if (page.section === 'foto') {
      title = 'Libreria fotografica';
      const gallery = (data.gallerie || []).find(g => g.id === page.gallery);
      content = h('div', null, h(PhotoBrowser, { entry: proxyEntry, getAsset }),
        h('details', null, h('summary', null, 'Carica o riutilizza fotografie in una galleria'),
          select('Galleria di destinazione', page.gallery, (data.gallerie || []).map(g => ({ ...g,
            title: `${(data.luoghi || []).find(p => p.id === g.luogo_id)?.title || g.luogo_id} — ${g.title}` })),
          id => setPage({ ...page, gallery: id }), 'Seleziona galleria'),
          gallery && fields('gallerie', gallery, schemaFor('gallerie').filter(f => f.name === 'images'))));
    }
    if (page.section === 'detail') {
      const { group, id } = page;
      const item = (data[group] || []).find(x => x.id === id);
      if (!item) content = h('p', null, 'Voce non disponibile nella bozza.');
      else {
        title = item.title;
        const configs = schemaFor(group);
        if (group === 'luoghi') {
          const territory = territories.find(t => t.id === item.territorio_id);
          const town = townOf(item);
          content = h('div', null, h('p', null, `ID: ${id}`),
            select('Comune', town, data.comuni || [], comune_id => update(group, id, { territorio_id: comune_id }), 'Seleziona comune'),
            select('Frazione (facoltativa)', territory?.id !== town ? territory?.id : '', [...(data.frazioni || []), ...(data.localita || [])].filter(t => t.comune_id === town),
              fraction => update(group, id, { territorio_id: fraction || town }), 'Nessuna'),
            fields(group, item, configs.filter(f => f.name !== 'territorio_id')),
            ...['articoli', 'gallerie', 'video', 'fonti'].map(g => resourceList(g, item)), button('Elimina luogo', () => remove(group, item)));
        } else {
          const advanced = configs.filter(f => ['stemma_viewbox', 'stemma_width', 'stemma_height'].includes(f.name));
          const administrative = configs.filter(f => ['codice_istat', 'fonte_amministrativa', 'note_simbolo'].includes(f.name));
          const main = configs.filter(f => !advanced.includes(f) && !administrative.includes(f) && (group !== 'comuni' || !['comune_id', 'simbolo_comune_id'].includes(f.name)));
          const places = (data.luoghi || []).filter(p => group === 'comuni' ? townOf(p) === id : p.territorio_id === id);
          content = h('div', null, h('p', null, `ID: ${id}`), fields(group, item, main),
            h('details', null, h('summary', null, 'Dati amministrativi e fonti'), fields(group, item, administrative)),
            h('details', null, h('summary', null, 'Avanzate'), fields(group, item, advanced)),
            group === 'comuni' && h('section', null, h('h3', null, 'Frazioni e località'), cards('frazioni', data.frazioni?.filter(x => x.comune_id === id) || []),
              cards('localita', data.localita?.filter(x => x.comune_id === id) || []), create('frazioni', { comune_id: id })),
            h('section', null, h('h3', null, 'Luoghi documentati'), cards('luoghi', places), create('luoghi', { territorio_id: id })),
            button('Elimina territorio', () => remove(group, item)));
        }
      }
    }
    return h('section', { className: 'pf-archive', 'aria-label': title },
      h('nav', { 'aria-label': 'Navigazione Archivio' }, button('Archivio', () => view({ section: 'home' })),
        button('Territori', () => view({ section: 'territori' })), button('Luoghi', () => view({ section: 'luoghi' })), button('Fotografie', () => view({ section: 'foto' }))),
      h('h2', { ref: heading, tabIndex: -1 }, title), message && h('p', { role: 'alert' }, message), content);
  }
  CMS.registerFieldType('pf-archive', Workspace, undefined, { properties: { fields: { type: 'array', items: { type: 'object' } } } });
}
