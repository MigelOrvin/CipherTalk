@echo off
setlocal
cd /d "%~dp0"
node -e "require('node:sqlite');if(typeof require('node:crypto').argon2!=='function')process.exit(1)"
if errorlevel 1 (
 echo Pasang Node.js 24.24 atau versi kompatibel, lalu buka ulang terminal.
 pause
 exit /b 1
)
if not exist node_modules\ws\index.js (
 call npm ci --ignore-scripts
 if errorlevel 1 goto fail
)
node server.js
:fail
pause
