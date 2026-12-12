import { mkdir, readFile, readdir, writeFile, rm, rename, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { stringify } from 'yaml';
import { definitions } from './model.mjs';
import { articleSchema, catalogSchema, assertSafeMarkdown, safePublicUrl } from './contracts.mjs';
import { editorialImage, digest } from './images.mjs';
import { readableName, semanticNames } from './names.mjs';

const str = x => x == null ? '' : String(x);
const sort = rows => [...rows].sort((a,b)=>a.id.localeCompare(b.id));
const canonical = value => JSON.stringify(value, null, 2) + '\n';
const ref = value => value == null ? null : typeof value === 'object' ? value.id : value;
export const localDay = date => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function isAvailable(article, now) {
  return article.status === 'published' && article.date && article.date <= localDay(now)
    && (!article.publish_date || Date.parse(article.publish_date) <= +now)
    && (!article.expiry_date || Date.parse(article.expiry_date) > +now);
}
export async function readSource(api) {
  const entries = await Promise.all(Object.entries(definitions).map(async ([name,d]) => [name, d.singleton
    ? await api.request(`/items/${name}?fields=${d.fields}`) : sort(await api.all(name,d.fields.split(','),d.filter))]));
  return Object.fromEntries(entries);
}
export function nextDeadline(source, now) {
  const dates = source.pf_articoli.flatMap(a=>[a.publish_date,a.expiry_date,a.date?`${a.date}T00:00:00+01:00`:null]).filter(Boolean).map(Date.parse).filter(x=>x>+now);
  return dates.length ? Math.min(...dates) : null;
}

export async function project(source, api, { now = new Date(), oldRoutes = {}, history = {}, cachedMedia = new Map(), cachedManifest = {}, thumbnailFetch = fetch } = {}) {
  const files = new Map(), assets = new Map(), photoAssets = new Map(), fileAssets = new Map();
  const originals=new Map(),identities=new Map(),claims=new Map();
  function claim(asset,category,owner,ownerSlug,title){
    if(!asset)return;
    const list=claims.get(asset)??[];
    list.push({category,owner,slug:ownerSlug,name:readableName(originals.get(asset)||title,title)});claims.set(asset,list);
  }
  const ordered = (collection, owner) => source[collection].filter(r=>r.owner===owner).sort((a,b)=>(a.sort??0)-(b.sort??0)||a.id.localeCompare(b.id));
  const rel = (collection, owner) => ordered(collection,owner).map(r=>ref(r.item));
  const available = source.pf_articoli.filter(a=>isAvailable(a,now));
  const articleIds = new Set(available.map(a=>a.id));
  const towns = source.pf_comuni;
  const activeTowns = new Set(towns.filter(t=>t.published).map(t=>t.id));
  const places = source.pf_luoghi.filter(p=>p.published&&activeTowns.has(p.comune_id));
  const placeIds = new Set(places.map(p=>p.id));
  const galleries = source.pf_gallerie.filter(g=>g.published&&placeIds.has(g.luogo_id)&&ordered('pf_gallerie_fotografie',g.id).length);
  const linkedArticles = source.pf_luoghi_articoli.filter(r=>r.published&&placeIds.has(r.owner)&&articleIds.has(r.item));
  const sourceRows = ['pf_video','pf_fonti'].flatMap(c=>source[c].filter(s=>s.published&&placeIds.has(s.luogo_id)&&s.url).map(s=>({...s,kind:c.slice(3)})));
  const photoIds = new Set([
    ...available.flatMap(a=>[a.hero_image,a.thumbnail,...rel('pf_articoli_fotografie_corpo',a.id)]),
    ...source.pf_hero.filter(h=>h.published).map(h=>h.fotografia),
    ...towns.filter(t=>t.published).map(t=>t.hero_image), ...places.flatMap(p=>[p.cover,p.hero_image]),
    ...galleries.flatMap(g=>ordered('pf_gallerie_fotografie',g.id).flatMap(r=>[r.item,r.thumbnail])),
  ].filter(Boolean));
  for(const a of available) for(const match of str(a.body).matchAll(/!\[[^\]]*\]\(\/?assets\/([\da-f-]{36})(?:\?[^\s)]*)?(?:\s+"[^"]*")?\)/gi)) {
    const photo=source.pf_fotografie.find(p=>p.file===match[1]);
    if(!photo)throw new Error('Immagine Markdown non associata al catalogo autorizzato.');
    photoIds.add(photo.id);
  }
  const sourceFile = new Map(source.directus_files.map(f=>[f.id,f]));
  const fingerprints = {};
  async function loadFile(id) {
    if(fileAssets.has(id))return fileAssets.get(id);
    const meta=sourceFile.get(id); if(!meta)throw new Error('File referenziato non autorizzato o assente.');
    const stamp=digest(JSON.stringify([id,meta.modified_on,meta.filesize,meta.type,'editorial-v2']));
    const previous=cachedManifest[stamp];
    let output;
    if(previous&&cachedMedia.has(previous.name))output={asset:{...previous,name:previous.sha256+(previous.type==='image/svg+xml'?'.svg':'.webp')},bytes:cachedMedia.get(previous.name)};
    else output=await editorialImage(await api.request(`/assets/${id}`,{binary:true}),meta.type);
    fingerprints[stamp]=output.asset;
    if(!identities.has(output.asset.name)||id<identities.get(output.asset.name)){identities.set(output.asset.name,id);originals.set(output.asset.name,meta.filename_download);}
    assets.set(output.asset.name,output.asset);files.set('media/'+output.asset.name,output.bytes);fileAssets.set(id,output.asset.name);
    return output.asset.name;
  }
  const photos=[];
  for(const id of [...photoIds].sort()) {
    const p=source.pf_fotografie.find(p=>p.id===id);if(!p)throw new Error('Fotografia referenziata assente.');
    const asset=await loadFile(p.file);photoAssets.set(id,asset);
    photos.push({id,title:str(p.title),asset,alt:str(p.alt),caption:str(p.caption),credits:str(p.credits),date:p.photo_date??null,
      municipalityIds:[...new Set([p.comune_id,...rel('pf_fotografie_comuni',id)].filter(x=>towns.some(t=>t.id===x)))],
      placeIds:[...new Set([p.luogo_id,...rel('pf_fotografie_luoghi',id)].filter(x=>placeIds.has(x)))],
      photographers:rel('pf_fotografie_fotografi',id),tags:rel('pf_fotografie_tags',id)});
  }
  const articles=[];
  for(const a of available) {
    const meta=articleSchema.parse({id:a.id,title:a.title,slug:a.slug,date:a.date,description:str(a.description),municipalityId:a.comune_id,locality:str(a.frazione_localita),
      hero:a.hero_image??null,thumbnail:a.thumbnail??null,heroTitle:str(a.hero_title),heroSubtitle:str(a.hero_subtitle),
      authors:rel('pf_articoli_authors',a.id),photographers:rel('pf_articoli_photographers',a.id),tags:rel('pf_articoli_tags',a.id),photographs:rel('pf_articoli_fotografie_corpo',a.id),
      photoYear:a.photo_year??null,photoMonth:a.photo_month??null,updated:a.lastmod??null,publishAt:a.publish_date??null,expiresAt:a.expiry_date??null});
    let body=str(a.body);assertSafeMarkdown(body);
    body=body.replace(/(!\[[^\]]*\]\()\/?assets\/([\da-f-]{36})(?:\?[^\s)]*)?/gi,(_m,prefix,id)=>{
      const photo=source.pf_fotografie.find(p=>p.file===id);const file=photo&&photoAssets.get(photo.id);if(!file)throw new Error('Immagine Markdown non esportata.');return prefix+'../../media/'+file;
    });
    if(/!\[[^\]]*\]\((?!\.\.\/\.\.\/media\/)/.test(body))throw new Error('Normalizzare le immagini Markdown nel catalogo Directus.');
    articles.push({...meta,body});files.set(`content/articoli/${a.slug}.md`,Buffer.from(`---\n${stringify(meta)}---\n\n${body}\n`));
  }
  const municipalities=[];
  for(const t of towns) {
    const c=t.posizione?.coordinates;if(!Array.isArray(c)||c.length!==2)throw new Error('Centro comunale pubblico assente.');
    for(const key of ['stemma_url_provenienza','stemma_url_originale','stemma_url_licenza'])if(t[key])safePublicUrl(t[key]);
    municipalities.push({id:t.id,title:t.title,slug:t.slug,published:!!t.published,subtitle:str(t.subtitle),center:c,crest:t.published&&t.stemma?await loadFile(t.stemma):null,
      hero:t.published?t.hero_image??null:null,credits:Object.fromEntries(['autore','provenienza','url_provenienza','url_originale','licenza','url_licenza','modifiche','note'].map(k=>[k,str(t['stemma_'+k])]))});
  }
  const sources=[];
  for(const s of sourceRows) {
    const url=safePublicUrl(s.url);let thumbnail=null;
    const videoId=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?:[?&#/]|$)/)?.[1];
    if(s.kind==='video'&&videoId) {
      const cacheKey='youtube-'+videoId;const previous=cachedManifest[cacheKey];
      let output;if(previous&&cachedMedia.has(previous.name))output={asset:{...previous,name:previous.sha256+'.webp'},bytes:cachedMedia.get(previous.name)};
      else {const r=await thumbnailFetch(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('Miniatura video non disponibile.');output=await editorialImage(Buffer.from(await r.arrayBuffer()),'image/jpeg');}
      thumbnail=output.asset.name;assets.set(thumbnail,output.asset);files.set('media/'+thumbnail,output.bytes);fingerprints[cacheKey]=output.asset;
      identities.set(thumbnail,s.id);originals.set(thumbnail,readableName(s.title||'video')+'-miniatura');
    }
    sources.push({id:s.id,kind:s.kind,title:str(s.title),placeId:s.luogo_id,description:str(s.description),url,thumbnail});
  }
  const home=source.pf_home,settings=source.pf_impostazioni;
  const named=(collection,ids)=>source[collection].filter(p=>ids.has(p.id)).map(p=>({id:p.id,name:str(p.label||p.title)}));
  const authorIds=new Set(articles.flatMap(a=>a.authors)),photographerIds=new Set([...articles.flatMap(a=>a.photographers),...photos.flatMap(p=>p.photographers)]),tagIds=new Set([...articles.flatMap(a=>a.tags),...photos.flatMap(p=>p.tags)]);
  for(const [collection,ids] of [['pf_autori',authorIds],['pf_fotografi',photographerIds],['pf_tag',tagIds]])
    for(const id of ids)if(!source[collection].some(row=>row.id===id))throw new Error('Riferimento editoriale non risolto.');
  // Select exactly one semantic owner for every physical image, including shared binaries.
  for(const a of articles){
    for(const id of [a.hero,a.thumbnail,...a.photographs])claim(photoAssets.get(id),'articoli',a.id,a.slug,a.title);
    for(const match of a.body.matchAll(/\.\.\/\.\.\/media\/([a-f0-9]{64}\.(?:webp|svg))/g))claim(match[1],'articoli',a.id,a.slug,a.title);
  }
  for(const g of galleries)for(const r of ordered('pf_gallerie_fotografie',g.id))for(const id of [r.item,r.thumbnail])claim(photoAssets.get(id),'gallerie',g.id,g.slug,g.title);
  for(const t of municipalities){claim(t.crest,'comuni',t.id,null,t.title);claim(photoAssets.get(t.hero),'comuni',t.id,t.slug,t.title);}
  for(const h of source.pf_hero.filter(h=>h.published))claim(photoAssets.get(h.fotografia),'hero',h.id,null,h.title||'hero');
  for(const p of places)for(const id of [p.cover,p.hero_image])claim(photoAssets.get(id),'luoghi',p.id,p.slug,p.title);
  for(const s of sources)claim(s.thumbnail,'video',s.id,null,s.title);
  const semantic=semanticNames(assets,claims,identities);
  for(const [oldName,newName]of semantic.paths){const bytes=files.get('media/'+oldName);files.delete('media/'+oldName);files.set('media/'+newName,bytes);}
  for(const a of articles){for(const [oldName,newName]of semantic.paths)a.body=a.body.replaceAll('../../media/'+oldName,'../../media/'+newName);const{body,...meta}=a;files.set(`content/articoli/${a.slug}.md`,Buffer.from(`---\n${stringify(meta)}---\n\n${body}\n`));}
  for(const p of photos)p.asset=semantic.paths.get(p.asset);
  for(const t of municipalities)if(t.crest)t.crest=semantic.paths.get(t.crest);
  for(const s of sources)if(s.thumbnail)s.thumbnail=semantic.paths.get(s.thumbnail);
  for(const asset of [...assets.values(),...Object.values(fingerprints)])asset.name=semantic.paths.get(asset.name)??asset.name;
  const catalog=catalogSchema.parse({format:1,municipalities,places:places.map(p=>({id:p.id,title:p.title,slug:p.slug,municipalityId:p.comune_id,description:str(p.description),cover:p.cover??null,hero:p.hero_image??null})),
    galleries:galleries.map(g=>({id:g.id,title:g.title,slug:g.slug,placeId:g.luogo_id,description:str(g.description),credits:str(g.credits),images:ordered('pf_gallerie_fotografie',g.id).map(r=>({photoId:r.item,alt:str(r.alt),caption:str(r.caption),credits:str(r.credits),author:str(r.author),thumbnail:r.thumbnail??null}))})),sources,photos,
    authors:named('pf_autori',authorIds),photographers:named('pf_fotografi',photographerIds),tags:named('pf_tag',tagIds),heroes:source.pf_hero.filter(h=>h.published).map(h=>({id:h.id,photoId:h.fotografia,caption:str(h.caption)})),assets:[...assets.values()].sort((a,b)=>a.name.localeCompare(b.name)),
    home:{title:str(home.title),aboutTitle:str(home.about_title),contactsTitle:str(home.contacts_title),aboutParagraphs:(home.about_paragraphs??[]).map(p=>str(p.text)),contactsParagraphs:(home.contacts_paragraphs??[]).map(p=>str(p.text))},
    settings:{title:settings.title,description:str(settings.description),email:str(settings.email),facebook:str(settings.facebook),instagram:str(settings.instagram),youtube:str(settings.youtube)}});
  for(const k of ['facebook','instagram','youtube'])if(catalog.settings[k])catalog.settings[k]=safePublicUrl(catalog.settings[k]);
  files.set('content/cataloghi/catalog.json',Buffer.from(canonical(catalog)));
  files.set('content/cataloghi/associazioni.json',Buffer.from(canonical(linkedArticles.map(r=>({id:r.id,placeId:r.owner,articleId:r.item})))));
  for(const p of source.pf_pagine) {
    assertSafeMarkdown(str(p.body));files.set(`content/pagine/${p.slug}.md`,Buffer.from(`---\n${stringify({id:p.id,title:p.title,slug:p.slug})}---\n\n${str(p.body)}\n`));
  }
  const routes=buildRoutes(catalog,articles,linkedArticles);const redirects=redirectHistory(oldRoutes,routes,history);
  files.set('content/redirect-history.json',Buffer.from(canonical(redirects)));
  const manifest={format:2,routes,images:semantic.owners,media:fingerprints,files:Object.fromEntries([...files].sort(([a],[b])=>a.localeCompare(b)).map(([p,b])=>[p,digest(b)]))};
  files.set('content/manifest.json',Buffer.from(canonical(manifest)));
  return {files,manifest,catalog,articles,nextDeadline:nextDeadline(source,now)};
}

export function buildRoutes(catalog,articles,links) {
  const routes={},used=new Set(['/','/articoli/','/esplora/','/privacy/','/disclaimer/','/crediti/','/404.html','/articoli/index.xml']);
  const add=(id,url)=>{if(used.has(url))throw new Error('Collisione tra URL pubblici.');used.add(url);routes[id]=url;};
  for(const a of articles)add(a.id,`/articoli/${a.slug}/`);
  const validPlaces=catalog.places.filter(p=>links.some(l=>l.owner===p.id)||catalog.galleries.some(g=>g.placeId===p.id)||catalog.sources.some(s=>s.placeId===p.id));
  for(const t of catalog.municipalities.filter(t=>t.published&&validPlaces.some(p=>p.municipalityId===t.id))) {
    add(t.id,`/esplora/${t.slug}/`);
    for(const p of validPlaces.filter(p=>p.municipalityId===t.id)) {
      add(p.id,`/esplora/${t.slug}/${p.slug}/`);
      for(const g of catalog.galleries.filter(g=>g.placeId===p.id))add(g.id,`/esplora/${t.slug}/${p.slug}/${g.slug}/`);
    }
  }
  return routes;
}
export function redirectHistory(oldRoutes,routes,history) {
  const result={...history};
  for(const [id,url]of Object.entries(oldRoutes))if(routes[id]&&routes[id]!==url)result[url]=id;
  for(const [url,id]of Object.entries(result)) {
    const occupant=Object.entries(routes).find(([,current])=>current===url);
    if(occupant&&occupant[0]!==id)throw new Error('Uno slug storico appartiene a un altro contenuto.');
  }
  return Object.fromEntries(Object.entries(result).sort(([a],[b])=>a.localeCompare(b)));
}
export async function loadPrevious(root) {
  const json=async p=>{try{return JSON.parse(await readFile(path.join(root,p),'utf8'));}catch(e){if(e.code==='ENOENT')return {};throw e;}};
  const manifest=await json('content/manifest.json'),history=await json('content/redirect-history.json');const media=new Map();
  for(const asset of Object.values(manifest.media??{}))if(!media.has(asset.name)){try{const bytes=await readFile(path.join(root,'media',asset.name));if(digest(bytes)===asset.sha256)media.set(asset.name,bytes);}catch(e){if(e.code!=='ENOENT')throw e;}}
  return {oldRoutes:manifest.routes??{},history,cachedMedia:media,cachedManifest:manifest.media??{}};
}
export async function exportSite(api,root,{now=new Date(),write=true}={}) {
  const previous=await loadPrevious(root);const source=await readSource(api);const result=await project(source,api,{...previous,now});
  if(digest(JSON.stringify(source))!==digest(JSON.stringify(await readSource(api))))throw new Error('CMS modificato durante esportazione: riprovare.');
  if(write)await writeSnapshot(root,result.files);
  return result;
}
export async function writeSnapshot(root,files) {
  const staging=await mkdtemp(path.join(tmpdir(),'pf-export-'));
  try {
    for(const [name,bytes]of files){const target=path.join(staging,name);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);}
    // Only the two generated directories are replaced. Code and configuration are never removed.
    await mkdir(root,{recursive:true});
    const rollback=await mkdtemp(path.join(root,'.snapshot-'));
    const moved=[],installed=[];
    try {for(const name of ['content','media']) {
      try{await rename(path.join(root,name),path.join(rollback,name));moved.push(name);}catch(e){if(e.code!=='ENOENT')throw e;}
      // Copy across volumes, then atomically rename within the project volume.
      const {cp}=await import('node:fs/promises');await cp(path.join(staging,name),path.join(rollback,name+'.new'),{recursive:true});
      await rename(path.join(rollback,name+'.new'),path.join(root,name));installed.push(name);
    }}catch(error){for(const name of installed)await rm(path.join(root,name),{recursive:true,force:true});for(const name of moved)await rename(path.join(rollback,name),path.join(root,name));throw error;}
    finally{await rm(rollback,{recursive:true,force:true});}
  }finally{await rm(staging,{recursive:true,force:true});}
}
