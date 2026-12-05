// Render determinístico do diorama: servidor estático local + UM Chromium headless (GPU via ANGLE/Metal).
// A página expõe window.setup({scale}) e window.frame(t, tipo) — o tempo vem só daqui (t = i / FPS), nunca do relógio.
// uso:
//   node tools/render.mjs stills <escala> t1 t2 ...        -> build/st/<t>.png
//   node tools/render.mjs video <saida.mp4> <escala> [t0 t1] -> só vídeo (H.264, ffmpeg -threads 2)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const P = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const FPS = 30;
const EXE = process.env.CHROMIUM_PATH || process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-x64/chrome-headless-shell';
const ROUTES = {
  '/font/cap.ttf': process.env.REELS_FONTE_CAP || '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf',
  '/font/hand.ttc': process.env.REELS_FONTE_MARKER || '/System/Library/Fonts/MarkerFelt.ttc',
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.ttc': 'font/collection' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let f = ROUTES[u];
  if (!f) {
    if (u === '/') f = path.join(P, 'src/index.html');
    else if (u.startsWith('/three/')) f = path.join(P, 'node_modules/three', u.slice(7));
    else if (u.startsWith('/src/')) f = path.join(P, u);
  }
  if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const [mode, ...rest] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: EXE, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });

fs.mkdirSync(path.join(P, 'build'), { recursive: true });
fs.writeFileSync(path.join(P, 'build/timeline.json'), JSON.stringify(await page.evaluate(() => window.timeline), null, 1));
const b64 = s => Buffer.from(s.slice(s.indexOf(',') + 1), 'base64');
try {
  if (mode === 'stills') {
    const [scale, ...ts] = rest;
    const info = await page.evaluate(s => window.setup({ scale: +s }), scale);
    fs.mkdirSync(path.join(P, 'build/st'), { recursive: true });
    for (const t of ts) {
      const url = await page.evaluate(t => window.frame(+t, 'png'), t);
      fs.writeFileSync(path.join(P, `build/st/${(+t).toFixed(2).padStart(5, '0')}.png`), b64(url));
    }
    console.log('stills ok', info);
  } else if (mode === 'video') {
    const [out, scale, a, b] = rest;
    const info = await page.evaluate(s => window.setup({ scale: +s }), scale);
    const t0 = a != null ? +a : 0, t1 = b != null ? +b : info.dur;
    const n0 = Math.round(t0 * FPS), n1 = Math.round(t1 * FPS);
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-threads', '2', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const st = Date.now();
    for (let i = n0; i < n1; i++) {
      const url = await page.evaluate(t => window.frame(t, 'jpeg'), i / FPS);
      if (!ff.stdin.write(b64(url))) await new Promise(r => ff.stdin.once('drain', r));
      if ((i - n0) % 60 === 0) console.log(`frame ${i}/${n1}  ${((Date.now() - st) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('video ok', out, info);
  }
} finally {
  await browser.close(); server.close();
}
