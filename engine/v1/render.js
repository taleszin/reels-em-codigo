// CLI do engine. <proj> = pasta do vídeo (tem src/scene.js e build/).
//   node render.js <proj> info
//   node render.js <proj> stills t1 t2 ...         -> build/st/s_<t>.jpg
//   node render.js <proj> seg <ini> <fim> <out.mp4> -> renderiza quadros [ini,fim) direto no ffmpeg (sem PNG)
//   node render.js <proj> cues <out.json>          -> sons + params de música p/ audio.py
//   node render.js <proj> contact <out.jpg>        -> folha de contato (1 still por plano, numerado)
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const core = require('./core');
const { W, H, FPS } = core;

const [proj, mode, ...args] = process.argv.slice(2);
const scene = require(path.resolve(proj, 'src/scene.js'));
const R = core.makeRenderer(scene);
const NF = Math.round(R.DURATION * FPS);

async function seg(a, b, out) {
  const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-threads', '2', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    const cv = R.renderFrame(f / FPS);
    const buf = Buffer.from(cv.getContext('2d').getImageData(0, 0, W, H).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  console.log(`seg ${a}-${b} ok em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

(async () => {
  if (mode === 'info') console.log(R.DURATION.toFixed(2), NF);
  else if (mode === 'stills') {
    const dir = path.join(proj, 'build/st'); fs.mkdirSync(dir, { recursive: true });
    for (const ts of args) fs.writeFileSync(path.join(dir, `s_${ts}.jpg`), R.renderFrame(parseFloat(ts)).toBuffer('image/jpeg', 88));
  } else if (mode === 'seg') await seg(parseInt(args[0]), Math.min(NF, parseInt(args[1])), args[2]);
  else if (mode === 'cues') {
    fs.writeFileSync(args[0], JSON.stringify({ duration: R.DURATION, cues: scene.CUES, music: scene.MUSIC || {}, shots: R.S.map(s => s.start) }, null, 1));
  } else if (mode === 'contact') {
    const n = R.S.length, cols = 5, tw = 270, th = 480, pad = 12;
    const rows = Math.ceil(n / cols);
    const sheet = createCanvas(cols * (tw + pad) + pad, rows * (th + pad) + pad);
    const g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height);
    R.S.forEach((s, i) => {
      const t = s.start + (s.still ?? s.dur * 0.62);
      const fr = R.renderFrame(t);
      const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + pad);
      g.drawImage(fr, x, y, tw, th);
      g.fillStyle = '#ffe21a'; g.beginPath(); g.arc(x + 30, y + 30, 22, 0, 6.283); g.fill();
      g.fillStyle = '#111'; g.font = '26px CapFont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x + 30, y + 31);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + th - 28, tw, 28);
      g.fillStyle = '#fff'; g.font = '18px CapFont'; g.fillText(`${s.start.toFixed(1)}s`, x + tw / 2, y + th - 14);
    });
    fs.writeFileSync(args[0], sheet.toBuffer('image/jpeg', 88));
  }
})().catch(e => { console.error(e); process.exit(1); });
