# Arsitektur

```text
HP user ──scan QR──▶ Frontend (Next.js, mobile-first)
                          │ upload PDF
                          ▼
                     Backend API (FastAPI)
                     ├─ analisis halaman B&W/warna + harga (PyMuPDF)
                     ├─ order: PENDING ──bayar/voucher/webhook──▶ LUNAS
                     └─ antrean cetak
                          │ REST polling / WebSocket (token agent)
                          ▼
                     Local Print Agent (Python, di PC printer Windows)
                     ├─ ambil job LUNAS, download PDF ke folder lokal
                     ├─ SumatraPDF.exe -print-to "<printer>" -silent job.pdf
                     ├─ lapor status PRINTED / FAILED
                     └─ hapus file lokal; server hapus file aslinya
```

## Keputusan desain

- **Analisis dari hasil render, bukan operator vektor.** Yang dihitung adalah
  piksel akhir yang akan dicetak, jadi scan, foto tertanam, dan transparansi
  ikut terdeteksi dengan benar.
- **Silent print hanya lewat SumatraPDF CLI.** Browser tidak pernah mencetak;
  `window.print()` dilarang karena selalu butuh interaksi manual.
- **Agent yang menarik job (pull), bukan server yang mendorong ke PC.**
  PC kiosk biasanya di belakang NAT; polling/WebSocket keluar dari agent
  menghindari kebutuhan port forwarding.
- **Privasi:** file user hanya ada selama order aktif. Setelah job masuk
  spooler, file di server dan di PC agent dihapus permanen. Order yang tidak
  dibayar juga harus kedaluwarsa dan filenya dihapus (Fase 3/4).
- **Pembayaran diabstraksi di balik status order** (`PENDING` → `LUNAS`),
  jadi tombol test bayar dan voucher di MVP bisa diganti webhook
  Midtrans/Xendit tanpa mengubah alur cetak.
