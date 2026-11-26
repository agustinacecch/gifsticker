// Sticker Pack Maker — servidor local.
// Abrí http://localhost:3000 en la compu, o la dirección de red desde el celular (mismo WiFi).
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { promises as fs, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  toStaticSticker, toAnimatedSticker, toTrayIcon, isAnimated, checkFfmpeg, LIMITS,
} from './converter.js';
import { downloadFromLink, hasYtDlp, tmpDir } from './downloader.js';
import { createZip } from './zip.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'datos');
const ORIG = path.join(DATA, 'originales');
const STK = path.join(DATA, 'stickers');
const DB = path.join(DATA, 'stickers.json');
const PORT = Number(process.env.PORT) || 3000;
const PACK_MAX = 30;
const PACK_MIN = 3;

// ---------------- "base de datos" en un JSON ----------------
let stickers = [];
let settings = { title: 'Mis stickers', author: 'Yo' };

async function load() {
  await fs.mkdir(ORIG, { recursive: true });
  await fs.mkdir(STK, { recursive: true });
  try {
    const j = JSON.parse(await fs.readFile(DB, 'utf8'));
    stickers = j.stickers || [];
    settings = { ...settings, ...(j.settings || {}) };
  } catch {}
}
let saving = Promise.resolve();
function save() {
  saving = saving.then(() => fs.writeFile(DB, JSON.stringify({ stickers, settings }, null, 2)));
  return saving;
}

// ---------------- crear stickers ----------------
async function renderSticker(s) {
  const src = path.join(ORIG, s.original);
  const buf = s.animated
    ? await toAnimatedSticker(src, { mode: s.mode, start: s.start, duration: s.duration })
    : await toStaticSticker(src, { mode: s.mode });
  const file = `${s.id}.${s.animated ? 'webp' : 'png'}`;
  await fs.writeFile(path.join(STK, file), buf);
  s.file = file;
  s.bytes = buf.length;
  s.version = (s.version || 0) + 1;
}

async function addFromFile(tmpFile, { origin, mode, start, duration }) {
  const id = crypto.randomBytes(5).toString('hex');
  const ext = path.extname(tmpFile).toLowerCase() || '.bin';
  const original = id + ext;
  await fs.copyFile(tmpFile, path.join(ORIG, original));
  const animated = await isAnimated(path.join(ORIG, original));
  const s = {
    id, original, origin, animated,
    mode: ['fit', 'crop', 'stretch'].includes(mode) ? mode : 'fit',
    start: Number(start) || 0,
    duration: Number(duration) || LIMITS.maxSeconds,
    created: Date.now(),
  };
  try {
    await renderSticker(s);
  } catch (e) {
    await fs.rm(path.join(ORIG, original), { force: true });
    throw e;
  }
  stickers.push(s);
  await save();
  return s;
}

// ---------------- packs ----------------
function computePacks() {
  const groups = [
    { animated: false, items: stickers.filter((s) => !s.animated) },
    { animated: true, items: stickers.filter((s) => s.animated) },
  ];
  const packs = [];
  for (const g of groups) {
    const chunks = [];
    for (let i = 0; i < g.items.length; i += PACK_MAX) chunks.push(g.items.slice(i, i + PACK_MAX));
    chunks.forEach((items, i) => {
      let title = settings.title + (g.animated ? ' (animados)' : '');
      if (chunks.length > 1) title += ` ${i + 1}`;
      packs.push({
        index: packs.length,
        title,
        animated: g.animated,
        count: items.length,
        ids: items.map((s) => s.id),
        ok: items.length >= PACK_MIN,
      });
    });
  }
  return packs;
}

function safeName(s) {
  return (s || 'pack').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 60) || 'pack';
}

async function buildWastickers(pack) {
  const items = pack.ids.map((id) => stickers.find((s) => s.id === id)).filter(Boolean);
  const files = [];
  for (const [i, s] of items.entries()) {
    const data = await fs.readFile(path.join(STK, s.file));
    files.push({ name: `${String(i + 1).padStart(2, '0')}.${s.animated ? 'webp' : 'png'}`, data });
  }
  const first = items[0];
  const tray = await toTrayIcon(path.join(ORIG, first.original), { mode: first.mode, start: first.animated ? first.start : 0 });
  return createZip([
    { name: 'title.txt', data: Buffer.from(pack.title, 'utf8') },
    { name: 'author.txt', data: Buffer.from(settings.author || 'Yo', 'utf8') },
    { name: 'tray.png', data: tray },
    ...files,
  ]);
}

