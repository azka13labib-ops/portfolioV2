@echo off
cd /d %~dp0frontend
if not exist node_modules (
  call npm install
)
echo Frontend jalan di http://0.0.0.0:3000
call npm run dev -- --hostname 0.0.0.0 --port 3000
pause
