/** Solo diagnostica: nessun payload, header o oggetto errore grezzo viene stampato. */
export function sanitize(value: string): string {
  let text=value;
  const secrets=Object.entries(process.env).filter(([key,v]) => /token|password|secret|credential|api_?key/i.test(key) && v)
    .map(([,v]) => v!).sort((a,b) => b.length-a.length);
  for (const secret of secrets) for (const form of new Set([secret,encodeURIComponent(secret),JSON.stringify(secret).slice(1,-1)]))
    text=text.split(form).join('[OMESSO]');
  text=text.replace(/https?:\/\/[^\s<>"']+/gi,raw => {
    try { const url=new URL(raw); url.username=''; url.password=''; url.search=''; url.hash=''; return url.toString(); }
    catch { return '[URL OMESSO]'; }
  });
  text=text.replace(/\b(Bearer|Basic)\s+[^\s,"'}]+/gi,'$1 [OMESSO]')
    .replace(/["']?(?:authorization|proxy-authorization|cookie|set-cookie)["']?\s*[:=]\s*[^\r\n}]+/gi,'[HEADER OMESSO]')
    .replace(/(["']?(?:access_token|refresh_token|token|password|passwd|secret|client_secret|(?:x[-_])?api[-_]?key|credentials?)["']?\s*[:=]\s*)("(?:\\.|[^"\\])*"|'[^']*'|[^\s,;}]+)/gi,'$1[OMESSO]')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').replace(/[\x00-\x1f\x7f]/g,' ');
  return text.slice(0,1600);
}
function record(value: unknown): Record<string,unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string,unknown> : {};
}
export function remoteFailure(error: unknown, context: string): Error {
  const root=record(error), response=record(root.response);
  const status=response.status ?? root.status;
  const http=typeof status === 'number' && Number.isInteger(status) ? String(status):'non disponibile (nessuna risposta HTTP)';
  const errors=Array.isArray(root.errors) ? root.errors.slice(0,5):[];
  const messages=errors.map(value => {
    const item=record(value), extensions=record(item.extensions), code=extensions.code;
    const details=['collection','field','reason'].flatMap(key => typeof extensions[key] === 'string' ? [`${key}: ${extensions[key]}`]:[]);
    return `${typeof code === 'string' ? `[${code}] `:''}${typeof item.message === 'string' ? item.message:'Errore Directus senza messaggio'}${details.length ? ` (${details.join('; ')})`:''}`;
  });
  if (!messages.length) messages.push(typeof root.message === 'string' && root.message ? root.message:'Errore remoto senza messaggio leggibile');
  // Non allegare cause/response: potrebbero contenere credenziali.
  return new Error(sanitize(`${context} — HTTP ${http} — ${messages.join(' | ')}`));
}
export function progress(phase: string, index: number, total: number, target: string): void {
  console.log(sanitize(`[${phase} ${index}/${total}] ${target}`));
}
export function diagnostic(message: string): void { console.log(sanitize(message)); }

/** Proiezione delle proprietà richieste; nessuna normalizzazione del confronto. */
export function differences(actual: unknown, expected: unknown, path=''): string[] {
  if (/(?:^|\.)(?:token|password|secret|authorization|credentials?)(?:\.|$)/i.test(path))
    return JSON.stringify(actual) === JSON.stringify(expected) ? []:[`${path}: atteso=[OMESSO]; rilevato=[OMESSO]`];
  if (expected !== null && typeof expected === 'object' && !Array.isArray(expected)) {
    if (actual === null || typeof actual !== 'object') {
      if (!Object.keys(expected).length) return [];
      return [`${path}: atteso=${sanitize(JSON.stringify(expected))}; rilevato=${show(actual)}`];
    }
    return Object.entries(expected).flatMap(([key,value]) => differences(
      (actual as Record<string,unknown>)[key],value,path ? `${path}.${key}`:key));
  }
  const canonical=(value: unknown): string => {
    if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
    if (value !== null && typeof value === 'object') return `{${Object.entries(value).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
    return JSON.stringify(value ?? null);
  };
  return canonical(actual) === canonical(expected) ? []:[`${path}: atteso=${show(expected)}; rilevato=${show(actual)}`];
}
function show(value: unknown): string {
  if (value === undefined) return '<proprietà assente>';
  return sanitize(JSON.stringify(value));
}
export function incompatibility(target: string, actual: unknown, expected: unknown): void {
  diagnostic(`[Incompatibilità] ${target}`);
  for (const line of differences(actual,expected)) diagnostic(`  ${line}`);
}
