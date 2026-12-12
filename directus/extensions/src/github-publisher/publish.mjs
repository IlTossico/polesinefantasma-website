import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { directusClient } from './api.mjs';
import { exportSite } from './export.mjs';
import { GitHub } from './github.mjs';

let queue=Promise.resolve();
export function serialized(task){const next=queue.then(task,task);queue=next.catch(()=>{});return next;}
export async function publish({env,dryRun=true,githubFactory=e=>new GitHub(e),exporter=exportSite}){
  const enabled=env.GITHUB_PUBLISH_ENABLED==='true'&&dryRun===false;
  const api=directusClient(env.DIRECTUS_PUBLISH_URL??'http://127.0.0.1:8055',env.DIRECTUS_PUBLISHER_TOKEN);
  const github=githubFactory(env);
  for(let attempt=0;attempt<3;attempt++){
    const root=await mkdtemp(path.join(tmpdir(),'pf-github-publisher-'));
    try{const before=await github.snapshot(root);const result=await exporter(api,root);const outcome=await github.publish(before,result.files,{enabled});if(!outcome.conflict)return outcome;}
    finally{await rm(root,{recursive:true,force:true});}
  }
  throw Error('Concorrenza GitHub: riconciliazione da ripetere.');
}
