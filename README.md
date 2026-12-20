# Front-end Admin Batik Deden

Website admin untuk Galeri Batik Tasik Deden: kelola data pesanan (form dan impor CSV/XLSX), dashboard pola permintaan, grafik prediksi permintaan per motif, dan ringkasan insight otomatis (asisten AI).

- **Demo:** https://deden-batik-fe.vercel.app
- **Back-end:** https://deden-batik-be.vercel.app/api/v1 ([repo](https://github.com/iqbal-mn694/deden-batik-be))

Front-end hanya memanggil back-end. Back-end yang memanggil layanan AI (prediksi LSTM dan ringkasan Gemini), jadi API key AI tidak pernah sampai ke browser.

Panduan pemakaian untuk admin (login, pesanan, impor, dashboard, prediksi, ringkasan): [docs/panduan-penggunaan.md](docs/panduan-penggunaan.md).

## Stack

React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Motion/GSAP.

## Menjalankan lokal

Prasyarat: Node.js 20+ dan back-end yang berjalan (lihat README back-end).

```bash
npm install
cp .env.example .env   # isi VITE_API_BASE_URL, mis. http://localhost:3000/api/v1
npm run dev            # http://localhost:5173
```

| Variabel | Keterangan |
| :--- | :--- |
| `VITE_API_BASE_URL` | Alamat back-end termasuk `/api/v1`, tanpa slash di akhir. Kosong = halaman menampilkan "belum terhubung ke server". |
| `VITE_USE_MOCK` | `true` = data tiruan (`src/services/mock`), khusus development. Wajib `false` di produksi. |
| `API_PROXY_TARGET` | Opsional, hanya `npm run dev`: teruskan `/api/v1` ke back-end di alamat lain. |

## Struktur

```
src/
├── pages/        # Login, Orders, Dashboard, ganti password
├── features/     # auth, orders (tabel, form, impor), dashboard (grafik, prediksi, ringkasan)
├── components/   # UI umum (Button, Modal, Toast, ...)
├── services/     # api.js (satu pintu ke back-end), endpoints.js, mock/
├── hooks/ utils/ layouts/ styles/
```

Panduan warna dan font: [docs/design-guide.md](docs/design-guide.md).

## Deploy (Vercel)

`vercel.json` mengarahkan semua path ke `index.html` (SPA). Deploy lewat CLI:

```bash
vercel link
vercel env add VITE_API_BASE_URL production   # https://<back-end>/api/v1
vercel env add VITE_USE_MOCK production       # false
vercel deploy --prod
```

Setelah alamat front-end berubah, set `CORS_ORIGIN` di back-end ke alamat itu.
