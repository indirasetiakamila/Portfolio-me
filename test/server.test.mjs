// Tes server: npm test  (perlu .dev.vars, salin dari .dev.vars.example)
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
const B = 'http://127.0.0.1:8789',
  KEEP = process.argv.includes('--tetap');
rmSync('.wrangler/tes', { recursive: true, force: true });
const w = spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--port',
    '8789',
    '--persist-to',
    '.wrangler/tes',
    '--show-interactive-dev-session=false',
  ],
  { env: { ...process.env, CI: '1' }, detached: true },
);
let log = '';
for (const x of [w.stdout, w.stderr])
  x.on('data', (d) => {
    log += d;
    if (KEEP) process.stdout.write(d);
  });
const stop = (c) => {
    try {
      process.kill(-w.pid);
    } catch {}
    process.exit(c);
  },
  sleep = (n) => new Promise((r) => setTimeout(r, n));
let ok = 0,
  bad = 0;
const t = (n, c, x = '') => {
  c ? ok++ : bad++;
  if (!c) console.log('GAGAL', n, x);
};
const f = (p, { c, method, data, raw, o = B } = {}) =>
  fetch(B + p, {
    method: method || (data || raw ? 'POST' : 'GET'),
    headers: { ...(o ? { origin: o } : {}), ...(c ? { cookie: c } : {}) },
    body: data ? JSON.stringify(data) : raw,
  });
const J = async (...a) => {
  const r = await f(...a);
  return { s: r.status, h: r.headers, b: await r.json().catch(() => null) };
};
for (let i = 0; i < 120; i++) {
  try {
    if ((await fetch(B + '/api/me')).ok) break;
  } catch {}
  await sleep(500);
}
const read = async () => JSON.parse(/id="data">(.*?)<\/script>/s.exec(await (await f('/')).text())[1]);
const M = await read();
t('contoh tampil', M.rooms.length === 8);
t('tamu bukan pemilik', (await J('/api/me')).b.owner === false);
t(
  'tamu tidak bisa simpan',
  (await J('/api/museum', { method: 'PUT', data: { base: M.rev, museum: M } })).s === 401,
);
t('tamu tidak bisa unggah', (await J('/api/media', { raw: new Uint8Array([255, 216, 1]) })).s === 401);
t('cookie palsu', (await J('/api/me', { c: 'sesi=' + 'a'.repeat(64) })).b.owner === false);
t(
  'situs lain ditolak',
  (await J('/api/auth/code', { data: { email: 'pemilik@contoh.id' }, o: 'https://jahat.example' })).s === 403,
);
t(
  'bukan pemilik: jawaban sama',
  (await J('/api/auth/code', { data: { email: 'orang@contoh.id' } })).s === 200,
);
await sleep(300);
t('bukan pemilik: tanpa kode', !log.includes('KODE orang'));
t('minta kode', (await J('/api/auth/code', { data: { email: 'pemilik@contoh.id' } })).s === 200);
t(
  'minta lagi terlalu cepat',
  (await J('/api/auth/code', { data: { email: 'pemilik@contoh.id' } })).s === 429,
);
let k;
for (let i = 0; i < 40 && !k; i++) {
  k = /KODE pemilik@contoh\.id (\d{6})/.exec(log)?.[1];
  await sleep(100);
}
t(
  'kode salah',
  (
    await J('/api/auth/verify', {
      data: { email: 'pemilik@contoh.id', code: k === '000000' ? '111111' : '000000' },
    })
  ).s === 400,
);
const v = await J('/api/auth/verify', { data: { email: 'pemilik@contoh.id', code: k } }),
  c = v.h.get('set-cookie')?.split(';')[0];
