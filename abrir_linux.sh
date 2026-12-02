#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  exec python3 app.py "$@"
elif command -v python >/dev/null 2>&1; then
  exec python app.py "$@"
else
  echo "[Aviso] No se encontró Python 3. Abriendo web/index.html directamente..."
  xdg-open "$(pwd)/web/index.html" 2>/dev/null || open "$(pwd)/web/index.html"
fi
