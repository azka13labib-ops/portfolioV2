# Self-Service Web-to-Print (Kiosk Print PDF Otomatis)

User scan QR → upload PDF/DOCX dari HP → sistem hitung halaman B&W/warna dan
harga → bayar (status `PENDING` → `LUNAS`) → Local Print Agent di PC printer
mencetak otomatis tanpa dialog → file user dihapus permanen.

**Status: lengkap (MVP).** Backend, frontend, print agent, pembayaran
simulasi + voucher, konversi DOCX, QR kiosk, auto-delete, dan Docker sudah
jadi dan terverifikasi. Yang tinggal dihubungkan untuk produksi: payment
gateway asli (Midtrans/Xendit) lewat endpoint webhook yang sudah disiapkan,
dan printer fisik menggantikan printer virtual.

## Arsitektur

```text
HP user ──scan QR──▶ Frontend Next.js (:3000, mobile-first)
                          │ upload PDF/DOCX
                          ▼
                     Backend FastAPI (:8000)
                     ├─ analisis B&W/warna + harga (PyMuPDF)
                     ├─ order SQLite: PENDING → LUNAS → PRINTING
                     │                → PRINTED / FAILED / EXPIRED
                     └─ antrean cetak (agent polling pakai token)
                          ▼
                     Print Agent (Python, PC Windows + printer)
                     ├─ SumatraPDF.exe -print-to "<printer>" -silent
                     └─ hapus file lokal; backend hapus file server
```

Detail keputusan desain: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Struktur

```text
web-to-print-kiosk/
├── backend/            # FastAPI + PyMuPDF + SQLite
│   ├── app/            # main (API), analyzer, db, conversion, printing, config
│   ├── scripts/        # CLI tes: sample PDF, analisis, daftar printer, silent print
│   └── tests/          # 22 test: analisis, order flow, voucher, webhook, cleanup, kasir, copy
├── frontend/           # Next.js App Router + TypeScript, CSS biasa
├── print-agent/        # agent.py — stdlib saja, jalan di PC printer Windows
├── docs/ARCHITECTURE.md
├── storage/uploads/    # file user sementara (auto-delete)
├── docker-compose.yml  # backend + frontend (agent tetap native Windows)
└── start-*.bat         # launcher Windows: backend, frontend, agent
```

## Jalankan di Windows (cara utama)

Prasyarat: Python 3.11+, Node.js 20+, SumatraPDF, printer virtual
Bullzip PDF Printer (atau printer fisik), opsional LibreOffice untuk DOCX.

0. **Cek kesiapan dulu**: klik dua kali **`check-windows.bat`** — script ini
   memeriksa Python, Node, SumatraPDF, printer Bullzip, folder
   `C:\PrintOutput` (dibuatkan kalau belum ada), port 3000/8000, dan
   menampilkan IP LAN untuk dibuka dari HP. Tidak menginstal apa pun dan
   tidak mencetak. Bereskan yang `[FAIL]` sebelum lanjut.
1. **Siapkan Bullzip** (kalau pakai printer virtual): buka *Bullzip PDF
   Printer Options* → tab **Dialogs**: *Show save as dialog* = **Never**;
   tab **General**: *File Name* = `C:\PrintOutput\<docname>.pdf`
   (buat foldernya dulu). Tanpa ini popup "Save as" akan muncul dari
   printer virtualnya sendiri.
2. Klik dua kali **`start-backend.bat`**, lalu **`start-frontend.bat`**,
   lalu **`start-agent.bat`** (tiga jendela terminal).
   Agent default mencetak ke `Bullzip PDF Printer`; ganti lewat
   `$env:PRINTER_NAME` atau edit `start-agent.bat`.
3. Buka `http://localhost:3000` di PC untuk cek, lalu dari HP di Wi-Fi yang
   sama buka `http://<IP-PC>:3000` (cek IP dengan `ipconfig`).
   **QR di halaman** mengarah ke alamat yang sedang dibuka — buka halaman
   lewat IP LAN dulu, baru QR-nya benar untuk di-scan HP.
   Kalau HP tidak bisa membuka, izinkan port 3000 dan 8000 di Windows
   Firewall untuk jaringan Private.
4. Upload `backend\samples\sample.pdf`, klik **Hitung Harga**
   (hasil benar: 3 halaman, 2 B&W + 1 warna, Rp 2.500 per copy), lalu
   **Bayar (Simulasi)** atau voucher `PRINTGRATIS`. Dalam ±3 detik agent
   mengambil job dan PDF hasil cetak muncul di `C:\PrintOutput` **tanpa
   dialog apa pun**, status di HP berubah jadi `PRINTED`.

Frontend otomatis memanggil API di host yang sama port 8000, jadi tidak ada
konfigurasi alamat untuk pemakaian LAN. Override bila perlu lewat
`frontend/.env.local` (`NEXT_PUBLIC_API_BASE_URL`).

## Jalankan manual (tanpa .bat)

```powershell
# Backend
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Frontend (terminal lain)
cd frontend
npm install
npm run dev -- --hostname 0.0.0.0 --port 3000

# Print agent (terminal lain, di PC printer)
cd print-agent
$env:PRINTER_NAME = "Bullzip PDF Printer"
python agent.py
```

