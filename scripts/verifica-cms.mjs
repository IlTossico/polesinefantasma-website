// Controlli senza dipendenze npm e senza modificare i contenuti del progetto.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { config } from '../static/admin/config.js';
import { appendPhotos, referenceOptions, validateArchive } from '../static/admin/fields.js';

const root = new URL('../', import.meta.url);
const archive = JSON.parse(await readFile(new URL('data/archivio.json', root), 'utf8'));
assert.equal(config.backend.branch, 'feat/sveltia-cms');
assert.equal(config.publish_mode, 'simple');
assert.equal(config.collections.find(c => c.name === 'articoli').format, 'toml-frontmatter');
assert.deepEqual(validateArchive(archive), []);
const cases = [
  ['ID duplicato', data => data.luoghi.push({ ...data.luoghi[0] })],
  ['ID territoriale duplicato', data => data.frazioni.push({ ...data.comuni[0] })],
  ['territorio inesistente', data => { data.luoghi[0].territorio_id = 'inesistente'; }],
  ['luogo inesistente', data => { data.fonti[0].luogo_id = 'inesistente'; }],
  ['comune inesistente', data => { data.frazioni[0].comune_id = 'inesistente'; }],
  ['percorso articolo errato', data => { data.articoli[0].page = '../altro'; }],
  ['URL non HTTPS', data => { data.fonti[0].url = 'javascript:alert(1)'; }],
  ['URL senza host', data => { data.fonti[0].url = 'https://'; }],
  ['fotografia senza file', data => { data.gallerie[0].images.push({ alt: 'Test' }); }],
  ['fotografia con protocollo non valido', data => { data.gallerie[0].images.push({ src: 'javascript:alert(1)' }); }],
];
for (const [name, change] of cases) {
  const data = structuredClone(archive);
  change(data);
  assert(validateArchive(data).length, `Non rilevato: ${name}`);
}
const sources = ['comuni', 'frazioni', 'localita'];
const options = referenceOptions(archive, sources);
for (const source of sources) for (const territory of archive[source]) assert(options.some(option => option.value === territory.id));
const next = structuredClone(archive);
next.frazioni.push({ id: 'nuova-frazione', title: 'Nuova frazione', comune_id: 'adria' });
assert(referenceOptions(next, sources).some(option => option.value === 'nuova-frazione'));
const legacyPhoto = { src: '/images/vecchia.webp', alt: 'Didascalia precedente', thumbnail: '/images/mini.webp', custom: 'conservare' };
const photos = appendPhotos([legacyPhoto], [{ value: 'blob:file-1' }, { value: 'blob:file-2' }]);
assert.deepEqual(photos[0], legacyPhoto);
assert(!Object.hasOwn(photos[0], 'caption'));
assert.equal(photos.length, 3);
assert.deepEqual(photos[1], { src: 'blob:file-1', alt: '', caption: '', credits: '' });
assert.equal(photos[2].src, 'blob:file-2');
console.log(`CMS: ${cases.length} casi invalidi rifiutati; relazioni e caricamento multiplo compatibili con i dati esistenti.`);

// Libreria derivata: nessuna migrazione o duplicazione dei file.
const { archivePhotos, filterPhotos, reusePhotos } = await import('../static/admin/photos.js');
const library = archivePhotos(archive);
assert.equal(library.length, new Set(library.map(p => p.key)).size);
for (const gallery of archive.gallerie) for (const photo of gallery.images) {
  assert(library.some(p => p.photo.src === photo.src));
}
const fixture = { comuni: [{ id: 'comune' }], frazioni: [{ id: 'frazione', comune_id: 'comune' }],
  luoghi: [{ id: 'luogo', territorio_id: 'frazione' }],
  gallerie: [{ luogo_id: 'luogo', images: [{ src: '/images/foto.webp', author: 'Autore', custom: 'conservare' }] }] };
const indexed = archivePhotos(fixture);
assert.equal(filterPhotos(indexed, { comune: 'comune', frazione: 'frazione', luogo: 'luogo', autore: 'Autore' }).length, 1);
assert.equal(filterPhotos(indexed, { comune: 'altro', autore: 'Autore' }).length, 0);
fixture.frazioni[0].comune_id = 'nuovo';
assert.equal(filterPhotos(archivePhotos(fixture), { comune: 'nuovo' }).length, 1);
const reused = reusePhotos([], [fixture.gallerie[0].images[0]]);
assert.deepEqual(reused[0], fixture.gallerie[0].images[0]);
assert.notEqual(reused[0], fixture.gallerie[0].images[0]);
assert.equal(reusePhotos(reused, [{ src: 'images/foto.webp' }]).length, 1);
console.log('Fotografie: indice, filtri combinati, geografia derivata, metadati e deduplicazione verificati.');
