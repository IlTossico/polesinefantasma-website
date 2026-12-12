import { directusClient } from './api.mjs';
import { definitions } from './model.mjs';
const api=directusClient(process.env.DIRECTUS_URL,process.env.DIRECTUS_TOKEN,{writable:true});
const definitionsFlows=[
  {name:'GitHub Publisher - automatico',trigger:'event',options:{type:'action',scope:['items.create','items.update','items.delete','files.upload','files.update','files.delete'],collections:Object.keys(definitions)}},
  {name:'GitHub Publisher - manuale',trigger:'manual',options:{collections:['pf_articoli'],location:'collection',async:true,requireSelection:false}},
  {name:'GitHub Publisher - riconciliazione 24 ore',trigger:'schedule',options:{cron:'0 0 0 * * *'}},
];
if(!process.argv.includes('--apply')){console.log(JSON.stringify(definitionsFlows));}
else{
  const flows=await api.request('/flows?limit=-1'),operations=await api.request('/operations?limit=-1');
  for(const definition of definitionsFlows){
    let flow=flows.find(f=>f.name===definition.name);
    if(flow?.status==='active')throw Error('Flow già attivo: non viene modificato automaticamente.');
    if(!flow)flow=await api.request('/flows',{method:'POST',body:{...definition,status:'inactive',accountability:null}});
    let op=operations.find(o=>o.flow===flow.id&&o.key==='github_publish');
    if(!op)op=await api.request('/operations',{method:'POST',body:{flow:flow.id,key:'github_publish',name:'Esporta e pubblica snapshot',type:'github-publisher',position_x:20,position_y:20,options:{dryRun:true}}});
    let first=op.id;
    if(definition.trigger==='event'){
      const fields=Object.fromEntries(Object.entries(definitions).map(([c,d])=>[c,d.fields.split(',').filter(f=>!['id','lastmod','modified_on'].includes(f))]));
      fields.directus_files.push('filename_disk');
      const code=`module.exports=d=>{const t=d.$trigger||{},fields=${JSON.stringify(fields)};const c=t.collection??(String(t.event||'').startsWith('files.')?'directus_files':null);if(!c)return{publish:true};const p=t.payload;const event=String(t.event||'');if(event.includes('delete')||event.includes('upload')||!p||Array.isArray(p)||typeof p!=='object')return{publish:true};return{publish:Object.keys(p).some(k=>(fields[c]||[]).includes(k))};};`;
      let guard=operations.find(o=>o.flow===flow.id&&o.key==='public_change');
      if(!guard)guard=await api.request('/operations',{method:'POST',body:{flow:flow.id,key:'public_change',name:'Rileva modifiche pubbliche',type:'exec',position_x:20,position_y:20,options:{code}}});
      else await api.request('/operations/'+guard.id,{method:'PATCH',body:{options:{code}}});
      let condition=operations.find(o=>o.flow===flow.id&&o.key==='should_publish');
      if(!condition)condition=await api.request('/operations',{method:'POST',body:{flow:flow.id,key:'should_publish',name:'Solo modifiche pubbliche',type:'condition',position_x:20,position_y:140,options:{filter:{public_change:{publish:{_eq:true}}}},resolve:op.id}});
      await api.request('/operations/'+guard.id,{method:'PATCH',body:{resolve:condition.id}});first=guard.id;
    }
    await api.request('/flows/'+flow.id,{method:'PATCH',body:{...definition,status:'inactive',operation:first,accountability:null}});
  }
  console.log('Tre Flow predisposti inattivi, in simulazione. Nessuna pubblicazione GitHub.');
}
