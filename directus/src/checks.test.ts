import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { buildFlows, photoFolder, slugCollections, script } from './flows.ts';
import { createSlug, updateSlug, photoRecords, fileKeys, verifyPhotoRace, mapRecords } from './flow-scripts.ts';
import { buildModel } from './model.ts';
import { buildPlan, articleTemplate, branchFile, read, frontMatter } from './source.ts';
import { orderedItems, configureFlows, configure, importItems } from './operations.ts';
import type { Api } from './api.ts';
import type { Json, Row } from './types.ts';
import { sanitize, remoteFailure, differences } from './diagnostics.ts';
import { connect } from './api.ts';
import { uuidV5, importId, isUuid } from './identifiers.ts';
import { prepareReset } from './reset-plan.ts';

const template=articleTemplate(), model=buildModel(template), plan=buildPlan();

test('ripristino offline: solo oggetti riconosciuti, vuoti e senza dipendenze', () => {
  const c=structuredClone(model.collections.find(c => c.collection === 'pf_articoli')!);
  const id=structuredClone(model.fields.find(f => f.collection === c.collection && f.field === 'id')!);
  id.type='string'; id.schema={data_type:'character varying',is_primary_key:true,is_nullable:false};
  const inventory={collections:[c],fields:[id],relations:[],rowCounts:{pf_articoli:0},evidence:{fullInstance:true,
    sqlDependenciesChecked:true,appDependenciesChecked:true,reviewedBy:'Operatore di prova',checkedAt:new Date().toISOString(),externalDependencies:[]}};
  assert.deepEqual(prepareReset(inventory,model).deleteOrder,['pf_articoli']);
  assert.throws(() => prepareReset({...inventory,rowCounts:{pf_articoli:1}},model),/non vuota/);
  assert.throws(() => prepareReset({...inventory,fields:[id,{...id,field:'contenuto'}]},model),/solo ID/);
  assert.throws(() => prepareReset({...inventory,relations:[{collection:'altro',related_collection:'pf_articoli'}]},model),/Relazioni/);
  assert.throws(() => prepareReset({...inventory,evidence:{...inventory.evidence,externalDependencies:['vista esterna']}},model),/Dipendenze/);
  assert.throws(() => prepareReset({...inventory,evidence:{...inventory.evidence,sqlDependenciesChecked:false}},model),/verifica esplicita/);
  assert.throws(() => prepareReset({...inventory,rowCounts:{}},model),/conteggio mancante/);
});

test('UUID nativi: contratto SQL, UUIDv5 ripetibili e identificativi sorgente preservati', () => {
  assert.equal(uuidV5('www.widgets.com','6ba7b810-9dad-11d1-80b4-00c04fd430c8'),'21f7f8de-8051-5b89-8680-0195ef798b6a');
  for (const [collection,rows] of Object.entries(plan.rows)) for (const row of rows) {
    assert.ok(isUuid(row.id)); assert.equal(row.id,importId(collection,String(row.source_id)));
    assert.ok(typeof row.source_id === 'string');
  }
  for (const field of model.fields.filter(f => f.field === 'id')) {
    assert.equal(field.type,'uuid'); assert.equal(field.schema!.data_type,'uuid');
    const source=model.fields.find(f => f.collection === field.collection && f.field === 'source_id')!;
    assert.equal(source.type,'string'); assert.equal(source.schema!.is_unique,true);
  }
  for (const relation of model.relations) {
    const field=model.fields.find(f => f.collection === relation.collection && f.field === relation.field)!;
    assert.equal(field.type,'uuid'); assert.equal(field.schema!.data_type,'uuid');
  }
  assert.deepEqual(buildPlan(),plan); assert.equal(orderedItems(plan,model).length,729);
  assert.ok(plan.assets.every(asset => /^[0-9a-f-]{14}5/.test(asset.id)));
  assert.equal(new Set(Object.values(plan.rows).flat().map(r => r.id)).size,729);
});

