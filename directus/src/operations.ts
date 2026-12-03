import { createHash } from 'node:crypto';
import type { Api } from './api.ts';
import type { Json, Model, Plan, Row } from './types.ts';
import { object, string } from './types.ts';
import { photoFolder, importFolder } from './flows.ts';
import type { FlowSpec } from './flows.ts';

export async function configureFlows(api: Api, specs: FlowSpec[]): Promise<void> {
  const folders=await api.all('/folders');
  for (const spec of [photoFolder,importFolder]) {
    const folder=folders.find(row => row.id === spec.id);
    if (folder && (folder.name !== spec.name || folder.parent)) throw new Error('Cartella fotografica esistente differente.');
  }
  const oldFlows=new Map((await api.all('/flows')).map(row => [string(row.id),row]));
  const oldOperations=new Map((await api.all('/operations')).map(row => [string(row.id),row]));
  // Non adottare o modificare Flow estranei: ogni elemento noto viene confrontato prima della scrittura.
  for (const {flow,operations} of specs) {
    const old=oldFlows.get(string(flow.id));
    if (old) {
      const {status: _status,operation: _operation,...expected}=flow;
      if (!contains(old,expected) || !['active','inactive'].includes(string(old.status)) ||
          (old.operation !== null && old.operation !== flow.operation)) throw new Error('Flow esistente differente.');
      if (old.status === 'active' && (!old.operation || operations.some(op => !oldOperations.has(string(op.id)))))
        throw new Error('Flow attivo incompleto: revisione manuale necessaria.');
    }
    for (const op of operations) {
      const previous=oldOperations.get(string(op.id));
      if (previous && !contains(previous,op)) throw new Error('Operazione Flow esistente differente.');
    }
    if ([...oldOperations.values()].some(op => op.flow === flow.id && !operations.some(wanted => wanted.id === op.id)))
      throw new Error('Il Flow contiene operazioni aggiuntive non gestite.');
  }
  for (const spec of [photoFolder,importFolder]) if (!folders.some(row => row.id === spec.id)) await api.post('/folders',spec);
  for (const {flow,operations} of specs) {
    const old=oldFlows.get(string(flow.id));
    if (!old) await api.post('/flows',{...flow,status:'inactive',operation:null});
    const pending=operations.filter(op => !oldOperations.has(string(op.id)));
    const available=new Set(oldOperations.keys());
    while (pending.length) {
      const index=pending.findIndex(op => [op.resolve,op.reject].every(next => !next || available.has(string(next))));
      if (index < 0) throw new Error('Grafo Flow non valido.');
      const [op]=pending.splice(index,1); await api.post('/operations',op!); available.add(string(op!.id));
    }
    // Unica PATCH ammessa: completamento del Flow gestito, verificato e creato inattivo.
    if (!old || old.operation === null) await api.patch(`/flows/${string(flow.id)}`,{operation:flow.operation!,status:'active'});
    else if (old.status !== 'active') throw new Error('Flow disattivato manualmente: nessuna riattivazione automatica.');
  }
}

function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v !== null && typeof v === 'object') return `{${Object.entries(v).sort(([a],[b]) => a.localeCompare(b)).map(([k,x]) => `${JSON.stringify(k)}:${canonical(x)}`).join(',')}}`;
  return JSON.stringify(v) ?? 'null';
}
export function digest(value: unknown): string { return createHash('sha256').update(canonical(value)).digest('hex'); }
function contains(actual: unknown, expected: unknown): boolean {
  if (expected !== null && typeof expected === 'object' && !Array.isArray(expected)) {
    if (actual === null || typeof actual !== 'object') return Object.keys(expected).length === 0;
    return Object.entries(expected).every(([key,v]) => contains((actual as Record<string,unknown>)[key] ?? null,v));
  }
  return canonical(actual ?? null) === canonical(expected ?? null);
}

