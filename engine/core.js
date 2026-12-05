// Núcleo do engine: compõe planos (câmera + papel + vinheta), transições com motion blur,
// legenda com palavra-chave destacada, selo da série e card de CTA.
const L = require('./lib/ink');
const A = require('./lib/anim');
const { C, createCanvas } = L;

const W = 1080, H = 1920, FPS = 30;
// meia-duração de cada transição (s). Suaves = padrão; whip só nas viradas de ato.
const TWS = { whip: 0.13, whipUp: 0.13, whipR: 0.13, zoom: 0.15, dissolve: 0.22, push: 0.24, pushR: 0.24, pushUp: 0.24, drift: 0.28, cut: 0 };
const tw = type => (type && type.tw) || (TWS[(type && type.type) || type] ?? 0.22);
const ttype = v => (v && v.type) || v;
// zona segura do TikTok: topo 10%, base 18%, direita 14%
const SAFE = { top: 192, bottom: 1574, left: 48, right: 929 };
const CAP = { x: (SAFE.left + 14 + SAFE.right) / 2, y: 1355, size: 112, maxW: 820, color: C.yellow, hl: '#ff5a3c' };

function makeRenderer(scene) {
  const { S, TRANS } = scene;
  let acc = 0; S.forEach(s => { s.start = acc; acc += s.dur; });
  const DURATION = acc;
  const paper = L.makePaper();
  const main = createCanvas(W, H), cA = createCanvas(W, H), cB = createCanvas(W, H), cT = createCanvas(W, H);

  function renderShot(cv, i, lt, gt) {
    const g = cv.getContext('2d');
    const sh = S[i];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    L.setFrame(gt);
    const cam = A.track(sh.cam, lt);
    const HM = scene.HAND ?? 1; const [hx0, hy0, hr0] = A.handheld(gt, i * 3); const hx = hx0 * HM, hy = hy0 * HM, hr = hr0 * HM;
    const [sx, sy, sr] = A.shake(lt, sh.shakes || []);
    g.save();
    g.translate(W / 2 + hx + sx, H / 2 + hy + sy);
    g.rotate((cam.r || 0) + hr + sr);
    g.scale(cam.z, cam.z);
    g.translate(-cam.x, -cam.y);
    g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(-4000, -4000, 9000, 10000);
    sh.draw(g, lt, gt);
    g.restore();
    const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.75);
    vg.addColorStop(0, 'rgba(90,60,30,0)'); vg.addColorStop(1, 'rgba(90,60,30,0.22)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function renderFrame(t) {
    const g = main.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    let i = S.findIndex(s => t >= s.start && t < s.start + s.dur); if (i < 0) i = S.length - 1;
    const sh = S[i];
    let b = -1;
    if (i > 0 && t - sh.start < tw(TRANS[i - 1])) b = i;
    else if (i < S.length - 1 && sh.start + sh.dur - t < tw(TRANS[i])) b = i + 1;
    if (b < 0 || ttype(TRANS[b - 1]) === 'cut') renderShot(main, i, t - sh.start, t);
    else {
      const TW = tw(TRANS[b - 1]);
      const bt = S[b].start; const k = A.EASE.inOut(A.clamp((t - (bt - TW)) / (2 * TW)));
      renderShot(cA, b - 1, t - S[b - 1].start, t);
      renderShot(cB, b, t - bt, t);
      const type = ttype(TRANS[b - 1]);
      const amt = Math.sin(k * Math.PI);
      const tg = cT.getContext('2d');
      tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalAlpha = 1;
      tg.fillStyle = C.paper; tg.fillRect(0, 0, W, H);
      const soft = ['dissolve', 'push', 'pushR', 'pushUp', 'drift'].includes(type);
      if (soft) {
        // suaves: crossfade com deslocamento curto (push), ou leve aproximação (drift)
        const u = A.EASE.sine(A.clamp((t - (bt - TW)) / (2 * TW)));
        const off = type === 'dissolve' ? 0 : 150, dir = type === 'pushR' ? -1 : 1, up = type === 'pushUp';
        const place = (cv, d, sc, a) => {
          tg.globalAlpha = a;
          tg.setTransform(sc, 0, 0, sc, W / 2 - W / 2 * sc + (up ? 0 : d), H / 2 - H / 2 * sc + (up ? d : 0));
          tg.drawImage(cv, 0, 0);
        };
        if (type === 'drift') { place(cA, 0, 1 + 0.06 * u, 1); place(cB, 0, 0.96 + 0.04 * u, u); }
        else { place(cA, -u * off * dir, 1, 1); place(cB, (1 - u) * off * dir, 1, u); }
        tg.globalAlpha = 1; tg.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(cT, 0, 0);
      } else if (type === 'whip' || type === 'whipUp' || type === 'whipR') {
        const hor = type !== 'whipUp'; const dir = type === 'whipR' ? -1 : 1;
        const D = (hor ? W : H) * dir;
        tg.drawImage(cA, hor ? -k * D : 0, hor ? 0 : -k * D);
        tg.drawImage(cB, hor ? (1 - k) * D : 0, hor ? 0 : (1 - k) * D);
      } else {
        const sc = k < 0.5 ? 1 + k * 2.2 : 0.6 + 0.4 * k;
        tg.setTransform(sc, 0, 0, sc, W / 2 - W / 2 * sc, H / 2 - H / 2 * sc); tg.drawImage(k < 0.5 ? cA : cB, 0, 0);
        tg.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (soft) { /* já desenhado */ } else if (amt > 0.03) {
        const img = tg.getImageData(0, 0, W, H);
        const r = Math.round(type === 'zoom' ? 22 * amt : 110 * amt);
        if (type !== 'whipUp') { boxBlur(img.data, W, H, r, true); boxBlur(img.data, W, H, r, true); }
        if (type === 'whipUp' || type === 'zoom') { boxBlur(img.data, W, H, r, false); boxBlur(img.data, W, H, r, false); }
        g.putImageData(img, 0, 0);
      } else g.drawImage(cT, 0, 0);
      if (type === 'zoom') { g.fillStyle = `rgba(255,253,247,${0.45 * Math.max(0, 1 - Math.abs(k - 0.5) * 5)})`; g.fillRect(0, 0, W, H); }
    }
    if (scene.CARD) drawCard(g, t, scene.CARD);
    if (scene.BADGE) drawBadge(g, scene.BADGE);
    if (scene.OVER) scene.OVER(g, t);
    if (scene.KARA) drawKaraoke(g, t, scene.KARA); else drawCaption(g, t, scene.CAPS);
    return main;
  }
  return { renderFrame, DURATION, S };
}

function boxBlur(d, w, h, r, hor) {
  if (r < 1) return;
  const n = hor ? w : h, lines = hor ? h : w, step = hor ? 4 : w * 4;
  const buf = new Float32Array(n * 4); const inv = 1 / (2 * r + 1);
  for (let l = 0; l < lines; l++) {
    const base = hor ? l * w * 4 : l * 4;
    for (let i = 0; i < n; i++) { const o = base + i * step; buf[i * 4] = d[o]; buf[i * 4 + 1] = d[o + 1]; buf[i * 4 + 2] = d[o + 2]; }
    let s0 = 0, s1 = 0, s2 = 0;
    for (let i = -r; i <= r; i++) { const j = Math.min(n - 1, Math.max(0, i)) * 4; s0 += buf[j]; s1 += buf[j + 1]; s2 += buf[j + 2]; }
    for (let i = 0; i < n; i++) {
      const o = base + i * step; d[o] = s0 * inv; d[o + 1] = s1 * inv; d[o + 2] = s2 * inv;
      const a = Math.min(n - 1, i + r + 1) * 4, b = Math.max(0, i - r) * 4;
      s0 += buf[a] - buf[b]; s1 += buf[a + 1] - buf[b + 1]; s2 += buf[a + 2] - buf[b + 2];
    }
  }
}

// ---------- legenda: "TEXTO COM *DESTAQUE*" ----------
function parseWords(text) {
  const out = []; let hl = false;
  for (const raw of text.split(' ')) {
    let w = raw, h = hl;
    if (w.startsWith('*')) { w = w.slice(1); h = true; hl = true; }
    if (w.endsWith('*')) { w = w.slice(0, -1); hl = false; }
    else if (w.includes('*')) { const p = w.split('*'); w = p.join(''); hl = false; }
    out.push({ w, h });
  }
  return out;
}
function layoutLines(g, words, maxW, maxLines = 3) {
  const txt = ws => ws.map(x => x.w).join(' ');
  if (g.measureText(txt(words)).width <= maxW || words.length === 1) return [words];
  let best = null;
  for (let s = 1; s < words.length; s++) {
    const a = words.slice(0, s), b = words.slice(s);
    const m = Math.max(g.measureText(txt(a)).width, g.measureText(txt(b)).width);
    if (!best || m < best[0]) best = [m, [a, b]];
  }
  if (best[0] <= maxW || maxLines < 3 || words.length < 3) return best[1];
  let b3 = null;
  for (let i = 1; i < words.length - 1; i++) for (let j = i + 1; j < words.length; j++) {
    const ls = [words.slice(0, i), words.slice(i, j), words.slice(j)];
    const m = Math.max(...ls.map(l => g.measureText(txt(l)).width));
    if (!b3 || m < b3[0]) b3 = [m, ls];
  }
  return b3[0] < best[0] ? b3[1] : best[1];
}
function drawCaption(g, t, CAPS) {
  let c = null, ci = -1;
  for (let k = 0; k < CAPS.length; k++) if (t >= CAPS[k][0]) { c = CAPS[k]; ci = k; }
  if (!c) return;
  const opt = c[2] || {};
  if (opt.until != null && t > opt.until) return;
  const age = t - c[0];
  const size = opt.size ?? CAP.size;
  g.font = `${size}px CapFont`;
  const words = parseWords(c[1]);
  const lines = layoutLines(g, words, CAP.maxW, 3);
  const sp = g.measureText(' ').width;
  const widths = lines.map(l => l.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (l.length - 1));
  const fit = Math.min(1, CAP.maxW / Math.max(...widths));
  // entrada suave: cresce 86%->100% com mola contida + fade curto
  const s = (0.86 + 0.14 * A.EASE.spring(A.clamp(age / 0.32))) * fit;
  const rot = (ci % 2 ? 0.01 : -0.01) * (1 - A.EASE.out(A.clamp(age / 0.3)));
  g.save(); g.globalAlpha = A.EASE.out(A.clamp(age / 0.12));
  g.translate(CAP.x, opt.y ?? CAP.y); g.rotate(rot); g.scale(s, s);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = size * 1.04; const y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -widths[j] / 2;
    const segs = ln.map((wd, k) => { const o = { ...wd, x }; x += g.measureText(wd.w).width + sp; return o; });
    for (const pass of ['shadow', 'stroke', 'fill']) for (const sg of segs) {
      const txt = sg.w;
      if (pass === 'shadow') { g.fillStyle = 'rgba(20,14,10,0.35)'; g.strokeStyle = 'rgba(20,14,10,0.35)'; g.lineWidth = size * 0.19; g.strokeText(txt, sg.x, y + 9); g.fillText(txt, sg.x, y + 9); }
      else if (pass === 'stroke') { g.strokeStyle = '#1b1720'; g.lineWidth = size * 0.19; g.strokeText(txt, sg.x, y); }
      else {
        if (sg.h) { // destaque: cor + leve pulo
          const bump = 1 + 0.06 * Math.exp(-Math.max(0, age - 0.15) * 7) * (age > 0.15 ? 1 : 0);
          g.save(); const wv = g.measureText(txt).width; g.translate(sg.x + wv / 2, y); g.scale(bump, bump);
          g.fillStyle = CAP.hl; g.fillText(txt, -wv / 2, 0); g.restore();
        } else { g.fillStyle = CAP.color; g.fillText(txt, sg.x, y); }
      }
    }
  });
  g.restore();
}

