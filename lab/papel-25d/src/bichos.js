// Personagens de papel articulado: lagartixa (vista de cima, na parede) e gato (cabeça + pata).
// Cada parte é uma peça; as juntas são pinos; o movimento é só rotação de peças (cut-out).
const { blob, smooth, piece, pin, lerp, hash } = require('./paper');

// ---------- LAGARTIXA ----------
const LZ = { body: '#ead0a6', spot: '#b98c5e', dark: '#8f6640', pad: '#f6e3c4', eye: '#d2a83f', regen: '#b8a48e' };
// quadros (x, y, ângulo) de cada parte no espaço local da lagartixa (cabeça aponta para +x)
function frames(P) {
  const ph = P.phase || 0, wk = P.walk ?? 0;
  const b1 = (P.bend || 0) + 0.2 * Math.sin(ph) * wk, b2 = -0.12 * Math.sin(ph) * wk + (P.look || 0);
  const F0 = { x: 0, y: 0, a: 0 };
  const at = (F, lx, ly, da) => ({ x: F.x + Math.cos(F.a) * lx - Math.sin(F.a) * ly, y: F.y + Math.sin(F.a) * lx + Math.cos(F.a) * ly, a: F.a + da });
  const F1 = at(F0, 34, 0, b1);
  const F2 = at(F1, 66, 0, b2);
  const T0 = at(F0, -34, 0, Math.PI - b1 * 0.6);
  return { F0, F1, F2, T0, at };
}
// rabo: lista de segmentos [{L, w0, w1}] desenhados a partir de uma raiz (x,y,a), curvaturas bends[i]
function tailChain(root, segs, bends, at) {
  const out = []; let F = root;
  segs.forEach((s, i) => { F = { ...F, a: F.a + (bends[i] || 0) }; out.push({ F, s }); F = at(F, s.L - 4, 0, 0); });
  return out;
}
const ORIG = Array.from({ length: 10 }, (_, i) => ({ L: 27 - i * 0.8, w0: 15 - i * 1.25, w1: 15 - (i + 1) * 1.25 }));
const regenSegs = len => { const n = 6, tot = 24 + 186 * len; return Array.from({ length: n }, (_, i) => ({ L: tot / n + 4, w0: 15.5 - i * 1.9 * (0.4 + 0.6 * len), w1: 15.5 - (i + 1) * 1.9 * (0.4 + 0.6 * len), plain: true })); };
function tailSeg(g, s, i, opt = {}) {
  const w0 = Math.max(2.5, s.w0), w1 = Math.max(2, s.w1), L = s.L;
  const pts = smooth([[-3, -w0], [L * 0.5, -(w0 + w1) / 2 - 0.5], [L + 2, -w1], [L + w1 * 0.9, 0], [L + 2, w1], [L * 0.5, (w0 + w1) / 2 + 0.5], [-3, w0], [-3 - w0 * 0.5, 0]], 4);
  const col = s.plain ? LZ.regen : (i % 2 ? '#dcbc8f' : LZ.body);
  piece(g, pts, col, { border: 3, sd: 0.45, sa: 0.3, inner: s.plain ? null : gg => { gg.fillStyle = LZ.dark; gg.globalAlpha = 0.55; gg.fillRect(L * 0.55, -w0, 4, w0 * 2); gg.globalAlpha = 1; } });
}
function drawTail(g, chain, opt = {}) {
  for (let i = chain.length - 1; i >= 0; i--) { const { F, s } = chain[i]; g.save(); g.translate(F.x, F.y); g.rotate(F.a); tailSeg(g, s, i, opt); g.restore(); }
  chain.forEach(({ F }, i) => { if (i > 0 && i < 7) pin(g, F.x, F.y, Math.max(2.2, 3.6 - i * 0.2)); });
}
function leg(g, F, side, front, swing, at) {
  // F = quadro do quadril; side = +1/-1
  const base = front ? side * (Math.PI / 2 - 0.55) : side * (Math.PI / 2 + 0.65);
  const U = { ...F, a: F.a + base + swing };
  const Kn = at(U, 30, 0, -side * (front ? 0.95 : -0.95) * (front ? 1 : -1) * 1);
  const Ft = at(Kn, 27, 0, side * (front ? 0.5 : -0.4));
  const drawPart = (Q, L, w) => { g.save(); g.translate(Q.x, Q.y); g.rotate(Q.a); piece(g, smooth([[-6, -w], [L * 0.5, -w * 0.9], [L + 5, -w * 0.75], [L + 5, w * 0.75], [L * 0.5, w * 0.9], [-6, w]], 4), LZ.body, { border: 3, sd: 0.5 }); g.restore(); };
  drawPart(U, 30, 7.5); drawPart(Kn, 27, 6);
  // pé: palma + 5 dedos com almofadinha
  g.save(); g.translate(Ft.x, Ft.y); g.rotate(Ft.a);
  const toes = []; for (let k = 0; k < 5; k++) toes.push(-0.95 + k * 0.475);
  for (const a of toes) {
    const L = 13 + (Math.abs(a) < 0.3 ? 3 : 0);
    g.save(); g.rotate(a);
    piece(g, smooth([[0, -2.6], [L, -2.4], [L + 4.5, -4.2], [L + 8, 0], [L + 4.5, 4.2], [L, 2.4], [0, 2.6]], 3), LZ.pad, { border: 2.2, sd: 0.3, tex: false });
    g.restore();
  }
  piece(g, blob(2, 0, 8, 7, { n: 14, seed: 9 }), LZ.body, { border: 2.5, sd: 0.3 });
  g.restore();
  return [U, Kn];
}
// P: {x,y,rot,s, phase, walk, bend, look, tail:'orig'|'stub'|'regen', regen:0..1, tailBends:[]}
function lagartixa(g, P, t = 0) {
  const s = P.s ?? 1;
  g.save(); g.translate(P.x, P.y); g.rotate(P.rot || 0); g.scale(s, s);
  const { F0, F1, F2, T0, at } = frames(P);
  const ph = P.phase || 0, wk = P.walk ?? 0;
  // rabo (atrás de tudo)
  const tb = P.tailBends || [];
  const tbend = i => (tb[i] || 0) + 0.11 * Math.sin(ph - 0.7 - i * 0.55) * wk + 0.03 * Math.sin(t * 1.3 + i * 0.6);
  let chain = null;
  if (P.tail === 'orig') chain = tailChain(T0, ORIG, ORIG.map((_, i) => tbend(i)), at);
  else if (P.tail === 'regen') { const rs = regenSegs(P.regen ?? 1); chain = tailChain(T0, rs, rs.map((_, i) => tbend(i) * 0.7), at); }
  else chain = tailChain(T0, [{ L: 14, w0: 14.5, w1: 11, plain: true }], [0], at);
  drawTail(g, chain);
  if (P.tail === 'stub') { const F = chain[0].F; g.save(); g.translate(F.x, F.y); g.rotate(F.a); g.fillStyle = '#e9a59a'; g.beginPath(); g.ellipse(13, 0, 3, 9, 0, 0, 6.283); g.fill(); g.restore(); }
  // pernas (diagonais em fase)
  const sw = k => 0.5 * Math.sin(ph + k) * wk;
  const hipsF = [at(F1, 20, -15, 0), at(F1, 20, 15, 0)], hipsH = [at(F0, -16, -15, 0), at(F0, -16, 15, 0)];
  leg(g, hipsH[0], -1, false, sw(Math.PI), at); leg(g, hipsH[1], 1, false, sw(0), at);
  leg(g, hipsF[0], -1, true, sw(0), at); leg(g, hipsF[1], 1, true, sw(Math.PI), at);
  // tronco: traseiro e dianteiro
  const torso = (F, L, w, seed) => { g.save(); g.translate(F.x, F.y); g.rotate(F.a); piece(g, smooth([[-L * 0.55, -w * 0.82], [0, -w], [L * 0.55, -w * 0.85], [L * 0.62, 0], [L * 0.55, w * 0.85], [0, w], [-L * 0.55, w * 0.82], [-L * 0.64, 0]], 5), LZ.body, { border: 4, sd: 0.7, inner: gg => { gg.fillStyle = LZ.spot; for (let k = 0; k < 5; k++) { gg.globalAlpha = 0.6; gg.beginPath(); gg.ellipse(-L * 0.4 + k * L * 0.2, (hash(seed + k) - 0.5) * w * 0.9, 4 + hash(seed + k * 3) * 3, 3, 0.4, 0, 6.283); gg.fill(); } gg.globalAlpha = 1; } }); g.restore(); };
  torso(F0, 78, 22, 4);
  torso({ ...at(F1, 30, 0, 0) }, 72, 21, 9);
  // cabeça: focinho arredondado + olhos saltados
  g.save(); g.translate(F2.x, F2.y); g.rotate(F2.a);
  piece(g, smooth([[-10, -16], [12, -21], [32, -18], [52, -10], [62, 0], [52, 10], [32, 18], [12, 21], [-10, 16], [-14, 0]], 5), LZ.body, { border: 4, sd: 0.8, inner: gg => { gg.fillStyle = LZ.spot; gg.globalAlpha = 0.5; gg.beginPath(); gg.ellipse(14, 0, 6, 4, 0, 0, 6.283); gg.fill(); gg.globalAlpha = 1; } });
  for (const sd of [-1, 1]) {
    piece(g, blob(24, sd * 18, 10.5, 9.5, { n: 18, seed: 5 + sd }), LZ.eye, { border: 3, sd: 0.4, shade: false, inner: gg => {
      gg.fillStyle = '#2a1d14'; gg.beginPath(); gg.ellipse(25 + (P.eyeX || 0), sd * 18, 2.6, 7, 0, 0, 6.283); gg.fill();
      gg.fillStyle = '#fff'; gg.beginPath(); gg.arc(21, sd * 18 - 4, 2.4, 0, 6.283); gg.fill();
    } });
  }
  g.restore();
  // pinos das juntas (por cima)
  pin(g, at(F1, 0, 0, 0).x, at(F1, 0, 0, 0).y, 4.2); pin(g, F2.x, F2.y, 4); pin(g, T0.x, T0.y, 4);
  for (const h of [...hipsF, ...hipsH]) pin(g, h.x, h.y, 3.4);
  g.restore();
}
// rabo solto: raiz (x,y,a) e curvaturas
function raboSolto(g, R, bends, s = 1) {
  g.save(); g.translate(R.x, R.y); g.rotate(R.a); g.scale(s, s);
  const at = (F, lx, ly, da) => ({ x: F.x + Math.cos(F.a) * lx - Math.sin(F.a) * ly, y: F.y + Math.sin(F.a) * lx + Math.cos(F.a) * ly, a: F.a + da });
  const ch = tailChain({ x: 0, y: 0, a: 0 }, ORIG, bends, at);
  drawTail(g, ch);
  g.fillStyle = '#e9a59a'; g.beginPath(); g.ellipse(-3, 0, 3.5, 12, 0, 0, 6.283); g.fill();
  g.restore();
}

