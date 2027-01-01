# Space portfolio

Ruang 3D yang bisa dijelajahi di browser: galeri project, rak buku, toko, kafe, bioskop, photo booth, dan kamar mandi yang bisa dipakai. Pemilik mengatur isinya sendiri di `/kelola`.

## Teknologi

| Bagian               | Pakai                                                                          |
| -------------------- | ------------------------------------------------------------------------------ |
| Tampilan             | JavaScript (ES modules), [Three.js](https://threejs.org), dibangun dengan Vite |
| Server               | Cloudflare Workers                                                             |
| Isi museum dan login | Durable Object SQLite                                                          |
| Foto                 | Cloudflare KV                                                                  |
| Pengunjung bareng    | Durable Object `Live` lewat WebSocket, tidak menyimpan apa pun                 |
| Email kode login     | Resend                                                                         |

Susunannya sama dengan `kafe-malang`. Database dan penyimpanan foto dibuat otomatis saat deploy pertama.

## Jalankan di komputer

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Buka `http://localhost:8787`. Untuk mengedit, buka `/kelola` dan masukkan `pemilik@contoh.id`. Kode masuknya muncul di terminal, bukan di email.

| Perintah         | Gunanya                               |
| ---------------- | ------------------------------------- |
| `npm run dev`    | Bangun lalu jalankan di komputer      |
| `npm test`       | Tes server: login, izin, simpan, foto |
| `npm run lint`   | Cek kesalahan kode                    |
| `npm run format` | Rapikan format kode                   |
| `npm run deploy` | Deploy dari komputer                  |

## Isi folder

```
index.html            kerangka halaman, diisi server setiap kali dibuka
public/               ikon, gambar preview link, robots.txt
src/client/           semua yang berjalan di browser
  main.js             titik mulai
  state.js            data yang dipakai bersama
  config/             palet warna dan daftar layout
  museum/             denah, jalan, kontrol, gambar per frame
  scene/              bahan bangunan 3D, cahaya, furnitur, karya
  rooms/              satu file untuk tiap layout ruangan
  features/           rak buku, toko, minuman, film, photo booth, tampilan pengunjung, pengunjung lain
  ui/                 panel, denah, tombol, pesan singkat
  editor/             panel edit dan halaman tulis
  images/, lib/       gambar contoh dan alat bantu kecil
src/server/index.js   login, simpan isi, foto, halaman
src/server/live.js    pengunjung yang sedang ada di museum
src/server/seed.json  isi contoh, dipakai sampai Save pertama
test/                 tes server
```

### Menambah layout ruangan

1. Buat `src/client/rooms/nama.js`, contoh paling pendek ada di `gallery.js`.
2. Daftarkan di `rooms/index.js` dan `config/layouts.js`.
3. Tambahkan namanya ke daftar layout di fungsi `clean` pada `src/server/index.js`. Server membuang layout yang tidak dikenal.

## Deploy ke Cloudflare

1. **Workers & Pages > Create > Import a repository**, pilih repo ini. Deploy command: `npx wrangler deploy`. Setelah itu setiap push ke `main` otomatis tayang.
2. **Settings > Variables and Secrets**, isi tiga kunci ini dengan jenis **Secret**:

   | Nama             | Isi                                                                                         |
   | ---------------- | ------------------------------------------------------------------------------------------- |
   | `ADMIN_EMAILS`   | Email yang boleh mengedit. Lebih dari satu: pisahkan dengan koma                            |
   | `RESEND_API_KEY` | Kunci dari Resend                                                                           |
   | `MAIL_FROM`      | Pengirim, misalnya `Museum <masuk@domainkamu.id>`, dari domain yang terverifikasi di Resend |

3. **Settings > Domains & Routes > Add > Custom domain**, isi alamat museumnya.
4. Alamat `workers.dev` dimatikan lewat `workers_dev: false` di `wrangler.jsonc`. Untuk deploy baru tanpa domain, ubah dulu jadi `true`.

Kunci jangan ditulis di kode atau dikirim lewat chat. Jangan pernah mengisi `DEV` di Cloudflare, itu khusus komputer.

## Perlindungan foto

Pengunjung tidak bisa menyimpan, menyeret, mencetak, atau membuka foto langsung lewat alamatnya, dan foto besar diberi nama pemilik. Screenshot tidak bisa dicegah oleh website mana pun. Bisa dimatikan di `/kelola` (“Protect my photos”).

## Privasi

Selama ada di museum, nama yang diketik pengunjung, tampilan karakter, dan posisinya terlihat oleh pengunjung lain. Tidak ada yang disimpan dan tidak ada chat. Fitur ini bisa dimatikan di `/kelola` (“Let visitors see each other walk around”). Ganti latar di photo booth berjalan di perangkat pengunjung, fotonya tidak dikirim ke mana pun.

Foto dari photo booth diproses di perangkat pengunjung dan tidak pernah dikirim ke server.
