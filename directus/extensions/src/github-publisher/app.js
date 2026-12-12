import { defineOperationApp } from '@directus/extensions-sdk';
export default defineOperationApp({
  id:'github-publisher',name:'GitHub Publisher',icon:'publish',
  description:'Esporta il grafo pubblico e prepara un commit atomico. Pubblicazione disabilitata per default.',
  overview:({dryRun})=>[{label:'Modalità',text:dryRun!==false?'Simulazione':'Pubblicazione (richiede abilitazione ambiente)'}],
  options:[{field:'dryRun',name:'Simulazione senza scritture GitHub',type:'boolean',schema:{default_value:true},meta:{interface:'boolean',width:'full'}}],
});