// ---------- GATO (malhado laranja, focinho creme, olhos verde-oliva) ----------
const GT = { fur: '#d98a3f', stripe: '#b5652a', cream: '#f4e1c0', eye: '#a6bf5e', nose: '#d9747a' };
// cabeça de frente; origem = centro; look = [-1..1, -1..1]
function gatoCabeca(g, P) {
  g.save(); g.translate(P.x, P.y); g.scale(P.s ?? 1, P.s ?? 1);
  if (P.flip) g.scale(-1, 1);
  if (P.body) { piece(g, smooth([[-70, 50], [40, 10], [P.body[0] + 60, P.body[1] - 90], [P.body[0] + 140, P.body[1] + 160], [P.body[0] - 60, P.body[1] + 200], [-80, 130]], 5), GT.fur, { border: 6, sd: 1.3, inner: gg => { gg.fillStyle = GT.stripe; for (const k of [0, 1, 2]) { gg.beginPath(); gg.ellipse(P.body[0] - 30 + k * 70, P.body[1] - 40 + k * 30, 14, 60, 0.5, 0, 6.283); gg.fill(); } } }); pin(g, 0, 70, 6); }
  g.rotate(P.tilt || 0);
  for (const sd of [-1, 1]) {   // orelhas com pino
    g.save(); g.translate(sd * 62, -70); g.rotate(sd * (0.18 + (P.ear || 0)));
    piece(g, smooth([[-34, 22], [-6, -58], [4, -60], [34, 22]], 4), GT.fur, { border: 5, inner: gg => { gg.fillStyle = '#f2b9a4'; gg.beginPath(); gg.moveTo(-18, 14); gg.lineTo(-1, -36); gg.lineTo(18, 14); gg.closePath(); gg.fill(); } });
    g.restore();
  }
  piece(g, smooth([[-110, -10], [-90, -78], [0, -100], [90, -78], [110, -10], [96, 60], [0, 92], [-96, 60]], 6), GT.fur, { border: 6, sd: 1.2, inner: gg => {
    gg.fillStyle = GT.stripe; for (const x of [-26, 0, 26]) { gg.beginPath(); gg.moveTo(x - 9, -98); gg.lineTo(x + 9, -98); gg.lineTo(x + 3, -54); gg.lineTo(x - 3, -54); gg.closePath(); gg.fill(); }
    for (const sd of [-1, 1]) for (const y of [8, 30]) { gg.beginPath(); gg.moveTo(sd * 112, y - 7); gg.lineTo(sd * 76, y - 2); gg.lineTo(sd * 112, y + 6); gg.closePath(); gg.fill(); }
  } });
  for (const pin2 of [[-62, -70], [62, -70]]) pin(g, pin2[0] * 0.92, pin2[1] + 14, 5);
  const lk = P.look || [0, 0];
  for (const sd of [-1, 1]) {
    piece(g, blob(sd * 42, -16, 25, 21, { n: 22, seed: 12 + sd }), GT.eye, { border: 4, sd: 0.6, shade: false, inner: gg => {
      gg.fillStyle = '#1e1a14'; gg.beginPath(); gg.ellipse(sd * 42 + lk[0] * 10, -16 + lk[1] * 7, P.wide ? 10 : 5, 17, 0, 0, 6.283); gg.fill();
      gg.fillStyle = '#fff'; gg.beginPath(); gg.arc(sd * 42 - 8, -24, 4.5, 0, 6.283); gg.fill();
    } });
    if (P.blink) { piece(g, blob(sd * 42, -16, 27, 23, { n: 22, seed: 12 + sd }), GT.fur, { border: 0, shadow: false }); g.strokeStyle = '#6b3a18'; g.lineWidth = 4; g.beginPath(); g.moveTo(sd * 42 - 20, -14); g.quadraticCurveTo(sd * 42, -4, sd * 42 + 20, -14); g.stroke(); }
  }
  piece(g, smooth([[-50, 14], [0, 2], [50, 14], [44, 54], [0, 70], [-44, 54]], 5), GT.cream, { border: 4, sd: 0.7 });
  piece(g, smooth([[-13, 18], [13, 18], [0, 32]], 4), GT.nose, { border: 2.5, sd: 0.4, tex: false });
  g.strokeStyle = '#6b3a18'; g.lineWidth = 3.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 32); g.lineTo(0, 42); g.moveTo(-16, 46); g.quadraticCurveTo(-8, 52, 0, 42); g.quadraticCurveTo(8, 52, 16, 46); g.stroke();
  g.strokeStyle = 'rgba(255,252,240,0.95)'; g.lineWidth = 2.5;
  for (const sd of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(sd * 46, 38 + k * 6); g.lineTo(sd * 130, 30 + k * 18); g.stroke(); }
  g.restore();
}
// braço do gato: ombro (sx,sy) fora do quadro, alcança o alvo (tx,ty) por IK de 2 ossos; o pulso gira a pata
function gatoPata(g, sx, sy, tx0, ty0, o = {}) {
  let tx = tx0, ty = ty0;
  const L1 = o.L1 ?? 210, L2 = o.L2 ?? 190, s = o.s ?? 1;
  const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dd = Math.min(d, (L1 + L2) * 0.995);
  const base = Math.atan2(dy, dx);
  const a1 = base + (o.flip ?? 1) * Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))));
  const ex = sx + Math.cos(a1) * L1, ey = sy + Math.sin(a1) * L1;
  const a2 = Math.atan2(ty - ey, tx - ex);
  tx = ex + Math.cos(a2) * L2; ty = ey + Math.sin(a2) * L2;
  const limb = (x, y, a, L, w0, w1) => { g.save(); g.translate(x, y); g.rotate(a); piece(g, smooth([[-w0 * 0.6, -w0], [L * 0.5, -(w0 + w1) / 2], [L + 6, -w1], [L + 6, w1], [L * 0.5, (w0 + w1) / 2], [-w0 * 0.6, w0]], 5), GT.fur, { border: 5, sd: 1.1, inner: gg => { gg.fillStyle = GT.stripe; for (const k of [0.25, 0.5, 0.75]) { gg.beginPath(); gg.moveTo(L * k - 7, -w0 - 2); gg.quadraticCurveTo(L * k + 4, 0, L * k - 7, w0 + 2); gg.lineTo(L * k + 3, w0 + 2); gg.quadraticCurveTo(L * k + 14, 0, L * k + 3, -w0 - 2); gg.closePath(); gg.fill(); }
    gg.fillStyle = GT.cream; gg.globalAlpha = 0.9; gg.fillRect(-w0, w0 * 0.45, L + 10, w0); gg.globalAlpha = 1; } }); g.restore(); };
  limb(sx, sy, a1, L1, 32, 29); limb(ex, ey, a2, L2, 29, 26);
  // pata: almofada creme com dedinhos
  g.save(); g.translate(tx, ty); g.rotate(a2 + (o.wrist || 0));
  for (let k = -1.5; k <= 1.5; k++) piece(g, blob(40 - Math.abs(k) * 5, k * 17, 14, 12, { n: 14, seed: 30 + k }), GT.fur, { border: 4, sd: 0.6 });
  piece(g, blob(10, 0, 36, 34, { n: 24, seed: 21 }), GT.fur, { border: 5, sd: 1.0 });
  for (let k = -1.5; k <= 1.5; k++) piece(g, blob(42 - Math.abs(k) * 5, k * 17, 7, 6, { n: 10, seed: 50 + k }), '#e99a8c', { border: 0, sd: 0.2, tex: false });
  piece(g, blob(14, 0, 13, 15, { n: 12, seed: 60 }), '#e99a8c', { border: 0, sd: 0.2, tex: false });
  g.restore();
  pin(g, sx, sy, 6); pin(g, ex, ey, 6); pin(g, tx, ty, 6);
}

module.exports = { lagartixa, raboSolto, gatoCabeca, gatoPata, frames, ORIG, LZ, GT };
