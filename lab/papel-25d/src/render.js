// Compositor do diorama 2.5D: projeção em perspectiva por plano (dolly real), sombra projetada de cada plano
// sobre o de trás (offset ∝ distância entre eles, luz da esquerda), desfoque de profundidade (círculo de confusão),
// névoa atmosférica nos planos distantes e gradação de luz quente lateral.
//   node src/render.js stills <Q> t1 t2 ...   -> build/st/s_<t>.jpg
//   node src/render.js contact <Q> <out.jpg>  -> folha de contato (stills da cena)
//   node src/render.js video <Q> <out.mp4>    -> quadros direto no ffmpeg (-threads 2)
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { createCanvas, clamp, EASE } = require('./paper');
const { SET } = require('./cenario');
const scene = require('./scene');
const W = 1080, H = 1920, FPS = 30, FOC = 1000, DOF = 15, ROOT = path.resolve(__dirname, '..');
const [mode, Qs, ...args] = process.argv.slice(2);
const Q = parseFloat(Qs || '0.5');
const CW = Math.round(W * Q), CH = Math.round(H * Q);

// ---- cache dos planos estáticos (desenhados uma vez em unidades de mundo) ----
const HAZE = '#f8dcae';
for (const L of SET) {
  const r = L.res * Math.max(Q, 0.5) * (Q >= 1 ? 1 : 1);
  L.cv = createCanvas(Math.ceil(L.w * r), Math.ceil(L.h * r));
  const g = L.cv.getContext('2d'); g.scale(r, r); g.translate(-L.ox, -L.oy);
  L.draw(g);
  const hz = clamp((L.z - 250) / 1500) * 0.42;   // perspectiva atmosférica
  if (hz > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = HAZE; g.globalAlpha = hz; g.fillRect(0, 0, L.cv.width, L.cv.height); }
}
const tmp = createCanvas(CW, CH), A = createCanvas(CW, CH), Bc = createCanvas(CW, CH), main = createCanvas(CW, CH);

function composite(cv, st, t) {
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#f6c890'; g.fillRect(0, 0, CW, CH);
  const cam = { ...st.cam };
  cam.x += 3 * Math.sin(t * 0.63) ; cam.y += 2.5 * Math.sin(t * 0.81 + 1);   // respiro de câmera (lento, sem tremor)
  const layers = [...SET.map(L => ({ ...L, static: true })), ...st.dyn].sort((a, b) => b.z - a.z);
  const sf = FOC / (cam.f - cam.z);
  layers.forEach((L, i) => {
    const d = L.z - cam.z; if (d <= 20) return;
    const s = FOC / d;
    const blur = Math.min(18, DOF * Math.abs(s - sf)) * Q;
    const behind = layers[i - 1]; const gap = behind ? behind.z - L.z : 0;
    const off = L.noShadow ? 0 : clamp(gap * 0.05, 3, 24) * s * Q;
    const fade = L.near ? clamp((d - 260) / 260) : 1; if (fade <= 0.01) return;
    g.save(); g.globalAlpha = fade;
    if (off > 0) { g.shadowColor = `rgba(55,25,5,${L.static ? 0.42 : 0.34})`; g.shadowBlur = off * 1.6; g.shadowOffsetX = off; g.shadowOffsetY = off * 0.7; }
    if (blur > 0.4) g.filter = `blur(${blur.toFixed(2)}px)`;
    if (L.static) {
      g.drawImage(L.cv, (W / 2 + (L.ox - cam.x) * s) * Q, (H / 2 + (L.oy - cam.y) * s) * Q, L.w * s * Q, L.h * s * Q);
    } else {
      const tg = tmp.getContext('2d'); tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, CW, CH);
      tg.setTransform(s * Q, 0, 0, s * Q, (W / 2 - cam.x * s) * Q, (H / 2 - cam.y * s) * Q);
      L.draw(tg);
      g.drawImage(tmp, 0, 0);
    }
    g.restore();
  });
  // luz quente lateral (da esquerda) + sombra à direita + vinheta
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const wm = st.warm || 0;
  const lg = g.createLinearGradient(0, 0, CW, CH * 0.35);
  lg.addColorStop(0, `rgba(255,${190 - 30 * wm},${110 - 40 * wm},${0.30 + 0.12 * wm})`); lg.addColorStop(0.5, 'rgba(255,200,140,0)'); lg.addColorStop(1, `rgba(60,30,70,${0.26 + 0.08 * wm})`);
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
  g.globalCompositeOperation = 'screen';
  const sun = g.createRadialGradient(-CW * 0.1, CH * 0.12, 0, -CW * 0.1, CH * 0.12, CH * 0.75);
  sun.addColorStop(0, `rgba(255,190,110,${0.34 + 0.1 * wm})`); sun.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = sun; g.fillRect(0, 0, CW, CH);
  g.globalCompositeOperation = 'source-over';
  const vg = g.createRadialGradient(CW * 0.42, CH * 0.45, CH * 0.28, CW * 0.5, CH * 0.5, CH * 0.78);
  vg.addColorStop(0, 'rgba(70,35,10,0)'); vg.addColorStop(1, 'rgba(70,35,10,0.30)');
  g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
  g.restore();
}

