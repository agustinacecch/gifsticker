# Sticker Pack Maker

Crea **paquetes de stickers para WhatsApp** a partir de links (tweets, GIFs, imágenes, TikTok…) o de archivos tuyos, **sin conectar ningún bot a WhatsApp**: cero riesgo para tu número.

- Stickers de imágenes **sin borde blanco** (el sobrante queda transparente) o recortados a cuadrado.
- Stickers **animados** desde GIFs y videos.
- Exporta archivos **.wastickers**, que se importan a WhatsApp con la app **Sticker Maker** (Android) / **Sticker Maker Studio** (iPhone).
- Se usa desde el navegador de la compu **o del celular** (mismo WiFi).

## Arranque rápido
1. Instalá **Node.js** (https://nodejs.org, instalador LTS `.msi`). Para **ffmpeg** en Windows, descargá https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip, extraelo y poné la carpeta resultante **adentro** de `sticker-pack-maker` (en Mac: `brew install ffmpeg`).
2. Doble clic en **`Iniciar.bat`** (Windows) o **`Iniciar.command`** (Mac).
3. Se abre http://localhost:3000. Pegá links o subí archivos, y descargá el `.wastickers`.

No hace falta `npm install`: no usa librerías externas.

📘 Primera vez → **TUTORIAL.md**. Todos los detalles → **GUIA.md**.

## Sobre los stickers con sonido
Los paquetes de stickers de WhatsApp no admiten audio, así que esta herramienta no puede hacerlos. Ver GUIA.md → "Preguntas frecuentes".
