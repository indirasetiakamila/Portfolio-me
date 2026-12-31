// Pengunjung yang sedang ada di museum. Hanya meneruskan nama, tampilan, dan posisi; tidak ada yang disimpan.
import { DurableObject } from 'cloudflare:workers';

const MAX_ORANG = 40;
const MAX_PESAN = 400; // huruf per pesan
const JATAH = 24; // pesan per detik
// jumlah pilihan tiap bagian, sama dengan LOOK_PARTS di src/client/scene/avatar.js
const TAMPILAN = { skin: 5, hair: 6, hairColor: 6, outfit: 3, color: 8 };

const angka = (v, batas) => (Number.isFinite(v) ? Math.max(-batas, Math.min(batas, v)) : 0);
const nama = (v) =>
  String(v ?? '')
    .replace(/[\p{C}<>]/gu, '')
    .trim()
    .slice(0, 24);
const tampilan = (v) =>
  Object.fromEntries(
    Object.entries(TAMPILAN).map(([k, n]) => [
      k,
      Number.isInteger(v?.[k]) && v[k] >= 0 && v[k] < n ? v[k] : 0,
    ]),
  );

export class Live extends DurableObject {
  jatah = new Map();

  async fetch() {
    if (this.ctx.getWebSockets().length >= MAX_ORANG) return new Response('Full', { status: 503 });
    const [klien, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8) });
    return new Response(null, { status: 101, webSocket: klien });
  }

  kirim(kecuali, pesan) {
    const teks = JSON.stringify(pesan);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === kecuali || !ws.deserializeAttachment()?.look) continue;
      try {
        ws.send(teks);
      } catch {}
    }
  }

  webSocketMessage(ws, teks) {
    const orang = ws.deserializeAttachment();
    if (!orang || typeof teks !== 'string' || teks.length > MAX_PESAN) return ws.close(1009, 'Too long');
    const detik = Math.floor(Date.now() / 1000);
    const j = this.jatah.get(orang.id);
    const n = j?.detik === detik ? j.n + 1 : 1;
    this.jatah.set(orang.id, { detik, n });
    if (n > JATAH) return n > JATAH * 4 ? ws.close(1008, 'Too many messages') : undefined;
    let m;
    try {
      m = JSON.parse(teks);
    } catch {
      return;
    }
    if (m?.t === 'me') {
      const baru = !orang.look;
      orang.name = nama(m.name);
      orang.look = tampilan(m.look);
      ws.serializeAttachment(orang);
      if (baru) {
        const people = this.ctx
          .getWebSockets()
          .filter((w) => w !== ws)
          .map((w) => w.deserializeAttachment())
          .filter((o) => o?.look);
        ws.send(JSON.stringify({ t: 'hello', people }));
      }
      return this.kirim(ws, { t: 'join', ...orang });
    }
    if (!orang.look) return;
    if (m?.t === 'at' && /^[\w-]{1,48}$/.test(m.room)) {
      this.kirim(ws, {
        t: 'at',
        id: orang.id,
        room: m.room,
        x: angka(m.x, 80),
        z: angka(m.z, 80),
        yaw: angka(m.yaw, 1000),
        sit: m.sit ? 1 : 0,
      });
    } else if (m?.t === 'wave') this.kirim(ws, { t: 'wave', id: orang.id });
  }

  webSocketClose(ws) {
    this.pergi(ws);
  }
  webSocketError(ws) {
    this.pergi(ws);
  }
  pergi(ws) {
    const orang = ws.deserializeAttachment();
    if (!orang) return;
    this.jatah.delete(orang.id);
    if (orang.look) this.kirim(ws, { t: 'leave', id: orang.id });
  }
}
