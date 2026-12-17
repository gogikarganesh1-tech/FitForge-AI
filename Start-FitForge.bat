@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto install
where py >nul 2>&1
if errorlevel 1 (
    python -m venv .venv
) else (
    py -3 -m venv .venv
)
if errorlevel 1 goto failed
:install
".venv\Scripts\python.exe" -c "import flask" 2>nul
if not errorlevel 1 goto start
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
:start
echo Opening FitForge AI at http://127.0.0.1:5051
".venv\Scripts\python.exe" app.py --open
if errorlevel 1 goto failed
exit /b
:failed
echo Setup did not finish. Check Python and the README.
pause
