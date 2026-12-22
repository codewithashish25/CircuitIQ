@echo off
setlocal
cd /d "%~dp0"
start "CircuitIQ API" cmd /k call "%~dp0start-backend.bat"
timeout /t 2 /nobreak >nul
start "CircuitIQ Web" cmd /k call "%~dp0start-frontend.bat"
echo CircuitIQ is starting in two windows. Open the address printed in the web window.
