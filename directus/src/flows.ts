import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import type { Json, Row } from './types.ts';
import { fileKeys, photoRecords, verifyPhotoRace, mapRecords, createSlug, updateSlug } from './flow-scripts.ts';

export const photoFolder = { id:'db2c415f-a16e-4e45-8b6a-fdc91c7c75d0', name:'Fotografie Polesine Fantasma' };
export const importFolder = { id:'7553f642-277d-4c87-8414-4d7b569bcd6e', name:'Importazione storica Polesine Fantasma' };
export const slugCollections = ['pf_articoli','pf_comuni','pf_frazioni','pf_luoghi','pf_gallerie','pf_pagine'];
export interface FlowDefinition extends Row {
  id:string; name:string; status:'active' | 'inactive'; trigger:'event' | 'manual';
  accountability:'activity'; options:Row; operation:string;
}
export interface FlowSpec { flow: FlowDefinition; operations: Row[] }
function id(key: string): string {
  const hex=createHash('sha256').update(`pf-flow-v1:${key}`).digest('hex');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`;
}
export function script(fn: (data: Row) => Json): string {
  return stripTypeScriptTypes(`module.exports = ${fn.toString()};`);
}
function makeFlow(key: string, name: string, options: Row, steps: { key:string; type:string; options:Row }[],
  trigger:'event' | 'manual'='event'): FlowSpec {
  const flowId=id(key);
  const operationNames:Record<string,string>={keys:'Identifica i file selezionati',files:'Leggi le fotografie ammesse',
    existing:'Leggi i riferimenti già catalogati',photo_records:'Prepara i nuovi record fotografici',
    da_creare:'Controlla se ci sono fotografie nuove',crea_fotografie:'Crea i record fotografici',
    occupied:'Leggi gli slug assegnati',occupied_other:'Leggi gli altri slug territoriali',slug:'Valida e assegna lo slug'};
  const operations=steps.map((s,i) => ({ id:id(`${key}:${s.key}`), name:operationNames[s.key] ?? s.key, key:s.key,
    type:s.type, options:s.options, flow:flowId, position_x:20+i*20, position_y:20+i*80,
    resolve:i < steps.length-1 ? id(`${key}:${steps[i+1]!.key}`):null, reject:null }));
  return {flow:{id:flowId,name,status:'active',icon:'auto_awesome',accountability:'activity',
    trigger,options,operation:String(operations[0]!.id!),
    description:'Polesine Fantasma — configurazione gestita e riproducibile, versione 1.'},operations};
}
export function buildFlows(): FlowSpec[] {
  const scopes=['files.upload','files.update'];
  const photo = (manual: boolean): FlowSpec => {
    const key=manual ? 'foto-manuale':'foto-upload';
    const steps=[
      {key:'keys',type:'exec',options:{code:script(fileKeys)}},
      {key:'files',type:'item-read',options:{collection:'directus_files',permissions:'$full',emitEvents:false,query:{
        fields:['id','title','filename_download'],limit:-1,filter:{_and:[
          {id:{_in:'{{keys}}'}},{folder:{_eq:photoFolder.id}},
          {type:{_in:['image/jpeg','image/png','image/webp','image/avif','image/tiff']}}]}}}},
      {key:'existing',type:'item-read',options:{collection:'pf_fotografie',permissions:'$full',emitEvents:false,
        query:{fields:['id','file'],filter:{file:{_in:'{{keys}}'}},limit:-1}}},
      {key:'photo_records',type:'exec',options:{code:script(photoRecords)}},
      {key:'da_creare',type:'condition',options:{filter:{photo_records:{has_rows:{_eq:true}}}}},
      {key:'crea_fotografie',type:'item-create',options:{collection:'pf_fotografie',permissions:'$full',emitEvents:false,payload:'{{photo_records.rows}}'}},
    ];
    const spec=makeFlow(key,manual ? 'Catalogare fotografie selezionate':'Catalogare automaticamente gli upload fotografici',
      manual ? {collections:['directus_files'],location:'collection',async:true,requireSelection:true} :
        {type:'action',scope:scopes,collections:['directus_files']},steps,manual ? 'manual':'event');
    // Un secondo evento concorrente sullo stesso file non crea un duplicato.
    const readId=id(`${key}:after_create`), verifyId=id(`${key}:verify`);
    const skippedId=id(`${key}:skipped`);
    spec.operations.find(op => op.key === 'da_creare')!.reject=skippedId;
    spec.operations.at(-1)!.reject=readId;
    spec.operations.push({id:readId,name:'Verifica catalogazione concorrente',key:'after_create',type:'item-read',
      options:{collection:'pf_fotografie',permissions:'$full',emitEvents:false,query:{fields:['file'],filter:{file:{_in:'{{keys}}'}},limit:-1}},
      flow:spec.flow.id!,resolve:verifyId,reject:null,position_x:400,position_y:500},
    {id:verifyId,name:'Controlla i riferimenti creati',key:'verifica_concorrenza',type:'exec',options:{code:script(verifyPhotoRace)},
      flow:spec.flow.id!,resolve:null,reject:null,position_x:400,position_y:600});
    spec.operations.push({id:skippedId,name:'Nessuna nuova fotografia da catalogare',key:'nessuna_novita',type:'transform',
      options:{json:{saltato:true}},flow:spec.flow.id!,resolve:null,reject:null,position_x:600,position_y:400});
    return spec;
  };
  const flows=[photo(false),photo(true)];
  for (const collection of slugCollections) for (const action of ['create','update']) {
    flows.push(makeFlow(`${collection}:slug:${action}`,`${action === 'create' ? 'Assegna':'Proteggi'} slug — ${collection.slice(3)}`,
      {type:'filter',scope:[`items.${action}`],collections:[collection],return:'$last'},[
        {key:'occupied',type:'item-read',options:{collection,permissions:'$full',emitEvents:false,query:{fields:['id','slug'],limit:-1}}},
        ...(['pf_comuni','pf_frazioni'].includes(collection) ? [{key:'occupied_other',type:'item-read',options:{
          collection:collection === 'pf_comuni' ? 'pf_frazioni':'pf_comuni',permissions:'$full',emitEvents:false,
          query:{fields:['id','slug'],limit:-1}}}]:[]),
        {key:'slug',type:'exec',options:{code:script(action === 'create' ? createSlug:updateSlug)}},
      ]));
  }
  for (const kind of ['articolo','repertorio','manuale']) {
    const manual=kind === 'manuale', geographic=kind === 'repertorio';
    flows.push(makeFlow(`mappa:${kind}`,`Sincronizza mappa — ${kind}`,
      manual ? {collections:['pf_articoli'],location:'collection',async:true,requireSelection:true} :
        {type:'action',scope:geographic ? ['items.update']:['items.create','items.update'],
          collections:[geographic ? 'pf_geografia':'pf_articoli']},[
        {key:'keys',type:'exec',options:{code:script(fileKeys)}},
        {key:'articles',type:'item-read',options:{collection:'pf_articoli',permissions:'$full',emitEvents:false,query:{
          fields:['id','posizione_mappa','localita_id.id','localita_id.latitude','localita_id.longitude'],limit:-1,
          filter:{[geographic ? 'localita_id':'id']:{_in:'{{keys}}'}}}}},
        {key:'map_records',type:'exec',options:{code:script(mapRecords)}},
        {key:'update_map',type:'item-update',options:{collection:'pf_articoli',permissions:'$full',emitEvents:false,payload:'{{map_records}}'}},
      ],manual ? 'manual':'event'));
  }
  return flows;
}
