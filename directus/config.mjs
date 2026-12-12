import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const directory = fileURLToPath(new URL('./config/', import.meta.url));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const load = name => JSON.parse(readFileSync(`${directory}/${name}.json`, 'utf8'));
const settingsKeys = ['project_name','project_descriptor','project_color','default_language','default_appearance',
  'default_theme_light','default_theme_dark','theme_light_overrides','theme_dark_overrides','custom_css','module_bar',
  'basemaps','storage_asset_transform','storage_asset_presets','custom_aspect_ratios','default_save_action',
  'public_registration','public_registration_verify_email','public_registration_email_filter','public_registration_role',
  'project_logo','public_foreground','public_background','public_favicon','public_note',
  'auth_login_attempts','auth_password_policy','storage_default_folder','default_exports_folder',
  'collaborative_editing_enabled','mcp_enabled','mcp_allow_deletes','mcp_system_prompt_enabled',
  'mcp_oauth_enabled','mcp_oauth_dcr_enabled','mcp_oauth_cimd_enabled','product_updates',
  'project_url','report_error_url','report_bug_url','report_feature_url','visual_editor_urls','preview_base_url',
  'mcp_prompts_collection','mcp_system_prompt','ai_system_prompt','ai_openai_compatible_base_url',
  'ai_openai_compatible_name','ai_openai_compatible_models','ai_openai_allowed_models',
  'ai_anthropic_allowed_models','ai_google_allowed_models','ai_openrouter_models',
  'ai_translation_default_model','ai_translation_glossary','ai_translation_style_guide'];
const brandingKeys = ['project_logo','public_foreground','public_background','public_favicon'];
const presetKeys = ['bookmark','role','collection','search','layout','layout_query','layout_options',
  'refresh_interval','filter','icon','color'];
const operationalTypes = new Set(['exec','item-read','item-update','item-create','condition','transform','mail','github-publisher']);
function extensionHashes(folder, manifest) {
  const paths=manifest['directus:extension'].path;
  const digest=p=>createHash('sha256').update(readFileSync(new URL(`./extensions/${folder}/${p}`,import.meta.url))).digest('hex');
  return typeof paths==='string'?digest(paths):Object.fromEntries(Object.entries(paths).map(([key,p])=>[key,digest(p)]));
}
const pick = (row, keys) => Object.fromEntries(keys.filter(k => row[k] !== undefined).map(k => [k, row[k]]));

// Recipient addresses belong in the private recovery archive, never in Git.
function portableOperation(operation) {
  const copy = structuredClone(operation);
  if (copy.type === 'mail') for (const key of ['to','cc','bcc','from','replyTo']) {
    if (copy.options?.[key] && /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(JSON.stringify(copy.options[key])))
      copy.options[key] = { $private: `mail/${copy.id}/${key}` };
  }
  return copy;
}
function resolvePrivate(value, bindings) {
  if (Array.isArray(value)) return value.map(v => resolvePrivate(v, bindings));
  if (value && typeof value === 'object') {
    if (Object.keys(value).length === 1 && typeof value.$private === 'string') {
      if (bindings[value.$private] === undefined) throw new Error(`Mappare ${value.$private} in DIRECTUS_CONFIG_PRIVATE prima del ripristino.`);
      return bindings[value.$private];
    }
    return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,resolvePrivate(v,bindings)]));
  }
  return value;
}

// Configuration only; /users/me supplies only the opaque ID for anonymous preset bindings.
function sanitize(value) {
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) {
    const url = new URL(value);
    if (url.username || url.password || [...url.searchParams.keys()].some(k => /token|key|secret|password/i.test(k)))
      throw new Error('URL con credenziali non esportabile.');
  }
  if (Array.isArray(value)) return value.map(sanitize);
  if (!value || typeof value !== 'object') return value;
  const result = {};
  for (const [key, val] of Object.entries(value)) {
    if (/^(password|token|secret|authorization|credentials)$|(?:^|_)(?:api_key|access_token|refresh_token|license_key|license_token|mapbox_key)$/i.test(key) && val)
      throw new Error(`Configurazione con segreti non esportabile: ${key}`);
    if (key === 'coordinates') throw new Error('Geometria concreta nella configurazione: acquisizione bloccata.');
    result[key] = sanitize(val);
  }
  return result;
}

