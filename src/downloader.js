// Descarga las imágenes / GIFs / videos de un link.
// Orden: X/Twitter (vía fxtwitter/vxtwitter) -> link directo a archivo -> yt-dlp -> metadatos og:image/og:video
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { run } from './converter.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const MAX_BYTES = 80 * 1024 * 1024;

const EXT_BY_TYPE = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp',
  'image/bmp': '.bmp', 'image/avif': '.avif', 'video/mp4': '.mp4', 'video/webm': '.webm',
  'video/quicktime': '.mov',
};

async function fetchBuffer(url, headers = {}) {
  const res = await fetch(url, { headers: { 'user-agent': UA, ...headers }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} al descargar ${shortUrl(url)}`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_BYTES) throw new Error('El archivo es demasiado grande (más de 80 MB)');
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());
  return { buf, type, finalUrl: res.url };
}

function shortUrl(u) {
  return u.length > 60 ? u.slice(0, 57) + '…' : u;
}

function extFor(type, url) {
  if (EXT_BY_TYPE[type]) return EXT_BY_TYPE[type];
  const m = /\.(jpe?g|png|gif|webp|bmp|avif|mp4|webm|mov)(?:$|[?#])/i.exec(url);
  return m ? '.' + m[1].toLowerCase() : '.bin';
}

const isMedia = (type) => type.startsWith('image/') || type.startsWith('video/');

// ---------------- X / Twitter ----------------
const TWEET_RE = /(?:twitter|x|fxtwitter|vxtwitter|fixupx|fixvx|nitter\.[a-z.]+)\.com\/(?:[^/]+|i\/web|i)\/status(?:es)?\/(\d+)/i;

async function tweetMedia(id) {
  // 1) API de FxTwitter
  try {
    const res = await fetch(`https://api.fxtwitter.com/status/${id}`, { headers: { 'user-agent': UA } });
    if (res.ok) {
      const j = await res.json();
      const media = j?.tweet?.media;
      const all = media?.all || [...(media?.photos || []), ...(media?.videos || [])];
      const urls = all.map((m) => m.url).filter(Boolean);
      if (urls.length) return urls;
    }
  } catch {}
  // 2) API de vxTwitter
  try {
    const res = await fetch(`https://api.vxtwitter.com/Twitter/status/${id}`, { headers: { 'user-agent': UA } });
    if (res.ok) {
      const j = await res.json();
      const urls = (j.media_extended || []).map((m) => m.url).filter(Boolean);
      if (urls.length) return urls;
      if (j.mediaURLs?.length) return j.mediaURLs;
    }
  } catch {}
  throw new Error('No encontré imágenes ni videos en ese tweet (¿es privado o fue borrado?)');
}

// ---------------- yt-dlp ----------------
let ytdlpAvailable;
export async function hasYtDlp() {
  if (ytdlpAvailable === undefined) {
    try {
      await run('yt-dlp', ['--version'], { capture: true });
      ytdlpAvailable = true;
    } catch {
      ytdlpAvailable = false;
    }
  }
  return ytdlpAvailable;
}

async function viaYtDlp(url, dir) {
  const before = new Set(await fs.readdir(dir));
  await run('yt-dlp', [
    '--no-playlist', '--no-warnings', '--quiet',
    '-f', 'b[ext=mp4][height<=720]/bv*[ext=mp4][height<=720]/b[height<=720]/b',
    '--max-filesize', '80M',
    '-o', path.join(dir, 'ytdlp-%(autonumber)s.%(ext)s'),
    url,
  ]);
  const files = (await fs.readdir(dir)).filter((f) => !before.has(f) && !f.endsWith('.part'));
  if (!files.length) throw new Error('yt-dlp no descargó nada');
  return files.map((f) => path.join(dir, f));
}

// ---------------- og:image / og:video ----------------
function findMetaUrls(html, base) {
  const out = [];
  const re = /<meta\s+[^>]*?(?:property|name)\s*=\s*["'](og:video:secure_url|og:video:url|og:video|twitter:player:stream|og:image:secure_url|og:image|twitter:image)["'][^>]*?>/gi;
  let m;
  while ((m = re.exec(html))) {
    const c = /content\s*=\s*["']([^"']+)["']/i.exec(m[0]);
    if (c) {
      try {
        out.push({ prop: m[1].toLowerCase(), url: new URL(c[1].replace(/&amp;/g, '&'), base).href });
      } catch {}
    }
  }
  // También acepta content antes de property
  const re2 = /<meta\s+[^>]*?content\s*=\s*["']([^"']+)["'][^>]*?(?:property|name)\s*=\s*["'](og:video(?::secure_url|:url)?|og:image(?::secure_url)?|twitter:image)["'][^>]*?>/gi;
  while ((m = re2.exec(html))) {
    try {
      out.push({ prop: m[2].toLowerCase(), url: new URL(m[1].replace(/&amp;/g, '&'), base).href });
    } catch {}
  }
  const videos = out.filter((o) => o.prop.includes('video') || o.prop.includes('stream')).map((o) => o.url);
  const images = out.filter((o) => o.prop.includes('image')).map((o) => o.url);
  return [...new Set(videos.length ? videos : images.slice(0, 1))];
}

/**
 * Descarga todo lo que haya en un link.
 * Devuelve [{ file, origin }] con archivos guardados en `dir`.
 */
export async function downloadFromLink(rawUrl, dir) {
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try {
    new URL(url);
  } catch {
    throw new Error(`Link inválido: ${rawUrl}`);
  }
  await fs.mkdir(dir, { recursive: true });
  const results = [];
  const save = async (buf, type, srcUrl) => {
    const file = path.join(dir, `dl-${Date.now()}-${results.length}${extFor(type, srcUrl)}`);
    await fs.writeFile(file, buf);
    results.push({ file, origin: rawUrl });
  };

  // 1) Tweets
  const tw = TWEET_RE.exec(url);
  if (tw) {
    for (const mediaUrl of await tweetMedia(tw[1])) {
      const { buf, type } = await fetchBuffer(mediaUrl);
      await save(buf, type, mediaUrl);
    }
    return results;
  }

  // 2) Link directo a una imagen o video
  const first = await fetchBuffer(url);
  if (isMedia(first.type)) {
    await save(first.buf, first.type, first.finalUrl);
    return results;
  }

  // 3) Página web: probamos yt-dlp (TikTok, Instagram, Reddit, YouTube, etc.)
  let ytErr;
  if (await hasYtDlp()) {
    try {
      const files = await viaYtDlp(url, dir);
      return files.map((file) => ({ file, origin: rawUrl }));
    } catch (e) {
      ytErr = e;
    }
  }

  // 4) Metadatos de la página (og:video / og:image)
  const html = first.buf.toString('utf8');
  const metaUrls = findMetaUrls(html, first.finalUrl);
  for (const mu of metaUrls) {
    try {
      const { buf, type } = await fetchBuffer(mu, { referer: first.finalUrl });
      if (isMedia(type)) await save(buf, type, mu);
    } catch {}
  }
  if (results.length) return results;

  const hint = (await hasYtDlp())
    ? ` (yt-dlp: ${ytErr?.message?.split('|').pop()?.trim() || 'sin resultado'})`
    : '. Instalá yt-dlp para soportar más sitios (ver GUIA.md)';
  throw new Error(`No encontré imágenes ni videos en ${shortUrl(rawUrl)}${hint}`);
}

export function tmpDir() {
  return path.join(os.tmpdir(), 'sticker-pack-maker');
}
