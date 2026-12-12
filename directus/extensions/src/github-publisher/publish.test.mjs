import test from 'node:test';import assert from 'node:assert/strict';
import { destination, GitHub } from './github.mjs';import { serialized, publish } from './publish.mjs';
const env={GITHUB_PUBLISH_REPOSITORY:'owner/repo',PUBLISH_BRANCH:'refactor/astro-migration',GITHUB_PUBLISH_TOKEN:'test',DIRECTUS_PUBLISHER_TOKEN:'test'};
test('Branch obbligatorio e main protetto',()=>{for(const branch of ['', 'main','a..b','a/../b'])assert.throws(()=>destination({...env,PUBLISH_BRANCH:branch}));assert.equal(destination(env).branch,env.PUBLISH_BRANCH);});
test('Simulazione non effettua scritture GitHub',async()=>{const gh=new GitHub(env);gh.request=()=>{throw Error('Scrittura inattesa');};const result=await gh.publish({entries:[]},new Map([['content/cataloghi/catalog.json',Buffer.from('{}')]]));assert.equal(result.dryRun,true);});
test('Esecuzioni serializzate anche dopo errore',async()=>{let active=0,max=0;const work=()=>serialized(async()=>{active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,5));active--;});await Promise.all([work(),work()]);assert.equal(max,1);await assert.rejects(serialized(()=>Promise.reject(Error('test'))));await work();});
test('Interruttore ambiente prevale sulle opzioni del Flow',async()=>{let enabled;await publish({env,dryRun:false,githubFactory:()=>({snapshot:async()=>({}),publish:async(_a,_b,options)=>{enabled=options.enabled;return{dryRun:true};}}),exporter:async()=>({files:new Map()})});assert.equal(enabled,false);});

test('Manifest tecnico invariato per il pubblico non genera commit',async()=>{const gh=new GitHub(env);gh.request=()=>{throw Error('Scrittura inattesa');};assert.equal((await gh.publish({entries:[]},new Map([['content/manifest.json',Buffer.from('{}')]]),{enabled:true})).unchanged,true);});

test('Commit atomico preserva albero e parent; un errore non aggiorna il branch',async()=>{
  const snapshot={head:'old-head',tree:'old-tree',entries:[]};
  const files=new Map([['content/cataloghi/catalog.json',Buffer.from('{}')]]);
  for(const fail of [false,true]){
    const gh=new GitHub(env),calls=[];gh.head=async()=>snapshot.head;
    gh.request=async(endpoint,options)=>{
      calls.push({endpoint,...options});
      if(endpoint.endsWith('/git/trees')){assert.equal(options.body.base_tree,'old-tree');if(fail)throw Error('Tree upload failed');return{sha:'new-tree'};}
      if(endpoint.endsWith('/git/commits')){assert.deepEqual(options.body.parents,['old-head']);assert.equal(options.body.tree,'new-tree');return{sha:'new-commit'};}
      return{sha:'new-blob'};
    };
    if(fail){await assert.rejects(gh.publish(snapshot,files,{enabled:true}));assert.equal(calls.some(c=>c.method==='PATCH'),false);}
    else{await gh.publish(snapshot,files,{enabled:true});assert.equal(calls.at(-1).method,'PATCH');assert.deepEqual(calls.at(-1).body,{sha:'new-commit',force:false});}
  }
});
