import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { buildFlows, photoFolder, slugCollections, script } from './flows.ts';
import { createSlug, updateSlug, photoRecords, fileKeys, verifyPhotoRace } from './flow-scripts.ts';
import { buildModel } from './model.ts';
import { buildPlan, articleTemplate, read, frontMatter } from './source.ts';
import { orderedItems, configureFlows } from './operations.ts';
import type { Api } from './api.ts';
import type { Json, Row } from './types.ts';

const template=articleTemplate(), model=buildModel(template), plan=buildPlan();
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
    for (const row of plan.rows[collection] ?? []) assert.equal(row.slug,row.id);
  }
  const article=plan.rows.pf_articoli!.find(row => row.id === 'test_pages_cms')!;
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
    },upload:async () => { throw new Error('Upload inatteso nel controllo locale.'); },snapshot:async () => null,
  };
  const flows=buildFlows();
  // Simula un’interruzione dopo creazione del Flow inattivo e di un’operazione terminale.
  tables['/flows']!.push({...structuredClone(flows[0]!.flow),status:'inactive',operation:null});
  tables['/operations']!.push(structuredClone(flows[0]!.operations.find(op => !op.resolve && !op.reject)!));
  await configureFlows(api,flows);
  assert.equal(tables['/flows']!.length,14);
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
  const files:Row[]=Array.from({length:100},(_,i) => ({id:`file-${i}`,title:`Foto ${i}`,filename_download:`foto-${i}.webp`}));
  const first=execute(photoRecords,{files,existing:[]}) as Row;
  const rows=first.rows as Row[];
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

test('Flow nativi: filtri fotografici, recupero grafico e grafo completo', () => {
  const flows=buildFlows(); assert.equal(flows.length,14);
  for (const spec of flows) {
    assert.equal(spec.flow.accountability,'activity');
    const ids=new Set(spec.operations.map(op => op.id));
    assert.equal(ids.size,spec.operations.length); assert.ok(ids.has(spec.flow.operation));
    for (const op of spec.operations) {
      assert.equal(op.flow,spec.flow.id);
      for (const key of ['resolve','reject']) if (op[key]) assert.ok(ids.has(op[key]));
      assert.ok(['exec','item-read','item-create','condition','transform'].includes(String(op.type)));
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
