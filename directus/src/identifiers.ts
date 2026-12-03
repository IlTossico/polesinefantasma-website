import { createHash } from 'node:crypto';
import type { Model, Plan } from './types.ts';

/** Namespace stabile del progetto. Non cambiarlo dopo la prima importazione. */
export const namespace='60293e53-1513-4ed3-8a0c-3f395c0be238';
export function uuidV5(name: string, ns=namespace): string {
  if (!isUuid(ns)) throw new Error('Namespace UUID non valido.');
  const bytes=createHash('sha1').update(Buffer.from(ns.replaceAll('-',''),'hex')).update(name,'utf8').digest().subarray(0,16);
  bytes[6]=(bytes[6]! & 15) | 80; bytes[8]=(bytes[8]! & 63) | 128;
  const h=bytes.toString('hex'); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function importId(collection: string, sourceId: string): string {
  return uuidV5(`${collection}:${sourceId}`);
}
export function remapPlan(original: Plan, model: Model): Plan {
  const plan=structuredClone(original);
  const mapping=new Map<string,string>(), allocated=new Set<string>();
  for (const [collection,rows] of Object.entries(plan.rows)) for (const row of rows) {
    if (typeof row.id !== 'string' || !row.id) throw new Error('Identificativo sorgente mancante.');
    const key=`${collection}:${row.id}`, id=importId(collection,row.id);
    if (mapping.has(key) || allocated.has(id)) throw new Error('Collisione nella mappatura UUID di importazione.');
    mapping.set(key,id); allocated.add(id);
  }
  for (const [collection,rows] of Object.entries(plan.rows)) for (const row of rows) {
    row.source_id=row.id!; row.id=mapping.get(`${collection}:${String(row.source_id)}`)!;
    for (const relation of model.relations.filter(r => r.collection === collection)) {
      const value=row[relation.field]; if (value === undefined || value === null || value === '') continue;
      if (relation.related_collection === 'directus_files') {
        if (!isUuid(value)) throw new Error('Identificativo file non UUID.');
      } else {
        const target=mapping.get(`${relation.related_collection}:${String(value)}`);
        if (!target) throw new Error(`Riferimento sorgente mancante: ${collection}.${relation.field}`);
        row[relation.field]=target;
      }
    }
  }
  return plan;
}
