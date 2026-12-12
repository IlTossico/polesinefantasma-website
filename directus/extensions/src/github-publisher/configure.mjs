import { definitions } from './model.mjs';
export async function configureCms(api,{apply=false}={}) {
  if(!apply)return {collections:Object.keys(definitions),normalization:'legacy image destinations only'};
  const policies=await api.request('/policies?limit=-1');
  const policy=policies.find(p=>p.name==='Esportazione sito - senza coordinate private');
  if(!policy||policy.admin_access||policy.app_access)throw new Error('Policy esportazione assente o privilegiata.');
  const permissions=await api.request('/permissions?limit=-1');
  for(const [collection,d] of Object.entries(definitions)) {
    const body={policy:policy.id,collection,action:'read',fields:d.fields.split(','),permissions:d.filter??{},validation:null,presets:null};
    const old=permissions.find(p=>p.policy===policy.id&&p.collection===collection&&p.action==='read');
    await api.request(old?`/permissions/${old.id}`:'/permissions',{method:old?'PATCH':'POST',body});
  }
  for(const p of permissions.filter(p=>p.policy===policy.id&&(p.action!=='read'||!definitions[p.collection])))
    await api.request(`/permissions/${p.id}`,{method:'DELETE'});
  await api.request(`/policies/${policy.id}`,{method:'PATCH',body:{description:'Sola lettura delle proiezioni editoriali pubblicabili. File limitati tramite relazioni native. Nessun campo privato o accesso Studio.'}});
  // Only rewrite image destinations. Source paths are used in memory, never exported.
  const photographs=await api.all('pf_fotografie',['id','source_path','file']);
  const articles=await api.all('pf_articoli',['id','body','fotografie_corpo.item']);
  const normalize=p=>String(p??'').replace(/^(?:assets|static)\//,'').replace(/^\//,'');
  let normalized=0;
  for(const article of articles) {
    const ids=new Set();
    const body=String(article.body??'').replace(/(!\[[^\]]*\]\()([^\s)]+)([^)]*\))/g,(match,start,url,end)=>{
      if(/^\/?assets\/[\da-f-]{36}(?:\?|$)/i.test(url))return match;
      if(!/^\/?images\//.test(url))return match;
      const candidates=photographs.filter(p=>normalize(p.source_path)===normalize(url));
      if(candidates.length!==1)throw new Error('Riferimento immagine legacy ambiguo o non catalogato.');
      ids.add(candidates[0].id);return `${start}/assets/${candidates[0].file}${end}`;
    });
    if(body!==article.body) {
      const existing=new Set((article.fotografie_corpo??[]).map(r=>r.item));
      const create=[...ids].filter(id=>!existing.has(id)).map(item=>({item}));
      await api.request(`/items/pf_articoli/${article.id}`,{method:'PATCH',body:{body,...(create.length?{fotografie_corpo:{create}}:{})}});normalized++;
    }
  }
  return {permissions:Object.keys(definitions).length,normalizedArticles:normalized};
}
