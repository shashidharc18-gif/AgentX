@echo off
cd /d "%~dp0"
if not exist dist\index.html (
 call npm install --no-audit --no-fund || exit /b 1
 call npm run build || exit /b 1
)
python -u demo.py
pause