export async function configure(api: Api, model: Model): Promise<void> {
  const schemaList = async (path: string): Promise<Row[]> => {
    const data=await api.get(path); if (!Array.isArray(data)) throw new Error('Elenco schema non valido.');
    return data.map(object);
  };
  const existing = new Map((await schemaList('/collections')).map(c => [string(c.collection),c]));
  const remoteFields = new Map((await schemaList('/fields')).map(f => [`${string(f.collection)}.${string(f.field)}`,f]));
  const remoteRelations = new Map((await schemaList('/relations')).map(r => [`${string(r.collection)}.${string(r.field)}`,r]));
  // Preflight prima di qualunque scrittura: non adottare silenziosamente collezioni omonime.
  for (const c of model.collections) {
    const old = existing.get(c.collection);
    if (old && !contains(old.meta,c.meta)) throw new Error(`Collezione già esistente non riconosciuta: ${c.collection}`);
  }
  for (const f of model.fields) {
    const old = remoteFields.get(`${f.collection}.${f.field}`);
    if (old && (old.type !== f.type || !contains(old.meta,f.meta) || (f.schema && !contains(old.schema,f.schema))))
      throw new Error(`Campo esistente differente: ${f.collection}.${f.field}. Nessuna modifica automatica.`);
  }
  for (const r of model.relations) {
    const old = remoteRelations.get(`${r.collection}.${r.field}`);
    if (old && (old.related_collection !== r.related_collection || !contains(old.schema,r.schema) || !contains(old.meta,r.meta)))
      throw new Error(`Relazione esistente differente: ${r.collection}.${r.field}`);
  }
  for (const c of model.collections) if (!existing.has(c.collection)) {
    const primary = model.fields.filter(f => f.collection === c.collection && f.field === 'id');
    await api.post('/collections',{...c,fields:primary} as unknown as Json);
  }
  for (const f of model.fields) if (f.field !== 'id' && !remoteFields.has(`${f.collection}.${f.field}`))
    await api.post(`/fields/${f.collection}`,f as unknown as Json);
  for (const r of model.relations) if (!remoteRelations.has(`${r.collection}.${r.field}`)) await api.post('/relations',r as unknown as Json);
}

export interface Item { collection: string; row: Row }
export function orderedItems(plan: Plan, model: Model): Item[] {
  const pending: Item[] = Object.entries(plan.rows).flatMap(([collection,rows]) => rows.map(row => ({collection,row})));
  const available = new Set(plan.assets.map(a => `directus_files:${a.id}`)), result: Item[] = [];
  const expected = new Set(pending.map(x => `${x.collection}:${string(x.row.id)}`));
  if (expected.size !== pending.length) throw new Error('Identificativi duplicati nel piano.');
  while (pending.length) {
    const index = pending.findIndex(x => model.relations.filter(r => r.collection === x.collection).every(r => {
      const value = x.row[r.field]; return !value || available.has(`${r.related_collection}:${string(value)}`);
    }));
    if (index < 0) throw new Error('Riferimenti mancanti o circolari nel piano; importazione bloccata.');
    const [item] = pending.splice(index,1); result.push(item!); available.add(`${item!.collection}:${string(item!.row.id)}`);
  }
  return result;
}

export async function importItems(api: Api, plan: Plan, model: Model): Promise<void> {
  const items = orderedItems(plan,model);
  const present = new Map<string,Row>();
  for (const c of Object.keys(plan.rows)) for (const r of await api.all(`/items/${c}`)) present.set(`${c}:${string(r.id)}`,r);
  // Tutti i conflitti di record vengono rilevati prima degli upload e delle creazioni.
  for (const {collection,row} of items) {
    const old = present.get(`${collection}:${string(row.id)}`);
    if (!old) continue;
    for (const [k,v] of Object.entries(row)) {
      if (canonical(old[k] ?? null) !== canonical(v ?? null)) throw new Error(`Record esistente differente: ${collection}/${string(row.id)} campo ${k}. Nessuna sovrascrittura.`);
    }
  }
  for (const asset of plan.assets) await api.upload(asset);
  let created=0, skipped=0;
  for (const {collection,row} of items) {
    if (present.has(`${collection}:${string(row.id)}`)) { skipped++; continue; }
    await api.post(`/items/${collection}`,row); created++;
  }
  console.log(`Record creati: ${created}; già presenti identici: ${skipped}.`);
}
