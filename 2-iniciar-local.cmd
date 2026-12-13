@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .env.local (
  echo Falta el archivo .env.local con las llaves de Supabase. Copia .env.example como .env.local y completalo.
  pause
  exit /b 1
)
echo Iniciando Cuenca Viva en http://localhost:3100
echo El navegador se abrira solo en unos segundos. Cierra esta ventana para detener la app.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 10; Start-Process 'http://localhost:3100'"
call npm run dev
