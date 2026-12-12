import { getCollection, type CollectionEntry } from 'astro:content';
import raw from '../../content/cataloghi/catalog.json';
import links from '../../content/cataloghi/associazioni.json';
import manifest from '../../content/manifest.json';
import type { ImageMetadata } from 'astro';
import fallbackImage from '../assets/hero-fallback.webp';
export type Article=CollectionEntry<'articoli'>;
export type Town={id:string;title:string;slug:string;published:boolean;subtitle:string;center:[number,number];crest:string|null;hero:string|null;credits:Record<string,string>};
export type Photo={id:string;title:string;asset:string;alt:string;caption:string;credits:string;date:string|null;municipalityIds:string[];placeIds:string[];photographers:string[];tags:string[]};
export type Place={id:string;title:string;slug:string;municipalityId:string;description:string;cover:string|null;hero:string|null};
export type Gallery={id:string;title:string;slug:string;placeId:string;description:string;credits:string;images:{photoId:string;alt:string;caption:string;credits:string;author:string;thumbnail:string|null}[]};
export type Source={id:string;kind:'video'|'fonti';title:string;placeId:string;description:string;url:string;thumbnail:string|null};
type Asset={name:string;sha256:string;width:number;height:number;type:string};
type Named={id:string;name:string};
type Catalog={format:number;municipalities:Town[];photos:Photo[];places:Place[];galleries:Gallery[];sources:Source[];assets:Asset[];authors:Named[];photographers:Named[];tags:Named[];heroes:{id:string;photoId:string;caption:string}[];home:typeof raw.home;settings:typeof raw.settings};
export const catalog=raw as unknown as Catalog;
export const routes:Record<string,string>=manifest.routes;
export const articles=(await getCollection('articoli')).sort((a,b)=>+b.data.date-+a.data.date||a.id.localeCompare(b.id));
const images=import.meta.glob<{default:ImageMetadata}>('../../media/**/*',{eager:true});
export function imageAsset(name:string|null|undefined):ImageMetadata|undefined{return name?images['../../media/'+name]?.default:undefined;}
export const photo=(id:string|null|undefined)=>catalog.photos.find(p=>p.id===id);
export const photoImage=(id:string|null|undefined)=>id==='__fallback'?fallbackImage:imageAsset(photo(id)?.asset);
export const town=(id:string)=>catalog.municipalities.find(t=>t.id===id)!;
export const dateLabel=(date:Date)=>date.toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Rome'});
export const articleUrl=(a:Article)=>`/articoli/${a.data.slug}/`;
export const visiblePlaces=catalog.places.filter(p=>!!routes[p.id]);
export const visibleTowns=catalog.municipalities.filter(t=>!!routes[t.id]).sort((a,b)=>a.title.localeCompare(b.title,'it'));
export const placeArticles=(p:Place)=>links.filter(l=>l.placeId===p.id).map(l=>articles.find(a=>a.data.id===l.articleId)!).filter(Boolean);
export function placePhotos(p:Place){return [...new Set(placeArticles(p).flatMap(a=>[a.data.hero,a.data.thumbnail,...a.data.photographs]).filter((id):id is string=>!!id))];}
export function placeHero(p:Place){const available=placePhotos(p);return available.includes(p.hero??'')?p.hero:available[0]??null;}
export function townHero(t:Town){const available=visiblePlaces.filter(p=>p.municipalityId===t.id).flatMap(placePhotos);return available.includes(t.hero??'')?t.hero:available[0]??null;}
export const fallbackPhoto=catalog.heroes[0]?.photoId??catalog.photos[0]?.id??'__fallback';

// Validate the full graph before rendering: fail closed on missing/corrupt generated files.
function unique(values:string[]){if(new Set(values).size!==values.length)throw new Error('Identificativi pubblici duplicati.');}
for(const rows of [catalog.municipalities,catalog.photos,catalog.places,catalog.galleries,catalog.sources,articles.map(a=>a.data)])unique(rows.map(r=>r.id));
if(catalog.format!==1||catalog.municipalities.length!==51)throw new Error('Catalogo comunale pubblico non valido.');
for(const p of catalog.photos)if(!imageAsset(p.asset))throw new Error('Immagine pubblica assente.');
for(const a of articles){if(!catalog.municipalities.some(t=>t.id===a.data.municipalityId))throw new Error('Comune articolo assente.');for(const id of [a.data.hero,a.data.thumbnail,...a.data.photographs].filter(Boolean))if(!photo(id))throw new Error('Foto articolo assente.');}
for(const p of catalog.places)if(!catalog.municipalities.some(t=>t.id===p.municipalityId))throw new Error('Comune luogo assente.');
for(const g of catalog.galleries){if(!catalog.places.some(p=>p.id===g.placeId))throw new Error('Luogo galleria assente.');for(const i of g.images)if(!photo(i.photoId)||(i.thumbnail&&!photo(i.thumbnail)))throw new Error('Foto galleria assente.');}
