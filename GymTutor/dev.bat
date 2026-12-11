@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js 22.13 ou plus recent doit etre installe sur cet ordinateur.
    pause
    exit /b 1
)
node --watch server.mjs --dev --port 3000 --no-browser
if errorlevel 1 pause
endlocal
