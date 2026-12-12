# Local Print Agent

Jalan di PC Windows yang terhubung ke printer. Polling backend mencari job
`LUNAS`, download PDF, cetak silent via SumatraPDF, lapor status, hapus file
lokal. Python standard library saja — tidak perlu `pip install` apa pun.

Kalau cetak gagal di tengah beberapa copy, agent melaporkan `printed_copies`
yang sudah masuk spooler; backend lalu hanya meminta sisa copy saat dicetak
ulang (tidak menduplikasi).

## Jalankan (PowerShell)

```powershell
cd web-to-print-kiosk\print-agent
$env:BACKEND_URL = "http://127.0.0.1:8000"
$env:AGENT_TOKEN = "dev-agent-token-change-me"   # samakan dengan backend
$env:PRINTER_NAME = "Bullzip PDF Printer"        # nama persis di Windows
python agent.py
```

Tes alur tanpa printer beneran (command cetak hanya di-log):

```powershell
$env:PRINT_DRY_RUN = "1"
$env:AGENT_ONCE = "1"
python agent.py
```

## Environment variable

| Variabel | Default | Keterangan |
|---|---|---|
| `BACKEND_URL` | `http://127.0.0.1:8000` | Alamat backend |
| `AGENT_TOKEN` | `dev-agent-token-change-me` | Wajib diganti di luar dev lokal |
| `PRINTER_NAME` | — | Nama printer persis seperti di Windows |
| `SUMATRA_PDF_PATH` | auto-detect | Path `SumatraPDF.exe` kalau tidak ketemu |
| `PRINT_SETTINGS` | `fit` | Print-settings SumatraPDF |
| `POLL_SECONDS` | `3` | Interval polling job |
| `PRINT_DRY_RUN` | off | `1` = tidak benar-benar mencetak |
| `AGENT_ONCE` | off | `1` = proses satu job lalu keluar |

## Agar jalan terus di kiosk

Jalankan lewat Task Scheduler (trigger: at log on) atau NSSM sebagai Windows
service, dengan environment variable di atas. Agent tahan backend mati
sementara: polling gagal hanya di-log dan dicoba lagi.
