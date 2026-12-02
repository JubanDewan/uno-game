const ALLOWED_ORIGIN = 'https://jubandewan.github.io/uno-game/'; // Ganti dengan domain hostingmu, mis. 'https://uno-kamu.pages.dev'

function cors(origin) {
  const allow = ALLOWED_ORIGIN === '*' ? '*' : (origin === ALLOWED_ORIGIN ? origin : '');
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, If-None-Match',
    'Access-Control-Expose-Headers': 'ETag',
  };
}

function json(data, status = 200, extraHeaders = {}, origin = '*') {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), 'Content-Type': 'application/json', ...extraHeaders },
  });
}

/* ===== Base64URL & JWT (HS256 & RS256 via Web Crypto) ===== */
const enc = new TextEncoder();
const dec = new TextDecoder();

function b64u(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = '';
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uJson(obj) {
  return b64u(enc.encode(JSON.stringify(obj)));
}

function b64uDecode(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function signHS256(payload, secret) {
  const head = b64uJson({ alg: 'HS256', typ: 'JWT' });
  const body = b64uJson(payload);
  const data = `${head}.${body}`;
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return `${data}.${b64u(sig)}`;
}

async function verifyHS256(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const ok = await crypto.subtle.verify('HMAC', key, b64uDecode(sig), enc.encode(`${head}.${body}`));
  if (!ok) return null;
  const payload = JSON.parse(dec.decode(b64uDecode(body)));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

/* ===== Google Service Account Access Token (cached in isolate) ===== */
let cachedGoogleToken = { token: '', exp: 0 };

function pemToArrayBuffer(pem) {
  const clean = pem.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const bin = atob(clean);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

async function getGoogleAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cachedGoogleToken.token && cachedGoogleToken.exp > now + 120) {
    return cachedGoogleToken.token;
  }
  const head = b64uJson({ alg: 'RS256', typ: 'JWT' });
  const claim = b64uJson({
    iss: env.FIREBASE_CLIENT_EMAIL,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const unsigned = `${head}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${b64u(sig)}`,
  });
  const data = await res.json();
  if (!res.ok) throw new Error('Google OAuth error: ' + (data.error_description || res.status));
  cachedGoogleToken = { token: data.access_token, exp: now + (data.expires_in || 3600) };
  return cachedGoogleToken.token;
}

/* ===== Firestore REST Helpers ===== */
function toFsVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsVal) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFsVal(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function fromFsVal(v) {
  if (!v) return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFsVal);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = fromFsVal(val);
    return out;
  }
  return null;
}

function fromFsDoc(doc) {
  const out = {};
  for (const [k, val] of Object.entries(doc.fields || {})) out[k] = fromFsVal(val);
  out._id = doc.name.split('/').pop();
  return out;
}

function toFsFields(obj) {
  const fields = {};
  for (const [k, val] of Object.entries(obj)) {
    if (k !== '_id' && val !== undefined) fields[k] = toFsVal(val);
  }
  return fields;
}

const fsBase = (env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const fsDocName = (env, path) => `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;

async function fsGet(env, path, tx = null) {
  const token = await getGoogleAccessToken(env);
  const url = `${fsBase(env)}/${path}${tx ? `?transaction=${encodeURIComponent(tx)}` : ''}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Firestore read error');
  return fromFsDoc(data);
}

async function fsSet(env, path, obj) {
  const token = await getGoogleAccessToken(env);
  const res = await fetch(`${fsBase(env)}/${path}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFsFields(obj) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Firestore write error');
  return fromFsDoc(data);
}

async function fsAdd(env, colPath, obj) {
  const token = await getGoogleAccessToken(env);
  const res = await fetch(`${fsBase(env)}/${colPath}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFsFields(obj) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Firestore add error');
  return fromFsDoc(data);
}

async function fsDelete(env, path) {
  const token = await getGoogleAccessToken(env);
  await fetch(`${fsBase(env)}/${path}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function fsList(env, colPath, pageSize = 100) {
  const token = await getGoogleAccessToken(env);
  const res = await fetch(`${fsBase(env)}/${colPath}?pageSize=${pageSize}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return [];
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Firestore list error');
  return (data.documents || []).map(fromFsDoc);
}

async function fsQuery(env, parentPath, structuredQuery) {
  const token = await getGoogleAccessToken(env);
  const target = parentPath ? `${fsBase(env)}/${parentPath}:runQuery` : `${fsBase(env)}:runQuery`;
  const res = await fetch(target, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery }),
  });
  const rows = await res.json();
  if (!res.ok) throw new Error(rows[0]?.error?.message || 'Firestore query error');
  return rows.filter((r) => r.document).map((r) => fromFsDoc(r.document));
}

