# Guía completa: Sticker Pack Maker

Si nunca lo usaste, empezá por **TUTORIAL.md**. Esta guía explica todo en detalle y sirve de referencia.

## Índice
1. [Qué hace y por qué no tiene riesgo](#1-qué-hace-y-por-qué-no-tiene-riesgo)
2. [Requisitos](#2-requisitos)
3. [Instalación](#3-instalación)
4. [Abrir y cerrar el programa](#4-abrir-y-cerrar-el-programa)
5. [Usarlo desde el celular](#5-usarlo-desde-el-celular)
6. [Agregar stickers: links y archivos](#6-agregar-stickers-links-y-archivos)
7. [Editar, ordenar y borrar](#7-editar-ordenar-y-borrar)
8. [Armar y descargar los paquetes](#8-armar-y-descargar-los-paquetes)
9. [Importar a WhatsApp](#9-importar-a-whatsapp)
10. [Soporte para más sitios (yt-dlp)](#10-soporte-para-más-sitios-yt-dlp)
11. [Preguntas frecuentes](#11-preguntas-frecuentes)
12. [Problemas comunes](#12-problemas-comunes)
13. [Cómo está hecho](#13-cómo-está-hecho)

---

## 1. Qué hace y por qué no tiene riesgo

Sticker Pack Maker es un programa que corre **en tu computadora** y se maneja desde una página web local. Con él:

1. Pegás links (un tweet, un GIF, una imagen) o subís fotos, GIFs y videos.
2. El programa los descarga y los convierte en stickers con el formato exacto que pide WhatsApp.
3. Te arma un archivo **`.wastickers`**, que es un paquete de stickers.
4. Ese archivo lo abrís con la app **Sticker Maker** del celular, que lo agrega a WhatsApp.

**Por qué no pone en riesgo tu número:** el programa **nunca se conecta a WhatsApp**. No hay bot, no hay sesión vinculada, no se manda ningún mensaje automático. Importar un paquete con Sticker Maker es lo mismo que hace cualquiera que instala stickers de una app: es la vía oficial que WhatsApp ofrece para stickers de terceros.

**Por qué no tienen borde blanco:** el borde blanco lo agrega el creador de stickers de la app de WhatsApp. Acá el sticker se arma con la imagen entera dentro del cuadrado y lo que sobra queda **transparente**.

**Sobre Sticker.ly:** Sticker.ly no tiene una forma pública de subir stickers desde otro programa, así que no se pueden mandar ahí automáticamente. Por eso se usa el formato `.wastickers`, que es el estándar que importan las apps de stickers.

---

## 2. Requisitos

| Qué | Para qué | ¿Obligatorio? |
|---|---|---|
| Computadora (Windows, Mac o Linux) | Correr el programa | Sí |
| **Node.js 20 o más nuevo** | El lenguaje del programa | Sí |
| **ffmpeg** | Convertir imágenes, GIFs y videos | Sí |
| **yt-dlp** | Links de TikTok, Instagram, Reddit, YouTube y más | Opcional |
| App **Sticker Maker** (Android) o **Sticker Maker Studio** (iPhone) | Pasar el paquete a WhatsApp | Sí |

No hace falta correr `npm install`: el programa no usa librerías externas.

---

## 3. Instalación

### 3.1 Node.js
- **Windows:** entrá a https://nodejs.org y descargá la versión **LTS** (archivo `.msi`). Doble clic en el `.msi` → *Next* en todo (la casilla "Tools for Native Modules" no hace falta) → *Install* → *Finish*. **Reiniciá la compu.**
  - No uses los comandos de terminal que muestra la página de Node (`winget`, `fnm`…): el instalador `.msi` es lo más simple.
- **Mac:** el instalador `.pkg` de https://nodejs.org, o `brew install node`.
- **Linux:** `sudo apt install nodejs npm` (si `node -v` es menor a 20, instalá una versión nueva desde nodejs.org).

### 3.2 ffmpeg
**Windows — recomendado: dentro de la carpeta del programa (sin instalar nada)**
1. Descargá **https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip** (si el link cambió, entrá a https://www.gyan.dev/ffmpeg/builds/ y buscá *release essentials*, archivo `.zip`).
2. Clic derecho → **Extraer todo…** → se crea una carpeta tipo `ffmpeg-8.0-essentials_build`.
3. Mové esa carpeta **adentro** de `sticker-pack-maker`. El programa busca `ffmpeg.exe` y `ffprobe.exe` en estos lugares, en orden:
   - `sticker-pack-maker\ffmpeg.exe` (suelto)
   - `sticker-pack-maker\bin\ffmpeg.exe`
   - `sticker-pack-maker\ffmpeg…\bin\ffmpeg.exe` (cualquier carpeta cuyo nombre empiece con "ffmpeg")
   - `sticker-pack-maker\ffmpeg…\ffmpeg…\bin\ffmpeg.exe` (si quedó una carpeta dentro de otra)
   - y si no está en ninguno, el ffmpeg instalado en el sistema.

<details>
<summary>Alternativas en Windows (instalarlo para todo el sistema)</summary>

- Con **winget** (Windows 10/11 actualizados): `winget install --id Gyan.FFmpeg -e`.
  Si dice *"winget no se reconoce"*, tu Windows no lo trae: instalá **"Instalador de aplicación" (App Installer)** desde Microsoft Store, o usá la opción recomendada de arriba.
- **Manual con PATH:** descomprimí el zip en `C:\ffmpeg` (que quede `C:\ffmpeg\bin\ffmpeg.exe`) → tecla Windows → *"Editar las variables de entorno del sistema"* → **Variables de entorno…** → en *Variables del usuario* elegí **Path** → **Editar** → **Nuevo** → `C:\ffmpeg\bin` → Aceptar → reiniciá.
</details>

**Mac** — con Homebrew (https://brew.sh): `brew install ffmpeg`
**Linux** — `sudo apt install ffmpeg`

### 3.3 Comprobar
Lo más simple: doble clic en `Iniciar.bat`. Si falta algo, la ventana negra te dice qué.

O desde una terminal (tecla Windows → `cmd`): `node -v` tiene que mostrar algo como `v20.20.0`.

### 3.4 Ubicar la carpeta
Descomprimí `sticker-pack-maker.zip` en el **Escritorio**. Estructura:
```
sticker-pack-maker/
├── Iniciar.bat        ← doble clic en Windows
├── Iniciar.command    ← doble clic en Mac
├── TUTORIAL.md        ← tutorial paso a paso
├── GUIA.md            ← esta guía
├── README.md
├── package.json
├── public/index.html  ← la página web
├── src/               ← el programa
└── datos/             ← (se crea solo) tus stickers guardados
```

---

## 4. Abrir y cerrar el programa

### Abrir
- **Windows:** doble clic en `Iniciar.bat`.
  - La primera vez puede aparecer *"Windows protegió su PC"* → **Más información** → **Ejecutar de todas formas**.
  - Si aparece el aviso del **Firewall de Windows**, tocá **Permitir** (marcá "Redes privadas"). Si no, el celular no va a poder entrar.
- **Mac:** la primera vez, clic derecho en `Iniciar.command` → **Abrir** → **Abrir**. Después alcanza con doble clic.
- **Desde la terminal** (cualquier sistema): dentro de la carpeta, `npm start`.

Se abre una **ventana negra** con algo así:
```
🎨 Sticker Pack Maker funcionando

   En esta compu:   http://localhost:3000
   Desde el celular: http://192.168.0.15:3000   (mismo WiFi)

   yt-dlp: ➖ no instalado (opcional, ver GUIA.md)
```
Y se abre el navegador en `http://localhost:3000`. **No cierres la ventana negra mientras lo uses.**

### Cerrar
Cerrá la ventana negra, o apretá **Ctrl + C** adentro.

### ¿Se pierden los stickers al cerrar?
No. Quedan en la carpeta `datos/` y vuelven a aparecer al abrir el programa. Para empezar de cero, usá el botón **🗑️ Vaciar todo**.

---

## 5. Usarlo desde el celular

Es la forma más cómoda, porque el `.wastickers` se descarga directo en el celular.

1. La compu y el celular tienen que estar en el **mismo WiFi**.
2. En el navegador del celular escribí la dirección **"Desde el celular"** que muestra la ventana negra (ej: `http://192.168.0.15:3000`). Ojo: es `http`, no `https`.
3. Podés agregar links, subir fotos de la galería del celular y descargar los paquetes desde ahí.

Si aparece más de una dirección "Desde el celular", probá con la que empieza con `192.168.`.

> Cualquiera que esté en tu mismo WiFi y sepa la dirección puede abrir la página mientras el programa está abierto. En tu casa no es un problema; en un WiFi público, cerralo cuando no lo uses.

---

## 6. Agregar stickers: links y archivos

### 6.1 Links
Pegá uno o varios links en el cuadro de texto (uno por línea) y tocá **Agregar** (o Ctrl + Enter).

| Tipo de link | ¿Funciona? | Notas |
|---|---|---|
| **Tweets** (x.com / twitter.com) | ✅ Sí, sin nada extra | Fotos (hasta 4 por tweet), GIFs y videos. El tweet tiene que ser público. |
| **Link directo** a una imagen, GIF o video (`...jpg`, `.png`, `.gif`, `.mp4`, `.webp`) | ✅ Sí | Ej: links de i.imgur.com, media.tenor.com, media.giphy.com |
| Páginas con vista previa (Tenor, Giphy, Imgur, notas de diarios…) | 🟡 Generalmente | Toma la imagen/video de vista previa de la página |
| **TikTok, Instagram, Reddit, YouTube, Facebook, Tumblr…** | 🟡 Con yt-dlp | Ver sección 10. Instagram a veces exige iniciar sesión y puede fallar. |

**Truco:** en el navegador de la compu, clic derecho sobre cualquier imagen o GIF → **Copiar dirección de imagen**: ese es un link directo y siempre funciona.

### 6.2 Archivos
- Tocá el recuadro **📁** y elegí fotos, GIFs o videos (podés elegir varios).
- O arrastralos encima del recuadro.
- O copiá una imagen (por ejemplo, una captura) y apretá **Ctrl + V** en la página.

Formatos: JPG, PNG, GIF, WebP (estático), BMP, AVIF, MP4, WebM, MOV.

### 6.3 Opciones al agregar
- **Ajustar** (por defecto): la imagen entra completa; lo que sobra queda transparente. Ideal para memes, capturas y recortes.
- **Recortar**: llena todo el cuadrado, cortando los bordes. Ideal para caras.
- **Estirar**: deforma la imagen hasta que sea cuadrada.
- **Videos: empezar en X s**: para videos largos, desde qué segundo arrancar. Se toman **hasta 8 segundos**.

### 6.4 Qué pasa por dentro
- **Imágenes** → PNG de 512×512, de menos de 100 KB. Si una foto pesa mucho, se reducen los colores hasta que entre.
- **GIFs y videos** → WebP animado de 512×512, de menos de 500 KB. Si pesa mucho, se baja la calidad, los cuadros por segundo y/o la duración.
- El sonido de los videos se descarta (los stickers no tienen sonido).

---

## 7. Editar, ordenar y borrar

Debajo de cada sticker:
- **Menú Ajustar / Recortar / Estirar**: lo regenera con otro encaje (usa el archivo original, no pierde calidad).
- **◀ ▶**: mueve el sticker antes o después. El orden es el que vas a ver en WhatsApp.
- **🗑**: lo borra.

Arriba de cada sticker se ve si es animado (**GIF**) y cuánto pesa. La **cuadrícula gris** de fondo representa transparencia.

---

## 8. Armar y descargar los paquetes

En la sección **3 · Descargar el paquete**:

1. Escribí el **nombre del paquete** y el **autor** (se ven en WhatsApp al tocar el paquete).
2. Aparecen los paquetes listos para descargar.

Reglas de WhatsApp que el programa aplica solo:
- **Entre 3 y 30 stickers por paquete.** Si tenés más de 30, se arman varios paquetes ("Memes 1", "Memes 2"…). Si tenés menos de 3, el botón queda deshabilitado hasta que agregues más.
- **Un paquete no puede tener stickers de distinto tipo** (fijos y animados). Hay dos opciones:
  - **"Todo en un solo paquete"** (activado por defecto): las imágenes fijas se guardan como stickers *animados de 2 cuadros* que se ven exactamente igual que la foto. Así entran todos en el mismo paquete.
  - Si lo desactivás, se arman dos paquetes: "Memes" (fijos) y "Memes (animados)".
- El **ícono del paquete** se genera con el primer sticker. Si querés otro ícono, mové ese sticker al primer lugar.

Botones:
- **⬇️ Descargar .wastickers**: el paquete listo para importar.
- **⬇️ Imágenes sueltas (.zip)**: todos los stickers como archivos sueltos (PNG los estáticos, WebP los animados). Sirve para el plan B de importación o para guardarlos.

---

## 9. Importar a WhatsApp

### 9.1 Instalar la app importadora
- **Android:** Play Store → **Sticker Maker** de **Viko & Co.**
- **iPhone:** App Store → **Sticker Maker Studio** de **Viko & Co.**

Son las apps que abren archivos `.wastickers`. Son gratuitas (con publicidad y compras opcionales).

### 9.2 Llevar el archivo al celular
- **Lo más fácil:** abrir la página desde el celular (sección 5) y tocar **Descargar .wastickers**.
- **Otras formas:** descargarlo en la compu y pasarlo por cable USB, Google Drive, iCloud Drive o mandártelo por mail. (Mandártelo por WhatsApp también funciona, pero a algunos celulares les cuesta abrir archivos `.wastickers` desde ahí.)

### 9.3 Abrirlo con Sticker Maker
**Android**
1. Tocá la notificación de descarga, o abrí **Archivos → Descargas**.
2. Tocá el archivo `.wastickers`.
3. Si pregunta con qué abrirlo, elegí **Sticker Maker**.
4. En Sticker Maker se abre el paquete → **Agregar a WhatsApp** → **Agregar**.

**iPhone**
1. En Safari, tocá el ícono de descargas (flecha ⬇️ en la barra de direcciones) → tocá el archivo. O abrí la app **Archivos → Descargas**.
2. Tocá el botón **Compartir** → elegí **Sticker Maker Studio** (si no aparece, deslizá y tocá **Más**).
3. En la app se abre el paquete → **Agregar a WhatsApp**.

### 9.4 Plan B: importar las imágenes a mano
Si tu versión de Sticker Maker no abre el `.wastickers`:
1. Descargá **Imágenes sueltas (.zip)** y descomprimilo en el celular.
2. Abrí Sticker Maker → **Crear un nuevo paquete** de stickers → poné nombre y autor.
3. Tocá cada casilla vacía → elegí la imagen desde **Archivos/Galería**.
4. Cuando la app ofrezca recortar, elegí **no recortar / usar la imagen completa** (el sticker ya viene con el tamaño y la transparencia correctos).
5. Con 3 o más, tocá **Agregar a WhatsApp**.

### 9.5 Usar y administrar los paquetes en WhatsApp
- Abrí un chat → ícono de stickers 😊 → tu paquete aparece en la fila de íconos de arriba.
- Para borrarlo o reordenarlo: en el panel de stickers, tocá el ícono **+** o de ajustes → **Mis stickers**.

---

## 10. Soporte para más sitios (yt-dlp)

**yt-dlp** es un programa gratuito que sabe descargar videos de cientos de sitios. Si lo instalás, el Sticker Pack Maker lo usa solo para los links que no reconoce.

**Windows (recomendado, sin instalar):** descargá
**https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe**
y dejá el archivo `yt-dlp.exe` **suelto adentro de la carpeta** `sticker-pack-maker` (al lado de `Iniciar.bat`).
Para actualizarlo, descargalo de nuevo y reemplazá el archivo.

Con winget (si lo tenés): `winget install yt-dlp.yt-dlp`

**Mac:** `brew install yt-dlp`
**Linux:** `sudo apt install yt-dlp` (o `pipx install yt-dlp` para la versión más nueva)

Después **cerrá y volvé a abrir** el programa. La ventana negra tiene que decir `yt-dlp: ✅ instalado`.

> Los sitios cambian seguido y yt-dlp se actualiza para seguirles el ritmo. Si un sitio deja de funcionar, actualizalo: volvé a descargar `yt-dlp.exe` (Windows) o `brew upgrade yt-dlp` (Mac).

---

## 11. Preguntas frecuentes

**¿Puedo hacer stickers con sonido?**
No con paquetes. El formato de stickers de WhatsApp no admite audio, y los paquetes importados tampoco. Los "stickers con sonido" que circulan son en realidad un sticker animado seguido de un audio enviado aparte. Para hacer eso podés guardar el audio y mandarlo vos después del sticker. WhatsApp está probando stickers con sonido dentro de la app, pero todavía no hay forma de crearlos desde afuera.

**¿WhatsApp puede bloquearme por esto?**
No hay ninguna conexión automática con WhatsApp. Usar Sticker Maker para importar paquetes es el mecanismo previsto por WhatsApp para stickers de terceros, el mismo que usan millones de personas.

**¿Mis stickers se suben a algún lado?**
No. Todo se procesa en tu compu. Lo único que sale a internet son las descargas de los links que pegás.

**¿Puedo agregar más stickers a un paquete que ya importé?**
Agregá los nuevos en la página, descargá el paquete otra vez e importalo. Sticker Maker puede crear un paquete nuevo en vez de actualizar el anterior; en ese caso borrá el viejo desde WhatsApp (sección 9.5).

**¿Funciona sin la compu prendida?**
Para *crear* stickers, la compu tiene que estar prendida con el programa abierto. Una vez importados a WhatsApp, los stickers quedan en tu celular para siempre.

---

## 12. Problemas comunes

| Problema | Solución |
|---|---|
| `"winget" no se reconoce como un comando…` | Tu Windows no trae winget. No hace falta: instalá Node con el `.msi` (3.1) y poné ffmpeg dentro de la carpeta (3.2). |
| `Iniciar.bat` se cierra enseguida o dice "No encontré Node.js" | Instalá Node.js con el `.msi` (3.1) y **reiniciá la compu**. |
| Dice "No encontré ffmpeg" | La carpeta de ffmpeg tiene que estar **adentro** de `sticker-pack-maker` y contener `bin\ffmpeg.exe` y `bin\ffprobe.exe` (3.2). Revisá que hayas *extraído* el zip y no solo abierto. |
| "El puerto 3000 está ocupado" | Ya tenés el programa abierto en otra ventana. Cerrala, o usá esa. |
| El celular no abre la página | 1) ¿Mismo WiFi? 2) ¿Escribiste `http://` y el `:3000`? 3) Firewall de Windows: Panel de control → Firewall → "Permitir una aplicación" → marcá **Node.js** en Privadas. 4) Algunos routers de bares/oficinas aíslan los dispositivos: probá en casa. |
| Un tweet da error | Tiene que ser público y tener fotos/GIF/video. Los tweets de cuentas privadas o borrados no funcionan. |
| "No encontré imágenes ni videos en…" | La página no ofrece la imagen directamente. Instalá yt-dlp (sección 10) o copiá la dirección de la imagen (clic derecho → *Copiar dirección de imagen*). |
| "No pude dejar la imagen por debajo de 100 KB" | Pasa con imágenes con mucho ruido o detalle. Probá con **Ajustar** en vez de **Recortar**, o con otra versión de la imagen. |
| "No pude dejar el GIF por debajo de 500 KB" | Elegí un fragmento más corto con **empezar en**, o un GIF más simple. |
| Al descargar aparece "ffmpeg terminó pero no generó el archivo" | Puede ser incompatibilidad con tu versión de ffmpeg. Copiá el mensaje y pasáselo a Claude junto con el número de versión (el nombre de la carpeta `ffmpeg-X.X-…`). |
| Subí un sticker `.webp` animado y falla | ffmpeg no lee WebP animados. Subí el GIF o video original. |
| Sticker Maker no abre el `.wastickers` | Usá el plan B (9.4). |
| WhatsApp dice que el paquete no es válido | Revisá que tenga al menos 3 stickers. Si persiste, usá el plan B (9.4). |
| El sticker tiene fondo negro o de color | Ese fondo estaba en la imagen original. El programa solo hace transparente el espacio *que sobra* alrededor; no recorta fondos de fotos. |

---

## 13. Cómo está hecho

- **`src/server.js`**: servidor web local (sin dependencias). Guarda los originales en `datos/originales/`, los stickers en `datos/stickers/` y la lista en `datos/stickers.json`. Arma los paquetes y los `.wastickers`.
- **`src/downloader.js`**: descarga links. Tweets vía las APIs públicas de FxTwitter/vxTwitter; links directos; páginas con yt-dlp (si está) o con las etiquetas de vista previa `og:image` / `og:video`.
- **`src/converter.js`**: llama a ffmpeg. Imagen → PNG 512×512 < 100 KB; GIF/video → WebP animado 512×512 < 500 KB; ícono del paquete → PNG 96×96 < 50 KB.
- **`src/zip.js`**: genera el ZIP del `.wastickers`.
- **`public/index.html`**: la página.

**Formato `.wastickers`**: es un ZIP con `title.txt` (nombre), `author.txt` (autor), `tray.png` (ícono 96×96) y los stickers (`01.png`, `02.png`… o `01.webp`… si son animados).

Puerto distinto: `PORT=4000 npm start` (Mac/Linux) o `$env:PORT=4000; npm start` (PowerShell).
