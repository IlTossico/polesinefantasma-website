import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { stripWebpMetadata, editorialImage } from './images.mjs';
import { assertSafeMarkdown, catalogSchema } from './contracts.mjs';
import { project, isAvailable, redirectHistory, writeSnapshot } from './export.mjs';
import { definitions } from './model.mjs';

const id='11111111-1111-4111-8111-111111111111';
const town='22222222-2222-4222-8222-222222222222';
function fixture(){
  const source=Object.fromEntries(Object.keys(definitions).map(k=>[k,[]]));
  source.pf_articoli=[{id,title:'Titolo',slug:'titolo',date:'2026-01-01',status:'published',body:'# Testo',comune_id:town}];
  source.pf_comuni=[{id:town,title:'Comune',slug:'comune',published:true,posizione:{type:'Point',coordinates:[11.8,45.1]}}];
  source.pf_home={};source.pf_impostazioni={title:'Polesine Fantasma'};
  return source;
}
function chunks(bytes){const result={};for(let at=12;at<bytes.length;){const n=bytes.readUInt32LE(at+4);result[bytes.toString('ascii',at,at+4)]=bytes.subarray(at+8,at+8+n);at+=8+n+(n%2);}return result;}

test('WebP: rimuove EXIF/XMP senza modificare i blocchi compressi o alpha',async()=>{
  const original=await sharp({create:{width:24,height:16,channels:4,background:{r:70,g:90,b:100,alpha:.4}}}).webp().withExif({IFD0:{Artist:'private'}}).withXmp('<x:xmpmeta>private</x:xmpmeta>').toBuffer();
  const clean=stripWebpMetadata(original),before=chunks(original),after=chunks(clean);
  assert.ok(before.EXIF);assert.ok(before['XMP ']);assert.equal(after.EXIF,undefined);assert.equal(after['XMP '],undefined);
  for(const name of ['VP8 ','VP8L','ALPH'])if(before[name])assert.deepEqual(after[name],before[name]);
  assert.deepEqual(await sharp(clean).raw().toBuffer(),await sharp(original).raw().toBuffer());
  const result=await editorialImage(original,'image/webp');assert.deepEqual(result.bytes,clean);
});
test('WebP: rifiuta contenitori troncati',()=>{
  assert.throws(()=>stripWebpMetadata(Buffer.from('RIFF0000WEBPbroken')));
});
test('Programmazione: data italiana, pubblicazione e scadenza',()=>{
  const a={status:'published',date:'2026-07-01',publish_date:'2026-07-01T10:00:00Z',expiry_date:'2026-07-02T10:00:00Z'};
  assert.equal(isAvailable(a,new Date('2026-07-01T09:59:59Z')),false);
  assert.equal(isAvailable(a,new Date('2026-07-01T10:00:00Z')),true);
  assert.equal(isAvailable(a,new Date('2026-07-02T10:00:00Z')),false);
  assert.equal(isAvailable({...a,status:'draft'},new Date('2026-07-01T12:00:00Z')),false);
});
test('Proiezione deterministica e senza campi riservati',async()=>{
  const source=fixture();source.pf_articoli[0].posizione_privata={coordinates:[1,2]};source.pf_articoli[0].legacy={secret:'private'};
  const api={request(){throw new Error('Nessuna immagine prevista');}};
  const a=await project(source,api,{now:new Date('2026-12-12T12:00:00Z')});const b=await project(source,api,{now:new Date('2026-12-13T12:00:00Z')});
  assert.deepEqual([...a.files],[...b.files]);assert.equal(JSON.stringify(a.catalog).includes('posizione_privata'),false);
  assert.throws(()=>catalogSchema.parse({...a.catalog,legacy:{secret:'private'}}));
});
test('Fallisce senza un riferimento fotografico necessario',async()=>{
  const source=fixture();source.pf_articoli[0].hero_image='33333333-3333-4333-8333-333333333333';
  await assert.rejects(project(source,{}),/Fotografia referenziata assente/);
});
test('Ritiri eliminano l’articolo dalla proiezione',async()=>{
  const source=fixture();source.pf_articoli[0].status='archived';const result=await project(source,{});
  assert.equal(result.articles.length,0);assert.equal([...result.files.keys()].some(p=>p.startsWith('content/articoli/')),false);
});
test('Storico URL appiattito e riuso ambiguo bloccato',()=>{
  const history=redirectHistory({a:'/vecchio/'},{a:'/nuovo/'},{'/antico/':'a'});
  assert.deepEqual(history,{'/antico/':'a','/vecchio/':'a'});
  assert.throws(()=>redirectHistory({}, {b:'/vecchio/'},history),/slug storico/);
});
test('Markdown: rifiuta codice attivo e shortcode sconosciuti',()=>{
  assert.throws(()=>assertSafeMarkdown('<script>alert(1)</script>'));
  assert.throws(()=>assertSafeMarkdown('[link](javascript:alert)'));
  assert.throws(()=>assertSafeMarkdown('{{< altro >}}'));
  assert.doesNotThrow(()=>assertSafeMarkdown('{{< crediti-stemmi >}}'));
});
test('Snapshot: sostituisce solo directory generate e rimuove asset ritirati',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'pf-snapshot-test-'));
  try{
    await mkdir(path.join(root,'media'));await writeFile(path.join(root,'media','old.webp'),'old');await writeFile(path.join(root,'code.txt'),'keep');
    await writeSnapshot(root,new Map([['content/manifest.json',Buffer.from('{}')],['media/new.webp',Buffer.from('new')]]));
    assert.equal(await readFile(path.join(root,'code.txt'),'utf8'),'keep');assert.equal(await readFile(path.join(root,'media/new.webp'),'utf8'),'new');
    await assert.rejects(readFile(path.join(root,'media/old.webp')));
  }finally{await rm(root,{recursive:true,force:true});}
});
