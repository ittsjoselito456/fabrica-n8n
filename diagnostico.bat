@echo off
chcp 65001 >nul
cd /d "%~dp0"
set S=diagnostico.txt
echo Recogiendo datos. Tarda hasta 4 minutos, no cierres esta ventana...
echo === FECHA %date% %time% > %S%
echo === EQUIPO >> %S%
powershell -NoProfile -Command "$c=Get-CimInstance Win32_ComputerSystem; 'RAM GB: '+[math]::Round($c.TotalPhysicalMemory/1GB,1); 'RAM libre GB: '+[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB,1); (Get-CimInstance Win32_Processor).Name; (Get-CimInstance Win32_VideoController).Name" >> %S% 2>&1
echo === DOCKER >> %S%
docker info --format "CPUs {{.NCPU}} Memoria {{.MemTotal}}" >> %S% 2>&1
docker compose ps -a >> %S% 2>&1
echo === CONSUMO ANTES >> %S%
docker stats --no-stream >> %S% 2>&1
echo === MODELOS >> %S%
docker compose exec -T ollama ollama list >> %S% 2>&1
docker compose exec -T ollama ollama ps >> %S% 2>&1
echo === PRUEBA >> %S%
docker compose restart ollama >> %S% 2>&1
timeout /t 8 /nobreak >nul
docker compose exec -T ollama timeout 180 ollama run llama3.2:3b "Hola, responde en una frase" --verbose >> %S% 2>&1
echo Codigo de salida: %errorlevel% >> %S%
echo === CONSUMO DESPUES >> %S%
docker compose exec -T ollama ollama ps >> %S% 2>&1
docker stats --no-stream >> %S% 2>&1
echo === REGISTRO OLLAMA >> %S%
docker compose logs --no-color --tail 80 ollama >> %S% 2>&1
echo === REGISTRO N8N >> %S%
docker compose logs --no-color --tail 40 n8n >> %S% 2>&1
echo.
echo LISTO. Ya puedes cerrar esta ventana y avisar en el chat.
pause