function client(readOnly) {
  const base = process.env.DIRECTUS_URL;
  const token = process.env.DIRECTUS_TOKEN;
  if (!base || !token) throw new Error('Impostare DIRECTUS_URL e DIRECTUS_TOKEN nell’ambiente.');
  const url = new URL(base);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw new Error('DIRECTUS_URL non valido.');
  return async (method, path, body) => {
    if (readOnly && method !== 'GET') throw new Error('Acquisizione in sola lettura.');
    const response = await fetch(`${base.replace(/\/$/, '')}${path}`, {
      method, redirect: 'error', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error(`API ${method} ${path.split('?')[0]}: HTTP ${response.status}`);
    if (response.status === 204) return undefined;
    return (await response.json()).data;
  };
}

async function capture() {
  const api = client(true);
  const names = ['schema/snapshot','flows','operations','roles','policies','permissions','access','presets','folders','extensions','settings','dashboards','panels','translations'];
  const values = await Promise.all(names.map(name => api('GET', `/${name}${name.includes('/') || name === 'settings' ? '' : '?limit=-1'}`)));
  const data = Object.fromEntries(names.map((name, i) => [name, values[i]]));
  for (const op of data.operations) if (!operationalTypes.has(op.type)) throw new Error(`Revisione necessaria per operazione ${op.type}`);
  if (data.access.some(a => a.user)) throw new Error('Assegnazioni personali presenti: richiedono una mappatura locale separata.');
  const operator = await api('GET', '/users/me?fields=id');
  const bindings = new Map([[operator.id, 'capture_operator']]);
  for (const p of data.presets) if (p.user && !bindings.has(p.user)) bindings.set(p.user, `account_${bindings.size}`);
  const schema = sanitize(data['schema/snapshot']);
  for (const f of schema.fields) if (f.meta) delete f.meta.id;
  for (const r of schema.relations) if (r.meta) delete r.meta.id;
  const config = sanitize({
    format: 3, directus: schema.directus, vendor: schema.vendor,
    flows: data.flows.map(f => pick(f, ['id','name','icon','color','description','status','trigger','accountability','options','operation','folder'])),
    operations: data.operations.map(portableOperation).map(o => pick(o, ['id','name','key','type','position_x','position_y','options','resolve','reject','flow'])),
    roles: data.roles.map(r => pick(r, ['id','name','icon','description','parent'])),
    policies: data.policies.map(p => pick(p, ['id','name','icon','description','ip_access','enforce_tfa','admin_access','app_access'])),
    permissions: data.permissions.filter(p => !p.system).map(p => pick(p, ['collection','action','permissions','validation','presets','fields','policy'])),
    access: data.access.map(a => pick(a, ['role','policy','sort'])),
    presets: data.presets.filter(p => !p.user).map(p => pick(p, presetKeys)),
    personal_presets: data.presets.filter(p => p.user).map(p => ({ binding: bindings.get(p.user), ...pick(p, presetKeys) })),
    folders: data.folders.map(f => pick(f, ['id','name','parent','type'])),
    translations: data.translations.map(t => pick(t, ['language','key','value'])),
    dashboards: data.dashboards.map(d => pick(d, ['id','name','icon','note','color'])),
    panels: data.panels.map(p => pick(p, ['id','dashboard','name','icon','color','show_header','note','type','position_x','position_y','width','height','options'])),
    settings: pick(data.settings, settingsKeys),
    pending_extensions: data.extensions.some(e=>e.meta.folder==='github-publisher')?[]:[(()=>{
      const manifest=JSON.parse(readFileSync(new URL('./extensions/github-publisher/package.json',import.meta.url),'utf8'));
      return {folder:'github-publisher',name:manifest.name,version:manifest.version,enabled:true,sha256:extensionHashes('github-publisher',manifest)};
    })()],
    extensions: data.extensions.map(e => {
      const path = new URL(`./extensions/${e.meta.folder}/`, import.meta.url);
      const manifest = JSON.parse(readFileSync(new URL('package.json', path), 'utf8'));
      if (manifest.name !== e.schema.name || manifest.version !== e.schema.version) throw new Error('Versione locale estensione diversa dal live.');
      return { folder: e.meta.folder, name: manifest.name, version: manifest.version, enabled: e.meta.enabled,
        sha256: extensionHashes(e.meta.folder,manifest) };
    }),
  });
  const serialized = JSON.stringify({ schema, config });
  if ([...bindings.keys()].some(id => serialized.includes(id)) || /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(serialized))
    throw new Error('Riferimenti personali nella configurazione: anonimizzare prima di acquisire.');
  mkdirSync(directory, { recursive: true });
  writeFileSync(`${directory}/schema.json`, JSON.stringify(schema, null, 2) + '\n');
  writeFileSync(`${directory}/instance.json`, JSON.stringify(config, null, 2) + '\n');
  console.log(JSON.stringify({ collections: schema.collections.length, fields: schema.fields.length, relations: schema.relations.length,
    flows: config.flows.length, operations: config.operations.length, extensions: config.extensions.length,
    personalPresets: config.personal_presets.length, presetBindings: [...new Set(config.personal_presets.map(p => p.binding))] }));
}

async function restore(args) {
  const schema = load('schema'), config = load('instance');
  const fingerprint = hash({ schema, config });
  console.log(`Configurazione senza contenuti. Impronta: ${fingerprint}`);
  if (!args.includes('--execute')) return;
  if (args[args.indexOf('--confirm') + 1] !== fingerprint || !args.includes('--confirm')) throw new Error('Confermare l’impronta con --confirm.');
  // Resolve every private binding before issuing any mutation, including schema/apply.
  const privateBindings = JSON.parse(process.env.DIRECTUS_CONFIG_PRIVATE ?? '{}');
  const operations = config.operations.map(o => ({ ...o, options: resolvePrivate(o.options, privateBindings) }));
  const api = client(false);
  const current = await api('GET', '/schema/snapshot');
  if (current.directus !== schema.directus || current.vendor !== schema.vendor) throw new Error('Versione Directus o database incompatibili.');
  if (current.collections.length) throw new Error('Ripristino consentito soltanto su istanza senza collezioni applicative. Nessun aggiornamento o reset del live.');
  const permissionsBefore = await api('GET', '/permissions?limit=-1');
  const flowsBefore = await api('GET', '/flows?limit=-1');
  if (permissionsBefore.some(p => !p.system) || flowsBefore.length)
    throw new Error('Istanza con permessi applicativi o Flow preesistenti: revisione necessaria prima del ripristino.');
  const operator = await api('GET', '/users/me?fields=id');
  const presetUsers = { capture_operator: operator.id, ...JSON.parse(process.env.DIRECTUS_PRESET_USERS ?? '{}') };
  for (const p of config.personal_presets ?? []) if (!presetUsers[p.binding])
    throw new Error(`Mappare ${p.binding} in DIRECTUS_PRESET_USERS prima del ripristino.`);
  for (const key of brandingKeys) if (config.settings[key]) {
    const files = await api('GET', `/files?fields=id&filter[id][_eq]=${encodeURIComponent(config.settings[key])}`);
    if (!files.length) throw new Error(`Ripristinare prima via API il file grafico referenziato da ${key}, con lo stesso UUID.`);
  }
  const installed = await api('GET', '/extensions?limit=-1');
  for (const e of [...config.extensions,...(config.pending_extensions??[])]) {
    const manifest=JSON.parse(readFileSync(new URL(`./extensions/${e.folder}/package.json`,import.meta.url),'utf8'));
    if (JSON.stringify(extensionHashes(e.folder,manifest)) !== JSON.stringify(e.sha256))
      throw new Error(`Compilato locale modificato: riacquisire la configurazione dopo la revisione di ${e.name}.`);
    const remote = installed.find(x => x.schema?.name === e.name);
    if (!remote || remote.schema.version !== e.version || remote.meta.enabled !== e.enabled) throw new Error(`Installare prima l’estensione ${e.name} ${e.version}.`);
  }
  const diff = await api('POST', '/schema/diff', schema);
  if (diff?.diff) await api('POST', '/schema/apply', diff);
  const roleMap = new Map(), policyMap = new Map();
  const policies = await api('GET', '/policies?limit=-1');
  for (const p of config.policies) {
    const existing = policies.find(x => x.name === p.name && x.admin_access === p.admin_access);
    if (existing) { policyMap.set(p.id, existing.id); await api('PATCH', `/policies/${existing.id}`, { ...p, id: existing.id }); }
    else { await api('POST', '/policies', p); policyMap.set(p.id, p.id); }
  }
  const roles = await api('GET', '/roles?limit=-1');
  const pending = [...config.roles];
  while (pending.length) {
    const index = pending.findIndex(r => !r.parent || roleMap.has(r.parent));
    if (index < 0) throw new Error('Gerarchia ruoli non valida.');
    const [r] = pending.splice(index, 1), existing = roles.find(x => x.name === r.name);
    const body = { ...r, parent: r.parent ? roleMap.get(r.parent) : null };
    if (existing) { roleMap.set(r.id, existing.id); await api('PATCH', `/roles/${existing.id}`, { ...body, id: existing.id }); }
    else { await api('POST', '/roles', body); roleMap.set(r.id, r.id); }
  }
  const links = await api('GET', '/access?limit=-1');
  // Role IDs also occur in native Run Script guards, filters and manual trigger options.
  const remap = value => {
    if (typeof value === 'string') {
      for (const [from, to] of [...roleMap, ...policyMap]) value = value.replaceAll(from, to);
      return value;
    }
    if (Array.isArray(value)) return value.map(remap);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, remap(v)]));
    return value;
  };
  for (const a of config.access) {
    const body = { ...a, role: a.role ? roleMap.get(a.role) : null, policy: policyMap.get(a.policy) };
    if (!links.some(x => !x.user && x.role === body.role && x.policy === body.policy)) await api('POST', '/access', body);
  }
  const existingPermissions = await api('GET', '/permissions?limit=-1');
  for (const p of config.permissions) {
    const body = remap(p);
    const old = existingPermissions.find(x => !x.system && x.policy === body.policy && x.collection === p.collection && x.action === p.action);
    await api(old ? 'PATCH' : 'POST', old ? `/permissions/${old.id}` : '/permissions', body);
  }
  const folders = await api('GET', '/folders?limit=-1');
  const remaining = config.folders.filter(f => !folders.some(x => x.id === f.id));
  const available = new Set(folders.map(f => f.id));
  while (remaining.length) {
    const i = remaining.findIndex(f => !f.parent || available.has(f.parent));
    if (i < 0) throw new Error('Gerarchia cartelle non valida.');
    const [f] = remaining.splice(i, 1); await api('POST', '/folders', f); available.add(f.id);
  }
  for (const f of config.flows) await api('POST', '/flows', { ...remap(f), status: 'inactive', operation: null });
  for (const o of operations) await api('POST', '/operations', { ...remap(o), resolve: null, reject: null });
  for (const o of config.operations) await api('PATCH', `/operations/${o.id}`, { resolve: o.resolve, reject: o.reject });
  for (const f of config.flows) await api('PATCH', `/flows/${f.id}`, { status: f.status, operation: f.operation });
  for (const d of config.dashboards ?? []) await api('POST', '/dashboards', d);
  for (const p of config.panels ?? []) await api('POST', '/panels', p);
  for (const p of config.presets) await api('POST', '/presets', { ...p, role: p.role ? roleMap.get(p.role) : null, user: null });
  for (const { binding, ...p } of config.personal_presets ?? [])
    await api('POST', '/presets', { ...remap(p), user: presetUsers[binding] });
  for (const t of config.translations ?? []) await api('POST', '/translations', t);
  const settings = { ...config.settings };
  if (settings.public_registration_role) settings.public_registration_role = roleMap.get(settings.public_registration_role);
  await api('PATCH', '/settings', settings);
  console.log('Configurazione applicata. Nessun contenuto, account, file o valore geografico importato.');
}

try {
  const [command = 'plan', ...args] = process.argv.slice(2);
  if (command === 'capture') await capture();
  else if (command === 'plan' || command === 'restore') await restore(command === 'plan' ? [] : args);
  else throw new Error('Comandi: capture, plan, restore [--execute --confirm IMPRONTA].');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Operazione interrotta.');
  process.exitCode = 1;
}
