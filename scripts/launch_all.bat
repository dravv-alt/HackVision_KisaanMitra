@echo off
setlocal enabledelayedexpansion
echo ========================================
echo   KisanMitra - Complete System Launch
echo ========================================
echo.

cd /d "%~dp0.."
set "PROJECT_ROOT=%CD%"
set "PYTHONPATH=%PROJECT_ROOT%"

REM Pick .venv Python only if it actually has uvicorn installed, else use global Python
set "PY_EXE=python"
if exist "%PROJECT_ROOT%\..\.venv\Scripts\python.exe" (
    "%PROJECT_ROOT%\..\.venv\Scripts\python.exe" -c "import uvicorn" >nul 2>&1
    if !errorlevel! == 0 set "PY_EXE=%PROJECT_ROOT%\..\.venv\Scripts\python.exe"
)
echo Using Python: %PY_EXE%
echo.

echo [1/3] Ensuring MongoDB is running...
"%PY_EXE%" -c "import socket,sys; s=socket.socket(); s.settimeout(1); rc=s.connect_ex(('127.0.0.1',27017)); s.close(); sys.exit(0 if rc==0 else 1)" >nul 2>&1
if %errorlevel% == 0 (
    echo MongoDB is already running on localhost:27017.
) else (
    net start MongoDB >nul 2>&1
    if !errorlevel! == 0 (
        echo MongoDB service started.
    ) else (
        where mongod >nul 2>&1
        if !errorlevel! == 0 (
            start "MongoDB Server" /D "%PROJECT_ROOT%" cmd /k mongod --dbpath C:\data\db
        ) else if exist "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" (
            echo MongoDB is not running on 27017. Start the MongoDB service or run mongod.exe.
        ) else (
            echo Warning: MongoDB not detected on 27017 or PATH. Ensure MongoDB is running.
        )
    )
)

timeout /t 2 /nobreak >nul

echo [2/3] Starting Backend API Server on http://localhost:8000 ...
start "Backend API Server" /D "%PROJECT_ROOT%" cmd /k "%PY_EXE%" -m uvicorn Backend.api.main:app --reload --port 8000

timeout /t 4 /nobreak >nul

echo [3/3] Starting Frontend Dev Server on http://localhost:5173 ...
start "Frontend Dev Server" /D "%PROJECT_ROOT%\Frontend\kisanmitra-app" cmd /k npm run dev

timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo   Services Launched!
echo ========================================
echo   Backend:  http://localhost:8000
echo   Swagger:  http://localhost:8000/docs
echo   Frontend: http://localhost:5173
echo   Login:    http://localhost:5173/login
echo ========================================
echo.
start http://localhost:5173/login
pause
