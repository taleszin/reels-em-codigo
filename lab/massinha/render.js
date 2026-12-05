// CLI do lab massinha.
//   node render.js stills t1 t2 ...          -> build/st/s_<t>.jpg  (1080x1920)
//   node render.js seg <f0> <f1> <out.mp4> [half]  -> quadros [f0,f1) a 30 fps direto no ffmpeg (half = 540x960 p/ prévia)
//   node render.js contact <out.jpg> t1 t2 ... -> folha de contato
const fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const C = require('./src/clay');
const SC = require('./src/scene');
const { S, DUR, W, H, POSE, SIGN_T, FR, WORDS } = SC;
const FPS = 30, clamp = C.clamp;
const SAFE = { top: 192, bottom: 1574, left: 48, right: 929 };

// ---------- pose (animação a 12 poses/s) ----------
const bgCache = new Map();
const poseCv = createCanvas(W, H), pg = poseCv.getContext('2d');
let lastPose = -1;
function shotAt(t) { let i = 0; for (let k = 0; k < S.length; k++) if (t >= S[k].start - 1e-6) i = k; return i; }
function renderPose(pi) {
  if (pi === lastPose) return poseCv; lastPose = pi;
  const tp = pi / POSE; const si = shotAt(tp); const sh = S[si]; const lt = tp - sh.start;
  if (!bgCache.has(si)) bgCache.set(si, SC.bgFor(sh.cam));
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.drawImage(bgCache.get(si), 0, 0);
  const im = pg.getImageData(0, 0, W, H);
  const boil = pi * 13 % 997;
  const flick = 1 + 0.045 * (C.vnoise(pi * 0.9, 0.5, 77) - 0.5) * 2;
  for (const g of sh.groups(lt, pi, tp)) C.drawGroup(im.data, W, H, g.prims, { ...g.o, boil, light: flick });
  if (sh.title) C.clayText(im.data, W, H, sh.title(lt, tp).filter(l => (l.k ?? 1) > 0), { boil });
  // luz instável (lâmpada de mesa) e vinheta
  pg.putImageData(im, 0, 0);
  const vg = pg.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.48, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(25,15,10,${0.42 - (flick - 1) * 2})`);
  pg.fillStyle = vg; pg.fillRect(0, 0, W, H);
  if (flick < 1) { pg.fillStyle = `rgba(20,14,30,${(1 - flick) * 1.4})`; pg.fillRect(0, 0, W, H); }
  else { pg.fillStyle = `rgba(255,230,190,${(flick - 1) * 0.9})`; pg.fillRect(0, 0, W, H); }
  return poseCv;
}

// ---------- karaokê (blocos de 1–4 palavras, a palavra falada acende) ----------
function layoutLines(g, words, maxW) {
  const txt = ws => ws.map(x => x.w).join(' ');
  if (g.measureText(txt(words)).width <= maxW || words.length === 1) return [words];
  let best = null;
  for (let s = 1; s < words.length; s++) { const a = words.slice(0, s), b = words.slice(s); const m = Math.max(g.measureText(txt(a)).width, g.measureText(txt(b)).width); if (!best || m < best[0]) best = [m, [a, b]]; }
  return best[1];
}
function blocks() {
  const out = []; const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PRA', 'É', 'EM', 'POR', 'SEU', 'ELE', 'AÍ']);
  for (const fi of Object.keys(byF).map(Number).sort((a, b) => a - b)) {
    const ws = byF[fi].map(w => ({ ...w, w: w.w.toUpperCase() }));
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w)) { clauses.push(c); c = []; } }); if (c.length) clauses.push(c);
    for (let i = clauses.length - 2; i >= 0; i--) if (clauses[i].length === 1 && !/[.?!]$/.test(clauses[i][0].w)) clauses.splice(i, 2, clauses[i].concat(clauses[i + 1]));
    for (const cl of clauses) {
      const n = cl.length; const best = Array(n + 1).fill(null); best[0] = { cost: 0, cuts: [] };
      for (let i = 1; i <= n; i++) for (let k = 1; k <= Math.min(4, i); k++) {
        const prev = best[i - k]; if (!prev) continue; const blk = cl.slice(i - k, i); const len = blk.reduce((a, x) => a + x.w.length, 0) + k - 1;
        let cost = Math.pow(len - 12, 2) * 0.15 + (len > 20 ? 400 : 0); if (i < n && FUNC.has(blk[k - 1].w.replace(/[,.?!]/g, ''))) cost += 60; if (k === 1 && n > 1) cost += 60; cost += 5;
        if (!best[i] || prev.cost + cost < best[i].cost) best[i] = { cost: prev.cost + cost, cuts: [...prev.cuts, i] };
      }
      let a = 0; for (const b of best[n].cuts) { out.push(cl.slice(a, b)); a = b; }
    }
  }
  return out.map((ws, i, arr) => { const t0 = ws[0].t0 - 0.06, end = ws[ws.length - 1].t1; const nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.06 : 99; return { t0, t1: nx - end < 0.7 ? nx : end + 0.45, words: ws }; });
}
const KARA = blocks();
const CAP = { x: (SAFE.left + 14 + SAFE.right) / 2, y: 1390, size: 104, maxW: 800 };
function drawKaraoke(g, t) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = CAP.size, age = t - b.t0, left = b.t1 - t;
  g.save(); g.font = `${size}px CapFont`;
  const lines = layoutLines(g, b.words, CAP.maxW); const sp = g.measureText(' ').width;
  const widths = lines.map(l => l.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (l.length - 1));
  const fit = Math.min(1, CAP.maxW / Math.max(...widths)); const s = (0.95 + 0.05 * clamp(age / 0.22)) * fit;
  g.globalAlpha = clamp(age / 0.12) * clamp(left / 0.12);
  g.translate(CAP.x, CAP.y); g.scale(s, s); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = size * 1.06, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -widths[j] / 2;
    const segs = ln.map(wd => { const o = { ...wd, x }; x += g.measureText(wd.w).width + sp; return o; });
    for (const sg of segs) { g.fillStyle = 'rgba(20,14,10,0.35)'; g.strokeStyle = 'rgba(20,14,10,0.35)'; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y + 8); g.fillText(sg.w, sg.x, y + 8); }
    for (const sg of segs) { g.strokeStyle = '#1b1720'; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y); }
    for (const sg of segs) {
      const on = clamp((t - sg.t0) / 0.07), past = clamp((t - sg.t1) / 0.12), hl = on * (1 - past);
      const base = on > 0 ? [255, 248, 230] : [236, 226, 205], hc = [255, 226, 26];
      const c = base.map((v, k) => Math.round(v + (hc[k] - v) * hl)); g.fillStyle = `rgb(${c})`; g.fillText(sg.w, sg.x, y);
    }
  });
  g.restore();
}

// ---------- selo, rótulos e cartão final ----------
function leaf(g, x, y, s, col = '#5d8a4a') {
  g.save(); g.translate(x, y); g.rotate(-0.6); g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(s * 0.95, 0, 0, -s); g.quadraticCurveTo(-s * 0.95, 0, 0, s);
  g.fillStyle = col; g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#2a2430'; g.stroke();
  g.beginPath(); g.moveTo(0, s); g.lineTo(0, -s * 0.8); g.strokeStyle = '#fffdf7'; g.lineWidth = 3; g.stroke(); g.restore();
}
function badge(g) {
  const x = SAFE.left + 8, y = SAFE.top + 18, h = 60, t1 = 'NATUREZA DO QUINTAL';
  g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const w = 70 + g.measureText(t1).width + 28; g.globalAlpha = 0.94;
  g.fillStyle = 'rgba(20,14,10,0.25)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 30); g.fill();
  g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = '#2a2430'; g.stroke();
  leaf(g, x + 36, y + h / 2, 20); g.fillStyle = '#2a2430'; g.fillText(t1, x + 62, y + h / 2 + 1); g.restore();
}
function labels(g, t) {
  const sh = S[shotAt(t)]; if (!sh.labels) return;
  for (const L of sh.labels(t)) {
    g.save(); g.globalAlpha = L.a; g.font = '86px CapFont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 16; g.strokeStyle = '#1b1720'; g.strokeText(L.txt, L.x, L.y); g.fillStyle = L.col; g.fillText(L.txt, L.x, L.y); g.restore();
  }
}
function card(g, t) {
  if (t < SIGN_T) return; const k = clamp((t - SIGN_T) / 0.7), e = 1 - (1 - k) ** 3;
  const w = 860, h = 170, x0 = 540, y0 = 1300;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.35); g.translate(x0, y0 - (1 - e) * 24);
  g.fillStyle = 'rgba(20,14,10,0.25)'; g.beginPath(); g.roundRect(-w / 2 + 8, 10, w, h, 26); g.fill();
  g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a2430'; g.stroke();
  leaf(g, -w / 2 + 90, h / 2, 46);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '54px CapFont'; g.fillStyle = '#2a2430'; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 160, 66);
  g.font = '36px "Marker Felt"'; g.fillStyle = '#5d7a3a'; g.fillText('@naturezadoquintal', -w / 2 + 162, 124); g.restore();
}

// ---------- quadro final (30 fps): pose + micro-tremor de tripé + camada de texto ----------
const out = createCanvas(W, H), og = out.getContext('2d');
function renderFrame(t) {
  const pi = Math.floor(t * POSE + 1e-6); const pc = renderPose(pi);
  const jx = (C.vnoise(pi * 0.8, 1, 5) - 0.5) * 3.2, jy = (C.vnoise(pi * 0.8, 2, 5) - 0.5) * 3.2;
  og.setTransform(1, 0, 0, 1, 0, 0); og.fillStyle = '#000'; og.fillRect(0, 0, W, H);
  og.drawImage(pc, -6 + jx, -10 + jy, W + 12, H + 20);
  badge(og); labels(og, t); drawKaraoke(og, t); card(og, t);
  return out;
}

const [mode, ...args] = process.argv.slice(2);
(async () => {
  if (mode === 'info') { console.log(DUR, Math.round(DUR * FPS), S.map(s => s.start.toFixed(2)).join(' ')); return; }
  if (mode === 'stills') {
    fs.mkdirSync(path.join(__dirname, 'build/st'), { recursive: true });
    for (const ts of args) { const t0 = Date.now(); fs.writeFileSync(path.join(__dirname, `build/st/s_${ts}.jpg`), renderFrame(parseFloat(ts)).toBuffer('image/jpeg', 88)); console.log(ts, Date.now() - t0, 'ms'); }
  } else if (mode === 'contact') {
    const ts = args.slice(1).map(parseFloat), cols = 4, tw = 360, th = 640, pad = 10, rows = Math.ceil(ts.length / cols);
    const sheet = createCanvas(cols * (tw + pad) + pad, rows * (th + pad) + pad), g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height);
    ts.forEach((t, i) => { const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + pad); g.drawImage(renderFrame(t), x, y, tw, th);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + th - 30, tw, 30); g.fillStyle = '#fff'; g.font = '20px CapFont'; g.textAlign = 'center'; g.fillText(t.toFixed(2) + ' s', x + tw / 2, y + th - 10); });
    fs.writeFileSync(args[0], sheet.toBuffer('image/jpeg', 86));
  } else if (mode === 'seg') {
    const NF = Math.round(DUR * FPS), a = parseInt(args[0]), b = Math.min(NF, parseInt(args[1])), half = args[3] === 'half';
    const ow = half ? 540 : W, oh = half ? 960 : H; const sc = createCanvas(ow, oh), sg = sc.getContext('2d');
    const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${ow}x${oh}`, '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', half ? 'veryfast' : 'slow', '-crf', half ? '23' : '17', '-pix_fmt', 'yuv420p', '-threads', '2', args[2]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = a; f < b; f++) {
      const cv = renderFrame(f / FPS); let src = cv;
      if (half) { sg.drawImage(cv, 0, 0, ow, oh); src = sc; }
      const buf = Buffer.from(src.getContext('2d').getImageData(0, 0, ow, oh).data.buffer);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 30 === 0) process.stdout.write(`${f}/${b} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
    }
    ff.stdin.end(); await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    console.log(`seg ${a}-${b} ok em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
})().catch(e => { console.error(e); process.exit(1); });