test('importazione UUID ripetibile e conflitto source_id bloccato prima degli upload', async () => {
  const tables=new Map<string,Row[]>(); let creates=0, uploads=0;
  const singletonPaths=new Set(['/items/pf_home','/items/pf_impostazioni']);
  const logs=mock.method(console,'log',() => {});
  const api:Api={get:async path => {assert.ok(singletonPaths.has(path));return structuredClone(tables.get(path)?.[0] ?? {id:null,wikipedia_triangle:false});},
    all:async path => {assert.ok(!singletonPaths.has(path));return structuredClone(tables.get(path) ?? []);},
    post:async (path,body) => {
      assert.ok(!singletonPaths.has(path));const rows=tables.get(path) ?? [], row=structuredClone(body as Row);
      if (path === '/items/pf_geografia') for (const field of ['latitude','longitude']) row[field]=Math.fround(Number(row[field]));
      rows.push(row); tables.set(path,rows); creates++; return body;
    },
    patch:async (path,body) => {assert.ok(singletonPaths.has(path));assert.ok(!tables.has(path));tables.set(path,[structuredClone(body as Row)]);creates++;return body;},
    upload:async () => {uploads++;},removeDemoField:async () => {throw new Error('Rimozione inattesa');},snapshot:async () => null};
  try {
    await importItems(api,plan,model); assert.equal(creates,729);
    await importItems(api,plan,model); assert.equal(creates,729);
    const geo=tables.get('/items/pf_geografia')![0]!, originalLatitude=geo.latitude;
    const beforeCoordinateConflict=uploads;
    geo.latitude=Number(originalLatitude)+0.01;
    await assert.rejects(importItems(api,plan,model),/campo latitude/);
    assert.equal(uploads,beforeCoordinateConflict); assert.equal(creates,729);
    geo.latitude=originalLatitude!;
    const home=tables.get('/items/pf_home')![0]!, originalHomeId=home.id;
    const beforeSingletonConflict=uploads;
    home.id=uuidV5('Home estranea');
    await assert.rejects(importItems(api,plan,model),/Singleton esistente differente/);
    assert.equal(uploads,beforeSingletonConflict); assert.equal(creates,729);
    home.id=originalHomeId!;
    const row=tables.get('/items/pf_comuni')![0]!; row.id=uuidV5('UUID estraneo');
    const before=uploads;
    await assert.rejects(importItems(api,plan,model),/UUID diverso/); assert.equal(uploads,before);
  } finally {logs.mock.restore();}
});

test('default articolo: solo apostrofo tipografico, senza alterare Markdown o contenuti importati', () => {
  const original=frontMatter(branchFile('archetypes/articoli.md')).body.replace(/{{[^\n]+}}/g, 'Titolo articolo');
  assert.ok(original.includes("l'album"));
  assert.equal(template,original.replace("l'album", 'l’album'));
  assert.equal(model.fields.find(f => f.collection === 'pf_articoli' && f.field === 'body')!.schema!.default_value,template);
  assert.ok(template.includes('l’album'));
});

test('API UUID con storage testuale rimane incompatibile', async () => {
  const c=model.collections.find(c => c.collection === 'pf_articoli')!;
  const f=model.fields.find(f => f.collection === 'pf_articoli' && f.field === 'id')!;
  const logs=mock.method(console,'log',() => {}); let writes=0;
  const api:Api={get:async path => (path === '/collections' ? [c]:path === '/fields' ?
    [{...f,schema:{...f.schema,data_type:'character varying'}}]:[]) as unknown as Json,
    all:async () => [],post:async () => {writes++;return null;},patch:async () => {writes++;return null;},upload:async () => {},removeDemoField:async () => {throw new Error('Rimozione inattesa');},snapshot:async () => null};
  try {await assert.rejects(configure(api,{collections:[c],fields:[f],relations:[]}),/incompatibilità/); assert.equal(writes,0);}
  finally {logs.mock.restore();}
});

