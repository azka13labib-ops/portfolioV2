# Frontend — Kiosk Web-to-Print

Next.js (App Router) + TypeScript, mobile-first, CSS biasa tanpa Tailwind
atau library UI. Halaman yang dibuka pelanggan dari HP setelah scan QR:
upload PDF/DOCX, hitung harga otomatis, bayar (simulasi/voucher), lalu
pantau status antrean cetak sampai selesai. Tidak ada `window.print()` —
pencetakan sepenuhnya urusan backend + Local Print Agent.

## Menjalankan

Prasyarat: Node.js 18+ dan backend berjalan (default `http://127.0.0.1:8000`).

```bash
cd frontend
npm install
npm run dev
```

Buka http://localhost:3000.

Untuk production:

```bash
npm run build
npm run start
```

## Konfigurasi

Base URL backend dibaca dari `NEXT_PUBLIC_API_BASE_URL`
(default `http://127.0.0.1:8000`). Salin `.env.local.example` menjadi
`.env.local` dan ubah bila perlu — misalnya saat dibuka dari HP, arahkan ke
IP LAN PC kiosk:

```text
NEXT_PUBLIC_API_BASE_URL=http://192.168.1.10:8000
```

Ingat: variabel `NEXT_PUBLIC_*` dibaca saat build/dev server start, jadi
restart `npm run dev` (atau build ulang) setelah mengubahnya. Backend juga
harus mengizinkan origin frontend ini di CORS-nya.

## Alur UI

1. **Upload & hitung harga** — drag-drop atau ketuk untuk memilih `.pdf` /
   `.docx`, atur jumlah copy (1–20), lalu **Hitung Harga** membuat order
   (`POST /api/v1/orders`) dan menampilkan rincian B&W/warna per halaman,
   harga per copy, total, dan kode order besar untuk disebutkan ke kasir.
2. **Bayar** — tombol **Bayar (Simulasi)** (`POST /orders/{id}/pay/test`)
   atau kode voucher (`POST /orders/{id}/pay/voucher`).
3. **Antrean cetak** — setelah `LUNAS`, status di-polling tiap 2 detik:
   menunggu printer → `PRINTING` → `PRINTED` (file terhapus) / `FAILED`
   (ada tombol **Cetak Ulang**) / `EXPIRED`.

Di bagian bawah halaman ada **QR untuk HP** dari
`GET /api/v1/kiosk/qr?url=<origin halaman ini>`, untuk ditempel di kiosk.

Halaman **`/kasir`** dipakai petugas: masukkan `CASHIER_TOKEN`, cari order
lewat kode 6 karakter, lalu **Tandai Lunas** (pembayaran tunai), **Cetak
Ulang** (order `FAILED`), atau **Batalkan Order** (`PENDING`). Token hanya
disimpan di state halaman, tidak dipersistensi.

## Struktur

```text
frontend/
├── app/
│   ├── layout.tsx    # metadata + bahasa id
│   ├── page.tsx      # seluruh alur kiosk (client component)
│   ├── kasir/page.tsx# halaman kasir: cari order, tandai lunas, cetak ulang
│   └── globals.css   # styling mobile-first
├── lib/
│   └── api.ts        # client API backend + format Rupiah
├── .env.local.example
├── next.config.mjs
└── package.json
```
