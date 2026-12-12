import { fileURLToPath } from 'node:url';
import { directusClient } from './api.mjs';
import { exportSite } from './export.mjs';
import { configureCms } from './configure.mjs';

try{
  const command=process.argv[2]??'export',args=new Set(process.argv.slice(3));
  const base=process.env.DIRECTUS_URL;
  if(!base)throw new Error('DIRECTUS_URL assente.');
  if(command==='configure'){
    const api=directusClient(base,process.env.DIRECTUS_TOKEN,{writable:true});
    console.log(JSON.stringify(await configureCms(api,{apply:args.has('--apply')})));
  }else if(command==='export'){
    const api=directusClient(base,process.env.DIRECTUS_PUBLISHER_TOKEN);
    const root=process.env.FRONTEND_ROOT??fileURLToPath(new URL('../../../../frontend/',import.meta.url));
    const exporter=()=>exportSite(api,root,{write:!args.has('--dry-run')});
    const result=await exporter();console.log(JSON.stringify({files:result.files.size,articles:result.articles.length,photos:result.catalog.photos.length,dryRun:args.has('--dry-run')}));
  }else throw new Error('Comandi: configure [--apply], export [--dry-run].');
}catch(error){console.error(error instanceof Error?error.message:'Operazione interrotta.');process.exitCode=1;}