test('differenze puntuali: tipi, null, proprietà assenti, array e metadati aggiuntivi', () => {
  assert.deepEqual(differences({schema:{is_nullable:true}},{schema:{is_nullable:false}}),['schema.is_nullable: atteso=false; rilevato=true']);
  assert.deepEqual(differences({extra:'restituito dal server'},{meta:null}),[]);
  assert.equal(differences({sort:'0'},{sort:0}).length,1);
  assert.match(differences({},{special:['uuid']})[0]!,/proprietà assente/);
  assert.match(differences({special:['uuid','cast']},{special:['uuid']})[0]!,/special/);
  assert.deepEqual(differences({meta:{hidden:true,id:100}},{meta:{hidden:true}}),[]);
});

test('schema parziale: segnala tutti i conflitti di collezioni, campi e relazioni prima delle scritture', async () => {
  const c=model.collections.find(c => c.collection === 'pf_articoli')!;
  const f=model.fields.find(f => f.collection === 'pf_articoli' && f.field === 'id')!;
  const r=model.relations[0]!;
  const lines:string[]=[]; let writes=0;
  const log=mock.method(console,'log',(...args:unknown[]) => { lines.push(args.map(String).join(' ')); });
  const api:Api={get:async path => ({'/collections':[{...c,meta:{...c.meta,hidden:true}}],
    '/fields':[{...f,meta:{...f.meta,readonly:false},schema:{...f.schema,is_nullable:true}}],
    '/relations':[{...r,schema:{...r.schema,on_delete:'CASCADE'}}]}[path] as unknown as Json),
    all:async () => [],post:async () => {writes++;return null;},patch:async () => {writes++;return null;},
    upload:async () => {writes++;},removeDemoField:async () => {throw new Error('Rimozione inattesa');},snapshot:async () => null};
  try {
    await assert.rejects(configure(api,{collections:[c,...model.collections.filter(x => ['pf_articoli_fotografie_corpo','pf_luoghi_articoli'].includes(x.collection))],fields:[f],relations:[r]}),/3 incompatibilità/);
    assert.equal(writes,0);
    for (const property of ['meta.hidden','meta.readonly','schema.is_nullable','schema.on_delete']) assert.ok(lines.some(line => line.includes(property) && line.includes('atteso=') && line.includes('rilevato=')));
    assert.ok(lines.some(line => line.includes('pf_luoghi_articoli') && line.includes('da creare')));
  } finally { log.mock.restore(); }
});

test('diagnostica: stato HTTP e messaggi Directus senza segreti, header o query', () => {
  const previous=process.env.DIRECTUS_TOKEN;
  process.env.DIRECTUS_TOKEN='segreto-amministrativo-riservato';
  try {
    const error={response:{status:400,headers:{authorization:'Bearer mai-stampare-header'}},
      errors:[{message:'Campo non valido; password="frase segreta"; token=token-sconosciuto',extensions:{code:'INVALID_PAYLOAD',payload:{token:'mai-stampare-payload'}}}]};
    const result=remoteFailure(error,'POST /fields/pf_articoli — pf_articoli.slug').message;
    assert.match(result,/HTTP 400/); assert.match(result,/INVALID_PAYLOAD/); assert.match(result,/Campo non valido/);
    for (const secret of ['frase segreta','token-sconosciuto','mai-stampare-header','mai-stampare-payload']) assert.ok(!result.includes(secret));
    const text=sanitize('Bearer segreto-amministrativo-riservato https://utente:password@esempio.invalid/path?access_token=nascosto#segreto\nAuthorization: Basic headersegreto\nX-API-Key: altra-chiave');
    for (const secret of ['segreto-amministrativo-riservato','utente','password@','nascosto','headersegreto','altra-chiave','Authorization']) assert.ok(!text.includes(secret));
    assert.match(remoteFailure(new TypeError('fetch non riuscita'),'GET /fields').message,/nessuna risposta HTTP/);
    assert.match(remoteFailure({response:{status:403},errors:[{extensions:{code:'FORBIDDEN'}}]},'GET /collections').message,/FORBIDDEN/);
  } finally { if (previous === undefined) delete process.env.DIRECTUS_TOKEN; else process.env.DIRECTUS_TOKEN=previous; }
});