## Docker (backend + frontend)

```bash
docker compose up --build
```

Print agent tetap jalan native di Windows (Docker tidak bisa menjangkau
spooler Windows), arahkan `BACKEND_URL` ke `http://<IP-host>:8000`.
Image backend sudah termasuk LibreOffice untuk konversi DOCX.

## API

| Endpoint | Fungsi |
|---|---|
| `GET /health` | Health check |
| `POST /api/v1/analyze` | Cek harga saja, tidak menyimpan file |
| `POST /api/v1/orders` | Upload PDF/DOCX + `copies` → order `PENDING` |
| `GET /api/v1/orders/{id}` | Status order (frontend polling ini) |
| `POST /api/v1/orders/{id}/pay/test` | Bayar simulasi → `LUNAS` |
| `POST /api/v1/orders/{id}/pay/voucher` | Voucher sekali pakai → `LUNAS` |
| `POST /api/v1/orders/{id}/reprint` | Ulangi order `FAILED` |
| `POST /api/v1/orders/{id}/cancel` | Batalkan order `PENDING`, file dihapus |
| `GET /api/v1/cashier/orders/by-code/{code}` | Kasir cari order (header `X-Cashier-Token`) |
| `POST /api/v1/cashier/orders/{id}/mark-paid` | Kasir tandai lunas manual (tunai) |
| `POST /api/v1/webhooks/payment` | Seam Midtrans/Xendit (header `X-Webhook-Secret`) |
| `GET /api/v1/kiosk/qr?url=...` | PNG QR code |
| `GET /api/v1/agent/jobs/next` | Agent klaim job `LUNAS` (header `X-Agent-Token`) |
| `GET /api/v1/agent/jobs/{id}/file` | Agent download PDF job |
| `POST /api/v1/agent/jobs/{id}/complete` | Agent lapor sukses/gagal |

## Konfigurasi penting

Lihat `.env.example`. Yang wajib diperhatikan sebelum dipakai beneran:

- `AGENT_TOKEN` — ganti dari default, samakan di backend dan agent.
- `CASHIER_TOKEN` — token untuk halaman/endpoint kasir (tandai lunas manual).
- `VOUCHER_CODES` — daftar voucher sekali pakai, pisah koma.
- `ENABLE_TEST_PAYMENT=false` — matikan tombol bayar simulasi di produksi.
- `WEBHOOK_SECRET` — secret untuk webhook payment gateway.
- `PRICE_BW_IDR` / `PRICE_COLOR_IDR` — tarif per halaman (500 / 1.500).
- `ORDER_TTL_MINUTES` — order belum bayar kedaluwarsa & filenya dihapus (30).
- `PRINTING_LEASE_MINUTES` — job yang diklaim agent tapi tidak pernah lapor
  balik dipindah ke `FAILED` setelah ini (15), supaya tidak nyangkut selamanya.
- `FAILED_RETENTION_MINUTES` — file order `FAILED` disimpan untuk cetak ulang
  selama ini, lalu dihapus (120).
- `MAX_PAGES` / `MAX_RENDER_PIXELS` — batas keras jumlah halaman dan luas
  render per halaman saat analisis (200 / 40 juta piksel).

## Cara deteksi warna

Setiap halaman di-render 100 DPI lalu pikselnya disampling. Piksel berwarna
kalau selisih channel RGB ≥ 32 (mengabaikan noise chroma scan JPEG); halaman
berwarna kalau ≥ 0,1% piksel sampel berwarna — logo kecil berwarna tetap
kena tarif warna, seperti aturan tempat print umumnya. Tuning lewat
`COLOR_CHANNEL_DELTA` dan `COLOR_PIXEL_RATIO_THRESHOLD`.

## Privasi

- File user hanya ada selama order aktif, disimpan dengan nama UUID
  (nama asli hanya metadata).
- Sukses masuk spooler → file server **dan** file lokal agent dihapus.
- Gagal cetak → file server dipertahankan untuk cetak ulang, file lokal
  agent tetap dihapus.
- Order tidak dibayar melewati TTL → status `EXPIRED`, file dihapus.
- Job `PRINTING` tanpa laporan agent melewati lease → `FAILED`, file disimpan
  untuk cetak ulang. Order `FAILED` melewati masa retensi → `EXPIRED`, file
  dihapus. Pembersihan berjalan otomatis tiap 60 detik, tidak hanya saat ada
  request.
- Kalau cetak gagal di tengah (mis. copy 2 dari 3), backend mencatat
  `printed_copies`; **Cetak Ulang hanya mencetak sisanya**, tidak mengulang
  copy yang sudah masuk spooler.

## Tes

```powershell
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -q     # 22 test
python scripts\analyze_pdf.py samples\sample.pdf
python scripts\list_printers.py
python scripts\test_silent_print.py samples\sample.pdf --printer "Bullzip PDF Printer" --execute
```

## Aturan keras

- **Dilarang `window.print()`** — browser tidak pernah mencetak.
- Cetak selalu SumatraPDF CLI: `-print-to "<printer>" -silent`.
- Agent menarik job (polling keluar), jadi PC kiosk tidak perlu port
  forwarding.
