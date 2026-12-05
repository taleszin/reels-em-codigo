// node src/render.js stills t1 t2 ...    -> build/st/s_<t>.png (1080x1920)
// node src/render.js video <out.mp4>     -> todos os quadros direto no ffmpeg (-threads 2)
// node src/render.js sheet <out.jpg> t1..-> folha de contato
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const P = require('./pix'); const S = require('./scene');
const W = 1080, H = 1920, FPS = 30, K = W / P.LW;
const small = createCanvas(P.LW, P.LH), sg = small.getContext('2d'), simg = sg.createImageData(P.LW, P.LH);
const big = createCanvas(W, H), g = big.getContext('2d');
const SAFE = { top: 200, left: 48 };
const ROOT = path.resolve(__dirname, '..');

// ---------- legenda karaokê (1–4 palavras por bloco, quebra na pontuação) ----------
const KARA = (() => {
  // quebra cada frase nas pontuações e divide cada trecho em blocos equilibrados (≤4 palavras, ~≤17 letras)
  const out = [];
  for (let fi = 1; fi < S.FR.length; fi++) {                  // a 1ª frase já está no título pixelado
    const ws = S.WORDS.filter(w => w.f === fi); let cl = [];
    const flush = () => { if (!cl.length) return; const chars = cl.map(x => x.w).join(' ').length;
      const k = Math.ceil(Math.max(cl.length / 4, chars / 17)), per = cl.length / k;
      for (let b = 0; b < k; b++) out.push(cl.slice(Math.round(b * per), Math.round((b + 1) * per)));
      cl = []; };
    for (const w of ws) { cl.push(w); if (/[.,?:]$/.test(w.w)) flush(); }
    flush();
  }
  // artigo/preposição solta no fim do bloco passa pro próximo
  for (let b = 0; b < out.length - 1; b++) { const l = out[b][out[b].length - 1];
    if (out[b].length > 1 && l.w.length <= 2 && !/[.,?:]$/.test(l.w) && out[b + 1][0].f === l.f) { out[b].pop(); out[b + 1].unshift(l); } }
  return out.map((ws, i, arr) => { const nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.05 : 99; const end = ws[ws.length - 1].t1;
    return { t0: ws[0].t0 - 0.05, t1: nx - end < 0.7 ? nx : end + 0.45, words: ws }; });
})();
function karaoke(t) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = 104, y = 1390, maxW = 900;
  g.save(); g.font = `${size}px CapFont`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const sp = g.measureText(' ').width;
  const ws = b.words.map(w => ({ ...w, txt: w.w.toUpperCase(), wd: g.measureText(w.w.toUpperCase()).width }));
  const total = ws.reduce((a, x) => a + x.wd, 0) + sp * (ws.length - 1);
  const s = Math.min(1, maxW / total) * (0.94 + 0.06 * Math.min(1, (t - b.t0) / 0.15));
  g.globalAlpha = Math.min(1, (t - b.t0) / 0.1, (b.t1 - t) / 0.1);
  g.translate(W / 2, y); g.scale(s, s);
  let x = -total / 2;
  for (const w of ws) { w.x = x; x += w.wd + sp; }
  for (const w of ws) { g.strokeStyle = '#07081a'; g.lineWidth = 22; g.strokeText(w.txt, w.x, 8); }
  for (const w of ws) { g.strokeStyle = '#07081a'; g.lineWidth = 16; g.strokeText(w.txt, w.x, 0); }
  for (const w of ws) { const on = t >= w.t0 && t < w.t1 + 0.05; g.fillStyle = on ? '#ffe21a' : '#fff8e6'; g.fillText(w.txt, w.x, 0); }
  g.restore();
}
// ---------- selo e cartão (mesma identidade do NDQ #02) ----------
function leaf(x, y, s) {
  g.save(); g.translate(x, y); g.rotate(-0.6); g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(s * 1.1, 0, 0, -s); g.quadraticCurveTo(-s * 1.1, 0, 0, s);
  g.fillStyle = '#5d8a4a'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#2b2633'; g.stroke();
  g.beginPath(); g.moveTo(0, s); g.lineTo(0, -s * 0.8); g.strokeStyle = '#fffdf7'; g.lineWidth = 3; g.stroke(); g.restore();
}
function badge() {
  const x = SAFE.left + 8, y = SAFE.top + 10, h = 60;
  g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = 'NATUREZA DO QUINTAL', w = 70 + g.measureText(t1).width + 28;
  g.globalAlpha = 0.94;
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 30); g.fill();
  g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = '#2b2633'; g.stroke();
  leaf(x + 36, y + h / 2, 20); g.fillStyle = '#2b2633'; g.fillText(t1, x + 62, y + h / 2 + 1); g.restore();
}
function card(t) {
  if (t < S.SIGN_T) return;
  const u = Math.min(1, (t - S.SIGN_T) / 0.6), k = 1 - Math.pow(1 - u, 3);
  const w = 860, h = 170, x0 = W / 2, y0 = 1300;
  g.save(); g.globalAlpha = Math.min(1, (t - S.SIGN_T) / 0.3); g.translate(x0, y0 - (1 - k) * 24);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.roundRect(-w / 2 + 8, 10, w, h, 26); g.fill();
  g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b2633'; g.stroke();
  leaf(-w / 2 + 90, h / 2, 46);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '54px CapFont'; g.fillStyle = '#2b2633'; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 160, 66);
  g.font = '38px "Marker Felt"'; g.fillStyle = '#4f7a3a'; g.fillText('@naturezadoquintal', -w / 2 + 162, 124);
  g.restore();
}

