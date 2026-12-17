@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist server.js goto incomplete
if not exist package.json goto incomplete
if not exist package-lock.json goto incomplete
where node.exe >nul 2>&1 || goto runtime
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(a<24||(a===24&&b<7)||typeof require('node:crypto').argon2!=='function'||!require('node:sqlite').DatabaseSync)process.exit(1)" >nul 2>&1
if errorlevel 1 goto runtime
if exist "node_modules\ws\index.js" goto startapp
where npm.cmd >nul 2>&1 || goto runtime
echo Memasang dependensi dari package-lock.json. Periksa koneksi internet.
call npm.cmd ci --ignore-scripts
if errorlevel 1 goto installerror
:startapp
node server.js
if errorlevel 1 goto servererror
popd
exit /b 0
:runtime
echo Pasang Node.js 24.7.0 atau lebih baru beserta npm dari https://nodejs.org/ lalu buka ulang CMD.
goto fail
:incomplete
echo Ekstrak seluruh ZIP. Pastikan server.js, package.json dan package-lock.json tersedia.
goto fail
:installerror
echo Instalasi gagal. Periksa koneksi internet dan pesan npm di atas.
goto fail
:servererror
echo Server berhenti. Jika muncul EADDRINUSE, periksa apakah server sudah aktif.
:fail
popd
pause
exit /b 1
