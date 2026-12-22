@echo off
setlocal
cd /d "%~dp0frontend"
call npm run dev
if errorlevel 1 pause
