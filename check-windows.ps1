# Preflight check for the Web-to-Print kiosk on Windows.
# Read-only except: creates C:\PrintOutput if missing.
# Run via check-windows.bat (double-click). Nothing is installed or printed.

$fail = 0
function Ok($msg)   { Write-Host "[OK]   $msg" -ForegroundColor Green }
function Bad($msg)  { Write-Host "[FAIL] $msg" -ForegroundColor Red; $script:fail++ }
function Warn($msg) { Write-Host "[WARN] $msg" -ForegroundColor Yellow }

Write-Host "=== Web-to-Print kiosk - cek kesiapan Windows ==="

# Python 3.11+
$py = Get-Command py -ErrorAction SilentlyContinue
if (-not $py) { $py = Get-Command python -ErrorAction SilentlyContinue }
if ($py) {
    $v = & $py.Source --version 2>&1
    if ($v -match 'Python 3\.(1[1-9]|[2-9]\d)') { Ok "Python: $v" }
    else { Bad "Python ketemu ($v) tapi butuh 3.11+. Install dari python.org, centang 'Add to PATH'." }
} else { Bad "Python tidak ketemu. Install Python 3.11+ dari python.org, centang 'Add to PATH'." }

# Node 20+ (frontend)
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    $v = & node --version
    if ($v -match '^v(2\d|[3-9]\d)\.') { Ok "Node.js: $v" }
    else { Bad "Node.js $v terlalu lama, butuh v20+. Install dari nodejs.org." }
} else { Bad "Node.js tidak ketemu. Install Node 20+ dari nodejs.org." }

# SumatraPDF (silent print)
$sumatraPaths = @(
    "$env:LOCALAPPDATA\SumatraPDF\SumatraPDF.exe",
    "$env:ProgramFiles\SumatraPDF\SumatraPDF.exe",
    "${env:ProgramFiles(x86)}\SumatraPDF\SumatraPDF.exe"
)
$sumatra = $sumatraPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $sumatra) {
    $cmd = Get-Command SumatraPDF.exe -ErrorAction SilentlyContinue
    if ($cmd) { $sumatra = $cmd.Source }
}
if ($sumatra) { Ok "SumatraPDF: $sumatra" }
else { Bad "SumatraPDF tidak ketemu. Install dari sumatrapdfreader.org (agent butuh ini buat cetak tanpa dialog)." }

# Printer: Bullzip or any printer
try {
    $printers = Get-Printer -ErrorAction Stop | Select-Object -ExpandProperty Name
    $bullzip = $printers | Where-Object { $_ -match 'Bullzip' } | Select-Object -First 1
    if ($bullzip) { Ok "Printer virtual: $bullzip" }
    else {
        Warn "Bullzip tidak ketemu. Printer yang ada: $($printers -join ', ')"
        Warn "Install Bullzip PDF Printer, atau set PRINTER_NAME ke printer fisik di start-agent.bat."
    }
} catch { Warn "Tidak bisa membaca daftar printer: $($_.Exception.Message)" }

# Output folder for Bullzip auto-save
if (Test-Path 'C:\PrintOutput') { Ok "Folder output: C:\PrintOutput ada" }
else {
    try { New-Item -ItemType Directory -Path 'C:\PrintOutput' | Out-Null; Ok "Folder output: C:\PrintOutput baru dibuat" }
    catch { Bad "Tidak bisa membuat C:\PrintOutput: $($_.Exception.Message)" }
}
Warn "Manual (tidak bisa dicek script): Bullzip Options > Dialogs > Show save as dialog = Never, General > File Name = C:\PrintOutput\<docname>.pdf"

# Ports 3000 / 8000
foreach ($port in 3000, 8000) {
    $inUse = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($inUse) { Warn "Port $port sedang dipakai (mungkin kiosk sudah jalan). Kalau bukan, tutup aplikasi itu dulu." }
    else { Ok "Port $port bebas" }
}

# Sample file + LAN IP for the phone
$sample = Join-Path $PSScriptRoot 'backend\samples\sample.pdf'
if (Test-Path $sample) { Ok "File tes ada: backend\samples\sample.pdf (hasil benar: 3 halaman, 2 B&W + 1 warna, Rp 2.500)" }
else { Bad "backend\samples\sample.pdf hilang - zip-nya mungkin tidak terekstrak utuh." }

# Prefer a real LAN adapter: skip loopback/link-local and virtual adapters
# (WSL, Hyper-V, VMware, VirtualBox, VPN/Tailscale) whose IP a phone cannot reach.
$lanCandidates = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' } |
    Where-Object { $_.InterfaceAlias -notmatch 'vEthernet|WSL|Hyper-V|VMware|VirtualBox|Tailscale|VPN|Loopback' }
$lan = $lanCandidates |
    Where-Object { $_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)' } |
    Select-Object -First 1 -ExpandProperty IPAddress
if (-not $lan) { $lan = $lanCandidates | Select-Object -First 1 -ExpandProperty IPAddress }
if ($lan) { Ok "IP LAN PC ini: $lan  ->  buka http://$($lan):3000 dari HP (Wi-Fi sama), QR di halaman itu yang di-scan" }
else { Warn "IP LAN tidak ketemu. Cek koneksi Wi-Fi/ethernet, lalu jalankan ipconfig." }

Write-Host ""
if ($fail -eq 0) {
    Write-Host "Siap. Urutan jalanin: start-backend.bat -> start-frontend.bat -> start-agent.bat, lalu upload sample.pdf dan bayar simulasi / voucher PRINTGRATIS. Hasil cetak harus muncul di C:\PrintOutput tanpa dialog." -ForegroundColor Green
} else {
    Write-Host "Ada $fail yang FAIL di atas - bereskan itu dulu, lalu jalankan check-windows.bat lagi." -ForegroundColor Red
}
