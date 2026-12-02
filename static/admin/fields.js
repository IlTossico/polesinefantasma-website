// Propagare anche agli import annidati l'identità di avvio locale (vuota in produzione).
const { createPhotoBrowser, reusePhotos, usePhotographers } = await import(
  new URL(`./photos.js${new URL(import.meta.url).search}`, import.meta.url).href
);
const { registerDates } = await import(new URL(`./dates.js${new URL(import.meta.url).search}`, import.meta.url).href);
const { registerArchive } = await import(new URL(`./archive.js${new URL(import.meta.url).search}`, import.meta.url).href);
const { archiveSchema } = await import(new URL(`./config.js${new URL(import.meta.url).search}`, import.meta.url).href);
// Adattatori limitati all’admin. Usano React e i selettori già inclusi in Sveltia.
const plain = value => value?.toJS ? value.toJS() : value;
const territorialLists = ['comuni', 'frazioni', 'localita'];
const materialLists = ['articoli', 'gallerie', 'video', 'fonti'];

export function isExternalURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !/\s/.test(value);
  } catch { return false; }
}

const photoSource = value => typeof value === 'string' &&
  (/^\/?images\/[^\s]+$/.test(value) || value.startsWith('blob:') || isExternalURL(value));

export function referenceOptions(data, sources) {
  return sources.flatMap(source => (data[source] || []).map(item => ({
    value: item.id,
    label: `${item.title || item.id}${item.comune_id ? ` (${item.comune_id})` : ''} — ${item.id}`,
  }))).filter(option => option.value).sort((a, b) => a.label.localeCompare(b.label, 'it'));
}

export function validateArchive(data) {
  const errors = [];
  const ids = {};
  for (const group of [...territorialLists, 'luoghi', ...materialLists]) {
    ids[group] = new Set();
    for (const item of data[group] || []) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id || '')) errors.push(`${group}: ID non valido «${item.id || ''}».`);
      if (ids[group].has(item.id)) errors.push(`${group}: ID duplicato «${item.id}».`);
      ids[group].add(item.id);
    }
  }
  const territories = new Set();
  for (const group of territorialLists) {
    for (const item of data[group] || []) {
      if (territories.has(item.id)) errors.push(`ID territoriale duplicato «${item.id}».`);
      territories.add(item.id);
      for (const key of ['comune_id', 'simbolo_comune_id']) {
        if (item[key] && !ids.comuni.has(item[key])) errors.push(`${item.id}: comune inesistente «${item[key]}».`);
      }
    }
  }
  for (const place of data.luoghi || []) {
    if (!territories.has(place.territorio_id)) errors.push(`${place.id}: territorio inesistente «${place.territorio_id || ''}».`);
  }
  for (const group of materialLists) {
    for (const item of data[group] || []) {
      if (!ids.luoghi.has(item.luogo_id)) errors.push(`${item.id}: luogo inesistente «${item.luogo_id || ''}».`);
      if (group === 'articoli' && !/^\/articoli\/[a-zA-Z0-9_-]+$/.test(item.page || '')) errors.push(`${item.id}: selezionare un articolo valido.`);
      if (['video', 'fonti'].includes(group) && item.url && !isExternalURL(item.url)) errors.push(`${item.id}: inserire un collegamento HTTPS valido.`);
      if (group === 'gallerie') {
        for (const photo of item.images || []) {
          if (!photo || !photoSource(photo.src)) errors.push(`${item.id}: ogni fotografia deve avere un file images/ o un URL HTTPS valido.`);
        }
      }
    }
  }
  return errors;
}

export function archiveWarnings(data) {
  return (data.luoghi || []).filter(place => place.published && !materialLists.some(group =>
    (data[group] || []).some(item => item.luogo_id === place.id && item.published &&
      (group === 'gallerie' ? item.images?.length : group === 'articoli' ? item.page : item.url)),
  )).map(place => `${place.title}: nessuna risorsa pubblicata; il luogo non sarà visibile.`);
}

export function appendPhotos(existing, picked) {
  return reusePhotos(existing, picked.map(photo => ({ src: photo.value, alt: '', caption: '', credits: '' })));
}