async function fsTransaction(env, fn) {
  const token = await getGoogleAccessToken(env);
  for (let attempt = 0; attempt < 4; attempt++) {
    const beginRes = await fetch(`${fsBase(env)}:beginTransaction`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ options: { readWrite: {} } }),
    });
    const { transaction } = await beginRes.json();
    const writes = [];
    const ctx = {
      get: (path) => fsGet(env, path, transaction),
      set: (path, obj) => writes.push({ update: { name: fsDocName(env, path), fields: toFsFields(obj) } }),
      delete: (path) => writes.push({ delete: fsDocName(env, path) }),
    };
    const result = await fn(ctx);
    const commitRes = await fetch(`${fsBase(env)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction, writes }),
    });
    if (commitRes.ok) return result;
    if (commitRes.status !== 409) {
      const err = await commitRes.json();
      throw new Error(err.error?.message || 'Transaction failed');
    }
  }
  throw new Error('Server sibuk, coba lagi');
}

/* ===== Server-Side UNO Rules & Hidden-Hand Sanitizer ===== */
const COL = { R: 'Merah', Y: 'Kuning', G: 'Hijau', B: 'Biru' };
const COLORS = ['#e5383b', '#f5b700', '#27a05b', '#2f6fdb', '#8e44ad', '#e67e22', '#16a085', '#34495e'];
const UNRE = /^@[a-z0-9_]{3,16}$/;

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const mkDeck = () => {
  const d = [];
  for (const c of 'RYGB') {
    d.push(c + '0');
    for (let i = 1; i < 10; i++) d.push(c + i, c + i);
    for (const v of 'SRD') d.push(c + v, c + v);
  }
  for (let i = 0; i < 4; i++) d.push('WW', 'WF');
  return shuffle(d);
};

const lab = (c) => ({ S: '⊘', R: '⇄', D: '+2', W: 'W', F: '+4' }[c.slice(1)] || c.slice(1));
const nm = (c, col) => (c[0] === 'W' ? (c === 'WF' ? '+4' : 'Wild') + ' (' + COL[col] + ')' : COL[c[0]] + ' ' + lab(c));
const top = (s) => s.discard[s.discard.length - 1];
const ok = (s, c) => c[0] === 'W' || c[0] === s.color || c.slice(1) === top(s).slice(1);
const step = (s) => {
  const n = s.players.length;
  do {
    s.turn = (((s.turn + s.dir) % n) + n) % n;
  } while (!s.players[s.turn].hand.length);
};
const adv = (s, k = 1) => {
  for (let i = 0; i < k; i++) step(s);
  s.drew = false;
};
const nxt = (s) => {
  const n = s.players.length;
  let i = s.turn;
  do {
    i = (((i + s.dir) % n) + n) % n;
  } while (!s.players[i].hand.length);
  return s.players[i];
};

function take(s, p, k) {
  for (let i = 0; i < k; i++) {
    if (!s.draw.length) {
      const t = s.discard.pop();
      s.draw = shuffle(s.discard);
      s.discard = [t];
    }
    if (s.draw.length) p.hand.push(s.draw.pop());
  }
}

function eff(s, c) {
  const v = c.slice(1);
  const na = s.players.filter((p) => p.hand.length).length;
  if (c === 'WF') {
    take(s, nxt(s), 4);
    adv(s, 2);
  } else if (v === 'D') {
    take(s, nxt(s), 2);
    adv(s, 2);
  } else if (v === 'S') adv(s, 2);
  else if (v === 'R') {
    s.dir *= -1;
    adv(s, na == 2 && s.players[s.turn].hand.length ? 0 : 1);
  } else adv(s);
}

const nextRank = (s) => Math.max(0, ...s.players.map((q) => q.rank || 0)) + 1;

function deal(s, pid) {
  if (s.host !== pid) throw 'Hanya host yang bisa memulai';
  if (s.players.length < 2) throw 'Minimal 2 pemain';
  s.draw = mkDeck();
  s.dir = 1;
  s.drew = false;
  s.winner = null;
  s.recorded = [];
  const gid = Math.random().toString(36).slice(2, 9);
  s.players.forEach((p) => {
    p.hand = [];
    p.rank = 0;
    p.w = 0;
    p.l = 0;
    p.g = gid;
    p.n = s.players.length;
    take(s, p, 7);
  });
  let c;
  do {
    c = s.draw.pop();
    if (c === 'WF') s.draw.unshift(c);
  } while (c === 'WF');
  s.discard = [c];
  s.color = c[0] === 'W' ? 'RYGB'[(Math.random() * 4) | 0] : c[0];
  const n = s.players.length;
  s.turn = (((Math.random() * n) | 0) + n - 1) % n;
  eff(s, c);
  s.status = 'playing';
  s.log = 'Permainan dimulai! ' + s.players[s.turn].name + ' jalan pertama';
}

function play(s, pid, i, col) {
  const p = s.players[s.turn];
  const c = p && p.hand[i];
  if (s.status !== 'playing' || !p || p.id !== pid || !c) throw 'Bukan giliranmu';
  if (s.drew && i !== p.hand.length - 1) throw 'Hanya kartu yang baru diambil yang boleh dimainkan';
  if (!ok(s, c)) throw 'Kartu tidak cocok';
  if (c[0] === 'W' && !['R', 'Y', 'G', 'B'].includes(col)) throw 'Pilih warna yang valid';
  p.hand.splice(i, 1);
  s.discard.push(c);
  s.color = c[0] === 'W' ? col : c[0];
  s.log = p.name + ' memainkan ' + nm(c, s.color);
  if (!p.hand.length) {
    p.rank = nextRank(s);
    s.log += ' dan selesai di peringkat ' + p.rank + '!';
    const rest = s.players.filter((q) => q.hand.length);
    if (rest.length <= 1) {
      if (rest[0]) {
        rest[0].rank = nextRank(s);
        rest[0].l = 1;
      }
      s.status = 'finished';
      s.winner = p.name;
      return;
    }
  }
  eff(s, c);
}

function drawCard(s, pid) {
  const p = s.players[s.turn];
  if (s.status !== 'playing' || !p || p.id !== pid || s.drew) throw 'Tidak bisa mengambil kartu';
  const n = p.hand.length;
  take(s, p, 1);
  s.log = p.name + ' mengambil kartu';
  if (p.hand.length > n && ok(s, p.hand[n])) s.drew = true;
  else adv(s);
}

function removeP(s, id) {
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return false;
  const p = s.players[i];
  const pl = s.status === 'playing';
  const was = pl && s.turn === i;
  if (pl && p.hand.length) s.draw = shuffle([...s.draw, ...p.hand]);
  s.players.splice(i, 1);
  s.pids = s.pids.filter((x) => x !== id);
  const n = s.players.length;
  if (!pl || !n) {
    s.log = p.name + ' keluar';
    return true;
  }
  if (i < s.turn) s.turn--;
  else if (was) {
    s.turn = (((s.dir > 0 ? i : i - 1) % n) + n) % n;
    s.drew = false;
  }
  s.turn = ((s.turn % n) + n) % n;
  const rest = s.players.filter((q) => q.hand.length);
  if (rest.length <= 1) {
    if (rest[0]) rest[0].rank = nextRank(s);
    s.status = 'finished';
    s.winner = rest[0] ? rest[0].name : p.name;
    s.log = p.name + ' keluar (menyerah)';
  } else {
    if (!s.players[s.turn].hand.length) step(s);
    s.log = p.name + ' keluar dari permainan';
  }
  return true;
}

// Hapus deck & sembunyikan kartu lawan sebelum dikirim ke browser
function sanitizeRoom(s, uid) {
  if (!s) return null;
  const { draw, _id, recorded, ...rest } = s;
  return {
    ...rest,
    drawCount: Array.isArray(draw) ? draw.length : 0,
    players: (s.players || []).map((p) => ({
      ...p,
      hand: p.id === uid ? p.hand : [],
      handCount: Array.isArray(p.hand) ? p.hand.length : 0,
    })),
  };
}

async function computeETag(str) {
  const buf = await crypto.subtle.digest('SHA-1', enc.encode(str));
  return `"${b64u(buf).slice(0, 16)}"`;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '*';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 1. Endpoint publik (tanpa kunci rahasia apa pun)
      if (request.method === 'GET' && path === '/api/public') {
        return json({ googleClientId: env.GOOGLE_CLIENT_ID || '' }, 200, {}, origin);
      }

      // 2. Login Google -> tukar Google ID Token via Firebase Auth REST API
      if (request.method === 'POST' && path === '/api/auth/google') {
        const { idToken } = await request.json();
        if (!idToken) return json({ error: 'Token Google tidak ditemukan' }, 400, {}, origin);

        const fbRes = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${env.FIREBASE_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postBody: `id_token=${encodeURIComponent(idToken)}&providerId=google.com`,
              requestUri: origin && origin !== '*' ? origin : 'https://localhost',
              returnIdpCredential: true,
              returnSecureToken: true,
            }),
          }
        );
        const fb = await fbRes.json();
        if (!fbRes.ok) {
          return json({ error: fb.error?.message || 'Login Firebase gagal' }, 401, {}, origin);
        }

        const uid = fb.localId;
        const user = { uid, email: fb.email || '', displayName: fb.displayName || '' };
        const profile = await fsGet(env, `players/${uid}`);
        const token = await signHS256(
          { uid, email: user.email, displayName: user.displayName, exp: Math.floor(Date.now() / 1000) + 30 * 86400 },
          env.JWT_SECRET
        );
        return json({ token, user, profile: profile ? { uid, ...profile } : null }, 200, {}, origin);
      }

      // Semua endpoint di bawah wajib Bearer JWT dari Worker
      const authHeader = request.headers.get('Authorization') || '';
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
      const session = await verifyHS256(bearer, env.JWT_SECRET);
      if (!session || !session.uid) return json({ error: 'Sesi habis, silakan login ulang' }, 401, {}, origin);
      const uid = session.uid;

      // 3. Profil & sesi saat ini
      if (request.method === 'GET' && path === '/api/me') {
        const profile = await fsGet(env, `players/${uid}`);
        return json(
          {
            user: { uid, email: session.email || '', displayName: session.displayName || '' },
            profile: profile ? { uid, ...profile } : null,
          },
          200,
          {},
          origin
        );
      }

      if (request.method === 'POST' && path === '/api/profile/setup') {
        const body = await request.json();
        const nm = String(body.name || '').trim();
        const un = String(body.username || '').trim().toLowerCase().replace(/^(?!@)(?=.)/, '@');
        if (!nm || nm.length > 14) return json({ error: 'Nickname wajib diisi (maks. 14 karakter)' }, 400, {}, origin);
        if (un && !UNRE.test(un)) return json({ error: 'Username diawali @, lalu 3–16 huruf kecil, angka, atau _' }, 400, {}, origin);

        const profile = await fsTransaction(env, async (tx) => {
          const existing = await tx.get(`players/${uid}`);
          if (existing) return { uid, ...existing };
          const meta = (await tx.get('meta/app')) || { v: 0 };
          const pr = { name: nm, color: COLORS[(Math.random() * COLORS.length) | 0], games: 0, wins: 0, points: 0 };
          if (un) {
            const uDoc = await tx.get(`usernames/${un}`);
            if (uDoc && uDoc.uid !== uid) throw 'Username sudah dimiliki pemain lain';
            tx.set(`usernames/${un}`, { uid });
            pr.username = un;
          }
          tx.set(`players/${uid}`, pr);
          tx.set('meta/app', { v: (meta.v || 0) + 1 });
          return { uid, ...pr };
        });
        return json({ profile }, 200, {}, origin);
      }

      if (request.method === 'POST' && path === '/api/profile/update') {
        const body = await request.json();
        const nm = String(body.name || '').trim();
        const color = String(body.color || '');
        const un = String(body.username || '').trim().toLowerCase().replace(/^(?!@)(?=.)/, '@');
        if (!nm || nm.length > 14) return json({ error: 'Nickname wajib diisi (maks. 14 karakter)' }, 400, {}, origin);
        if (!/^#[0-9a-fA-F]{6}$/.test(color)) return json({ error: 'Warna tidak valid' }, 400, {}, origin);
        if (un && !UNRE.test(un)) return json({ error: 'Username diawali @, lalu 3–16 huruf kecil, angka, atau _' }, 400, {}, origin);

        const profile = await fsTransaction(env, async (tx) => {
          const cur = await tx.get(`players/${uid}`);
          if (!cur) throw 'Profil tidak ditemukan';
          const old = cur.username || '';
          if (!un && old) throw 'Username tidak bisa dikosongkan, hanya bisa diganti';
          const meta = (await tx.get('meta/app')) || { v: 0 };
          const updated = { ...cur, name: nm, color };
          if (un && un !== old) {
            const nr = await tx.get(`usernames/${un}`);
            if (nr && nr.uid !== uid) throw 'Username sudah dimiliki pemain lain';
            tx.set(`usernames/${un}`, { uid });
            if (old) tx.delete(`usernames/${old}`);
            updated.username = un;
          }
          tx.set(`players/${uid}`, updated);
          tx.set('meta/app', { v: (meta.v || 0) + 1 });
          return { uid, ...updated };
        });
        return json({ profile }, 200, {}, origin);
      }

      // 4. Papan peringkat & Teman
      if (request.method === 'GET' && path === '/api/leaderboard') {
        const tab = url.searchParams.get('tab') || 'all';
        const meta = await fsGet(env, 'meta/app');
        const v = meta ? meta.v : 0;
        let rows = [];
        if (tab === 'fr') {
          const fDocs = await fsList(env, `players/${uid}/friends`, 100);
          const ids = [...new Set([uid, ...fDocs.map((d) => d._id)])];
          const ps = await Promise.all(ids.map((id) => fsGet(env, `players/${id}`)));
          rows = ps.filter(Boolean).map((p) => ({ uid: p._id, ...p })).sort((a, b) => b.points - a.points).slice(0, 20);
        } else {
          const docs = await fsQuery(env, '', {
            from: [{ collectionId: 'players' }],
            orderBy: [{ field: { fieldPath: 'points' }, direction: 'DESCENDING' }],
            limit: 20,
          });
          rows = docs.map((p) => ({ uid: p._id, ...p }));
        }
        return json({ rows, v }, 200, {}, origin);
      }

      if (request.method === 'GET' && path === '/api/friends') {
        const meta = await fsGet(env, 'meta/app');
        const v = meta ? meta.v : 0;
        const fDocs = await fsList(env, `players/${uid}/friends`, 100);
        const ps = await Promise.all(fDocs.map((d) => fsGet(env, `players/${d._id}`)));
        const rows = ps.filter(Boolean).map((p) => ({ uid: p._id, ...p }));
        return json({ rows, v }, 200, {}, origin);
      }

      if (request.method === 'GET' && path === '/api/friends/find') {
        const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
        if (!q.startsWith('@')) return json({ error: 'Pencarian hanya bisa dengan username yang diawali @' }, 400, {}, origin);
        if (!UNRE.test(q)) return json({ error: 'Format username tidak valid' }, 400, {}, origin);
        const uDoc = await fsGet(env, `usernames/${q}`);
        if (!uDoc) return json({ error: 'Username tidak ditemukan' }, 404, {}, origin);
        if (uDoc.uid === uid) return json({ error: 'Itu username kamu sendiri' }, 400, {}, origin);
        const pDoc = await fsGet(env, `players/${uDoc.uid}`);
        if (!pDoc) return json({ error: 'Username tidak ditemukan' }, 404, {}, origin);
        return json({ player: { uid: uDoc.uid, ...pDoc } }, 200, {}, origin);
      }

      if (request.method === 'POST' && path === '/api/friends/add') {
        const { uid: targetUid } = await request.json();
        if (!targetUid || targetUid === uid) return json({ error: 'Target tidak valid' }, 400, {}, origin);
        const me = await fsGet(env, `players/${uid}`);
        if (!me || !me.username) return json({ error: 'Atur username dulu untuk menambah teman' }, 400, {}, origin);
        const target = await fsGet(env, `players/${targetUid}`);
        if (!target) return json({ error: 'Pengguna tidak ditemukan' }, 404, {}, origin);

        await fsSet(env, `players/${uid}/friends/${targetUid}`, { uid: targetUid });
        await fsSet(env, `players/${targetUid}/inbox/f_${uid}`, {
          type: 'friend',
          from: uid,
          name: me.name,
          username: me.username,
          text: 'menambahkanmu sebagai teman',
          ts: Date.now(),
        });
        await fsDelete(env, `players/${uid}/inbox/f_${targetUid}`);
        return json({ player: { uid: targetUid, ...target } }, 200, {}, origin);
      }

      if (request.method === 'POST' && path === '/api/friends/remove') {
        const { uid: targetUid } = await request.json();
        if (!targetUid) return json({ error: 'Target tidak valid' }, 400, {}, origin);
        await fsDelete(env, `players/${uid}/friends/${targetUid}`);
        return json({ ok: true }, 200, {}, origin);
      }

      // 5. Inbox & Chat antar teman
      if (request.method === 'GET' && path === '/api/inbox') {
        const docs = await fsList(env, `players/${uid}/inbox`, 50);
        const items = docs.map((d) => ({ ...d, key: d._id }));
        return json({ items }, 200, {}, origin);
      }

      if (request.method === 'DELETE' && path.startsWith('/api/inbox/')) {
        const key = decodeURIComponent(path.slice('/api/inbox/'.length));
        if (key) await fsDelete(env, `players/${uid}/inbox/${key}`);
        return json({ ok: true }, 200, {}, origin);
      }

      if (path.startsWith('/api/chats/')) {
        const friendUid = decodeURIComponent(path.slice('/api/chats/'.length));
        const pair = [uid, friendUid].sort().join('_');

        if (request.method === 'GET') {
          const [f1, f2, target] = await Promise.all([
            fsGet(env, `players/${uid}/friends/${friendUid}`),
            fsGet(env, `players/${friendUid}/friends/${uid}`),
            fsGet(env, `players/${friendUid}`),
          ]);
          const mutual = !!(f1 && f2);
          let messages = [];
          if (mutual) {
            const docs = await fsQuery(env, `chats/${pair}`, {
              from: [{ collectionId: 'msgs' }],
              orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }],
              limit: 50,
            });
            messages = docs.reverse();
          }
          await fsDelete(env, `players/${uid}/inbox/c_${friendUid}`);
          return json({ mutual, friendName: target ? target.name : 'Teman', messages }, 200, {}, origin);
        }

        if (request.method === 'POST') {
          const { text } = await request.json();
          const clean = String(text || '').trim().slice(0, 300);
          if (!clean) return json({ error: 'Pesan kosong' }, 400, {}, origin);
          const [f1, f2, me] = await Promise.all([
            fsGet(env, `players/${uid}/friends/${friendUid}`),
            fsGet(env, `players/${friendUid}/friends/${uid}`),
            fsGet(env, `players/${uid}`),
          ]);
          if (!f1 || !f2) return json({ error: 'Chat aktif setelah kalian saling menambahkan' }, 403, {}, origin);
          const ts = Date.now();
          await fsAdd(env, `chats/${pair}/msgs`, { from: uid, text: clean, ts });
          await fsSet(env, `players/${friendUid}/inbox/c_${uid}`, {
            type: 'chat',
            from: uid,
            name: me ? me.name : 'Teman',
            username: (me && me.username) || '',
            text: clean.slice(0, 80),
            ts,
          });
          return json({ ok: true }, 200, {}, origin);
        }
      }

      // 6. Room permainan (100% logic & hidden hands di Worker)
      if (request.method === 'POST' && path === '/api/room/create') {
        const me = await fsGet(env, `players/${uid}`);
        if (!me) return json({ error: 'Lengkapi profil dulu' }, 400, {}, origin);
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        let code = '';
        for (let i = 0; i < 6; i++) {
          const tryCode = Array.from({ length: 4 }, () => chars[(Math.random() * chars.length) | 0]).join('');
          const exists = await fsGet(env, `rooms/${tryCode}`);
          if (!exists) {
            code = tryCode;
            break;
          }
        }
        if (!code) return json({ error: 'Gagal membuat kode room, coba lagi' }, 500, {}, origin);

        const state = {
          host: uid,
          status: 'lobby',
          pids: [uid],
          players: [{ id: uid, name: me.name, hand: [], c: me.color }],
          draw: [],
          discard: [],
          turn: 0,
          dir: 1,
          color: 'R',
          drew: false,
          log: '',
          winner: null,
          recorded: [],
        };
        await fsSet(env, `rooms/${code}`, state);
        return json({ code, room: sanitizeRoom(state, uid) }, 200, {}, origin);
      }

      const roomMatch = path.match(/^\/api\/room\/([A-Z]{4})(?:\/(join|action|chat|record))?$/);
      if (roomMatch) {
        const code = roomMatch[1];
        const sub = roomMatch[2] || '';

        if (request.method === 'GET' && !sub) {
          const [state, chatDocs] = await Promise.all([
            fsGet(env, `rooms/${code}`),
            fsQuery(env, `rooms/${code}`, {
              from: [{ collectionId: 'chat' }],
              orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }],
              limit: 50,
            }),
          ]);
          if (!state) return json({ closed: true }, 200, {}, origin);
          if (!Array.isArray(state.pids) || !state.pids.includes(uid)) {
            return json({ kicked: true }, 200, {}, origin);
          }
          const payload = { room: sanitizeRoom(state, uid), chat: chatDocs.reverse() };
          const raw = JSON.stringify(payload);
          const etag = await computeETag(raw);
          if (request.headers.get('If-None-Match') === etag) {
            return new Response(null, { status: 304, headers: { ...cors(origin), ETag: etag } });
          }
          return new Response(raw, {
            status: 200,
            headers: { ...cors(origin), 'Content-Type': 'application/json', ETag: etag },
          });
        }

        if (request.method === 'POST' && sub === 'join') {
          const me = await fsGet(env, `players/${uid}`);
          if (!me) return json({ error: 'Lengkapi profil dulu' }, 400, {}, origin);
          const updated = await fsTransaction(env, async (tx) => {
            const s = await tx.get(`rooms/${code}`);
            if (!s) throw 'Room tidak ditemukan';
            if (s.pids.includes(uid)) return s;
            if (s.players.length >= 10) throw 'Room penuh (maks. 10 pemain)';
            s.players.push({ id: uid, name: me.name, hand: [], c: me.color, w: s.status === 'lobby' ? 0 : 1 });
            s.pids.push(uid);
            tx.set(`rooms/${code}`, s);
            return s;
          });
          return json({ code, room: sanitizeRoom(updated, uid) }, 200, {}, origin);
        }

        if (request.method === 'POST' && sub === 'action') {
          const body = await request.json();
          const action = body.action;

          if (action === 'leave') {
            const cur = await fsGet(env, `rooms/${code}`);
            if (!cur) return json({ closed: true }, 200, {}, origin);
            if (cur.host === uid) {
              const chats = await fsList(env, `rooms/${code}/chat`, 200);
              await Promise.all(chats.map((c) => fsDelete(env, `rooms/${code}/chat/${c._id}`)));
              await fsDelete(env, `rooms/${code}`);
              return json({ closed: true }, 200, {}, origin);
            }
            await fsTransaction(env, async (tx) => {
              const s = await tx.get(`rooms/${code}`);
              if (!s) return;
              if (removeP(s, uid)) tx.set(`rooms/${code}`, s);
            });
            return json({ closed: true }, 200, {}, origin);
          }

          const updated = await fsTransaction(env, async (tx) => {
            const s = await tx.get(`rooms/${code}`);
            if (!s) throw 'Room tidak ditemukan';
            if (!s.pids.includes(uid)) throw 'Kamu tidak berada di room ini';

            if (action === 'start') deal(s, uid);
            else if (action === 'play') play(s, uid, Number(body.index), body.color);
            else if (action === 'draw') drawCard(s, uid);
            else if (action === 'pass') {
              if (s.status !== 'playing' || !s.drew || s.players[s.turn]?.id !== uid) throw 'Tidak bisa melewati';
              adv(s);
            } else if (action === 'again') {
              if (s.host !== uid) throw 'Hanya host';
              s.status = 'lobby';
              s.players.forEach((p) => {
                p.hand = [];
                p.w = 0;
              });
            } else throw 'Aksi tidak dikenal';

            tx.set(`rooms/${code}`, s);
            return s;
          });

          return json({ room: sanitizeRoom(updated, uid) }, 200, {}, origin);
        }

        if (request.method === 'POST' && sub === 'record') {
          const res = await fsTransaction(env, async (tx) => {
            const s = await tx.get(`rooms/${code}`);
            if (!s || s.status === 'playing') return null;
            const mp = s.players.find((p) => p.id === uid);
            if (!mp || !mp.g || !(mp.rank > 0)) return null;
            const recKey = `${mp.g}:${uid}`;
            const recorded = Array.isArray(s.recorded) ? s.recorded : [];
            if (recorded.includes(recKey)) return null;

            const me = await tx.get(`players/${uid}`);
            if (!me) return null;
            const meta = (await tx.get('meta/app')) || { v: 0 };
            const r = mp.rank;
            const n = mp.n || s.players.length;
            const pts = Math.max(0, n - r) * 10 + (r === 1 ? 10 : 0);
            const w = r === 1 ? 1 : 0;

            recorded.push(recKey);
            s.recorded = recorded;
            const updatedMe = {
              ...me,
              games: (me.games || 0) + 1,
              wins: (me.wins || 0) + w,
              points: (me.points || 0) + pts,
            };
            tx.set(`rooms/${code}`, s);
            tx.set(`players/${uid}`, updatedMe);
            tx.set('meta/app', { v: (meta.v || 0) + 1 });
            return { pts, profile: { uid, ...updatedMe } };
          });
          return json(res || { already: true }, 200, {}, origin);
        }

        if (request.method === 'POST' && sub === 'chat') {
          const { text } = await request.json();
          const clean = String(text || '').trim().slice(0, 200);
          if (!clean) return json({ error: 'Pesan kosong' }, 400, {}, origin);
          const [s, me] = await Promise.all([fsGet(env, `rooms/${code}`), fsGet(env, `players/${uid}`)]);
          if (!s || !s.pids.includes(uid)) return json({ error: 'Bukan anggota room' }, 403, {}, origin);
          await fsAdd(env, `rooms/${code}/chat`, {
            from: uid,
            name: me ? me.name : 'Pemain',
            text: clean,
            ts: Date.now(),
          });
          return json({ ok: true }, 200, {}, origin);
        }
      }

      // 7. Token Voice LiveKit (kompatibel dengan POST / maupun POST /api/voice/token)
      if (request.method === 'POST' && (path === '/' || path === '/api/voice/token')) {
        if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
          return json({ error: 'LiveKit belum dikonfigurasi di Worker' }, 500, {}, origin);
        }
        const { room: code } = await request.json();
        const s = await fsGet(env, `rooms/${code}`);
        if (!s || !s.pids.includes(uid)) {
          return json({ error: 'Kamu tidak berada di room ini' }, 403, {}, origin);
        }
        const now = Math.floor(Date.now() / 1000);
        const lkToken = await signHS256(
          {
            iss: env.LIVEKIT_API_KEY,
            sub: uid,
            nbf: now - 5,
            exp: now + 3600,
            video: { roomJoin: true, room: code, canPublish: true, canSubscribe: true },
          },
          env.LIVEKIT_API_SECRET
        );
        return json({ url: env.LIVEKIT_URL, token: lkToken }, 200, {}, origin);
      }

      return json({ error: 'Not found' }, 404, {}, origin);
    } catch (e) {
      const msg = typeof e === 'string' ? e : e?.message || 'Server error';
      return json({ error: msg }, 400, {}, origin);
    }
  },
};