function render(t) {
  const idx = S.frameIdx(t);
  P.toRGBA(idx, simg.data); sg.putImageData(simg, 0, 0);
  g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H);
  badge(); karaoke(t); card(t);
  return big;
}

const [mode, ...args] = process.argv.slice(2);
(async () => {
  if (mode === 'stills') {
    const dir = path.join(ROOT, 'build/st'); fs.mkdirSync(dir, { recursive: true });
    for (const ts of args) fs.writeFileSync(path.join(dir, `s_${ts}.png`), render(parseFloat(ts)).toBuffer('image/png'));
  } else if (mode === 'sheet') {
    const [out, ...ts] = args, cols = 4, tw = 270, th = 480, pad = 8, rows = Math.ceil(ts.length / cols);
    const sh = createCanvas(cols * (tw + pad) + pad, rows * (th + pad) + pad), sx = sh.getContext('2d');
    sx.fillStyle = '#222'; sx.fillRect(0, 0, sh.width, sh.height); sx.imageSmoothingEnabled = true;
    ts.forEach((v, i) => { const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + pad);
      sx.drawImage(render(parseFloat(v)), x, y, tw, th); sx.fillStyle = 'rgba(0,0,0,0.6)'; sx.fillRect(x, y + th - 26, tw, 26);
      sx.fillStyle = '#fff'; sx.font = '18px CapFont'; sx.textAlign = 'center'; sx.fillText(`${v}s`, x + tw / 2, y + th - 8); });
    fs.writeFileSync(out, sh.toBuffer('image/jpeg', 90));
  } else if (mode === 'video') {
    const NF = Math.round(S.DUR * FPS);
    const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-threads', '2', args[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let fi = 0; fi < NF; fi++) {
      const buf = Buffer.from(render(fi / FPS).getContext('2d').getImageData(0, 0, W, H).data.buffer);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (fi % 60 === 0) console.log(`quadro ${fi}/${NF} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    console.log('video ok', NF, 'quadros em', ((Date.now() - t0) / 1000).toFixed(0), 's');
  } else console.log(S.DUR, KARA.map(b => b.words.map(w => w.w).join(' ')).join(' | '));
})().catch(e => { console.error(e); process.exit(1); });
