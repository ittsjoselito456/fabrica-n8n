@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo OJO: esto BORRA LA CLAVE de Gemini y los cambios hechos en los flujos. Cierra la ventana para cancelar.
pause
set S=reparacion.txt
echo Reparando. Tarda varios minutos, no cierres esta ventana...
echo === ANTES %date% %time% > %S%
docker compose ps -a >> %S% 2>&1
docker compose exec -T n8n ls -la /home/node/.n8n /fabrica >> %S% 2>&1
docker compose logs --no-color --tail 400 n8n > registro-antes.txt 2>&1
echo === REINSTALAR >> %S%
docker compose exec -T n8n rm -f /home/node/.n8n/.fabrica-gemini >> %S% 2>&1
docker compose up -d --remove-orphans --force-recreate >> %S% 2>&1
set /a N=0
:espera
timeout /t 10 /nobreak >nul
set /a N+=1
echo Cargando los agentes... %N%
curl -sf -o nul http://localhost:5678/healthz/readiness
if not errorlevel 1 goto listo
if %N% LSS 90 goto espera
echo NO ARRANCA A TIEMPO >> %S%
:listo
echo === DESPUES %date% %time% >> %S%
docker compose ps -a >> %S% 2>&1
docker compose exec -T n8n ls -la /home/node/.n8n >> %S% 2>&1
docker compose exec -T n8n sh -c "n8n export:workflow --id=synkoDepto000008 | grep -oE 'gemini-[0-9a-z.-]+|llama3[^,]*|geminiSynko00001' | sort | uniq -c" >> %S% 2>&1
docker compose logs --no-color --tail 400 n8n > registro-despues.txt 2>&1
echo === FIN >> %S%
echo.
echo LISTO. Recarga n8n con Ctrl+F5 y mira en Credentials.
pause
