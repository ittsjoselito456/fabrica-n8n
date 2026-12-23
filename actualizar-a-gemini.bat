@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Quitando la IA local y pasando a Gemini. Los datos guardados se conservan.
docker compose up -d --remove-orphans --force-recreate
if errorlevel 1 (
  echo HA FALLADO. Copia el mensaje de arriba en el chat.
  pause
  exit /b 1
)
echo.
echo Publicando los agentes. Tarda unos minutos: espera a ver "Editor is now accessible".
echo Despues puedes cerrar esta ventana.
docker compose logs -f --tail 5 n8n
