import { readFileSync } from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../../content/cataloghi/catalog.json',import.meta.url),'utf8'));
const manifest=JSON.parse(readFileSync(new URL('../../content/manifest.json',import.meta.url),'utf8'));
const text=value=>({type:'text',value});
const element=(tagName,children=[],properties={})=>({type:'element',tagName,properties,children});
const creditList=()=>element('ul',catalog.municipalities.filter(t=>manifest.routes[t.id]&&t.crest).sort((a,b)=>a.title.localeCompare(b.title,'it')).map(t=>{
  const c=t.credits;const children=[text(`Stemma di ${t.title}: `)];
  if(c.autore)children.push(text(c.autore+', '));
  children.push(c.url_provenienza?element('a',[text(c.provenienza||'Fonte')],{href:c.url_provenienza}):text(c.provenienza||'Fonte non documentata'));
  if(c.licenza)children.push(text(', '),c.url_licenza?element('a',[text(c.licenza)],{href:c.url_licenza}):text(c.licenza));
  if(c.modifiche)children.push(text('. '+c.modifiche));
  if(c.note)children.push(text(' '+c.note));return element('li',children);
}),{className:['credits-attributions']});
export const editorialMarkdown={
  name:'pf-editorial-markdown',
  text(node,ctx){
    const parent=ctx.parent(node);
    if(parent?.type==='element'&&/^h[1-6]$/.test(parent.tagName)&&node.value.endsWith(' {.article-sources}')){
      ctx.setField(node,'value',node.value.replace(/ \{\.article-sources\}$/,''));ctx.setProperty(parent,'className',['article-sources']);
    }
    if(node.value.trim()==='{{< crediti-stemmi >}}')ctx.replaceNode(node,creditList());
  },
  element:{filter:['img'],visit(node,ctx){
    ctx.setProperty(node,'loading','lazy');ctx.setProperty(node,'decoding','async');
    const caption=node.properties.title||node.properties.alt;
    if(caption)ctx.insertAfter(node,element('span',[text(String(caption))],{className:['image-caption']}));
  }},
};