test('diagnostica SDK: richiesta simulata, metodo/endpoint, avanzamento ed errore sanitizzato', async () => {
  const previousToken=process.env.DIRECTUS_TOKEN, previousUrl=process.env.DIRECTUS_URL;
  process.env.DIRECTUS_TOKEN='token-di-prova-non-stampare'; process.env.DIRECTUS_URL='http://directus.invalid';
  const lines:string[]=[];
  const logs=mock.method(console,'log',(...args:unknown[]) => { lines.push(args.map(String).join(' ')); });
  const fetch=mock.method(globalThis,'fetch',async () => new Response(JSON.stringify({errors:[{
    message:'La colonna slug non è valida: token-di-prova-non-stampare',extensions:{code:'INVALID_PAYLOAD'}}]}),{status:400,headers:{'Content-Type':'application/json'}}));
  try {
    await assert.rejects(connect(globalThis.fetch).post('/fields/pf_articoli',{collection:'pf_articoli',field:'slug'}),error => {
      assert.ok(error instanceof Error); assert.match(error.message,/POST \/fields\/pf_articoli/);
      assert.match(error.message,/pf_articoli \/ slug/); assert.match(error.message,/HTTP 400/);
      assert.match(error.message,/INVALID_PAYLOAD/); assert.ok(!error.message.includes(process.env.DIRECTUS_TOKEN!));
      return true;
    });
    assert.equal(fetch.mock.callCount(),1); assert.ok(lines.some(line => line.includes('in corso')));
    assert.ok(lines.every(line => !line.includes(process.env.DIRECTUS_TOKEN!)));
  } finally {
    fetch.mock.restore(); logs.mock.restore();
    if (previousToken === undefined) delete process.env.DIRECTUS_TOKEN; else process.env.DIRECTUS_TOKEN=previousToken;
    if (previousUrl === undefined) delete process.env.DIRECTUS_URL; else process.env.DIRECTUS_URL=previousUrl;
  }
});
function execute(fn: (data: Row) => Json, data: Row): Json {
  const module: {exports: ((input: Row) => Json) | null} = {exports:null};
  runInNewContext(script(fn),{module},{timeout:1000});
  return JSON.parse(JSON.stringify(module.exports!(data))) as Json;
}

test('ID tecnici automatici; slug separati e identificativi importati intatti', () => {
  for (const field of model.fields.filter(f => f.field === 'id')) {
    assert.deepEqual(field.meta.special,['uuid']); assert.equal(field.meta.hidden,true);
  }
  assert.ok(model.fields.every(field => Number.isInteger(field.meta.sort)));
  for (const collection of slugCollections) {
    const slug=model.fields.find(f => f.collection === collection && f.field === 'slug')!;
    assert.equal(slug.schema!.is_unique,true);
    for (const row of plan.rows[collection] ?? []) assert.equal(row.slug,row.source_id);
  }
  const article=plan.rows.pf_articoli!.find(row => row.source_id === 'test_pages_cms')!;
  assert.equal(article.slug,'test_pages_cms');
  assert.equal(article.body,frontMatter(read('content/articoli/test_pages_cms.md')).body);
  assert.equal(orderedItems(plan,model).length,Object.values(plan.rows).flat().length);
});

