// Conversión a stickers con ffmpeg, siguiendo los requisitos de WhatsApp:
//  - 512x512
//  - estáticos: PNG < 100 KB (Sticker Maker los pasa a WebP al importar)
//  - animados: WebP animado < 500 KB, menos de 10 s
//  - ícono del pack (tray): PNG 96x96 < 50 KB
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';

/**
 * Busca ffmpeg / ffprobe / yt-dlp primero DENTRO de la carpeta del programa
 * (así no hace falta tocar el PATH de Windows) y si no, usa el del sistema.
 * Sirve cualquiera de estas ubicaciones:
 *   sticker-pack-maker/ffmpeg.exe
 *   sticker-pack-maker/bin/ffmpeg.exe
 *   sticker-pack-maker/ffmpeg/bin/ffmpeg.exe
 *   sticker-pack-maker/ffmpeg-7.1-essentials_build/bin/ffmpeg.exe   (la carpeta tal cual sale del zip)
 */
const binCache = new Map();
export function resolveBin(name) {
  if (binCache.has(name)) return binCache.get(name);
  const exe = IS_WIN ? `${name}.exe` : name;
  const dirs = [ROOT, path.join(ROOT, 'bin')];
  try {
    for (const d of readdirSync(ROOT, { withFileTypes: true })) {
      if (d.isDirectory() && /^(ffmpeg|yt-dlp)/i.test(d.name)) {
        dirs.push(path.join(ROOT, d.name), path.join(ROOT, d.name, 'bin'));
        // por si quedó una carpeta dentro de otra al descomprimir
        try {
          for (const sub of readdirSync(path.join(ROOT, d.name), { withFileTypes: true })) {
            if (sub.isDirectory() && /^ffmpeg/i.test(sub.name)) dirs.push(path.join(ROOT, d.name, sub.name, 'bin'));
          }
        } catch {}
      }
    }
  } catch {}
  const found = dirs.map((d) => path.join(d, exe)).find((f) => existsSync(f));
  const result = found || name;
  binCache.set(name, result);
  return result;
}

export const LIMITS = {
  size: 512,
  staticKB: 100,
  animatedKB: 500,
  trayKB: 50,
  maxSeconds: 8,
};
const S = LIMITS.size;

export function run(cmd, args, { capture = false } = {}) {
  return new Promise((resolve, reject) => {
    let p;
    try {
      p = spawn(resolveBin(cmd), args, { stdio: ['ignore', capture ? 'pipe' : 'ignore', 'pipe'], windowsHide: true });
    } catch (e) {
      return reject(e);
    }
    let out = '';
    let err = '';
    if (capture) p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve(out) : reject(new Error(`${cmd} falló (código ${code}): ${err.trim().split('\n').slice(-3).join(' | ')}`))
    );
  });
}

/** "-ss" solo cuando hace falta: algunas versiones de ffmpeg no generan nada si se usa sobre una foto */
const seek = (start) => (Number(start) > 0 ? ['-ss', String(Number(start))] : []);

/** Corre ffmpeg y devuelve el archivo generado; si ffmpeg no escribió nada, da un error claro */
async function ffmpegTo(out, args) {
  await run('ffmpeg', [...args, out]);
  try {
    return await fs.readFile(out);
  } catch {
    throw new Error('ffmpeg terminó pero no generó el archivo (probá con otra imagen o mandame la versión de ffmpeg)');
  }
}

async function withTmp(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'stickers-'));
  try {
    return await fn((ext) => path.join(dir, crypto.randomBytes(6).toString('hex') + ext));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/**
 * "fit"     : entra completa, lo que sobra queda TRANSPARENTE (sin borde blanco)
 * "crop"    : recorta al centro para llenar el cuadrado
 * "stretch" : estira a 512x512
 */
function scaleFilter(mode, size = S) {
  switch (mode) {
    case 'crop':
      return `scale=${size}:${size}:force_original_aspect_ratio=increase,crop=${size}:${size},format=rgba`;
    case 'stretch':
      return `scale=${size}:${size},format=rgba`;
    default:
      return `scale=${size}:${size}:force_original_aspect_ratio=decrease,format=rgba,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`;
  }
}

/** ¿El archivo es animado (video, GIF de varios cuadros, WebP animado)? */
export async function isAnimated(file) {
  try {
    const out = await run('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-count_packets',
      '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file,
    ], { capture: true });
    return parseInt(out.trim(), 10) > 1;
  } catch {
    return false; // ffprobe no entiende algunos WebP animados; se trata como imagen
  }
}

