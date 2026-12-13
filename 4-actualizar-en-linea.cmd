@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo  Cuenca Viva - actualizar la version en linea
echo ============================================
call npx --yes vercel@latest --prod --yes
echo.
echo Listo. Recarga https://cuenca-viva-tau.vercel.app con Ctrl+F5
pause