t('kode benar', v.s === 200 && c && /HttpOnly/.test(v.h.get('set-cookie')));
t(
  'kode hanya sekali',
  (await J('/api/auth/verify', { data: { email: 'pemilik@contoh.id', code: k } })).s === 400,
);
t('pemilik', (await J('/api/me', { c })).b.owner === true);
t(
  'pemilik dari situs lain ditolak',
  (await J('/api/museum', { c, method: 'PUT', data: { base: M.rev, museum: M }, o: 'https://jahat.example' }))
    .s === 403,
);
const up = await J('/api/media', { c, raw: new Uint8Array([255, 216, 255, 224, 1, 2, 3]) });
t('unggah foto', up.s === 200, JSON.stringify(up.b));
t('bukan foto', (await J('/api/media', { c, raw: '<svg onload=alert(1)>' })).s === 415);
const g = await f('/media/' + up.b.id);
t('foto tampil untuk tamu', g.status === 200 && g.headers.get('content-type') === 'image/jpeg');
M.owner = 'Tes </script><b>';
M.rooms.push({
  id: 'baru',
  name: 'Ruang baru',
  layout: 'rotunda',
  wall: 'red',
  items: [
    {
      id: 'x1',
      type: 'object',
      title: '$& mug',
      image: up.b.id,
      links: [
        { label: 'Buy', url: 'javascript:alert(1)' },
        { label: 'Buy', url: 'https://contoh.id/a' },
      ],
    },
  ],
});
M.books = [
  {
    id: 'bk',
    title: 'Buku',
    rating: 4.4,
    color: 99,
    story: [
      { t: 'h2', c: ['Judul'] },
      { t: 'script', c: [['x', 'bZ1', 'javascript:1']] },
      { t: 'img', src: up.b.id, cap: 'peta' },
      { t: 'img', src: 'https://jahat.example/x.png' },
      { t: 'ul', l: [['a'], ['b']] },
    ],
  },
];
M.rooms[8].items[0].shop = { shopee: 'javascript:1', lynk: 'https://lynk.id/a', wa: '0812<b>' };
M.films = [{ id: 'fm', title: 'Film', trailer: 'javascript:1', watch: 'https://contoh.id/f', rating: 9 }];
const s = await J('/api/museum', { c, method: 'PUT', data: { base: M.rev, museum: M } });
t('simpan', s.s === 200, JSON.stringify(s.b));
const N = await read();
t(
  'tersimpan',
  N.rooms.length === 9 && N.owner === M.owner && N.rev === s.b.rev && N.rooms[8].items[0].title === '$& mug',
);
t(
  'cerita buku',
  N.books[0].rating === 4.5 &&
    N.books[0].color === 7 &&
    N.books[0].story.length === 4 &&
    N.books[0].story[1].t === 'p' &&
    JSON.stringify(N.books[0].story[1].c) === '[["x","b1"]]',
  JSON.stringify(N.books[0]),
);
const sh = N.rooms[8].items[0].shop;
t('link toko', sh.shopee === '' && sh.lynk === 'https://lynk.id/a' && sh.wa === '0812');
t('arah ruangan', N.rooms[1].from === 'r1' && N.rooms[1].dir === 'left' && N.rooms[3].dir === 'ahead');
t(
  'film',
  N.films.length === 1 &&
    N.films[0].trailer === '' &&
    N.films[0].watch === 'https://contoh.id/f' &&
    N.films[0].rating === 5 &&
    N.rooms.some((r) => r.layout === 'cinema'),
);
t(
  'link berbahaya dibuang',
  N.rooms[8].items[0].links[0].url === '' && N.rooms[8].items[0].links[1].url === 'https://contoh.id/a',
);
t(
  'versi lama ditolak',
  (await J('/api/museum', { c, method: 'PUT', data: { base: M.rev, museum: M } })).s === 409,
);
t('nama aman di HTML', !(await (await f('/')).text()).includes('Tes </script>'));
const script = /src="(\/assets\/[^"]+\.js)"/.exec(await (await f('/')).text())?.[1];
t('berkas', script && (await f(script)).ok && (await f('/kelola')).ok);
t('CSP', /script-src 'self'/.test((await f('/')).headers.get('content-security-policy')));
await J('/api/auth/logout', { c, method: 'POST' });
t('keluar', (await J('/api/me', { c })).b.owner === false);
console.log(`${ok} lolos, ${bad} gagal`);
if (bad) console.log(log.slice(-1500));
if (!KEEP) stop(bad ? 1 : 0);
