// node render.js stills <escala> t1 t2 ...        -> build/st/s_<t>.jpg
// node render.js sheet <escala> <cols> <out.jpg> t1 t2 ...  -> folha de contato
// node render.js seg <escala> <ini> <fim> <out.mp4>  -> quadros [ini,fim) direto no ffmpeg (-threads 2)
// node render.js info
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const S = require('./src/scene.js');
const [mode, ...a] = process.argv.slice(2);
(async () => {
  if (mode === 'info') { console.log(S.DUR, Math.round(S.DUR * S.FPS)); return; }
  const R = S.makeRenderer(parseFloat(a[0]));
  if (mode === 'stills') {
    fs.mkdirSync('build/st', { recursive: true });
    for (const ts of a.slice(1)) fs.writeFileSync(`build/st/s_${ts}.jpg`, R.frame(parseFloat(ts)).toBuffer('image/jpeg', 90));
  } else if (mode === 'sheet') {
    const cols = +a[1], out = a[2], ts = a.slice(3).map(parseFloat), tw = 360, th = 640, pad = 10;
    const rows = Math.ceil(ts.length / cols), sh = createCanvas(cols * (tw + pad) + pad, rows * (th + pad) + pad), g = sh.getContext('2d');
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, sh.width, sh.height);
    ts.forEach((t, i) => {
      const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + pad);
      g.drawImage(R.frame(t), x, y, tw, th);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + th - 30, tw, 30);
      g.fillStyle = '#fff'; g.font = '20px CapFont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${t.toFixed(1)} s`, x + tw / 2, y + th - 15);
    });
    fs.writeFileSync(out, sh.toBuffer('image/jpeg', 88));
  } else if (mode === 'seg') {
    const NF = Math.round(S.DUR * S.FPS), f0 = +a[1], f1 = Math.min(NF, +a[2]);
    const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${R.W}x${R.H}`, '-r', String(S.FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-tune', 'grain', '-pix_fmt', 'yuv420p', '-threads', '2', a[3]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      const cv = R.frame(f / S.FPS);
      const buf = Buffer.from(cv.getContext('2d').getImageData(0, 0, R.W, R.H).data.buffer);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 60 === 0) console.log('quadro', f, '/', f1, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    console.log(`seg ${f0}-${f1} ok em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
})().catch(e => { console.error(e); process.exit(1); });
