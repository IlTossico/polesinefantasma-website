import type { Row } from './types.ts';

/** Funzioni autosufficienti: vengono serializzate per Run Script, senza moduli nel sandbox. */
export function fileKeys(data: Row): string[] {
  const trigger = data.$trigger as Row;
  const body = trigger.body as Row | undefined;
  const keys = trigger.keys ?? trigger.key ?? body?.keys ?? [];
  return (Array.isArray(keys) ? keys : [keys]).filter((key): key is string => typeof key === 'string');
}

export function photoRecords(data: Row): Row {
  const files = data.files as Row[], existing = data.existing as Row[];
  const linked = new Set(existing.map(row => row.file));
  const rows = files.filter(file => !linked.has(file.id)).map(file => ({
    id: file.id!, file: file.id!, title: file.title || file.filename_download || 'Fotografia',
    alt: '', caption: '', credits: '',
  }));
  return { rows, has_rows: rows.length > 0 };
}

export function verifyPhotoRace(data: Row): boolean {
  const planned = (data.photo_records as Row).rows as Row[];
  const existing = new Set((data.after_create as Row[]).map(row => row.file));
  if (!planned.every(row => existing.has(row.file))) throw new Error('Catalogazione incompleta: ripetere Catalogare fotografie selezionate dalla libreria File.');
  return true;
}

/** Payload batch nativo: aggiorna soltanto la cache geografica, senza toccare stato o testo. */
export function mapRecords(data: Row): Row[] {
  const rows:Row[]=[];
  for (const article of data.articles as Row[]) {
    const place=article.localita_id && typeof article.localita_id === 'object' && !Array.isArray(article.localita_id)
      ? article.localita_id : {};
    const latitude=place.latitude, longitude=place.longitude;
    const valid=typeof latitude === 'number' && typeof longitude === 'number' &&
      Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
    const point=valid ? {type:'Point',coordinates:[longitude,latitude]} : null;
    const old=article.posizione_mappa;
    if (point === null && (old === null || old === undefined)) continue;
    if (point && old && typeof old === 'object' && !Array.isArray(old) && old.type === 'Point' &&
        Array.isArray(old.coordinates) && old.coordinates.length === 2 &&
        old.coordinates[0] === longitude && old.coordinates[1] === latitude) continue;
    rows.push({id:article.id!,posizione_mappa:point});
  }
  return rows;
}

export function createSlug(data: Row): Row {
  const payload = { ...(data.$trigger as Row).payload as Row };
  const existing = [...data.occupied as Row[],...(data.occupied_other as Row[] | undefined ?? [])];
  const taken = new Set(existing.map(row => String(row.slug || row.id)));
  const supplied = typeof payload.slug === 'string' && payload.slug.trim() !== '';
  const raw = String(supplied ? payload.slug : payload.title || payload.name || 'contenuto');
  // Gli slug espliciti validi (compresi gli underscore storici) restano identici.
  const base = (supplied && /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(raw)) ? raw :
    raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160).replace(/-$/,'') || 'contenuto';
  let slug = base;
  for (let n=2; taken.has(slug); n++) slug = `${base}-${n}`;
  if (supplied && taken.has(base)) throw new Error('Slug già utilizzato: scegliere un altro indirizzo.');
  payload.slug = slug;
  return payload;
}

export function updateSlug(data: Row): Row {
  const trigger = data.$trigger as Row, payload = { ...trigger.payload as Row };
  if ('id' in payload) throw new Error('L’identificativo tecnico non può essere modificato.');
  if (!('slug' in payload)) return payload; // Una modifica del titolo non rigenera l’URL.
  const keys = trigger.keys ?? trigger.key ?? [];
  const ids = (Array.isArray(keys) ? keys : [keys]).map(String);
  if (ids.length !== 1) throw new Error('Personalizzare lo slug di un contenuto alla volta.');
  const value = typeof payload.slug === 'string' ? payload.slug.trim() : '';
  if (!value) throw new Error('Lo slug assegnato non può essere svuotato.');
  const slug = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(value) ? value : value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160).replace(/-$/,'');
  if (!slug) throw new Error('Inserire uno slug con lettere o numeri.');
  if ((data.occupied as Row[]).some(row => String(row.id) !== ids[0] && row.slug === slug) ||
      (data.occupied_other as Row[] | undefined ?? []).some(row => row.slug === slug))
    throw new Error('Slug già utilizzato: scegliere un altro indirizzo.');
  payload.slug = slug;
  return payload;
}
