// Supabase Postgres database layer (owner order 19 Dec 2026: database Supabase).
// Worker -> Supabase PostgREST RPC `neio_query(sql, params)` (supabase/schema.sql).
// The RPC is SECURITY DEFINER and EXECUTE is granted ONLY to service_role, so the
// SUPABASE_SERVICE_ROLE_KEY secret is the only way in. Never put that key in code/chat.
// This adapter keeps the old D1-style prepare().bind().first()/all()/run() shape so
// route code did not change; SQLite-isms are translated to Postgres here.
const NO_ID = new Set(['sessions', 'password_resets', 'settings', 'tools_config', 'post_categories']);

export function translateSql(sql) {
  let s = String(sql).trim().replace(/;+\s*$/, '');
  s = s.replace(/datetime\('now','\+(\d+) (hour|hours|day|days)'\)/g,
    (_, n, u) => `now() + interval '${n} ${u.startsWith('hour') ? 'hours' : 'days'}'`);
  s = s.replace(/datetime\('now'\)/g, 'now()');
  s = s.replace(/\bLIKE\b/g, 'ILIKE'); // SQLite LIKE is case-insensitive (ASCII), Postgres ILIKE matches
  if (/^INSERT OR IGNORE INTO/i.test(s)) {
    s = s.replace(/^INSERT OR IGNORE INTO/i, 'INSERT INTO');
    if (!/ON CONFLICT/i.test(s)) s += ' ON CONFLICT DO NOTHING';
  }
  s = s.replace(/^INSERT OR REPLACE INTO/i, 'INSERT INTO');
  return s;
}

function withReturning(s) {
  const m = s.match(/^INSERT INTO\s+"?(\w+)"?/i);
  if (!m || NO_ID.has(m[1].toLowerCase()) || /RETURNING/i.test(s)) return s;
  // Plain INSERT ... RETURNING id: live RPC (purana version) ise
  // `with _r as (insert ... returning id) select ... from _r` mein wrap karta hai.
  // Worker-side CTE form (WITH _ins AS ...) live RPC ke select/with branch mein
  // ja kar FROM (WITH ...) ban jata tha aur signup 500 deta tha. Ye form dono
  // RPC versions par valid hai, Supabase mein kuch run karne ki zaroorat nahi.
  return s + ' RETURNING id';
}

export function createDb(env, fetchFn = fetch) {
  const base = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  async function query(sql, params) {
    if (!base || !key) throw new Error('Supabase not configured: SUPABASE_URL var + SUPABASE_SERVICE_ROLE_KEY secret required');
    const res = await fetchFn(`${base}/rest/v1/rpc/neio_query`, {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ q: withReturning(translateSql(sql)), params: params.map(v => v === undefined ? null : v) }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`Supabase query failed (${res.status}): ${data?.message || 'unknown error'}`);
    return data; // {rows:[...], changes:n}
  }
  async function queryRaw(sql) {
    if (!base || !key) throw new Error('Supabase not configured');
    const res = await fetchFn(`${base}/rest/v1/rpc/neio_query`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ q: sql, params: [] }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`Supabase query failed (${res.status}): ${data?.message || 'unknown error'}`);
    return data;
  }
  return {
    // Raw exact SQL (seed import): no SQLite translation, no RETURNING append.
    async raw(sql) { return queryRaw(sql); },
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) { params = args; return stmt; },
        async first() { const r = await query(sql, params); return r.rows?.[0] ?? null; },
        async all() { const r = await query(sql, params); return { results: r.rows ?? [] }; },
        async run() {
          const r = await query(sql, params);
          return { meta: { last_row_id: r.rows?.[0]?.id ?? null, changes: r.changes ?? 0 } };
        },
      };
      return stmt;
    },
  };
}
