import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function destination(env){
  const repository=String(env.GITHUB_PUBLISH_REPOSITORY??'');const branch=String(env.PUBLISH_BRANCH??'');
  if(!/^[\w.-]+\/[\w.-]+$/.test(repository))throw Error('Repository GitHub non valido.');
  if(!branch||['main','master','HEAD'].includes(branch)||branch.startsWith('-')||branch.includes('..')||branch.includes('@{')||/[\s~^:?*\[\\\x00-\x1f]/.test(branch)||branch.split('/').some(s=>!s||s.startsWith('.')||s.endsWith('.')||s.endsWith('.lock')))throw Error('Branch assente, protetto o non valido.');
  const token=env.GITHUB_PUBLISH_TOKEN;if(!token)throw Error('Credenziale GitHub assente.');
  return{repository,branch,token};
}
const allowed=name=>/^content\/(?:articoli\/[a-z0-9_-]+\.md|pagine\/(?:privacy|disclaimer|crediti)\.md|cataloghi\/(?:catalog|associazioni)\.json|(?:manifest|redirect-history)\.json)$/.test(name)||/^media\/(?:articoli|gallerie|comuni|hero|luoghi|video|altro)\/(?:[a-z0-9_-]+\/)?[a-z0-9-]+\.(?:webp|svg)$/.test(name);
export class GitHub {
  constructor(env){this.target=destination(env);}
  async request(endpoint,{method='GET',body}={}){
    const r=await fetch('https://api.github.com'+endpoint,{method,redirect:'error',signal:AbortSignal.timeout(60000),headers:{Authorization:`Bearer ${this.target.token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(!r.ok)throw Error(`GitHub ${method}: HTTP ${r.status}`);return r.status===204?null:r.json();
  }
  get base(){return '/repos/'+this.target.repository;}
  async head(){return(await this.request(this.base+'/git/ref/heads/'+this.target.branch)).object.sha;}
  async snapshot(root){
    const head=await this.head();const commit=await this.request(this.base+'/git/commits/'+head);const tree=await this.request(this.base+'/git/trees/'+commit.tree.sha+'?recursive=1');
    if(tree.truncated)throw Error('Albero GitHub troncato: pubblicazione interrotta.');
    const entries=tree.tree.filter(e=>e.type==='blob'&&e.path.startsWith('frontend/')&&allowed(e.path.slice(9)));
    for(const entry of entries){
      const name=entry.path.slice(9);const target=path.resolve(root,name);if(!target.startsWith(path.resolve(root)+path.sep))throw Error('Percorso snapshot non valido.');
      const blob=await this.request(this.base+'/git/blobs/'+entry.sha);
      if(blob.encoding!=='base64')throw Error('Formato blob non supportato.');
      const bytes=Buffer.from(blob.content,'base64');if(blobSha(bytes)!==entry.sha)throw Error('Integrità blob non valida.');
      await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);
    }
    return{head,tree:commit.tree.sha,entries};
  }
  async publish(snapshot,files,{enabled=false}={}){
    const changes=[];
    for(const[name,bytes]of files){if(!allowed(name))throw Error('Percorso generato non autorizzato.');const old=snapshot.entries.find(e=>e.path==='frontend/'+name);if(old?.sha!==blobSha(bytes))changes.push({name,bytes});}
    const removed=snapshot.entries.filter(e=>!files.has(e.path.slice(9)));
    if(!removed.length&&changes.every(c=>c.name==='content/manifest.json'))return{unchanged:true,files:files.size};
    if(!enabled)return{dryRun:true,changed:changes.length,removed:removed.length};
    if(await this.head()!==snapshot.head)return{conflict:true};
    const tree=[];for(const{name,bytes}of changes){const blob=await this.request(this.base+'/git/blobs',{method:'POST',body:{content:bytes.toString('base64'),encoding:'base64'}});tree.push({path:'frontend/'+name,mode:'100644',type:'blob',sha:blob.sha});}
    for(const entry of removed)tree.push({path:entry.path,mode:'100644',type:'blob',sha:null});
    const next=await this.request(this.base+'/git/trees',{method:'POST',body:{base_tree:snapshot.tree,tree}});
    const commit=await this.request(this.base+'/git/commits',{method:'POST',body:{message:'Aggiorna i contenuti pubblici da Directus',tree:next.sha,parents:[snapshot.head]}});
    if(await this.head()!==snapshot.head)return{conflict:true};
    try{await this.request(this.base+'/git/refs/heads/'+this.target.branch,{method:'PATCH',body:{sha:commit.sha,force:false}});}catch(error){if(await this.head()!==snapshot.head)return{conflict:true};throw error;}
    return{commit:commit.sha,changed:changes.length,removed:removed.length};
  }
}
export function blobSha(bytes){return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');}
