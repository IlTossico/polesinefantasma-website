import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'smol-toml';
import { object, string, list } from './types.ts';
import type { Json, Row, Plan, Asset } from './types.ts';
import { slugCollections } from './flows.ts';
import { buildModel } from './model.ts';
import { remapPlan, uuidV5 } from './identifiers.ts';

export const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
export const sveltiaRef = 'feat/sveltia-cms';
export function branchFile(path: string): string {
  return execFileSync('git', ['show', `${sveltiaRef}:${path}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}
export function read(path: string): string { return readFileSync(resolve(root, path), 'utf8').replace(/^\uFEFF/, ''); }
function json(path: string): Row { return object(JSON.parse(read(path))); }
export function stable(value: string): string { return createHash('sha256').update(value).digest('hex').slice(0, 40); }
export function fileId(hash: string): string { return uuidV5(`file-sha256:${hash}`); }
export function frontMatter(text: string): { meta: Row; body: string } {
  const m = /^\+\+\+\r?\n([\s\S]*?)\r?\n\+\+\+(?:\r?\n)?([\s\S]*)$/.exec(text);
  if (!m) throw new Error('Front matter TOML mancante o non valido.');
  return { meta: object(JSON.parse(JSON.stringify(parse(m[1]!)))), body: m[2]! };
}
export function articleTemplate(): string {
  return frontMatter(branchFile('archetypes/articoli.md')).body.replace(/{{[^\n]+}}/g, 'Titolo articolo');
}
function normalize(name: string): string { return name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''); }
function walk(dir: string): string[] {
  return readdirSync(resolve(root, dir), { withFileTypes:true }).flatMap(e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
}
export function buildPlan(): Plan {
  const rows: Record<string, Row[]> = {}, assets: Asset[] = [], warnings: string[] = [];
  const add = (c: string, r: Row): void => { (rows[c] ??= []).push(r); };
  const assetsByHash = new Map<string, Asset>(), photoByPath = new Map<string, string>();
  function asset(path: string): Asset {
    const full = resolve(root, path);
    const sha256 = createHash('sha256').update(readFileSync(full)).digest('hex');
    let a = assetsByHash.get(sha256);
    if (!a) { a = { id:fileId(sha256), path:full, sha256, filename:basename(full) }; assetsByHash.set(sha256,a); assets.push(a); }
    return a;
  }
  function photo(src: string): string | null {
    if (!src) return null;
    const key = src.replace(/^\//, '');
    if (photoByPath.has(key)) return photoByPath.get(key)!;
    const path = [key, `assets/${key}`, `static/${key}`].find(p => existsSync(resolve(root,p)));
    if (!path) throw new Error(`Fotografia locale non disponibile: ${src}. Nessun download esterno automatico.`);
    const a = asset(path), id = `foto-${a.sha256.slice(0,32)}`;
    photoByPath.set(key,id);
    if (!(rows.pf_fotografie ?? []).some(r => r.id === id)) add('pf_fotografie', { id, title:basename(path), file:a.id,
      source_path:key, sha256:a.sha256, demo:false });
    return id;
  }
  const catalogIds = new Map<string,string>();
  function catalog(c: string, name: string, label = name): string {
    const key = `${c}:${name}`; let id = catalogIds.get(key);
    if (!id) { id = stable(key); catalogIds.set(key,id); add(c,{id,title:name,label}); }
    return id;
  }
  function junction(c: string, owner: string, item: string, sort: number, extra: Row = {}): void {
    add(c,{ id:stable(`${c}:${owner}:${item}:${sort}`), owner,item,sort,...extra });
  }
  // Conserva tutte le fotografie del progetto, inclusi fallback e foto non ancora associate.
  for (const dir of ['assets/images', 'static/images']) for (const p of walk(dir)) {
    if (/\.(webp|jpe?g|png)$/i.test(p) && !p.includes('/comuni/') && !p.endsWith('/logo.png')) photo(p);
  }
  for (const [source,c] of [['autori','pf_autori'],['fotografi','pf_fotografi'],['tag','pf_tag']] as const)
    for (const r of list(JSON.parse(branchFile(`data/cataloghi/${source}.json`)) as Json)) catalog(c,string(r.title),string(r.label) || string(r.title));
  const archive = json('data/archivio.json');
  if (list(archive.localita).length) throw new Error('Catalogo con località territoriali: definire prima la corrispondenza comune/frazione.');
  for (const [source,c] of [['comuni','pf_comuni'],['frazioni','pf_frazioni']] as const) for (const r of list(archive[source])) {
    const credits = r.stemma_crediti ? object(r.stemma_crediti) : {};
    const out: Row = {};
    for (const n of ['id','title','published','subtitle','description','tipo','codice_istat','fonte_amministrativa',
      'note_simbolo','stemma_viewbox','stemma_width','stemma_height']) if (r[n] !== undefined) out[n] = r[n]!;
    if (c === 'pf_frazioni') out.comune_id = r.comune_id ?? null;
    out.simbolo_comune_id = r.simbolo_comune_id || null;
    out.hero_image = photo(string(r.hero_image));
    out.stemma = r.stemma ? asset(`static/${string(r.stemma).replace(/^\//,'')}`).id : null;
    for (const [n,v] of Object.entries(credits)) out[`stemma_${n}`] = v;
    add(c,out);
  }
  const geo = json('data/mappa/localita-pin.json');
  // Parser JSONC originale del repertorio, senza dipendenze aggiuntive e senza eseguire Python.
  const source = read('data/mappa/archivio-localita-geografiche.jsonc');
  const stripped = source.replace(/("(?:\\.|[^"\\])*")|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g, (_all, quoted: string | undefined) => quoted ?? '');
  const originalGeo = object(JSON.parse(stripped.replace(/("(?:\\.|[^"\\])*")|,\s*(?=[}\]])/g, (_all,quoted: string | undefined) => quoted ?? '')));
  const geoSource = new Map(list(originalGeo.localita).map(r => [string(r.id),r]));
  for (const [id,v] of Object.entries(object(geo.locations))) {
    const g = object(v); add('pf_geografia',{id,name:g.name!,comune:g.comune!,title:`${string(g.name)} (${string(g.comune)})`,
      latitude:g.latitude!,longitude:g.longitude!,place:geoSource.get(id)?.place ?? '',
      originale:{ ...geoSource.get(id), sources:originalGeo.sources ?? {} }});
  }
  const articleMap = new Map<string,string>(), demoArticles = new Set<string>();
  const articlePhotos = new Map<string,Set<string>>();
  for (const p of walk('content/articoli').filter(p => p.endsWith('.md') && !p.endsWith('/_index.md'))) {
    const {meta:m,body} = frontMatter(read(p));
    const slug = p.slice('content/articoli/'.length).replace(/(?:\/index)?\.md$/,'');
    const id = slug; articleMap.set(`/articoli/${slug}`,id);
    const demo = m.demo === true || /^demo-|test[_-]/.test(basename(p)); if (demo) demoArticles.add(id);
    const matches = object(geo.lookup)[normalize(string(m.comune))];
    if (!Array.isArray(matches) || matches.length !== 1) throw new Error(`Località articolo non univoca: ${p}`);
    const dateText = string(m.photo_date), months = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
    const year = /\b(\d{4})\b/.exec(dateText)?.[1];
    const month = /^\d{4}-(\d{2})/.exec(dateText)?.[1];
    const monthIndex = months.findIndex(x => dateText.toLowerCase().includes(x));
    add('pf_articoli',{id,title:m.title ?? '',status:m.draft === true ? 'draft':'published',date:string(m.date).slice(0,10),
      localita_id:matches[0]!,description:m.description ?? '',hero_image:photo(string(m.hero_image)),thumbnail:photo(string(m.thumbnail)),
      hero_title:m.hero_title ?? '',hero_subtitle:m.hero_subtitle ?? '',photo_year:year ? Number(year):null,
      photo_month:month ? Number(month):monthIndex >= 0 ? monthIndex+1:null,lastmod:m.lastmod || null,
      publish_date:m.publishDate || null,expiry_date:m.expiryDate || null,body,source_path:p,legacy:m,demo});
    const associated = new Set<string>();
    for (const src of [string(m.hero_image),string(m.thumbnail),...Array.from(body.matchAll(/!\[[^\]]*\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g), match => match[1]!)]) {
      const image = photo(src); if (image) associated.add(image);
    }
    articlePhotos.set(id,associated);
    Array.from(associated).forEach((image,i) => junction('pf_articoli_fotografie_corpo',id,image,i+1));
    for (const [key,c] of [['authors','pf_autori'],['photographers','pf_fotografi'],['tags','pf_tag']] as const)
      if (Array.isArray(m[key])) (m[key] as Json[]).forEach((v,i) => { if (typeof v === 'string') junction(`pf_articoli_${key}`,id,catalog(c,v),i+1); });
  }
  const fractionMap = new Map(list(archive.frazioni).map(r => [string(r.id),string(r.comune_id)]));
  const demoPlaces = new Set<string>();
  for (const r of list(archive.articoli)) if (demoArticles.has(articleMap.get(string(r.page)) ?? '')) demoPlaces.add(string(r.luogo_id));
  for (const r of list(archive.luoghi)) {
    const territory = string(r.territorio_id), fraction = fractionMap.has(territory) ? territory : null;
    const demo = demoPlaces.has(string(r.id)) || /^test|ciabatta/.test(string(r.id)); if (demo) demoPlaces.add(string(r.id));
    add('pf_luoghi',{id:r.id!,title:r.title!,published:r.published!,description:r.description ?? '',
      comune_id:fraction ? fractionMap.get(fraction)!:territory,frazione_id:fraction,territorio_originale:territory,
      cover:photo(string(r.cover)),hero_image:photo(string(r.hero_image)),demo});
  }
  for (const r of list(archive.articoli)) {
    const target = articleMap.get(string(r.page)); if (!target) throw new Error('Articolo associato inesistente.');
    add('pf_luoghi_articoli',{id:r.id!,owner:r.luogo_id!,item:target,published:r.published!,sort:1});
  }
  const photoPlaces = new Map<string,Set<string>>();
  function associate(image: string, place: string): void {
    const set = photoPlaces.get(image) ?? new Set<string>(); set.add(place); photoPlaces.set(image,set);
  }
  for (const r of list(archive.articoli)) for (const image of articlePhotos.get(articleMap.get(string(r.page)) ?? '') ?? []) associate(image,string(r.luogo_id));
  for (const [key,c] of [['gallerie','pf_gallerie'],['video','pf_video'],['fonti','pf_fonti']] as const) for (const r of list(archive[key])) {
    const out: Row = {...r,demo:demoPlaces.has(string(r.luogo_id))}; delete out.images;
    add(c,out);
    if (key === 'gallerie') list(r.images).forEach((image,i) => {
      const id = photo(string(image.src)); if (!id) throw new Error('Fotografia senza file.');
      associate(id,string(r.luogo_id));
      junction('pf_gallerie_fotografie',string(r.id),id,i+1,{alt:image.alt ?? '',caption:image.caption ?? '',credits:image.credits ?? '',author:image.author ?? '',thumbnail:photo(string(image.thumbnail))});
    });
  }
  const placeRows = new Map((rows.pf_luoghi ?? []).map(r => [string(r.id),r]));
  for (const [image,places] of photoPlaces) {
    const comuni = new Set<string>(), frazioni = new Set<string>();
    Array.from(places).forEach((place,i) => {
      junction('pf_fotografie_luoghi',image,place,i+1);
      const r=placeRows.get(place)!; comuni.add(string(r.comune_id)); if (r.frazione_id) frazioni.add(string(r.frazione_id));
    });
    Array.from(comuni).forEach((comune,i) => junction('pf_fotografie_comuni',image,comune,i+1));
    Array.from(frazioni).forEach((frazione,i) => junction('pf_fotografie_frazioni',image,frazione,i+1));
  }
  for (const [src,caption] of Object.entries(json('assets/images/hero/captions.json'))) {
    const id = photo(src); if (id) add('pf_hero',{id:stable(src),title:basename(src),fotografia:id,caption,published:true});
  }
  for (const name of ['privacy','disclaimer','crediti']) {
    const {meta,body} = frontMatter(read(`content/${name}.md`)); add('pf_pagine',{id:name,title:meta.title!,layout:meta.layout!,body});
  }
  const home = object(JSON.parse(branchFile('data/home.json'))), about = object(home.about), contacts = object(home.contacts);
  add('pf_home',{id:'home',title:'Home',about_title:about.title!,contacts_title:contacts.title!,
    about_paragraphs:(about.paragraphs as Json[]).map(text => ({text})),contacts_paragraphs:(contacts.paragraphs as Json[]).map(text => ({text}))});
  const config = object(JSON.parse(JSON.stringify(parse(read('hugo.toml')))));
  add('pf_impostazioni',{id:'globali',title:config.title!,description:object(config.params).description!,email:contacts.email!,
    facebook:contacts.facebook!,instagram:contacts.instagram!,youtube:contacts.youtube!,
    wikipedia_triangle:object(object(config.params).features).wikipediaTriangle ?? false});
  // Le fotografie condivise con contenuti reali non vanno marcate eliminabili automaticamente.
  warnings.push('Demo: marcati articoli e materiali di prova; fotografie condivise da valutare manualmente prima di eliminare.');
  warnings.push('Markdown e metadati originali preservati: i percorsi Hugo saranno risolti nella futura integrazione frontend.');
  for (const c of slugCollections) for (const row of rows[c] ?? []) row.slug = row.id!;
  return remapPlan({rows,assets,warnings},buildModel(articleTemplate()));
}

export function relativeAsset(asset: Asset): string { return relative(root,asset.path); }
