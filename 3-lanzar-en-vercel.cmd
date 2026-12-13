@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist logs mkdir logs
echo ============================================
echo  Cuenca Viva - publicar en Vercel
echo ============================================
echo Revisando paquetes (queda en logs\audit.log)...
call npm audit > logs\audit.log 2>&1
echo.
echo Ahora se conecta con Vercel. La primera vez te pide iniciar sesion:
echo   elige "Continue with GitHub" con las flechas y Enter; se abre el navegador.
echo Despues responde asi:
echo   Set up and deploy?                       : y
echo   Which scope?                             : Enter (tu cuenta)
echo   Link to existing project?                : n
echo   What's your project's name?              : cuenca-viva
echo   In which directory is your code located? : Enter
echo   Want to modify these settings?           : n
echo   Do you want to change additional settings? : n
echo.
call npx --yes vercel@latest --prod
echo.
echo Si termino bien, arriba aparece la direccion https://...vercel.app
echo Avisale a Claude para el siguiente paso.
pause