async function buildLooseZip() {
  const files = [];
  for (const [i, s] of stickers.entries()) {
    files.push({
      name: `${s.animated ? 'animados' : 'estaticos'}/${String(i + 1).padStart(2, '0')}.${s.animated ? 'webp' : 'png'}`,
      data: await fs.readFile(path.join(STK, s.file)),
    });
  }
  return createZip(files);
}

// ---------------- HTTP ----------------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json',
};

function send(res, status, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body);
  res.writeHead(status, {
    'content-type': isBuf ? 'application/octet-stream' : 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  });
  res.end(isBuf ? body : JSON.stringify(body));
}

async function readBody(req, limit = 100 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new Error('Archivo demasiado grande (máx. 100 MB)');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

function publicSticker(s) {
  return {
    id: s.id, animated: s.animated, mode: s.mode, origin: s.origin, start: s.start,
    kb: Math.round((s.bytes || 0) / 102.4) / 10,
    url: `/stickers/${s.file}?v=${s.version}`,
  };
}

function state() {
  return { stickers: stickers.map(publicSticker), packs: computePacks(), settings };
}

async function serveFile(res, file) {
  try {
    const st = await fs.stat(file);
    if (!st.isFile()) throw new Error();
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'content-length': st.size });
    createReadStream(file).pipe(res);
  } catch {
    send(res, 404, { error: 'No encontrado' });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    // --- páginas y archivos ---
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return serveFile(res, path.join(PUBLIC, 'index.html'));
    if (req.method === 'GET' && p.startsWith('/stickers/')) {
      return serveFile(res, path.join(STK, path.basename(p)));
    }

    // --- API ---
    if (req.method === 'GET' && p === '/api/state') {
      return send(res, 200, { ...state(), ytdlp: await hasYtDlp() });
    }

    if (req.method === 'POST' && p === '/api/link') {
      const { url: link, mode, start, duration } = JSON.parse((await readBody(req, 1e6)).toString() || '{}');
      if (!link) return send(res, 400, { error: 'Falta el link' });
      const dir = path.join(tmpDir(), crypto.randomBytes(4).toString('hex'));
      try {
        const downloaded = await downloadFromLink(link, dir);
        const added = [];
        const errors = [];
        for (const d of downloaded) {
          try {
            added.push(publicSticker(await addFromFile(d.file, { origin: link, mode, start, duration })));
          } catch (e) {
            errors.push(e.message);
          }
        }
        if (!added.length) throw new Error(errors[0] || 'No se pudo convertir');
        return send(res, 200, { added, errors, ...state() });
      } finally {
        await fs.rm(dir, { recursive: true, force: true });
      }
    }

    if (req.method === 'POST' && p === '/api/upload') {
      const body = await readBody(req);
      const name = decodeURIComponent(req.headers['x-filename'] || 'archivo');
      const dir = path.join(tmpDir(), crypto.randomBytes(4).toString('hex'));
      await fs.mkdir(dir, { recursive: true });
      const tmp = path.join(dir, 'subida' + (path.extname(name).toLowerCase() || '.bin'));
      await fs.writeFile(tmp, body);
      try {
        const s = await addFromFile(tmp, {
          origin: name,
          mode: url.searchParams.get('mode'),
          start: url.searchParams.get('start'),
          duration: url.searchParams.get('duration'),
        });
        return send(res, 200, { added: [publicSticker(s)], ...state() });
      } finally {
        await fs.rm(dir, { recursive: true, force: true });
      }
    }

    const m = /^\/api\/stickers\/([a-f0-9]+)$/.exec(p);
    if (m) {
      const s = stickers.find((x) => x.id === m[1]);
      if (!s) return send(res, 404, { error: 'No existe' });
      if (req.method === 'DELETE') {
        stickers = stickers.filter((x) => x !== s);
        await fs.rm(path.join(ORIG, s.original), { force: true });
        await fs.rm(path.join(STK, s.file), { force: true });
        await save();
        return send(res, 200, state());
      }
      if (req.method === 'PATCH') {
        const body = JSON.parse((await readBody(req, 1e6)).toString() || '{}');
        if (['fit', 'crop', 'stretch'].includes(body.mode)) s.mode = body.mode;
        if (body.start !== undefined) s.start = Math.max(0, Number(body.start) || 0);
        await fs.rm(path.join(STK, s.file), { force: true });
        await renderSticker(s);
        await save();
        return send(res, 200, state());
      }
    }

    if (req.method === 'POST' && p === '/api/move') {
      const { id, dir } = JSON.parse((await readBody(req, 1e6)).toString() || '{}');
      const i = stickers.findIndex((x) => x.id === id);
      const j = i + (dir < 0 ? -1 : 1);
      if (i >= 0 && j >= 0 && j < stickers.length) {
        [stickers[i], stickers[j]] = [stickers[j], stickers[i]];
        await save();
      }
      return send(res, 200, state());
    }

    if (req.method === 'POST' && p === '/api/settings') {
      const body = JSON.parse((await readBody(req, 1e6)).toString() || '{}');
      if (typeof body.title === 'string') settings.title = body.title.trim().slice(0, 120) || 'Mis stickers';
      if (typeof body.author === 'string') settings.author = body.author.trim().slice(0, 120) || 'Yo';
      await save();
      return send(res, 200, state());
    }

    if (req.method === 'POST' && p === '/api/clear') {
      for (const s of stickers) {
        await fs.rm(path.join(ORIG, s.original), { force: true });
        await fs.rm(path.join(STK, s.file), { force: true });
      }
      stickers = [];
      await save();
      return send(res, 200, state());
    }

    const pk = /^\/api\/pack\/(\d+)$/.exec(p);
    if (req.method === 'GET' && pk) {
      const pack = computePacks()[Number(pk[1])];
      if (!pack) return send(res, 404, { error: 'Ese pack no existe' });
      if (!pack.ok) return send(res, 400, { error: `Un pack necesita al menos ${PACK_MIN} stickers` });
      const zip = await buildWastickers(pack);
      const fname = `${safeName(pack.title)}.wastickers`;
      return send(res, 200, zip, {
        'content-type': 'application/octet-stream',
        'content-disposition': `attachment; filename="${fname}"; filename*=UTF-8''${encodeURIComponent(fname)}`,
      });
    }

    if (req.method === 'GET' && p === '/api/sueltos') {
      if (!stickers.length) return send(res, 400, { error: 'No hay stickers' });
      const zip = await buildLooseZip();
      const fname = `${safeName(settings.title)}_imagenes.zip`;
      return send(res, 200, zip, {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="${fname}"; filename*=UTF-8''${encodeURIComponent(fname)}`,
      });
    }

    send(res, 404, { error: 'No encontrado' });
  } catch (e) {
    console.error('⚠️ ', e.message);
    send(res, 500, { error: e.message });
  }
});

function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

await load();
if (!(await checkFfmpeg())) {
  console.error(`
❌ No encontré ffmpeg.

   La forma más fácil (Windows):
   1. Descargá https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip
   2. Descomprimilo y mové la carpeta que sale (ffmpeg-...-essentials_build)
      ADENTRO de esta carpeta:
      ${ROOT}
   3. Volvé a abrir Iniciar.bat

   Más detalles: GUIA.md, sección 3.2
`);
  process.exit(1);
}
server.listen(PORT, '0.0.0.0', async () => {
  console.log('\n🎨 Sticker Pack Maker funcionando\n');
  console.log(`   En esta compu:   http://localhost:${PORT}`);
  for (const ip of lanAddresses()) console.log(`   Desde el celular: http://${ip}:${PORT}   (mismo WiFi)`);
  console.log(`\n   yt-dlp: ${(await hasYtDlp()) ? '✅ instalado (TikTok, Instagram, Reddit, YouTube…)' : '➖ no instalado (opcional, ver GUIA.md)'}`);
  console.log('\n   Para cerrar: Ctrl + C\n');
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n❌ El puerto ${PORT} está ocupado. ¿Ya tenés el programa abierto en otra ventana?\n`);
    process.exit(1);
  }
  throw e;
});
