@echo off
setlocal enabledelayedexpansion
echo ========================================
echo   Starting KisanMitra Backend
echo ========================================
echo.

cd /d "%~dp0.."
set "PROJECT_ROOT=%CD%"
set "PYTHONPATH=%PROJECT_ROOT%"

set "PY_EXE=python"
if exist "%PROJECT_ROOT%\..\.venv\Scripts\python.exe" (
    "%PROJECT_ROOT%\..\.venv\Scripts\python.exe" -c "import uvicorn" >nul 2>&1
    if !errorlevel! == 0 set "PY_EXE=%PROJECT_ROOT%\..\.venv\Scripts\python.exe"
)

echo PYTHONPATH: %PYTHONPATH%
echo Python: %PY_EXE%
"%PY_EXE%" -m uvicorn Backend.api.main:app --reload --port 8000
pause
