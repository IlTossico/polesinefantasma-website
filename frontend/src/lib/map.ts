import proj4 from 'proj4';import{getImage}from'astro:assets';
import{articles,catalog,town,articleUrl,dateLabel,photoImage,fallbackPhoto}from'./data';
export const viewBox='-36 -28 1174.81744 473.45697';
const ox=-6709.371252960765,oy=50072.95733313068;
export const locations=await Promise.all(catalog.municipalities.filter(t=>articles.some(a=>a.data.municipalityId===t.id)).map(async t=>{
  const [easting,northing]=proj4('EPSG:4326','+proj=utm +zone=32 +datum=WGS84 +units=m +no_defs',t.center);
  const x=easting/100+ox,y=oy-northing/100;
  if(x < -36 || x>1138.818 || y < -28 || y>445.457)throw new Error('Centro comunale esterno alla mappa.');
  return{id:t.id,name:t.title,comune:t.title,x,y,articles:await Promise.all(articles.filter(a=>a.data.municipalityId===t.id).map(async a=>{
    const src=photoImage(a.data.thumbnail??a.data.hero??fallbackPhoto);if(!src)throw new Error('Miniatura mappa assente.');
    const image=await getImage({src,width:480,height:320,fit:'cover',format:'webp',quality:80});
    return{title:a.data.title,url:articleUrl(a),thumbnail:image.src,description:a.data.description,date:a.data.date.toISOString().slice(0,10),date_label:dateLabel(a.data.date),comune:town(a.data.municipalityId).title};
  }))};
}));
