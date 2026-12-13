@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist logs mkdir logs
echo ============================================
echo  Cuenca Viva - instalar y compilar
echo ============================================
where node >nul 2>nul
if errorlevel 1 (
  echo No encuentro Node.js. Instala la version LTS desde https://nodejs.org o con nvm y vuelve a intentar.
  echo NODE_NO_ENCONTRADO > logs\instalar.log
  pause
  exit /b 1
)
node -v > logs\versiones.log
call npm -v >> logs\versiones.log
echo [1/2] Instalando dependencias (puede tardar unos minutos)...
call npm install > logs\instalar.log 2>&1
if errorlevel 1 (
  echo ERROR al instalar. Avisale a Claude: el detalle quedo en logs\instalar.log
  pause
  exit /b 1
)
echo [2/2] Compilando el proyecto...
call npm run build > logs\build.log 2>&1
if errorlevel 1 (
  echo ERROR al compilar. Avisale a Claude: el detalle quedo en logs\build.log
  pause
  exit /b 1
)
echo.
echo LISTO: el proyecto se instalo y compilo sin errores.
echo Siguiente paso: crea el archivo .env.local con tus llaves de Supabase y abre 2-iniciar-local.cmd
pause
