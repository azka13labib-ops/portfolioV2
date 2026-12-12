@echo off
cd /d %~dp0backend
if not exist .venv (
  py -m venv .venv
  call .venv\Scripts\activate.bat
  pip install -r requirements.txt
) else (
  call .venv\Scripts\activate.bat
)
echo Backend jalan di http://0.0.0.0:8000  (docs: http://127.0.0.1:8000/docs)
uvicorn app.main:app --host 0.0.0.0 --port 8000
pause
