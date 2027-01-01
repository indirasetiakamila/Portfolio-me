// Museum portfolio: isi museum, foto, dan login pemilik. Semua pengecekan akses ada di sini, bukan di browser.
import { DurableObject } from 'cloudflare:workers';
import SEED from './seed.json';
export { Live } from './live.js';

const MIN = 60e3,
  HOUR = 60 * MIN,
  DAY = 24 * HOUR,
  MAX_FILE = 5 * 1048576;
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS museum(id INTEGER PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY, type TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY, hash TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sends(email TEXT NOT NULL, ip TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, email TEXT NOT NULL, exp INTEGER NOT NULL)',
];
export class Data extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      for (const s of SCHEMA) ctx.storage.sql.exec(s);
    });
  }
  q(s, ...a) {
    return this.ctx.storage.sql.exec(s, ...a).toArray();
  }
  baca() {
    const r = this.q('SELECT data FROM museum WHERE id=1')[0];
    return r ? r.data : null;
  }
  // simpan hanya kalau versi yang diedit masih versi terbaru; kembalikan foto lama yang sudah tidak dipakai
  simpan(base, rev, data, awal) {
    const now = this.q('SELECT rev FROM museum WHERE id=1')[0]?.rev ?? awal;
    if (now !== base) return { konflik: true };
    this.q('INSERT INTO museum VALUES(1,?1,?2) ON CONFLICT(id) DO UPDATE SET rev=?1, data=?2', rev, data);
    const gone = this.q('SELECT id FROM media WHERE created<?', Date.now() - 30 * DAY)
      .map((m) => m.id)
      .filter((id) => !data.includes(id))
      .slice(0, 50);
    for (const id of gone) this.q('DELETE FROM media WHERE id=?', id);
    return { gone };
  }
  foto(id, type) {
    this.q('INSERT INTO media VALUES(?,?,?)', id, type, Date.now());
  }
  jenis(id) {
    return this.q('SELECT type FROM media WHERE id=?', id)[0]?.type || null;
  }
  // 0 = boleh kirim, 1 = tunggu 30 detik, 2 = terlalu sering
  batas(email, ip) {
    const t = Date.now();
    this.q('DELETE FROM sends WHERE at<?', t - DAY);
    const c = this.q(
      'SELECT SUM(email=?1 AND at>?3) e, SUM(ip=?2 AND at>?3) i, MAX(CASE WHEN email=?1 THEN at END) l FROM sends',
      email,
      ip,
      t - HOUR,
    )[0];
    if (c.l > t - 30e3) return 1;
    if (c.e >= 5 || c.i >= 15) return 2;
    this.q('INSERT INTO sends VALUES(?,?,?)', email, ip, t);
    return 0;
  }
  kode(email, h) {
    this.q(
      'INSERT INTO codes VALUES(?1,?2,?3,0) ON CONFLICT(email) DO UPDATE SET hash=?2, exp=?3, tries=0',
      email,
      h,
      Date.now() + 10 * MIN,
    );
  }
  tukar(email, h, sesi) {
    const c = this.q(
      'UPDATE codes SET tries=tries+1 WHERE email=? AND tries<5 AND exp>? RETURNING hash',
      email,
      Date.now(),
    )[0];
    if (!c || c.hash !== h) return false;
    this.q('DELETE FROM codes WHERE email=?', email);
    this.q('DELETE FROM sessions WHERE exp<?', Date.now());
    this.q('INSERT INTO sessions VALUES(?,?,?)', sesi, email, Date.now() + 30 * DAY);
    return true;
  }
  siapa(h) {
    return this.q('SELECT email FROM sessions WHERE hash=? AND exp>?', h, Date.now())[0]?.email || null;
  }
  keluar(h) {
    this.q('DELETE FROM sessions WHERE hash=?', h);
  }
}
class Err extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}
const db = (env) => env.DATA.get(env.DATA.idFromName('utama'), { locationHint: 'apac' });
const json = (x, status = 200, h = {}) =>
  new Response(JSON.stringify(x), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...h,
    },
  });
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hash = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const code6 = () => {
  for (;;) {
    const x = crypto.getRandomValues(new Uint32Array(1))[0];
    if (x < 4294000000) return String(x % 1000000).padStart(6, '0');
  }
};
const body = async (req, max) => {
  const t = await req.text();
  if (t.length > max) throw new Err(413, 'That is too much text for one space.');
  try {
    const x = JSON.parse(t);
    if (x && typeof x === 'object') return x;
  } catch {}
  throw new Err(400, 'The data could not be read.');
};
const mail = (s) => {
  const e = String(s ?? '')
    .trim()
    .toLowerCase();
  if (e.length > 200 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z0-9-]{2,}$/.test(e))
    throw new Err(400, 'Enter your full email, like name@email.com.');
  return e;
};