test('slug: accenti, personalizzazione, collisioni e fallback', () => {
  const input:Row={$trigger:{payload:{title:'La città sul Po!'}},occupied:[]};
  assert.equal((execute(createSlug,input) as Row).slug,'la-citta-sul-po');
  input.occupied=[{id:'uno',slug:'la-citta-sul-po'},{id:'due',slug:'la-citta-sul-po-2'}];
  assert.equal((execute(createSlug,input) as Row).slug,'la-citta-sul-po-3');
  assert.equal((execute(createSlug,{$trigger:{payload:{title:'Altro',slug:'nome_storico'}},occupied:[]}) as Row).slug,'nome_storico');
  assert.throws(() => execute(createSlug,{$trigger:{payload:{title:'Altro',slug:'occupato'}},occupied:[{id:'altro',slug:'occupato'}]}),/già utilizzato/);
  assert.equal((execute(createSlug,{$trigger:{payload:{title:'???'}},occupied:[]}) as Row).slug,'contenuto');
  assert.equal((execute(createSlug,{$trigger:{payload:{title:'Adria'}},occupied:[],occupied_other:[{id:'altro',slug:'adria'}]}) as Row).slug,'adria-2');
});

test('installazione Flow ripetibile, ripresa e conflitti senza accessi remoti', async () => {
  const tables:Record<string,Row[]>={'/flows':[],'/operations':[],'/folders':[]};
  let writes=0;
  const api:Api={
    get:async () => [],all:async path => structuredClone(tables[path] ?? []),
    post:async (path,body) => { writes++; const row=structuredClone(body as Row); tables[path]!.push(row); return row; },
    patch:async (path,body) => {
      writes++; const row=tables['/flows']!.find(row => path.endsWith(String(row.id)))!;
      assert.equal(row.status,'inactive'); Object.assign(row,body); return row;
    },upload:async () => { throw new Error('Upload inatteso nel controllo locale.'); },removeDemoField:async () => {throw new Error('Rimozione inattesa');},snapshot:async () => null,
  };
  const flows=buildFlows();
  // Simula un’interruzione dopo creazione del Flow inattivo e di un’operazione terminale.
  tables['/flows']!.push({...structuredClone(flows[0]!.flow),status:'inactive',operation:null});
  tables['/operations']!.push(structuredClone(flows[0]!.operations.find(op => !op.resolve && !op.reject)!));
  await configureFlows(api,flows);
  assert.equal(tables['/flows']!.length,17);
  assert.equal(tables['/folders']!.length,2);
  assert.ok(tables['/flows']!.every(row => row.status === 'active'));
  const firstWrites=writes;
  await configureFlows(api,flows); assert.equal(writes,firstWrites);
  tables['/operations']![0]!.name='Modificato manualmente';
  await assert.rejects(configureFlows(api,flows),/differente/);
  assert.equal(writes,firstWrites);
});

test('slug assegnato stabile quando cambia il titolo; ID protetto', () => {
  assert.deepEqual(execute(updateSlug,{$trigger:{payload:{title:'Nuovo titolo'},keys:['uno']},occupied:[{id:'uno',slug:'vecchio'}]}),{title:'Nuovo titolo'});
  assert.equal((execute(updateSlug,{$trigger:{payload:{slug:'Nuovo indirizzo'},keys:['uno']},occupied:[]}) as Row).slug,'nuovo-indirizzo');
  assert.throws(() => execute(updateSlug,{$trigger:{payload:{slug:''},keys:['uno']},occupied:[]}),/svuotato/);
  assert.throws(() => execute(updateSlug,{$trigger:{payload:{id:'diverso'},keys:['uno']},occupied:[]}),/tecnico/);
  assert.throws(() => execute(updateSlug,{$trigger:{payload:{slug:'stesso'},keys:['uno','due']},occupied:[]}),/alla volta/);
  assert.throws(() => execute(updateSlug,{$trigger:{payload:{slug:'occupato'},keys:['uno']},occupied:[{id:'due',slug:'occupato'}]}),/già utilizzato/);
});

