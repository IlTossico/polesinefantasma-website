export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Row = { [key: string]: Json };
export interface Field { collection: string; field: string; type: string; schema: Row | null; meta: Row }
export interface Collection { collection: string; schema: Row | null; meta: Row }
export interface Relation { collection: string; field: string; related_collection: string; schema: Row; meta: Row }
export interface Model { collections: Collection[]; fields: Field[]; relations: Relation[] }
export interface Asset { id: string; path: string; sha256: string; filename: string }
export interface Plan { rows: Record<string, Row[]>; assets: Asset[]; warnings: string[] }

export function object(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Oggetto dati non valido.');
  return value as Row;
}
export function string(value: Json | undefined): string { return typeof value === 'string' ? value : ''; }
export function list(value: Json | undefined): Row[] {
  if (!Array.isArray(value)) return [];
  return value.map(object);
}
