export function directusClient(base, token, { writable = false } = {}) {
  const url = new URL(base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw new Error('DIRECTUS_URL non valido.');
  if (!token) throw new Error('Token Directus assente.');
  async function request(path, { method = 'GET', body, binary = false } = {}) {
    if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Percorso API non valido.');
    if (!writable && method !== 'GET') throw new Error('Client esportazione in sola lettura.');
    const response = await fetch(`${base.replace(/\/$/, '')}${path}`, {
      method, redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error(`Directus ${method} ${path.split('?')[0]}: HTTP ${response.status}`);
    if (response.status === 204) return undefined;
    if (binary) return Buffer.from(await response.arrayBuffer());
    return (await response.json()).data;
  }
  async function all(collection, fields, filter) {
    const result = [];
    for (let offset = 0; ; ) {
      const query = new URLSearchParams({ fields: fields.join(','), limit: '100', offset: String(offset), sort: 'id' });
      if (filter) query.set('filter', JSON.stringify(filter));
      const rows = await request(`${collection.startsWith('directus_') ? '/' + collection.slice(9) : '/items/' + collection}?${query}`);
      if (!Array.isArray(rows)) throw new Error('Risposta API inattesa.');
      if (!rows.length) return result;
      if (rows.some(row => result.some(old => old.id === row.id))) throw new Error('Paginazione Directus non avanza.');
      result.push(...rows); offset += rows.length;
    }
  }
  return { request, all };
}
