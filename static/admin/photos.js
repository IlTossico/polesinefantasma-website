// Indice derivato dal catalogo corrente: nessuna copia dei file o dei riferimenti geografici.
export const photoKey = src => /^https:\/\//.test(src || '') ? src : (src || '').replace(/^\//, '');

export function archivePhotos(data) {
  const territories = [...(data.comuni || []), ...(data.frazioni || []), ...(data.localita || [])];
  const photos = new Map();
  const covers = (data.luoghi || []).map(place => ({ luogo_id: place.id,
    images: [place.cover, place.hero_image].filter(Boolean).map(src => ({ src })) }));
  const territoryPhotos = territories.map(territory => ({ territorio_id: territory.id,
    images: [territory.hero_image].filter(Boolean).map(src => ({ src })) }));
  for (const gallery of [...(data.gallerie || []), ...covers, ...territoryPhotos]) {
    const place = (data.luoghi || []).find(p => p.id === gallery.luogo_id);
    const territory = territories.find(t => t.id === (place?.territorio_id || gallery.territorio_id));
    for (const photo of gallery.images || []) {
      if (!photo.src) continue;
      const key = photoKey(photo.src);
      if (!photos.has(key)) photos.set(key, { key, photo, uses: [] });
      photos.get(key).uses.push({ photo, gallery, place, territory,
        comune: (data.comuni || []).some(t => t.id === territory?.id) ? territory.id : territory?.comune_id,
        frazione: (data.frazioni || []).some(t => t.id === territory?.id) ? territory.id : '',
        author: photo.author || photo.credits || gallery.credits || '',
      });
    }
  }
  return [...photos.values()];
}

export function filterPhotos(photos, filters) {
  return photos.filter(item => item.uses.some(use =>
    (!filters.comune || use.comune === filters.comune) &&
    (!filters.frazione || use.frazione === filters.frazione) &&
    (!filters.luogo || use.place?.id === filters.luogo) &&
    (!filters.autore || use.author === filters.autore)));
}

export function reusePhotos(existing, picked) {
  const keys = new Set(existing.map(p => photoKey(p.src)));
  return [...existing, ...picked.filter(p => {
    const key = photoKey(p.src);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  }).map(p => ({ ...p }))];
}

export function createPhotoBrowser(CMS) {
  const { createElement: h, useState } = CMS.React;
  return function PhotoBrowser({ data, getAsset, onPick }) {
    const [filters, setFilters] = useState({});
    const [selected, setSelected] = useState([]);
    const photos = archivePhotos(data);
    const authors = [...new Set(photos.flatMap(p => p.uses.map(u => u.author)).filter(Boolean))].sort();
    const options = { comune: data.comuni || [], frazione: data.frazioni || [], luogo: data.luoghi || [],
      autore: authors.map(a => ({ id: a, title: a })) };
    const visible = filterPhotos(photos, filters);
    return h('section', { 'aria-label': 'Fotografie', style: { padding: '12px' } },
      h('p', null, 'Fotografie e copertine presenti nel catalogo. I filtri includono anche i contenuti non pubblicati.'),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px' } },
        ...Object.entries({ comune: 'Comune', frazione: 'Frazione', luogo: 'Luogo', autore: 'Autore' }).map(([key, label]) =>
          h('label', { key }, label, h('select', { 'aria-label': label, value: filters[key] || '', style: { display: 'block', maxWidth: '100%', minHeight: '44px' },
            onChange: e => setFilters({ ...filters, [key]: e.target.value }) },
          h('option', { value: '' }, 'Tutti'), ...options[key].map(o => h('option', { key: o.id, value: o.id }, o.title))))),
      ),
      h('p', { role: 'status' }, `${visible.length} fotografie`),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' } },
        ...visible.map(item => {
          const photo = item.photo;
          const asset = getAsset?.(photo.thumbnail || photo.src);
          const src = asset?.url || (/^https:\/\//.test(photo.thumbnail || photo.src) ? photo.thumbnail || photo.src : undefined);
          return h('figure', { key: item.key, style: { margin: 0, border: '1px solid #888', padding: '8px', overflowWrap: 'anywhere' } },
            src ? h('img', { src, alt: photo.alt || '', width: 160, height: 110, loading: 'lazy', style: { width: '100%', objectFit: 'contain' } }) : h('p', null, 'Anteprima non disponibile'),
            h('figcaption', null, photo.src.split('/').pop(),
              h('p', null, [...new Set(item.uses.map(u => u.place?.title || u.territory?.title || u.gallery.luogo_id))].join(', ')),
              h('p', null, [...new Set(item.uses.map(u => u.author).filter(Boolean))].join(', '))),
            onPick && h('label', null, h('input', { type: 'checkbox', checked: selected.includes(item.key), onChange: e =>
              setSelected(e.target.checked ? [...selected, item.key] : selected.filter(k => k !== item.key)) }), ' Seleziona'),
          );
        })),
      onPick && h('button', { type: 'button', disabled: !selected.length, style: { minHeight: '44px', marginTop: '12px' },
        onClick: () => { onPick(photos.filter(p => selected.includes(p.key)).map(p => p.photo)); setSelected([]); } }, `Usa fotografie selezionate (${selected.length})`),
    );
  };
}
