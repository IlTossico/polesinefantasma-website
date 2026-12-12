import type{APIRoute}from'astro';import{locations,viewBox}from'../lib/map';
export const GET:APIRoute=()=>new Response(JSON.stringify({projection:'EPSG:32632',viewBox,locations}),{headers:{'Content-Type':'application/json; charset=utf-8'}});