function renderFrame(t) {
  const S = scene.shots;
  let i = S.findIndex(s => t >= s.t0 && t < s.t1); if (i < 0) i = S.length - 1;
  let b = -1, tr = null;
  if (i > 0 && scene.TRANS[i] && t - S[i].t0 < scene.TRANS[i].tw) { b = i; tr = scene.TRANS[i]; }
  else if (i < S.length - 1 && scene.TRANS[i + 1] && S[i].t1 - t < scene.TRANS[i + 1].tw) { b = i + 1; tr = scene.TRANS[i + 1]; }
  const g = main.getContext('2d');
  if (b < 0) composite(main, S[i].state(t), t);
  else {
    const bt = S[b].t0, k = EASE.sine(clamp((t - (bt - tr.tw)) / (2 * tr.tw)));
    composite(A, S[b - 1].state(t), t); composite(Bc, S[b].state(t), t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalAlpha = 1; g.drawImage(A, 0, 0); g.globalAlpha = k; g.drawImage(Bc, 0, 0); g.globalAlpha = 1;
  }
  g.save(); g.setTransform(Q, 0, 0, Q, 0, 0); scene.OVER(g, t); scene.karaoke(g, t); g.restore();
  return main;
}

(async () => {
  if (mode === 'stills') {
    const dir = path.join(ROOT, 'build/st'); fs.mkdirSync(dir, { recursive: true });
    for (const ts of args) fs.writeFileSync(path.join(dir, `s_${ts}.jpg`), renderFrame(parseFloat(ts)).toBuffer('image/jpeg', 88));
  } else if (mode === 'contact') {
    const ts = scene.stills, cols = 4, tw = 360, th = 640, pad = 10;
    const sheet = createCanvas(cols * (tw + pad) + pad, Math.ceil(ts.length / cols) * (th + pad) + pad);
    const g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height);
    ts.forEach((t, k) => {
      const x = pad + (k % cols) * (tw + pad), y = pad + Math.floor(k / cols) * (th + pad);
      g.drawImage(renderFrame(t), x, y, tw, th);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + th - 30, tw, 30); g.fillStyle = '#fff'; g.font = '20px CapFont'; g.textAlign = 'center'; g.fillText(`${k + 1} · ${t.toFixed(2)}s`, x + tw / 2, y + th - 9);
    });
    fs.writeFileSync(args[0], sheet.toBuffer('image/jpeg', 86));
  } else if (mode === 'video') {
    const NF = Math.round(scene.DUR * FPS), a = parseInt(args[1] || '0'), z = Math.min(NF, parseInt(args[2] || String(NF)));
    const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${CW}x${CH}`, '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', Q >= 1 ? '18' : '22', '-pix_fmt', 'yuv420p', '-threads', '2', args[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = a; f < z; f++) {
      const cv = renderFrame(f / FPS);
      const buf = Buffer.from(cv.getContext('2d').getImageData(0, 0, CW, CH).data.buffer);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 60 === 0) console.log(`quadro ${f}/${z} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    console.log(`ok ${z - a} quadros em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
})().catch(e => { console.error(e); process.exit(1); });
