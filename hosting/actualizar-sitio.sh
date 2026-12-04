#!/bin/bash
# Actualiza public_html con la rama `deploy` del repo (el sitio ya generado por GitHub Actions).
# Va en el hosting, FUERA de public_html, y lo ejecuta una tarea programada (cron) cada 10 minutos:
#   /bin/bash /home/USUARIO/domains/DOMINIO/actualizar-sitio.sh
# Solo hace algo cuando cambia version.txt en la rama deploy. No necesita credenciales (repo público).
# Deja un registro corto en actualizar-sitio.log, junto al script.
set -u
REPO="andrew2e/calculadora-apuestas"
RAMA="deploy"
RAW="${RAW:-https://raw.githubusercontent.com/$REPO/$RAMA}"
TAR="${TAR:-https://codeload.github.com/$REPO/tar.gz/refs/heads/$RAMA}"
BASE="$(cd "$(dirname "$0")" && pwd)"
DEST="$BASE/public_html"
LOG="$BASE/actualizar-sitio.log"
log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }

[ -d "$DEST" ] || { log "ERROR: no existe $DEST"; exit 1; }

# La primera vez deja constancia de que la tarea corre y de qué herramientas hay.
if [ ! -f "$BASE/.deploy-revisado" ]; then
  log "Primera ejecución. curl: $(command -v curl || echo NO HAY) | tar: $(command -v tar || echo NO HAY) | rsync: $(command -v rsync || echo 'no hay, se copia con cp')"
  touch "$BASE/.deploy-revisado"
fi

# 1. ¿Hay versión nueva? version.txt lleva el commit de main del que salió el sitio.
#    Si la rama deploy no existe todavía, no hace nada.
NUEVA="$(curl -fsS --max-time 30 "$RAW/version.txt" 2>/dev/null | tr -d '[:space:]')" || exit 0
echo "$NUEVA" | grep -Eq '^[0-9a-f]{40}$' || exit 0
ACTUAL="$(cat "$BASE/.deploy-actual" 2>/dev/null || true)"
[ "$NUEVA" = "$ACTUAL" ] && exit 0

# 2. Descargar la rama y comprobar que es un sitio completo, y de esa misma versión, antes de tocar nada
TMP="$(mktemp -d)" || exit 1
trap 'rm -rf "$TMP"' EXIT
curl -fsSL --max-time 120 "$TAR" -o "$TMP/sitio.tar.gz" || { log "ERROR: no se pudo descargar $NUEVA"; exit 1; }
mkdir "$TMP/x" && tar -xzf "$TMP/sitio.tar.gz" -C "$TMP/x" --strip-components=1 || { log "ERROR: no se pudo descomprimir $NUEVA"; exit 1; }
if [ ! -s "$TMP/x/index.html" ] || [ ! -d "$TMP/x/assets" ] || [ ! -s "$TMP/x/version.txt" ]; then
  log "ERROR: la descarga no parece el sitio (falta index.html, assets o version.txt). No se toca nada."
  exit 1
fi
# Si GitHub aún sirve versiones distintas en cada dirección, se espera a la siguiente pasada.
[ "$(tr -d '[:space:]' < "$TMP/x/version.txt")" = "$NUEVA" ] || exit 0

# 3. Copiar. Primero lo nuevo; después se borra lo que ya no está en la rama.
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete "$TMP/x/" "$DEST/" || { log "ERROR: rsync falló con $NUEVA"; exit 1; }
else
  cp -a "$TMP/x/." "$DEST/" || { log "ERROR: la copia falló con $NUEVA"; exit 1; }
  (cd "$DEST" && find . -mindepth 1 -depth | while read -r f; do [ -e "$TMP/x/$f" ] || rm -rf "$f"; done)
fi
echo "$NUEVA" > "$BASE/.deploy-actual"
log "Publicado $NUEVA"
