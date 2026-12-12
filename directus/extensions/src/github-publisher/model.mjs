const eq = value => ({ _eq: value });
const follow = (collection, field, filter) => ({ [`$FOLLOW(${collection}, ${field})`]: filter });
export const publishedArticle = { status: eq('published') };
const publicPlace = { published: eq(true), comune_id: { published: eq(true) } };
const publicGallery = { published: eq(true), luogo_id: publicPlace };
export const publicPhoto = { _or: [
  follow('pf_articoli', 'hero_image', publishedArticle), follow('pf_articoli', 'thumbnail', publishedArticle),
  follow('pf_articoli_fotografie_corpo', 'item', { owner: publishedArticle }),
  follow('pf_hero', 'fotografia', { published: eq(true) }),
  follow('pf_comuni', 'hero_image', { published: eq(true) }),
  follow('pf_luoghi', 'cover', publicPlace), follow('pf_luoghi', 'hero_image', publicPlace),
  follow('pf_gallerie_fotografie', 'item', { owner: publicGallery }),
  follow('pf_gallerie_fotografie', 'thumbnail', { owner: publicGallery }),
] };
export const definitions = {
  pf_articoli: { fields: 'id,title,slug,status,date,description,hero_image,thumbnail,hero_title,hero_subtitle,photo_year,photo_month,lastmod,publish_date,expiry_date,body,comune_id,frazione_localita', filter: publishedArticle },
  pf_articoli_authors: { fields: 'id,owner,item,sort', filter: { owner: publishedArticle } },
  pf_articoli_photographers: { fields: 'id,owner,item,sort', filter: { owner: publishedArticle } },
  pf_articoli_tags: { fields: 'id,owner,item,sort', filter: { owner: publishedArticle } },
  pf_articoli_fotografie_corpo: { fields: 'id,owner,item,sort', filter: { owner: publishedArticle } },
  pf_autori: { fields: 'id,title,label' }, pf_fotografi: { fields: 'id,title,label' }, pf_tag: { fields: 'id,title,label' },
  pf_comuni: { fields: 'id,title,slug,published,subtitle,posizione,stemma,hero_image,stemma_autore,stemma_provenienza,stemma_url_provenienza,stemma_url_originale,stemma_licenza,stemma_url_licenza,stemma_modifiche,stemma_note' },
  pf_luoghi: { fields: 'id,title,slug,comune_id,published,description,cover,hero_image', filter: publicPlace },
  pf_luoghi_articoli: { fields: 'id,owner,item,sort,published', filter: { published: eq(true), owner: publicPlace, item: publishedArticle } },
  pf_gallerie: { fields: 'id,title,slug,published,description,luogo_id,credits', filter: publicGallery },
  pf_gallerie_fotografie: { fields: 'id,owner,item,sort,alt,caption,credits,author,thumbnail', filter: { owner: publicGallery } },
  pf_video: { fields: 'id,title,published,description,luogo_id,url', filter: { published: eq(true), luogo_id: publicPlace } },
  pf_fonti: { fields: 'id,title,published,description,luogo_id,url', filter: { published: eq(true), luogo_id: publicPlace } },
  pf_fotografie: { fields: 'id,title,file,alt,caption,credits,photo_date,comune_id,luogo_id', filter: publicPhoto },
  pf_fotografie_comuni: { fields: 'id,owner,item,sort', filter: { owner: publicPhoto } },
  pf_fotografie_luoghi: { fields: 'id,owner,item,sort', filter: { owner: publicPhoto, item: publicPlace } },
  pf_fotografie_fotografi: { fields: 'id,owner,item,sort', filter: { owner: publicPhoto } },
  pf_fotografie_tags: { fields: 'id,owner,item,sort', filter: { owner: publicPhoto } },
  pf_hero: { fields: 'id,title,fotografia,caption,published', filter: { published: eq(true) } },
  pf_pagine: { fields: 'id,title,slug,body', filter: { slug: { _in: ['privacy', 'disclaimer', 'crediti'] } } },
  pf_home: { fields: 'id,title,about_title,contacts_title,about_paragraphs,contacts_paragraphs', singleton: true },
  pf_impostazioni: { fields: 'id,title,description,email,facebook,instagram,youtube', singleton: true },
  directus_files: { fields: 'id,filename_download,type,width,height,filesize,modified_on', filter: { _or: [follow('pf_fotografie', 'file', publicPhoto), follow('pf_comuni', 'stemma', { published: eq(true) })] } },
};
export const shaFields = ['posizione_privata','posizione_mappa','legacy','source_path','filename_disk','storage','user_created','user_updated','esplorazione_id','password','token','secret'];
