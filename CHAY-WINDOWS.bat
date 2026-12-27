@echo off
setlocal
cd /d "%~dp0"
title FTU Smart Communication Hub

where node >nul 2>nul
if %errorlevel%==0 (
  node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" && goto install
)
if exist ".node\node.exe" goto useLocal

echo Dang tai Node.js (chi lan dau, can co mang)...
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\get-node.ps1"
if errorlevel 1 goto failed

:useLocal
set "PATH=%~dp0.node;%PATH%"

:install
if exist "node_modules\.ok" goto start
echo Dang cai thu vien (chi lan dau, mat vai phut)...
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
echo ok> node_modules\.ok

:start
node scripts\start.mjs
if errorlevel 1 goto failed
pause
exit /b 0

:failed
echo.
echo CO LOI. Hay chup man hinh cua so nay va gui cho Claude.
pause
exit /b 1
