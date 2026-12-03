import { createDirectus, staticToken, rest, customEndpoint, schemaSnapshot, uploadFiles } from '@directus/sdk';
import { readFileSync } from 'node:fs';
import { object, string } from './types.ts';
import type { Json, Row, Asset } from './types.ts';
import { importFolder } from './flows.ts';

export function connect() {
  const url = process.env.DIRECTUS_URL ?? 'http://10.10.0.20:8055';
  const token = process.env.DIRECTUS_TOKEN;
  if (!token) throw new Error('Impostare DIRECTUS_TOKEN nell’ambiente locale.');
  const parsed = new URL(url);
  if (!['http:','https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash)
    throw new Error('DIRECTUS_URL non valido.');
  const client = createDirectus(url).with(staticToken(token)).with(rest({ onRequest: options => ({...options, redirect:'error'}) }));
  async function safe<T>(operation: () => Promise<T>): Promise<T> {
    try { return await operation(); } catch { throw new Error('Richiesta Directus non riuscita. Controllare servizio, permessi e versione; dettagli remoti omessi per proteggere le credenziali.'); }
  }
  async function request(method: 'GET' | 'POST' | 'PATCH', path: string, body?: Json): Promise<Json> {
    return await safe(() => client.request(customEndpoint<Json>({path,method,...(body === undefined ? {}:{body:JSON.stringify(body)})})));
  }
  async function get(path: string): Promise<Json> { return request('GET',path); }
  async function post(path: string, body: Json): Promise<Json> { return request('POST',path,body); }
  async function patch(path: string, body: Json): Promise<Json> { return request('PATCH',path,body); }
  async function all(path: string): Promise<Row[]> {
    const result: Row[] = [];
    for (let offset=0;;offset+=100) {
      const batch = await get(`${path}${path.includes('?') ? '&':'?'}limit=100&offset=${offset}`);
      if (!Array.isArray(batch)) throw new Error('Risposta API inattesa.');
      result.push(...batch.map(object)); if (batch.length < 100) return result;
    }
  }
  async function upload(a: Asset): Promise<void> {
    const query = encodeURIComponent(JSON.stringify({id:{_eq:a.id}}));
    const found = await all(`/files?filter=${query}`);
    if (found.length) {
      if (string(found[0]!.description) !== `pf-sha256:${a.sha256}`) throw new Error('Collisione identificativo file; nessuna sovrascrittura.');
      return;
    }
    const data = new FormData();
    data.append('id',a.id); data.append('title',a.filename); data.append('description',`pf-sha256:${a.sha256}`);
    data.append('folder',importFolder.id);
    data.append('file',new Blob([readFileSync(a.path)]),a.filename);
    await safe(() => client.request(uploadFiles(data)));
  }
  return { get,post,patch,all,upload,snapshot:async (): Promise<unknown> => safe(() => client.request(schemaSnapshot())) };
}
export type Api = ReturnType<typeof connect>;
