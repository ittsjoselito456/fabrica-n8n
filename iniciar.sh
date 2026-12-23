#!/bin/sh
# La primera vez con Gemini carga y publica los agentes. Después no toca los cambios hechos en n8n.
set -e
MARCA=/home/node/.n8n/.fabrica-gemini
MARCA_VOZ=/home/node/.n8n/.fabrica-voz
if [ ! -f "$MARCA" ]; then
  echo "Cargando los agentes. Tarda un par de minutos..."
  n8n import:credentials --input=/fabrica/credenciales.json
  n8n import:workflow --separate --input=/fabrica/flujos
  for f in /fabrica/flujos/*.json; do
    id="${f##*/}"
    n8n publish:workflow --id="${id%.json}"
  done
  : > "$MARCA"
  : > "$MARCA_VOZ"
fi
# Añade la voz a instalaciones anteriores sin tocar credenciales ni otros flujos.
if [ ! -f "$MARCA_VOZ" ]; then
  echo "Añadiendo la voz..."
  n8n import:workflow --input=/fabrica/flujos/synkoVoz00000001.json
  n8n publish:workflow --id=synkoVoz00000001
  : > "$MARCA_VOZ"
fi
echo "Arrancando n8n"
exec n8n start
