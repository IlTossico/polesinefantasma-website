import { defineOperationApi } from '@directus/extensions-sdk';
import { publish, serialized } from './publish.mjs';
export default defineOperationApi({
  id:'github-publisher',
  handler:async({dryRun=true},{env,logger})=>serialized(async()=>{
    try{return await publish({env:{...env,...process.env},dryRun});}
    catch{logger.error('GitHub Publisher: esportazione fallita; nessun dato riservato registrato.');throw new Error('GitHub Publisher: esportazione fallita. Verificare configurazione, API e permessi; ripetere manualmente o attendere la riconciliazione.');}
  }),
});
