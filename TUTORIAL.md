# Tutorial: tu primer paquete de stickers en 15 minutos

Al final de este tutorial vas a tener en tu WhatsApp un paquete de stickers hecho por vos, a partir de un tweet y de tus propias fotos.
**WhatsApp nunca se conecta a este programa**: vos importás el paquete con una app de stickers común, como hace todo el mundo.

Está pensado para Windows + celular. Si usás Mac, mirá las notas 🍎. Detalles de cada paso en **GUIA.md**.

---

## Parte A — En la computadora (una sola vez)

### Paso 1 · Instalar Node.js (3 min)
1. Entrá a **https://nodejs.org** y descargá la versión **LTS** (un archivo tipo `node-v20…-x64.msi` o `node-v22…-x64.msi`).
2. **Doble clic en ese archivo .msi** para abrir el instalador.
3. *Next* → aceptá la licencia → *Next, Next, Next* (dejá todo como viene).
   - Si aparece una casilla de **"Tools for Native Modules" / "Chocolatey"**, **no hace falta marcarla**.
4. *Install* → si Windows pregunta "¿Permitir cambios?", **Sí** → *Finish*.
5. **Reiniciá la compu** (así Windows reconoce el comando `node`).

> No hace falta `winget`, `fnm` ni nada de lo que aparece en la página de Node para la terminal: el instalador .msi alcanza.

### Paso 2 · Poner la carpeta en el Escritorio (1 min)
1. Descargá **sticker-pack-maker.zip** y movelo al Escritorio.
2. Clic derecho → **Extraer todo…** → **Extraer**.
3. Adentro de la carpeta `sticker-pack-maker` tenés que ver `Iniciar.bat`, `GUIA.md`, `TUTORIAL.md` y las carpetas `src` y `public`.

### Paso 3 · Poner ffmpeg adentro de la carpeta (3 min)
ffmpeg es el programa que convierte las imágenes. No se instala: solo hay que dejarlo dentro de la carpeta.
1. Descargá este archivo (unos 100 MB):
   **https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip**
2. Cuando termine, clic derecho sobre `ffmpeg-release-essentials.zip` → **Extraer todo…** → **Extraer**.
3. Se crea una carpeta llamada algo como **`ffmpeg-8.0-essentials_build`** (el número puede variar).
4. **Arrastrá esa carpeta adentro de `sticker-pack-maker`.** Tiene que quedar así:
   ```
   sticker-pack-maker\
   ├── ffmpeg-8.0-essentials_build\
   │   └── bin\
   │       ├── ffmpeg.exe
   │       └── ffprobe.exe
   ├── Iniciar.bat
   ├── src\
   └── ...
   ```
   > Ojo: a veces Windows crea una carpeta dentro de otra con el mismo nombre (`ffmpeg-…\ffmpeg-…\bin`). También funciona, el programa la encuentra igual.

🍎 Mac: instalá Homebrew (https://brew.sh) y después `brew install node ffmpeg` (en Mac no hace falta el paso 3).

---

## Parte B — Hacer los stickers

### Paso 4 · Abrir el programa (30 seg)
1. Doble clic en **`Iniciar.bat`**.
   - Si Windows muestra "Windows protegió su PC": **Más información → Ejecutar de todas formas**.
   - Si Windows pregunta por el **firewall**, tocá **Permitir** (para poder entrar desde el celular).
2. Se abre una ventana negra (**no la cierres**) y, a los pocos segundos, el navegador con la página **Sticker Pack Maker**.
   - Si la ventana dice **"No encontré ffmpeg"**, revisá el paso 3: la carpeta de ffmpeg tiene que estar *adentro* de `sticker-pack-maker`.
   - Si dice **"No encontré Node.js"**, reiniciá la compu (paso 1.5).
3. En la ventana negra fijate la línea que dice **"Desde el celular: http://192.168.x.x:3000"**. Anotala, la vas a usar en la Parte C.

🍎 Mac: clic derecho en `Iniciar.command` → **Abrir** → **Abrir** (la primera vez).

### Paso 5 · Agregar un tweet (1 min)
1. Buscá un tweet con una foto o GIF que te guste, tocá **Compartir → Copiar link**.
2. Pegalo en el cuadro de arriba de la página y tocá **Agregar**.
3. En unos segundos aparece en **"Tus stickers"** ✅. Si el tweet tenía 4 fotos, aparecen las 4.

> La cuadrícula gris que ves detrás del sticker significa **transparente**: en WhatsApp no se va a ver ningún borde.

### Paso 6 · Agregar tus propias fotos o GIFs (1 min)
1. Tocá el recuadro **"📁 Tocá para elegir fotos…"** (o arrastrá archivos encima).
2. Elegí varias fotos.

### Paso 7 · Retocar (opcional)
Debajo de cada sticker:
- **Ajustar / Recortar / Estirar**: cambia cómo entra la imagen en el cuadrado.
  - *Ajustar*: entra completa y lo que sobra queda transparente.
  - *Recortar*: llena todo el cuadrado (corta los costados).
- **◀ ▶**: cambian el orden.
- **🗑**: borra el sticker.

### Paso 8 · Nombrar el paquete
En **"3 · Descargar el paquete"** escribí el **nombre** (ej: "Memes del grupo") y el **autor** (tu nombre).

> Necesitás **al menos 3 stickers** por paquete (máximo 30). Con **"Todo en un solo paquete"** activado, los fijos y los animados van juntos en el mismo paquete.

---

## Parte C — Pasarlo a WhatsApp desde el celular

### Paso 9 · Instalar la app importadora (1 min)
- **Android**: en Play Store buscá **"Sticker Maker"** de **Viko & Co.** e instalala.
- **iPhone**: en App Store buscá **"Sticker Maker Studio"** (también de Viko & Co.).

### Paso 10 · Abrir la página desde el celular (1 min)
1. Conectá el celular al **mismo WiFi** que la compu.
2. Abrí el navegador del celular y escribí la dirección del paso 4 (ej: `http://192.168.0.15:3000`).
3. Ves la misma página, con tus stickers.

### Paso 11 · Descargar e importar (2 min)
1. Tocá **⬇️ Descargar .wastickers** en el paquete que quieras.
2. Abrí el archivo descargado:
   - **Android**: desde la notificación de descarga o la app **Archivos → Descargas** → tocá el archivo → elegí **Sticker Maker**.
   - **iPhone**: Safari → ícono de descargas (flecha) → tocá el archivo → botón **Compartir** → **Sticker Maker Studio**.
3. Se abre el paquete en Sticker Maker. Tocá **"Agregar a WhatsApp"** y confirmá **Agregar**.

### Paso 12 · ¡Usarlo! 🎉
En WhatsApp abrí cualquier chat → ícono de stickers 😊 → tu paquete aparece en la fila de arriba.

---

### ¿El archivo no se abrió con Sticker Maker?
Plan B (siempre funciona):
1. En la página tocá **⬇️ Imágenes sueltas (.zip)** y descomprimilo en el celular (tocarlo en la app Archivos alcanza).
2. En Sticker Maker: **Crear un nuevo paquete** → tocá cada casilla → elegí la imagen desde la galería/archivos → **no** recortes, confirmá tal cual.
3. Con 3 o más stickers, tocá **Agregar a WhatsApp**.

### ¿Cerrar el programa?
Cerrá la ventana negra (o **Ctrl + C** dentro de ella). Tus stickers quedan guardados en la carpeta `datos` y aparecen de nuevo la próxima vez que lo abras.

¿Algo falló? Mirá **GUIA.md → Problemas comunes**, o copiá el mensaje de error y pasáselo a Claude.
