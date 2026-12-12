import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { editorialMarkdown } from './src/lib/markdown.mjs';

const site=process.env.SITE_URL??'https://polesinefantasma.it';
const parsed=new URL(site);
if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error('SITE_URL deve essere un URL HTTPS pubblico senza credenziali.');
const indexable=process.env.SITE_MODE==='production';
if(indexable&&parsed.hostname!=='polesinefantasma.it')throw new Error('Produzione: verificare esplicitamente il dominio canonico.');
export default defineConfig({
  site,output:'static',trailingSlash:'always',
  markdown:{processor:satteri({hastPlugins:[editorialMarkdown],features:{smartPunctuation:false}}),syntaxHighlight:false},
  image:{responsiveStyles:true},
  integrations:[...(indexable?[sitemap({filter:page=>!page.endsWith('/404/')&&!page.endsWith('/404.html')} )]:[]),{
    name:'pf-static-publication',hooks:{'astro:build:done':async({dir})=>{
      const manifest=JSON.parse(await readFile(new URL('./content/manifest.json',import.meta.url),'utf8'));
      const history=JSON.parse(await readFile(new URL('./content/redirect-history.json',import.meta.url),'utf8'));
      const redirects=new Map([
        ['/galleria','/esplora/'],['/galleria/','/esplora/'],['/esplora/index.xml','/articoli/index.xml'],
        ...Object.entries(manifest.routes).filter(([,url])=>url.startsWith('/articoli/')).flatMap(([,url])=>{const slug=url.split('/')[2];return [[`/esplora/${slug}`,url],[`/esplora/${slug}/`,url]];}),
        ...Object.entries(history).filter(([url,id])=>manifest.routes[id]&&manifest.routes[id]!==url).map(([url,id])=>[url,manifest.routes[id]]),
      ]);
      await writeFile(new URL('_redirects',dir),[...redirects].map(([from,to])=>`${from} ${to} 301`).join('\n')+'\n');
      await writeFile(new URL('_headers',dir),`/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n${indexable?'':'  X-Robots-Tag: noindex, nofollow\n'}\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
      await writeFile(new URL('robots.txt',dir),`User-agent: *\nDisallow:\n${indexable?`Sitemap: ${new URL('/sitemap-index.xml',site)}\n`:''}`);
      let count=0;
      async function walk(url){for(const name of await readdir(url)){const child=new URL(encodeURIComponent(name),url);const info=await stat(child);if(info.isDirectory())await walk(new URL(child.href+'/'));else{count++;if(info.size>25*1024*1024)throw new Error('Asset oltre il limite Cloudflare Pages di 25 MiB.');}}}
      await walk(dir);if(count>20000)throw new Error('Output oltre 20.000 file: rivalutare il piano Pages.');
      console.log(`PF: ${count} file statici; nessun accesso al CMS durante la build.`);
    }},
  }],
});