/** Imagen -> PNG 512x512 < 100 KB */
export async function toStaticSticker(file, { mode = 'fit' } = {}) {
  return withTmp(async (tmp) => {
    // 1) PNG a todo color
    let buf = await ffmpegTo(tmp('.png'), ['-y', '-i', file, '-vf', scaleFilter(mode), '-frames:v', '1',
      '-c:v', 'png', '-compression_level', '9']);
    if (buf.length <= LIMITS.staticKB * 1024) return buf;

    // 2) Si pesa mucho, reducimos la paleta de colores (manteniendo la transparencia)
    const attempts = [
      [256, 'sierra2_4a'], [128, 'sierra2_4a'], [256, 'none'], [96, 'none'], [48, 'none'], [24, 'none'], [12, 'none'], [6, 'none'],
    ];
    for (const [colors, dither] of attempts) {
      buf = await ffmpegTo(tmp('.png'), ['-y', '-i', file, '-filter_complex',
        `${scaleFilter(mode)},split[a][b];[a]palettegen=max_colors=${colors}:reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=dither=${dither}:alpha_threshold=128`,
        '-frames:v', '1', '-c:v', 'png', '-compression_level', '9']);
      if (buf.length <= LIMITS.staticKB * 1024) return buf;
    }
    throw new Error('No pude dejar la imagen por debajo de 100 KB');
  });
}

/** GIF / video -> WebP animado 512x512 < 500 KB */
export async function toAnimatedSticker(file, { mode = 'fit', start = 0, duration = LIMITS.maxSeconds } = {}) {
  const dur = Math.max(0.5, Math.min(Number(duration) || LIMITS.maxSeconds, LIMITS.maxSeconds));
  return withTmp(async (tmp) => {
    const attempts = [
      { fps: 15, q: 70, d: dur },
      { fps: 12, q: 55, d: dur },
      { fps: 10, q: 40, d: Math.min(dur, 6) },
      { fps: 10, q: 25, d: Math.min(dur, 5) },
      { fps: 8, q: 15, d: Math.min(dur, 4) },
      { fps: 8, q: 5, d: Math.min(dur, 3) },
    ];
    for (const a of attempts) {
      const buf = await ffmpegTo(tmp('.webp'), ['-y', ...seek(start), '-t', String(a.d), '-i', file,
        '-vf', `fps=${a.fps},${scaleFilter(mode)}`,
        '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(a.q), '-compression_level', '6',
        '-loop', '0', '-an', '-fps_mode', 'passthrough']);
      if (buf.length > 0 && buf.length <= LIMITS.animatedKB * 1024) return buf;
    }
    throw new Error('No pude dejar el GIF por debajo de 500 KB (probá con un fragmento más corto)');
  });
}

/**
 * Imagen fija -> WebP "animado" de 2 cuadros que se ve igual que la foto.
 * Sirve para meter estáticos en un paquete animado (WhatsApp no deja mezclar tipos en un paquete).
 * El 2º cuadro tiene un píxel de la esquina casi invisible, para que no se fusione con el 1º.
 */
export async function toStillAsAnimated(file, { mode = 'fit' } = {}) {
  return withTmp(async (tmp) => {
    for (const q of [85, 70, 50, 30]) {
      const buf = await ffmpegTo(tmp('.webp'), ['-y', '-loop', '1', '-t', '2', '-i', file,
        '-vf', `fps=1,${scaleFilter(mode)},drawbox=x=0:y=0:w=1:h=1:color=white@0.03:t=fill:enable='gte(n,1)'`,
        '-frames:v', '2', '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(q), '-compression_level', '6',
        '-loop', '0', '-an']);
      if (buf.length <= LIMITS.animatedKB * 1024) return buf;
    }
    throw new Error('No pude convertir la imagen a sticker animado');
  });
}

/** Cantidad de cuadros de un WebP (cuenta los bloques ANMF; 1 si no es animado) */
export function webpFrameCount(buf) {
  let n = 0;
  for (let i = buf.indexOf('ANMF'); i !== -1; i = buf.indexOf('ANMF', i + 4)) n++;
  return n || 1;
}

/**
 * Ícono del pack: PNG 96x96 < 50 KB.
 * Para animados se usa el archivo ORIGINAL (ffmpeg no sabe leer WebP animados);
 * para estáticos, el PNG del sticker ya generado.
 */
export async function toTrayIcon(file, { mode = 'fit', start = 0 } = {}) {
  return withTmp(async (tmp) => {
    for (const colors of [0, 128, 64]) {
      const vf = colors
        ? `${scaleFilter(mode, 96)},split[a][b];[a]palettegen=max_colors=${colors}:reserve_transparent=1[p];[b][p]paletteuse=alpha_threshold=128`
        : scaleFilter(mode, 96);
      const buf = await ffmpegTo(tmp('.png'), ['-y', ...seek(start), '-i', file, colors ? '-filter_complex' : '-vf', vf,
        '-frames:v', '1', '-c:v', 'png', '-compression_level', '9']);
      if (buf.length <= LIMITS.trayKB * 1024) return buf;
    }
    throw new Error('No pude generar el ícono del pack');
  });
}

export async function checkFfmpeg() {
  try {
    await run('ffmpeg', ['-version'], { capture: true });
    await run('ffprobe', ['-version'], { capture: true });
    return true;
  } catch {
    return false;
  }
}
