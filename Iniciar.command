#!/bin/bash
# Doble clic en macOS para abrir Sticker Pack Maker
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then echo "No encontré Node.js. Instalalo desde https://nodejs.org (LTS)."; read -p "Enter para salir"; exit 1; fi
if ! command -v ffmpeg >/dev/null; then echo "No encontré ffmpeg. Instalalo con: brew install ffmpeg"; read -p "Enter para salir"; exit 1; fi
(sleep 2 && open http://localhost:3000) &
node src/server.js
