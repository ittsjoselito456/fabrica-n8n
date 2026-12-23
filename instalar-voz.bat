@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Instalando la voz. No se tocan la clave ni los datos...
docker compose up -d --force-recreate
if errorlevel 1 goto mal
set /a N=0
:espera
timeout /t 5 /nobreak >nul
set /a N+=1
echo Arrancando... %N%
curl -sf -o nul http://localhost:5678/healthz/readiness
if not errorlevel 1 goto listo
if %N% LSS 120 goto espera
:mal
docker compose logs --no-color --tail 200 n8n > error-voz.txt 2>&1
echo HA FALLADO. Avisa en el chat.
pause
exit /b 1
:listo
echo LISTO. Se abre la pagina de voz.
start "" http://localhost:5678/voz/
pause
