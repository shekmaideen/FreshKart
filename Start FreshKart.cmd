@echo off
cd /d "%~dp0backend"
set "FRESHKART_MODE=demo"
set "PORT=5055"
echo FreshKart local demo at http://127.0.0.1:5055
echo Use demo PIN 500001. Keep this window open during the demo.
.venv\Scripts\python.exe run.py
pause
