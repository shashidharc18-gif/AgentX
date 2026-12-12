@echo off
cd /d "%~dp0"
python -m pip install -r requirements.txt
if errorlevel 1 goto done
if not exist .env copy .env.example .env
echo Save and close Notepad after entering one or both keys. Use only synthetic data.
start /wait notepad.exe .env
python check_ai.py
:done
pause
