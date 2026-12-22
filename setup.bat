@echo off
setlocal
cd /d "%~dp0"

echo Setting up CircuitIQ backend dependencies...
python -m pip install --use-feature=truststore -r backend\requirements.txt
if errorlevel 1 (
  echo Backend dependency setup failed. Check Python and your internet connection.
  pause
  exit /b 1
)

echo Setting up CircuitIQ frontend dependencies...
pushd frontend
call npm ci
if errorlevel 1 (
  popd
  echo Frontend dependency setup failed. Check Node.js and npm.
  pause
  exit /b 1
)
popd

if not exist backend\.env (
  copy backend\.env.example backend\.env >nul
  echo Created backend\.env. Add your Gemini API key there before analyzing images.
)

echo Setup complete. Run start-circuitiq.bat to launch the app.
pause