// ---------- selo da série ----------
function drawBadge(g, B) {
  const x = SAFE.left + 8, y = SAFE.top + 18;
  g.save();
  g.font = '38px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = B.label, t2 = B.num;
  const w1 = g.measureText(t1).width, w2 = g.measureText(t2).width;
  const w = w1 + w2 + 22 + 30, h = 60;
  g.globalAlpha = 0.92;
  g.fillStyle = 'rgba(20,14,10,0.25)'; rr(g, x + 3, y + 5, w, h, 30); g.fill();
  g.fillStyle = '#fffdf7'; rr(g, x, y, w, h, 30); g.fill();
  g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke();
  g.fillStyle = C.ink; g.fillText(t1, x + 18, y + h / 2 + 1);
  g.fillStyle = C.red; g.fillText(t2, x + 18 + w1 + 10, y + h / 2 + 1);
  g.restore();
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ---------- card de CTA (teaser do próximo episódio) ----------
function drawCard(g, t, K) {
  if (t < K.t) return;
  const age = t - K.t;
  const k = A.EASE.out(A.clamp(age / 0.5));
  const x0 = SAFE.left + 10, y0 = 300, w = 760, h = 230;
  g.save();
  g.translate(x0 - (1 - k) * 900, y0); g.rotate(-0.03);
  L.setFrame(t); L.INK.seed = 900;
  g.fillStyle = 'rgba(20,14,10,0.22)'; rr(g, 10, 12, w, h, 22); g.fill();
  L.shape(g, L.rrect(0, 0, w, h, 22), '#fffdf7', { w: 7 });
  L.fillPoly(g, L.rrect(0, 0, 200, 58, 18), C.red);
  g.font = '34px CapFont'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#fffdf7'; g.fillText(K.title, 22, 31);
  g.font = `${K.nameSize || 60}px CapFont`; g.fillStyle = C.ink; g.fillText(K.name, 28, 112);
  g.font = '38px "Marker Felt"'; g.fillStyle = '#5a5060'; g.fillText(K.sub, 30, 182);
  // seta piscando
  const ax = 30 + g.measureText(K.sub).width + 30 + 8 * Math.sin(age * 9);
  L.stroke(g, [[ax, 182], [ax + 50, 182]], { w: 7, color: C.red });
  L.stroke(g, [[ax + 30, 164], [ax + 52, 182], [ax + 30, 200]], { w: 7, color: C.red });
  g.restore();
}


// ---------- legenda karaokê: blocos de 1–4 palavras, a palavra falada acende ----------
// KARA = [{t0, t1, words:[{w,t0,t1}]}]  (t1 = quando o bloco some)
function drawKaraoke(g, t, KARA) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = b.size ?? CAP.size;
  const age = t - b.t0, left = b.t1 - t;
  g.save();
  g.font = `${size}px CapFont`;
  const words = b.words.map(x => ({ ...x, h: false }));
  const lines = layoutLines(g, words, CAP.maxW, 2);
  const sp = g.measureText(' ').width;
  const widths = lines.map(l => l.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (l.length - 1));
  const fit = Math.min(1, CAP.maxW / Math.max(...widths));
  const s = (0.95 + 0.05 * A.EASE.out(A.clamp(age / 0.22))) * fit;
  g.globalAlpha = A.EASE.out(A.clamp(age / 0.12)) * A.clamp(left / 0.12);
  g.translate(CAP.x, b.y ?? CAP.y); g.scale(s, s);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = size * 1.06; const y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -widths[j] / 2;
    const segs = ln.map(wd => { const o = { ...wd, x }; x += g.measureText(wd.w).width + sp; return o; });
    for (const sg of segs) { g.fillStyle = 'rgba(20,14,10,0.30)'; g.strokeStyle = 'rgba(20,14,10,0.30)'; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y + 8); g.fillText(sg.w, sg.x, y + 8); }
    for (const sg of segs) { g.strokeStyle = '#1b1720'; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y); }
    for (const sg of segs) {
      // acende ao começar a palavra (transição de 70 ms); palavras já ditas ficam brancas-creme, futuras em creme apagado
      const on = A.clamp((t - sg.t0) / 0.07);
      const past = A.clamp((t - sg.t1) / 0.12);
      const hl = on * (1 - past);
      const base = on > 0 ? [255, 248, 230] : [236, 226, 205];
      const hc = [255, 226, 26];
      const c = base.map((v, k) => Math.round(v + (hc[k] - v) * hl));
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      g.fillText(sg.w, sg.x, y);
    }
  });
  g.restore();
}

function triskle(g, cx, cy, r, color, lw) {
  for (let k = 0; k < 3; k++) {
    const a0 = -Math.PI / 2 + k * 2 * Math.PI / 3;
    const ox = cx + Math.cos(a0) * r * 0.5, oy = cy + Math.sin(a0) * r * 0.5;
    const pts = [[cx, cy]];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, ang = a0 + Math.PI + u * Math.PI * 2.6, rad = r * 0.5 * (1 - u * 0.82);
      pts.push([ox + Math.cos(ang) * rad, oy + Math.sin(ang) * rad]);
    }
    L.stroke(g, pts, { w: lw, color, jit: 0.4, seed: 40 + k });
  }
}
module.exports = { makeRenderer, W, H, FPS, SAFE, CAP, TWS, triskle };
