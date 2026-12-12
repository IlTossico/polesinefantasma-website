// Canonical ownership keeps shared images in one semantic location, never in every usage folder.
const priorities={articoli:0,gallerie:1,comuni:2,hero:3,luoghi:4,video:5,altro:6};
export function readableName(value,fallback='fotografia'){
  const raw=String(value??'').split(/[\\/]/).at(-1).replace(/\.(?:jpe?g|png|webp|avif|tiff?|svg)$/i,'');
  if(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(raw))return readableName(fallback,'fotografia');
  return raw.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'')||'fotografia';
}
export function semanticNames(assets,claims,identities){
  const chosen=[...assets].map(([key,asset])=>{
    const usages=claims.get(key)??[{category:'altro',owner:'',slug:null,name:'fotografia'}];
    const usage=[...usages].sort((a,b)=>priorities[a.category]-priorities[b.category]||a.owner.localeCompare(b.owner)||a.name.localeCompare(b.name))[0];
    const directory=usage.category+(usage.slug?'/'+usage.slug:'');
    return{key,asset,directory,base:usage.name,identity:identities.get(key)??key,usage};
  }).sort((a,b)=>a.directory.localeCompare(b.directory)||a.base.localeCompare(b.base)||a.identity.localeCompare(b.identity));
  const paths=new Map(),used=new Set(),owners={};
  for(const entry of chosen){
    const ext=entry.asset.type==='image/svg+xml'?'svg':'webp';let counter=1,name;
    do{name=`${entry.directory}/${entry.base}${counter===1?'':'-'+counter}.${ext}`;counter++;}while(used.has(name));
    used.add(name);paths.set(entry.key,name);owners[entry.asset.sha256]={path:name,category:entry.usage.category,ownerId:entry.usage.owner,sourceId:entry.identity};
  }
  return{paths,owners};
}
