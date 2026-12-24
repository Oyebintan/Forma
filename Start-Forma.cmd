@echo off
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 LTS from https://nodejs.org and run this file again.
 pause
 exit /b 1
)
if not exist node_modules\.bin\next.cmd call npm ci
if errorlevel 1 goto failed
if not exist .next\BUILD_ID call npm run build
if errorlevel 1 goto failed
echo Open http://127.0.0.1:3000 in your browser. Keep this window open.
call npm start -- --hostname 127.0.0.1
:failed
pause