// ---------- pemilik
const isAdmin = (env, email) =>
  !!email &&
  String(env.ADMIN_EMAILS || '')
    .toLowerCase()
    .split(/[\s,;]+/)
    .filter(Boolean)
    .includes(email);
const token = (req) => /(?:^|;\s*)sesi=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '')?.[1];
const owner = async (req, env) => {
  const t = token(req);
  return !!t && isAdmin(env, await db(env).siapa(await hash(t)));
};
const cookie = (req, v, age) =>
  `sesi=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;
async function sendCode(req, env) {
  const email = mail((await body(req, 2000)).email);
  if (!env.ADMIN_EMAILS || ((!env.RESEND_API_KEY || !env.MAIL_FROM) && env.DEV !== '1'))
    throw new Err(503, 'Sign-in is not set up yet. Fill in the secrets in Cloudflare first.');
  const b = await db(env).batas(email, req.headers.get('cf-connecting-ip') || 'lokal');
  if (b)
    throw new Err(
      429,
      b === 1
        ? 'Wait 30 seconds before asking for another code.'
        : 'Too many codes requested. Try again in an hour.',
    );
  // bukan pemilik: jawabannya dibuat sama, tapi tidak ada email yang dikirim
  if (!isAdmin(env, email)) return json({ ok: true });
  const code = code6();
  await db(env).kode(email, await hash(email + ':' + code));
  if (env.DEV === '1') {
    console.log(`KODE ${email} ${code}`);
    return json({ ok: true });
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [email],
      subject: `${code} is your sign-in code`,
      text: `Your sign-in code: ${code}\n\nIt works once, for 10 minutes. Do not share it. If you did not ask for it, ignore this email.`,
    }),
  });
  if (!r.ok) {
    console.error('email gagal', r.status, (await r.text()).slice(0, 300));
    throw new Err(502, 'The code could not be sent. Try again in a moment.');
  }
  return json({ ok: true });
}
async function verify(req, env) {
  const b = await body(req, 2000),
    email = mail(b.email),
    code = String(b.code ?? '').trim();
  if (!/^\d{6}$/.test(code)) throw new Err(400, 'The code has 6 digits.');
  const t = rand(32);
  if (!isAdmin(env, email) || !(await db(env).tukar(email, await hash(email + ':' + code), await hash(t))))
    throw new Err(400, 'That code does not match or has expired. Ask for a new one.');
  return json({ ok: true }, 200, { 'set-cookie': cookie(req, t, 30 * 86400) });
}

// ---------- isi museum: hanya bentuk yang dikenal yang disimpan
const str = (v, n) => String(v ?? '').slice(0, n),
  id = (v) => (/^[\w-]{1,40}$/.test(v) ? v : rand(6)),
  pic = (v) => (/^([a-f0-9]{32}|art:[a-zA-Z]{1,20})$/.test(v) ? v : ''),
  oneOf = (v, l) => (l.includes(v) ? v : l[0]),
  arr = (v) => (Array.isArray(v) ? v : []);
const link = (u) =>
  /^(https?:\/\/\S+|mailto:[^\s<>"]+)$/i.test(str(u, 500).trim()) ? str(u, 500).trim() : '';
// tulisan disimpan sebagai daftar blok teks, tidak pernah sebagai HTML
const runs = (v) =>
  arr(v)
    .slice(0, 400)
    .map((r) => {
      if (typeof r === 'string') return str(r, 20000);
      const [t, f, u] = arr(r),
        l = link(u);
      return l
        ? [str(t, 20000), str(f, 6).replace(/[^biu123]/g, ''), l]
        : [str(t, 20000), str(f, 6).replace(/[^biu123]/g, '')];
    });
const kisah = (v) =>
  arr(v)
    .slice(0, 600)
    .map((b) =>
      b?.t === 'hr'
        ? { t: 'hr' }
        : b?.t === 'img'
          ? { t: 'img', src: pic(b.src), cap: str(b.cap, 300) }
          : b?.t === 'ul' || b?.t === 'ol'
            ? { t: b.t, l: arr(b.l).slice(0, 200).map(runs) }
            : { t: oneOf(b?.t, ['p', 'h2', 'h3', 'quote', 'key', 'note']), c: runs(b?.c) },
    )
    .filter((b) => b.t !== 'img' || b.src);
const FONT = ['clean', 'book', 'type', 'hand'],
  foto = (v) => arr(v).map(pic).filter(Boolean).slice(0, 12);
const clean = (b) => ({
  v: 2,
  rev: 0,
  owner: str(b.owner, 40),
  tagline: str(b.tagline, 80),
  sample: !!b.sample,
  social: b.social !== false,
  guard: b.guard !== false,
  palette: oneOf(b.palette, ['oxblood', 'wine', 'blush']),
  rooms: arr(b.rooms)
    .slice(0, 16)
    .map((r) => ({
      id: id(r?.id),
      name: str(r?.name, 40),
      layout: oneOf(r?.layout, [
        'gallery',
        'rotunda',
        'lounge',
        'garden',
        'shop',
        'cafe',
        'cinema',
        'studio',
        'restroom',
      ]),
      ...(r?.perWall == null ? {} : { perWall: Math.min(5, Math.max(0, r.perWall | 0)) }),
      wall: oneOf(r?.wall, ['light', 'red', 'clay', 'ink']),
      ...(r?.from ? { from: id(r.from), dir: oneOf(r?.dir, ['ahead', 'left', 'right']) } : {}),
      items: arr(r?.items)
        .slice(0, 20)
        .map((i) => ({
          id: id(i?.id),
          type: oneOf(i?.type, ['picture', 'object']),
          title: str(i?.title, 60),
          kind: str(i?.kind, 60),
          year: str(i?.year, 12),
          price: str(i?.price, 30),
          form: oneOf(i?.form, ['book', 'tablet', 'box', 'bundle']),
          was: str(i?.was, 30),
          bundle: arr(i?.bundle).slice(0, 20).map(id),
          shop: {
            shopee: link(i?.shop?.shopee),
            lynk: link(i?.shop?.lynk),
            tokopedia: link(i?.shop?.tokopedia),
            wa: str(i?.shop?.wa, 24).replace(/[^\d+ ()-]/g, ''),
          },
          tools: arr(i?.tools)
            .slice(0, 12)
            .map((t) => ({ name: str(t?.name, 30), image: pic(t?.image) })),
          font: oneOf(i?.font, FONT),
          story: kisah(i?.story),
          art: /^[a-zA-Z]{0,20}$/.test(i?.art) ? i.art : '',
          image: pic(i?.image),
          images: foto(i?.images),
          text: str(i?.text, 1500),
          facts: arr(i?.facts)
            .map((f) => str(f, 200))
            .slice(0, 20),
          links: arr(i?.links)
            .slice(0, 4)
            .map((l) => ({ label: str(l?.label, 30), url: link(l?.url) })),
        })),
    })),
  films: arr(b.films)
    .slice(0, 60)
    .map((k) => ({
      ...tulisan(k),
      text: str(k?.text, 1500),
      watch: link(k?.watch),
      trailer: link(k?.trailer),
    })),
  books: arr(b.books).slice(0, 120).map(tulisan),
});
const tulisan = (k) => ({
  id: id(k?.id),
  title: str(k?.title, 90),
  author: str(k?.author, 80),
  rating: Math.min(5, Math.max(0, Math.round((+k?.rating || 0) * 2) / 2)),
  fit: str(k?.fit, 140),
  done: str(k?.done, 30),
  color: Math.min(7, Math.max(0, k?.color | 0)),
  image: pic(k?.image),
  images: foto(k?.images),
  font: oneOf(k?.font, FONT),
  story: kisah(k?.story),
});
async function save(req, env) {
  const b = await body(req, 1800000),
    s = clean(b.museum || {});
  if (!s.rooms.length) throw new Err(400, 'Your space needs at least one room.');
  s.rev = Date.now();
  const r = await db(env).simpan(+b.base, s.rev, JSON.stringify(s), SEED.rev);
  if (r.konflik) throw new Err(409, 'A newer version was saved somewhere else.');
  await Promise.all(r.gone.map((x) => env.MEDIA.delete(x)));
  return json({ rev: s.rev });
}

// ---------- foto
async function upload(req, env) {
  if (+req.headers.get('content-length') > MAX_FILE) throw new Err(413, 'That photo is over 5 MB.');
  const buf = await req.arrayBuffer(),
    h = new Uint8Array(buf);
  if (!h.length || h.length > MAX_FILE) throw new Err(413, 'That photo is empty or over 5 MB.');
  const type =
    h[0] === 0xff && h[1] === 0xd8 ? 'image/jpeg' : h[0] === 0x89 && h[1] === 0x50 ? 'image/png' : '';
  if (!type) throw new Err(415, 'Use a JPG or PNG photo.');
  const i = rand(16);
  await env.MEDIA.put(i, buf);
  await db(env).foto(i, type);
  return json({ id: i });
}
async function media(req, env, ctx, i) {
  // foto hanya untuk ditampilkan di halaman ini: bukan dibuka langsung, bukan dipasang di situs lain
  const tujuan = req.headers.get('sec-fetch-dest'),
    asal = req.headers.get('sec-fetch-site');
  if ((tujuan && tujuan !== 'image' && tujuan !== 'empty') || asal === 'cross-site')
    throw new Err(403, 'This photo can only be seen in the space.');
  const c = caches.default,
    k = new Request(new URL('/media/' + i, req.url)),
    hit = await c.match(k);
  if (hit) return hit;
  const type = await db(env).jenis(i),
    f = type && (await env.MEDIA.get(i, 'arrayBuffer'));
  if (!f) throw new Err(404, 'Not found.');
  const r = new Response(f, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=31536000, immutable',
      vary: 'Sec-Fetch-Dest, Sec-Fetch-Site',
      'x-content-type-options': 'nosniff',
      'cross-origin-resource-policy': 'same-origin',
      'content-security-policy': "default-src 'none'",
    },
  });
  ctx.waitUntil(c.put(k, r.clone()));
  return r;
}

// ---------- halaman: isi terbaru langsung ditanam di HTML supaya cepat dan terbaca Google
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
async function page(req, env) {
  const raw = (await db(env).baca()) || JSON.stringify(SEED),
    s = JSON.parse(raw),
    o = new URL(req.url).origin,
    t = await (await env.ASSETS.fetch(new URL('/', req.url))).text();
  const isi = {
    // sebelum nama diisi, jangan tampilkan teks contoh
    TITLE: e(!s.owner.trim() || s.owner === 'Your name' ? 'The Space' : s.owner),
    TAGLINE: e(s.tagline),
    ORIGIN: e(o),
    SAMPLE: s.sample ? '' : 'hidden',
    DATA: raw.replace(/</g, '\\u003c'),
    LIST:
      s.rooms
        .map(
          (r) =>
            `<h2>${e(r.name)}</h2><ul>${r.items.map((i) => `<li>${e([i.title, i.kind].filter(Boolean).join(', '))}</li>`).join('')}</ul>`,
        )
        .join('') +
      (s.books?.length
        ? `<h2>Bookshelf</h2><ul>${s.books.map((k) => `<li>${e([k.title, k.author].filter(Boolean).join(', '))}</li>`).join('')}</ul>`
        : '') +
      (s.films?.length
        ? `<h2>Films</h2><ul>${s.films.map((k) => `<li>${e([k.title, k.done].filter(Boolean).join(', '))}</li>`).join('')}</ul>`
        : ''),
  };
  return new Response(
    t.replace(/\{\{([A-Z]+)\}\}/g, (_, k) => isi[k] ?? ''),
    {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(self), microphone=(), geolocation=()',
        'content-security-policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' ${o.replace(/^http/, 'ws')}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'`,
      },
    },
  );
}
async function api(req, env, p) {
  const k = req.method + ' ' + p;
  if (req.method !== 'GET' && req.headers.get('origin') !== new URL(req.url).origin)
    throw new Err(403, 'Request refused.');
  if (k === 'POST /api/auth/code') return sendCode(req, env);
  if (k === 'POST /api/auth/verify') return verify(req, env);
  const me = await owner(req, env);
  if (k === 'GET /api/me') return json({ owner: me });
  if (!me) throw new Err(401, 'Sign in again to make changes.');
  if (k === 'POST /api/auth/logout') {
    await db(env).keluar(await hash(token(req)));
    return json({ ok: true }, 200, { 'set-cookie': cookie(req, '', 0) });
  }
  if (k === 'PUT /api/museum') return save(req, env);
  if (k === 'POST /api/media') return upload(req, env);
  throw new Err(404, 'Not found.');
}
export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    try {
      if (p.startsWith('/api/')) return await api(req, env, p);
      const m = /^\/media\/([a-f0-9]{32})$/.exec(p);
      if (m) return await media(req, env, ctx, m[1]);
      if (p === '/live') {
        if (
          req.headers.get('upgrade') !== 'websocket' ||
          req.headers.get('origin') !== new URL(req.url).origin
        )
          throw new Err(403, 'Request refused.');
        return env.LIVE.get(env.LIVE.idFromName('utama'), { locationHint: 'apac' }).fetch(req);
      }
      if (['/', '/index.html', '/kelola'].includes(p)) return await page(req, env);
      return env.ASSETS.fetch(req);
    } catch (x) {
      if (!(x instanceof Err)) console.error(x);
      return json(
        { error: x instanceof Err ? x.message : 'Something went wrong. Try again.' },
        x.status || 500,
      );
    }
  },
};