test('100 upload: un record per file, ripetizioni e concorrenza senza duplicati', () => {
  const files:Row[]=Array.from({length:100},(_,i) => ({id:uuidV5(`file-${i}`),title:`Foto ${i}`,filename_download:`foto-${i}.webp`}));
  const first=execute(photoRecords,{files,existing:[]}) as Row;
  const rows=first.rows as Row[];
  assert.ok(rows.every(row => isUuid(row.id)));
  assert.equal(rows.length,100); assert.equal(new Set(rows.map(row => row.id)).size,100);
  assert.equal(first.has_rows,true);
  const second=execute(photoRecords,{files,existing:rows}) as Row;
  assert.equal((second.rows as Row[]).length,0); assert.equal(second.has_rows,false);
  assert.equal(execute(verifyPhotoRace,{photo_records:first,after_create:rows}),true);
  assert.throws(() => execute(verifyPhotoRace,{photo_records:first,after_create:rows.slice(1)}),/incompleta/);
  assert.deepEqual(execute(fileKeys,{$trigger:{key:'uno'}}),['uno']);
  assert.deepEqual(execute(fileKeys,{$trigger:{keys:['uno','due']}}),['uno','due']);
  assert.deepEqual(execute(fileKeys,{$trigger:{body:{collection:'directus_files',keys:['uno','due']}}}),['uno','due']);
  const file=model.fields.find(f => f.collection === 'pf_fotografie' && f.field === 'file')!;
  assert.equal(file.schema!.is_unique,true); // Guardia SQL anche per due esecuzioni concorrenti.
});

test('mappa: sincronizzazione batch, cancellazione localita e nessuna modifica dei contenuti', () => {
  const articles:Row[]=[
    {id:'uno',status:'review',body:'Testo originale',localita_id:{longitude:12,latitude:45},posizione_mappa:null},
    {id:'due',status:'draft',localita_id:null,posizione_mappa:{type:'Point',coordinates:[12,45]}},
    {id:'tre',localita_id:{longitude:0,latitude:0},posizione_mappa:null},
    {id:'quattro',localita_id:{longitude:12,latitude:95},posizione_mappa:null},
  ];
  const before=structuredClone(articles);
  const result=execute(mapRecords,{articles}) as Row[];
  assert.deepEqual(result,[{id:'uno',posizione_mappa:{type:'Point',coordinates:[12,45]}},
    {id:'due',posizione_mappa:null},{id:'tre',posizione_mappa:{type:'Point',coordinates:[0,0]}}]);
  assert.deepEqual(articles,before);
  for (const row of result) Object.assign(articles.find(a => a.id === row.id)!,row);
  assert.deepEqual(execute(mapRecords,{articles}),[]);
  assert.equal(articles[0]!.status,'review'); assert.equal(articles[0]!.body,'Testo originale');
});

test('Flow nativi: filtri fotografici, recupero grafico e grafo completo', () => {
  const flows=buildFlows(); assert.equal(flows.length,17);
  for (const spec of flows) {
    assert.equal(spec.flow.accountability,'activity');
    const ids=new Set(spec.operations.map(op => op.id));
    assert.equal(ids.size,spec.operations.length); assert.ok(ids.has(spec.flow.operation));
    for (const op of spec.operations) {
      assert.equal(op.flow,spec.flow.id);
      for (const key of ['resolve','reject']) if (op[key]) assert.ok(ids.has(op[key]));
      assert.ok(['exec','item-read','item-create','item-update','condition','transform'].includes(String(op.type)));
    }
  }
  const upload=flows[0]!, manual=flows[1]!;
  assert.equal(upload.flow.trigger,'event');
  assert.equal(manual.flow.trigger,'manual');
  const fileRead=upload.operations.find(op => op.key === 'files')!;
  const options=fileRead.options as Row, query=options.query as Row, filter=query.filter as Row;
  const rules=filter._and as Row[];
  assert.deepEqual(rules[1],{folder:{_eq:photoFolder.id}});
  assert.ok(!JSON.stringify(rules[2]).includes('image/svg+xml'));
  assert.ok(!JSON.stringify(rules[2]).includes('application/pdf'));
  assert.equal(upload.operations.find(op => op.type === 'item-create')!.options &&
    (upload.operations.find(op => op.type === 'item-create')!.options as Row).emitEvents,false);
});
