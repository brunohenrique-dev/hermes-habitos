@echo off
REM Hermes - instala (na primeira vez) e abre a API e o site em duas janelas.
REM Requer Python 3.12+ e Node.js 22+ instalados.
cd /d "%~dp0"

if not exist backend\.venv (
  echo Criando ambiente Python...
  py -m venv backend\.venv || python -m venv backend\.venv
  backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
)
if not exist frontend\node_modules (
  echo Instalando dependencias do site...
  cd frontend
  call npm install
  cd ..
)

start "Hermes API" cmd /k "cd backend && .venv\Scripts\python -m uvicorn app.main:app --reload"
start "Hermes Web" cmd /k "cd frontend && npm run dev"
echo.
echo Aguarde alguns segundos e abra http://localhost:5173 no navegador.
echo Login demo: demo@hermes.dev / hermes123
pause
