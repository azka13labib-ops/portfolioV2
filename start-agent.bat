@echo off
cd /d %~dp0print-agent
if "%BACKEND_URL%"=="" set BACKEND_URL=http://127.0.0.1:8000
if "%AGENT_TOKEN%"=="" set AGENT_TOKEN=dev-agent-token-change-me
if "%PRINTER_NAME%"=="" set PRINTER_NAME=Bullzip PDF Printer
echo Print agent: backend %BACKEND_URL%, printer "%PRINTER_NAME%"
where py >nul 2>nul
if %errorlevel%==0 (
  py agent.py
) else (
  python agent.py
)
pause
