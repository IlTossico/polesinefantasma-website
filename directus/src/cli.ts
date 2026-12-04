import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { buildModel, editorialPresets, articleBookmarks } from './model.ts';
import { buildPlan, articleTemplate, branchFile, root, sveltiaRef } from './source.ts';
import { connect } from './api.ts';
import { configure, configureFlows, configureEditorial, digest, importItems, orderedItems } from './operations.ts';
import { buildFlows, photoFolder, importFolder } from './flows.ts';
import { sanitize } from './diagnostics.ts';
import { prepareReset } from './reset-plan.ts';

async function main(): Promise<void> {
  const [command='plan',...args] = process.argv.slice(2);
  const value = (flag: string): string | undefined => { const i=args.indexOf(flag); return i < 0 ? undefined : args[i+1]; };
  if (args.includes('--execute') && ['configure','editorial','import'].includes(command))
    throw new Error('Procedura storica disabilitata: usare npm run restore per la configurazione live. Nessuna importazione o migrazione implicita.');
  if (!['plan','configure','editorial','import','snapshot','reset-plan'].includes(command)) throw new Error('Comando non riconosciuto.');
  if (command === 'reset-plan') {
    if (args.includes('--execute')) throw new Error('reset-plan non ammette esecuzione remota.');
    const inventory=value('--inventory'), output=value('--output');
    if (!inventory || !output) throw new Error('Specificare --inventory e --output per il manifest offline.');
    const manifest=prepareReset(JSON.parse(readFileSync(resolve(inventory),'utf8').replace(/^\uFEFF/,'')),buildModel(articleTemplate()));
    const path=resolve(output); mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,JSON.stringify(manifest,null,2)+'\n',{encoding:'utf8',flag:'wx'});
    console.log('Manifest offline preparato. Nessuna cancellazione implementata o eseguita.'); return;
  }
  if (command === 'snapshot') {
    if (!args.includes('--execute')) throw new Error('Snapshot remoto: richiede --execute.');
    const path = resolve(value('--output') ?? 'exports/schema-final.json');
    mkdirSync(dirname(path),{recursive:true});
    const result = await connect().snapshot();
    writeFileSync(path,JSON.stringify(result,null,2)+'\n',{encoding:'utf8',flag:'wx'});
    console.log('Snapshot esportato; nessun file preesistente sovrascritto.'); return;
  }
  const model = buildModel(articleTemplate());
  const plan = buildPlan();
  orderedItems(plan,model);
  const flows=buildFlows();
  const fingerprint = digest({model,plan,flows,photoFolder,importFolder,presets:editorialPresets(),bookmarks:articleBookmarks()});
  console.log(JSON.stringify({branch:'feat/directus-cms',sveltia:sveltiaRef,impronta:fingerprint,
    collezioni:model.collections.length,campi:model.fields.length,relazioni:model.relations.length,flow:flows.length,
    file:plan.assets.length,record:Object.fromEntries(Object.entries(plan.rows).map(([k,v]) => [k,v.length])),avvisi:plan.warnings},null,2));
  const output = value('--output');
  if (output) {
    const path=resolve(output); mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,JSON.stringify({model,plan,flows,photoFolder,importFolder,presets:editorialPresets(),bookmarks:articleBookmarks(),sveltiaConfig:branchFile('static/admin/config.js')},null,2)+'\n',{encoding:'utf8',flag:'wx'});
  }
  if (!args.includes('--execute')) { console.log('Solo piano locale. Nessun accesso a Directus.'); return; }
  if (command === 'plan') throw new Error('plan non ammette --execute.');
  if (value('--confirm') !== fingerprint) throw new Error('Passare --confirm con l’impronta del piano appena revisionato.');
  const currentBranch = (await import('node:child_process')).execFileSync('git',['branch','--show-current'],{cwd:root,encoding:'utf8'}).trim();
  if (currentBranch !== 'feat/directus-cms') throw new Error('Branch attivo diverso da feat/directus-cms.');
  const api=connect();
  if (command === 'configure') { await configure(api,model); await configureFlows(api,flows); await configureEditorial(api,model,flows); }
  else if (command === 'editorial') await configureEditorial(api,model,flows);
  else await importItems(api,plan,model);
}
main().catch((error: unknown) => {
  // Non stampare errori dell’SDK: possono contenere header, payload e credenziali.
  console.error('Operazione interrotta: la configurazione potrebbe essere parziale. Nessun rollback o ripristino automatico eseguito.');
  if (error instanceof Error && !('stdout' in error) && !('stderr' in error)) console.error(sanitize(error.message));
  process.exitCode=1;
});