export function registerFields(CMS) {
  registerDates(CMS);
  const { createElement: h, useState, useImperativeHandle, useEffect } = CMS.React;
  const PhotoBrowser = createPhotoBrowser(CMS);
  // `hide` disabilita anche la creazione dalle relazioni: nascondere solo i duplicati nel menu.
  const groupCatalogs = () => document.querySelectorAll('nav.primary-sidebar [role="treeitem"]')
    .forEach(item => { if (['Fotografi', 'Autori', 'Tag'].includes(item.dataset.label)) item.hidden = true; });
  new MutationObserver(groupCatalogs).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-label'] });
  groupCatalogs();
  const SelectControl = CMS.getFieldType('select').control;
  const inputStyle = { width: '100%', minHeight: '44px', padding: '8px', boxSizing: 'border-box', color: 'inherit', background: 'transparent', border: '1px solid #888', borderRadius: '4px' };
  const buttonStyle = { minWidth: '44px', minHeight: '44px', padding: '8px 12px', font: 'inherit', cursor: 'pointer' };

  function ReferenceControl({ entry, field, value, onChange, forID, ref }) {
    const data = plain(entry?.get('data')) || {};
    const sources = plain(field.get('sources')) || [];
    const options = referenceOptions(data, sources);
    useImperativeHandle(ref, () => ({ isValid: selected =>
      (!selected && !field.get('required')) || options.some(option => option.value === selected) ||
      { error: { message: 'Selezionare un riferimento esistente nel catalogo.' } },
    }), [entry, field]);
    const control = h(SelectControl, {
      field: { name: field.get('name'), label: field.get('label'), options, required: field.get('required'), multiple: false },
      value: value || '', onChange, forID,
    });
    const warnings = field.get('name') === 'territorio_id' ? archiveWarnings(data) : [];
    return h('div', null, control, ...warnings.map(message => h('p', { key: message, role: 'status' }, message)));
  }

  function GalleryControl({ entry, value, onChange, getAsset, pickFile, forID, ref }) {
    const photos = plain(value) || [];
    const [error, setError] = useState('');
    const [showLibrary, setShowLibrary] = useState(false);
    const people = usePhotographers(CMS);
    useImperativeHandle(ref, () => ({ isValid: items =>
      (plain(items) || []).every(photo => photoSource(photo?.src)) ||
      { error: { message: 'Ogni fotografia deve avere un file. I dettagli sono facoltativi.' } },
    }), []);
    const change = (index, key, text) => onChange(photos.map((photo, i) => i === index ? { ...photo, [key]: text } : photo));
    const move = (index, direction) => {
      const next = [...photos];
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      onChange(next);
    };
    async function add() {
      try {
        const picked = await pickFile({ kind: 'image', multiple: true, accept: 'image/webp', allowURL: true });
        if (picked) onChange(appendPhotos(photos, Array.isArray(picked) ? picked : [picked]));
        setError('');
      } catch {
        setError('Impossibile aggiungere le fotografie. Riprovare dal selettore dei file.');
      }
    }
    return h('div', null,
      h('button', { id: forID, type: 'button', onClick: add, style: buttonStyle }, 'Aggiungi fotografie (selezione multipla)'),
      h('button', { type: 'button', style: buttonStyle, onClick: () => setShowLibrary(!showLibrary), 'aria-expanded': showLibrary }, 'Riutilizza dalla libreria'),
      showLibrary && h(PhotoBrowser, { data: plain(entry?.get('data')) || {}, getAsset, onPick: picked => { onChange(reusePhotos(photos, picked)); setShowLibrary(false); } }),
      error && h('p', { role: 'alert' }, error),
      ...photos.map((photo, index) => {
        const asset = getAsset?.(photo.src);
        const pending = photo.src?.startsWith('blob:');
        const name = asset?.name || (pending ? 'Fotografia appena caricata' : photo.src?.split('/').pop());
        return h('div', { key: index, style: { marginTop: '12px', padding: '10px', border: '1px solid #888', borderRadius: '4px' } },
          h('p', { style: { overflowWrap: 'anywhere' } }, `${index + 1}. ${name}`),
          asset?.url && h('img', { src: asset.url, alt: '', width: 120, height: 68, style: { objectFit: 'cover' } }),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBlock: '8px' } },
            h('button', { type: 'button', style: buttonStyle, disabled: index === 0, onClick: () => move(index, -1), 'aria-label': `Sposta in alto la fotografia ${index + 1}` }, '↑'),
            h('button', { type: 'button', style: buttonStyle, disabled: index === photos.length - 1, onClick: () => move(index, 1), 'aria-label': `Sposta in basso la fotografia ${index + 1}` }, '↓'),
            h('button', { type: 'button', style: buttonStyle, onClick: () => onChange(photos.filter((_, i) => i !== index)) }, `Rimuovi fotografia ${index + 1}`),
          ),
          h('details', null,
            h('summary', { style: { paddingBlock: '12px', cursor: 'pointer' } }, `Dettagli facoltativi della fotografia ${index + 1}`),
            ...[['src', 'File o URL della fotografia'], ['alt', 'Testo alternativo'], ['caption', 'Didascalia'], ['author', 'Autore (facoltativo)'], ['credits', 'Crediti dello scatto'], ['thumbnail', 'Miniatura separata (facoltativa)']].map(([key, label]) =>
              h('label', { key, style: { display: 'block', marginTop: '8px' } }, label,
                h('input', { type: 'text', list: key === 'author' ? `pf-photographers-${forID || 'gallery'}-${index}` : undefined, value: key === 'src' && pending ? 'Il percorso sarà assegnato al salvataggio' : photo[key] || '', readOnly: key === 'src' && pending, style: inputStyle, onChange: event => change(index, key, event.target.value) }),
                key === 'author' && h('datalist', { id: `pf-photographers-${forID || 'gallery'}-${index}` }, ...people.map(person => h('option', { key: person.title, value: person.title }, person.label || person.title))),
              ),
            ),
          ),
        );
      }),
    );
  }

  CMS.registerFieldType('pf-reference', ReferenceControl, undefined, { properties: { sources: { type: 'array', items: { type: 'string' }, minItems: 1 } }, required: ['sources'] });
  CMS.registerFieldType('pf-gallery', GalleryControl, undefined, { properties: { fields: { type: 'array', items: { type: 'object' } } } });
  CMS.registerFieldType('pf-photo-library', ({ entry, getAsset }) => h(PhotoBrowser, { data: plain(entry?.get('data')) || {}, getAsset }));
  registerArchive(CMS, archiveSchema, validateArchive);
  CMS.registerEventListener({ name: 'postSave', handler: ({ entry }) => {
    if (entry.get('collection') === 'fotografi') window.dispatchEvent(new CustomEvent('pf-photographer-updated', { detail: plain(entry.get('data')) }));
  } });
  CMS.registerFieldType('pf-catalog-link', ({ field }) => {
    const target = `#/collections/${field.get('catalog')}`;
    useEffect(() => { window.location.replace(target); }, [target]);
    return h('a', { href: target }, 'Apri catalogo');
  }, undefined, { properties: { catalog: { type: 'string', enum: ['fotografi', 'autori', 'tag'] } }, required: ['catalog'] });
  CMS.registerEventListener({
    name: 'preSave',
    handler: ({ entry }) => {
      if (['fotografi', 'autori', 'tag'].includes(entry.get('collection'))) {
        const data = entry.get('data');
        if (data.get('identity') && data.get('identity') !== data.get('title')) {
          throw new Error('Il nome salvato deve restare stabile. Modificare il nome visualizzato nel CMS oppure creare una nuova voce.');
        }
        return entry.set('data', data.set('identity', data.get('title')).set('label', data.get('label')?.trim() || data.get('title')));
      }
      if (entry.get('collection') === 'hero') {
        // Il campo root viene appiattito dal serializzatore dopo gli hook.
        const captions = plain(entry.getIn(['data', 'didascalie'])) || {};
        if (Object.entries(captions).some(([key, value]) => !/^images\/[^\s]+\.webp$/.test(key) || typeof value !== 'string')) {
          throw new Error('Didascalie non salvate: usare percorsi images/... .webp senza / iniziale e nomi dei luoghi come testo.');
        }
      }
      if (!['archivio', 'archivio-dati'].includes(entry.get('collection'))) return;
      const workspace = entry.getIn(['data', '_archive']);
      const data = plain(workspace && typeof workspace !== 'string' ? workspace : entry.get('data'));
      const errors = validateArchive(data);
      if (errors.length) throw new Error(`Archivio non salvato:\n${errors.join('\n')}`);
      return entry.set('data', (workspace && typeof workspace !== 'string' ? workspace : entry.get('data')).delete('_archive').delete('_fotografie'));
    },
  });
}
