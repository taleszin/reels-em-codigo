// NATUREZA DO QUINTAL — LAB massinha: beija-flor bate a asa ~40x/s e voa de ré. Tudo em massinha 2.5D (src/clay.js).
// Mundo = 1080x1920 no enquadramento aberto (cam z=1). Animação em POSES de 1/12 s (on twos); texto da tela a 30 fps.
const { createCanvas } = require('@napi-rs/canvas');
const C = require('./clay');
const { clamp, vnoise, hex } = C;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');
const F = i => FR[i].t0, FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };
const lerp = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const W = 1080, H = 1920, POSE = 12;

// ---------- tempos ----------
const SH = [0, F(1) - 0.18, F(2) - 0.18, F(3) - 0.2, F(4) - 0.2];
const SIGN_T = FE(4) + 0.45;
const DUR = +(SIGN_T + 2.2).toFixed(2);
const T_QUARENTA = wordT(1, /quarenta/i);
const T_IDA = wordT(2, /^ida/i), T_VOLTA = wordT(2, /^volta/i), T_GIRA = wordT(2, /gira/i);
const T_PARA = wordT(3, /^para/i), T_BEBE = wordT(3, /^bebe/i), T_SAI = wordT(3, /^sai/i);
const SFX = { pop: 0.12, hum: [[F(1) - 0.18, F(2) - 0.18], [F(3) - 0.2, F(4) + 0.6]], gole: T_BEBE + 0.1, re: T_SAI, cta: F(4) - 0.05 };

// ---------- paleta ----------
const COL = {
  body: '#3f9d6c', body2: '#2f8a64', belly: '#f0e6c8', throat: '#d23b62', beak: '#2b2629', eye: '#151318',
  wing: '#5b8076', wingU: '#a9c4b6', tail: '#2c5160', smear: '#d6e8df',
  stem: '#4f8a3c', leaf: '#62a04a', vein: '#3f7a32', flower: '#dc3a40', petal: '#ea5056', throatF: '#6e1622', calyx: '#4a8a3a',
  sun: '#ffc93c', cloud: '#fbf7ee', rope: '#f4b13a', arrow: '#ff7a3c',
};

// ---------- beija-flor (local, virado pra direita; ombro em (8,-30)) ----------
const SHOULDER = [8, -30];
function wingPrim(ang, o = {}) {
  const L = o.len ?? 64, wd = (o.wd ?? 17) * (o.twist ?? 1);
  const cx = SHOULDER[0] + Math.cos(ang) * L * 0.92, cy = SHOULDER[1] + Math.sin(ang) * L * 0.92;
  return { t: 'e', x: cx, y: cy, rx: L, ry: Math.max(3, wd), rot: ang, z: o.z ?? 52, hz: o.hz ?? 9, flat: 0.7, col: o.col || COL.wing, groove: 0.75, seed: o.seed ?? 41, k: 3, rough: 0.8, fp: 1 };
}
function bird(o = {}) {
  const P = [];
  // asa de trás (atrás do corpo pela altura)
  if (o.farWing !== false) P.push(wingPrim((o.wing ?? -2) + 0.28, { z: -38, col: '#46695f', seed: 43, twist: o.twist }));
  P.push(
    { t: 'c', x1: -50, y1: 20, x2: -128, y2: 40, r1: 12, r2: 7, z: -4, col: COL.tail, seed: 21, k: 4 },
    { t: 'c', x1: -50, y1: 24, x2: -124, y2: 62, r1: 12, r2: 7, z: -6, col: COL.tail, seed: 22, k: 4 },
    { t: 'c', x1: -50, y1: 16, x2: -122, y2: 20, r1: 11, r2: 6, z: -8, col: COL.tail, seed: 23, k: 4 },
    { t: 'e', x: 0, y: 0, rx: 72, ry: 46, rot: -0.45, z: 0, col: COL.body, seed: 11, fp: 3 },
    { t: 'e', x: 48, y: -54, rx: 38, ry: 36, rot: 0, z: 6, col: COL.body, seed: 12, fp: 2, k: 10 },
    { t: 'e', x: 12, y: 16, rx: 52, ry: 27, rot: -0.5, mode: 'on', hz: 4, col: COL.belly, seed: 13, fp: 1 },
    { t: 'e', x: 62, y: -28, rx: 25, ry: 15, rot: 0.35, mode: 'on', hz: 4, col: COL.throat, seed: 14, fp: 1 },
    { t: 'c', x1: 80, y1: -57, x2: 188, y2: -64 + (o.beakBend || 0), r1: 6.5, r2: 2.6, z: 14, col: COL.beak, seed: 15, k: 3, rough: 0.5, fp: 0 },
    { t: 'e', x: 64, y: -60, rx: 8.5, ry: o.blink ? 2 : 9, rot: 0, mode: 'on', hz: 6, col: COL.eye, seed: 16, rough: 0.15, fp: 0 },
    { t: 'e', x: 61.5, y: -63.5, rx: 2.6, ry: o.blink ? 0.8 : 2.6, mode: 'on', hz: 1.2, col: '#fffaf0', seed: 17, rough: 0, fp: 0 },
  );
  // asa da frente: por cima do corpo
  if (o.nearWing !== false) P.push(wingPrim(o.wing ?? -2, { z: 54, col: o.under ? COL.wingU : COL.wing, twist: o.twist, seed: 41, len: o.wlen }));
  return P;
}
// leque de borrão da asa (massa "esfregada", como nos smears de stop-motion)
function smear(a0, a1, n = 7) {
  const P = [];
  for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / (n - 1)); P.push({ ...wingPrim(a, { z: 0, hz: 5, col: COL.smear, seed: 60 + k, len: 66 }), rough: 0.4, groove: 0, fp: 0, k: 14 }); }
  return P;
}
// posição de mundo da ponta do bico p/ encaixar na flor
function beakTipWorld(T) { const c = Math.cos(T.r), s = Math.sin(T.r); const x = 186, y = -64; return [T.x + T.s * (x * c - y * s), T.y + T.s * (x * s + y * c)]; }
function birdAtTip(tip, s, r) { const c = Math.cos(r), sn = Math.sin(r); const x = 186, y = -64; return { x: tip[0] - s * (x * c - y * sn), y: tip[1] - s * (x * sn + y * c), s, r }; }

// ---------- planta: flor tubular vermelha (o beija-flor adora), cravada no feltro ----------
const MOUTH1 = [706, 872];
function trumpet(P, base, mouth, sd) {
  const ang = Math.atan2(mouth[1] - base[1], mouth[0] - base[0]);
  P.push({ t: 'c', x1: base[0], y1: base[1], x2: mouth[0], y2: mouth[1], r1: 9, r2: 21, z: 4, col: COL.flower, seed: sd, k: 8, fp: 1 });
  P.push({ t: 'e', x: base[0] + 2, y: base[1], rx: 15, ry: 12, rot: ang, z: 2, col: COL.calyx, seed: sd + 1 });
  const mx = mouth[0] + Math.cos(ang) * 3, my = mouth[1] + Math.sin(ang) * 3;
  for (let k = 0; k < 5; k++) { const a = ang + Math.PI / 2 + (k - 2) * 0.62; P.push({ t: 'e', x: mx + Math.cos(a) * 17, y: my + Math.sin(a) * 17, rx: 13, ry: 10, rot: a, z: 6, col: COL.petal, seed: sd + 2 + k, k: 6, fp: 0 }); }
  P.push({ t: 'e', x: mx, y: my, rx: 8, ry: 15, rot: ang, mode: 'on', hz: -9, col: COL.throatF, seed: sd + 9, fp: 0 });
}
function plant() {
  const P = [];
  const st = [[876, 1262], [866, 1140], [852, 1010], [842, 900], [846, 800], [858, 720]];
  for (let k = 0; k < st.length - 1; k++) P.push({ t: 'c', x1: st[k][0], y1: st[k][1], x2: st[k + 1][0], y2: st[k + 1][1], r1: 12 - k * 1.2, r2: 12 - (k + 1) * 1.2, z: 0, col: COL.stem, seed: 200 + k, k: 6, fp: 1 });
  const leaves = [[912, 1150, -0.55, 58], [826, 1080, 0.45 + Math.PI, 50], [900, 960, -0.75, 48], [820, 790, 0.6 + Math.PI, 40], [886, 860, -0.9, 36]];
  leaves.forEach(([x, y, r, L], k) => {
    const cx = x, cy = y;
    P.push({ t: 'e', x: cx, y: cy, rx: L, ry: L * 0.36, rot: r, z: 3, col: COL.leaf, seed: 220 + k, flat: 0.8, fp: 1, k: 8 });
    P.push({ t: 'c', x1: cx - Math.cos(r) * L * 0.85, y1: cy - Math.sin(r) * L * 0.85, x2: cx + Math.cos(r) * L * 0.8, y2: cy + Math.sin(r) * L * 0.8, r1: 2.8, r2: 1.2, mode: 'on', hz: -2.5, col: COL.vein, seed: 240 + k, fp: 0 });
  });
  P.push({ t: 'c', x1: 845, y1: 905, x2: 790, y2: 866, r1: 6, r2: 5, z: 0, col: COL.stem, seed: 250 });
  trumpet(P, [790, 866], MOUTH1, 300);
  P.push({ t: 'c', x1: 850, y1: 770, x2: 806, y2: 740, r1: 5.5, r2: 4.5, z: 0, col: COL.stem, seed: 251 });
  trumpet(P, [806, 740], [742, 742], 320);
  P.push({ t: 'c', x1: 858, y1: 1060, x2: 812, y2: 1036, r1: 6, r2: 5, z: 0, col: COL.stem, seed: 252 });
  trumpet(P, [812, 1036], [752, 1066], 340);
  return P;
}
// seta de massinha (cobrinha + ponta)
function arrow(x, y, len, ang, col = COL.arrow, sd = 700) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const tip = [x + c * len, y + s * len];
  return [
    { t: 'c', x1: x, y1: y, x2: tip[0] - c * 18, y2: tip[1] - s * 18, r1: 10, r2: 11, z: 0, col, seed: sd, k: 6 },
    { t: 'c', x1: tip[0] - c * 30 + s * 26, y1: tip[1] - s * 30 - c * 26, x2: tip[0], y2: tip[1], r1: 10, r2: 9, z: 2, col, seed: sd + 1, k: 8 },
    { t: 'c', x1: tip[0] - c * 30 - s * 26, y1: tip[1] - s * 30 + c * 26, x2: tip[0], y2: tip[1], r1: 10, r2: 9, z: 2, col, seed: sd + 2, k: 8 },
  ];
}

// ---------- cenário (cartolina + feltro), pré-renderizado por plano ----------
function tile(size, fn) { const cv = createCanvas(size, size); const g = cv.getContext('2d'); const im = g.createImageData(size, size); fn(im.data, size); g.putImageData(im, 0, 0); return cv; }
const PAPER = tile(512, (d, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; const v = 128 + (vnoise(x / 1.3, y / 9, 3) - 0.5) * 30 + (vnoise(x / 40, y / 40, 4) - 0.5) * 26 + (Math.random() - 0.5) * 14; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } });
const FELT = tile(512, (d, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; let v = 128 + (Math.random() - 0.5) * 70 + (vnoise(x / 3, y / 3, 8) - 0.5) * 60 + (vnoise(x / 24, y / 24, 9) - 0.5) * 30; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } });
const GROUND = 1236;
function withPattern(g, pat, alpha, op = 'overlay') { g.save(); g.globalCompositeOperation = op; g.globalAlpha = alpha; g.fillStyle = pat; g.fillRect(-4000, -4000, 9000, 9000); g.restore(); }
function feltStrip(g, y, col, amp, seed, cam) {
  g.save();
  g.beginPath(); g.moveTo(-600, y + 300);
  for (let x = -600; x <= 1700; x += 26) { const hh = amp * (0.6 + 0.8 * C.hash(x, seed, 5)); g.lineTo(x, y - hh); g.lineTo(x + 13, y - hh * 0.15); }
  g.lineTo(1700, y + 300); g.closePath();
  g.shadowColor = 'rgba(25,40,20,0.55)'; g.shadowBlur = 16 * cam.z; g.shadowOffsetY = 8 * cam.z; g.shadowOffsetX = 5 * cam.z;
  g.fillStyle = col; g.fill(); g.restore();
}
function bgFor(cam) {
  const cv = createCanvas(W, H), g = cv.getContext('2d');
  // cartolina (mais longe: paralaxe + desfoque maior)
  const back = createCanvas(W, H), b = back.getContext('2d');
  const zb = 1 + (cam.z - 1) * 0.55, cbx = 540 + (cam.x - 540) * 0.75, cby = 960 + (cam.y - 960) * 0.75;
  b.setTransform(zb, 0, 0, zb, W / 2 - cbx * zb, H / 2 - cby * zb);
  const gr = b.createLinearGradient(0, 0, 0, GROUND + 40);
  gr.addColorStop(0, '#8cc7e0'); gr.addColorStop(0.7, '#bfe0ea'); gr.addColorStop(0.93, '#d9ebe6'); gr.addColorStop(1, '#a9c7bf');
  b.fillStyle = gr; b.fillRect(-3000, -3000, 7000, GROUND + 3060);
  const pat = b.createPattern(PAPER, 'repeat'); withPattern(b, pat, 0.22);
  b.setTransform(1, 0, 0, 1, 0, 0);
  // sol e nuvens de massa coladas na cartolina
  const im = b.getImageData(0, 0, W, H);
  const camB = { x: cbx, y: cby, z: zb };
  const sun = C.place([{ t: 'e', x: 0, y: 0, rx: 92, ry: 92, z: 0, hz: 26, flat: 0.7, col: COL.sun, seed: 900, fp: 2, rgroove: 0 }], { x: 175, y: 520, s: 1 }, camB);
  C.drawGroup(im.data, W, H, sun, { zoom: zb, shadow: { dx: 8 * zb, dy: 12 * zb, blur: 14 * zb, op: 0.35 } });
  for (const [cx, cy, sc, sd] of [[760, 400, 1, 910], [330, 820, 0.75, 920]]) {
    const cl = C.place([[-70, 10, 48], [-10, -18, 62], [62, 6, 50], [0, 22, 46]].map(([x, y, r], k) => ({ t: 'e', x, y, rx: r, ry: r * 0.82, z: 0, hz: r * 0.35, flat: 0.8, col: COL.cloud, seed: sd + k, k: 20 })), { x: cx, y: cy, s: sc }, camB);
    C.drawGroup(im.data, W, H, cl, { zoom: zb * sc, shadow: { dx: 8 * zb, dy: 12 * zb, blur: 14 * zb, op: 0.3 } });
  }
  b.putImageData(im, 0, 0);
  g.filter = `blur(${(3 + 5 * (cam.z - 1)).toFixed(1)}px)`; g.drawImage(back, 0, 0); g.filter = 'none';
  // feltro: mesa com grama de feltro em fileiras
  const fl = createCanvas(W, H), f = fl.getContext('2d');
  f.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  const fg = f.createLinearGradient(0, GROUND - 20, 0, GROUND + 700);
  fg.addColorStop(0, '#4f8a3e'); fg.addColorStop(1, '#6aa34e');
  f.fillStyle = fg; f.fillRect(-3000, GROUND - 6, 7000, 3000);
  feltStrip(f, GROUND + 8, '#4c8a3c', 34, 1, cam);
  // sombra de contato da planta
  f.save(); f.filter = `blur(${7 * cam.z}px)`; f.fillStyle = 'rgba(20,35,15,0.75)'; f.beginPath(); f.ellipse(884, GROUND + 26, 52, 12, 0, 0, 6.283); f.fill(); f.restore();
  feltStrip(f, GROUND + 95, '#5c9c45', 46, 2, cam);
  feltStrip(f, GROUND + 230, '#6aaa4e', 58, 3, cam);
  feltStrip(f, GROUND + 420, '#78b558', 70, 4, cam);
  f.setTransform(1, 0, 0, 1, 0, 0);
  { // margaridinhas e pedrinhas de massa espetadas no feltro (estáticas, fora de foco leve)
    const im2 = f.getImageData(0, 0, W, H);
    const daisy = (x, y, sc, sd) => { const P = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; P.push({ t: 'e', x: Math.cos(a) * 15, y: Math.sin(a) * 9, rx: 12, ry: 6, rot: a, z: 0, hz: 5, col: '#fbf6ea', seed: sd + k, k: 4, fp: 0 }); } P.push({ t: 'e', x: 0, y: -1, rx: 8, ry: 6, z: 5, hz: 6, col: '#f6b81c', seed: sd + 9, fp: 0 }); return C.place(P, { x, y, s: sc }, cam); };
    for (const [x, y, sc, sd] of [[180, GROUND + 140, 1.3, 1100], [420, GROUND + 70, 1.0, 1120], [990, GROUND + 180, 1.4, 1140], [640, GROUND + 330, 1.6, 1160], [80, GROUND + 420, 1.8, 1180]])
      C.drawGroup(im2.data, W, H, daisy(x, y, sc, sd), { zoom: cam.z * sc, shadow: { dx: 4 * cam.z * sc, dy: 6 * cam.z * sc, blur: 6 * cam.z * sc, op: 0.5 } });
    for (const [x, y, r, sd, col] of [[300, GROUND + 250, 22, 1200, '#b9a48c'], [340, GROUND + 262, 14, 1201, '#cdbba3'], [860, GROUND + 330, 26, 1202, '#a8957f']])
      C.drawGroup(im2.data, W, H, C.place([{ t: 'e', x: 0, y: 0, rx: r * 1.3, ry: r * 0.8, z: 0, hz: r * 0.8, col, seed: sd }], { x, y, s: 1 }, cam), { zoom: cam.z, shadow: { dx: 4 * cam.z, dy: 7 * cam.z, blur: 8 * cam.z, op: 0.6 } });
    f.putImageData(im2, 0, 0);
  }
  const fp = f.createPattern(FELT, 'repeat');
  f.save(); f.globalCompositeOperation = 'source-atop'; f.globalAlpha = 0.28; f.setTransform(cam.z * 0.6, 0, 0, cam.z * 0.6, 0, 0); f.fillStyle = fp; f.fillRect(0, 0, W / (cam.z * 0.6), H / (cam.z * 0.6)); f.restore();
  g.filter = `blur(${(0.6 + 2.2 * (cam.z - 1)).toFixed(1)}px)`; g.drawImage(fl, 0, 0); g.filter = 'none';
  return cv;
}

// ---------- planos ----------
const CAM_WIDE = { x: 610, y: 985, z: 1.25 };
const S = [];
const flap = (pi, up = -1.75, dn = -2.8) => (pi % 2 ? up : dn);
// 1 — gancho: bebendo na flor, sai de ré
S.push({
  cam: CAM_WIDE, still: 1.2,
  groups(lt, pi) {
    const s = 0.95, u = seg(lt, 0.3, 1.5);
    const tip0 = [MOUTH1[0] + 6, MOUTH1[1] + 2];
    const T = birdAtTip([tip0[0] - u * 190, tip0[1] - u * 30 + Math.sin(lt * 9) * 3], s, lerp(-0.08, -0.32, u));
    const out = [plantG()];
    out.push(smearG(T, pi));
    out.push(birdG(T, { wing: flap(pi) }));
    if (lt > 0.5) out.push({ prims: C.place(arrow(0, 0, 150, Math.PI), { x: T.x + 30, y: T.y + 150, s: 0.8 }, CAM_WIDE), o: { zoom: 1.25, shadow: { dx: 10, dy: 14, blur: 12, op: 0.4 } } });
    return out;
  },
  title(lt) { return [{ txt: 'BEIJA-FLOR', size: 132, y: 375, col: '#fff3d6', k: pop(lt, 0.0) }, { txt: 'VOA DE RÉ', size: 156, y: 530, col: '#ffd53a', k: pop(lt, 0.17), rot: -0.03 }]; },
});
// 2 — close: asa batendo ~40x/s (contador)
const CAM2 = { x: 470, y: 960, z: 2.0 };
S.push({
  cam: CAM2, still: 2.3,
  groups(lt, pi) {
    const T = { x: 420 + Math.sin(lt * 5) * 4, y: 1010 + Math.sin(lt * 7.3) * 5, s: 0.88, r: -0.12 };
    return [smearG(T, pi, CAM2), birdG(T, { wing: flap(pi), blink: pi % 23 === 5 }, CAM2)];
  },
  title(lt, t) {
    const n = Math.round(40 * clamp((t - (SH[1] + 0.25)) / (T_QUARENTA - SH[1] - 0.25)));
    return [{ txt: n + '×', size: 290, y: 470, col: '#ffd53a', k: pop(lt, 0) }, { txt: 'POR SEGUNDO', size: 104, y: 680, col: '#fff3d6', k: pop(t, T_QUARENTA + 0.1) }];
  },
});
// 3 — o ombro gira; a ponta da asa desenha um 8 (ida e volta)
const CAM3 = { x: 440, y: 975, z: 2.2 };
function tip8(th) { // lemniscata na frente do ombro, mundo-local da ave
  const a = 92, d = 1 + Math.sin(th) ** 2; const ex = Math.cos(th) * a / d, ey = Math.sin(th) * Math.cos(th) * a / d * 1.1;
  const c = [-6, -138]; return [c[0] + ex, c[1] + ey];
}
S.push({
  cam: CAM3, still: 2.4,
  groups(lt, pi, t) {
    const T = { x: 420, y: 1010 + Math.sin(lt * 3) * 3, s: 0.88, r: -0.12 };
    const ph = clamp((t - (T_IDA - 0.35)) / (T_VOLTA + 0.5 - (T_IDA - 0.35)));  // 0..1 = uma volta inteira no 8
    let ang, twist = 1, under = false, wlen = 64;
    if (t < T_IDA - 0.35) { // "o ombro gira": a asa torce no lugar
      const g = (t - SH[2]) * 2.2; ang = -1.95 + 0.15 * Math.sin(g); twist = Math.abs(Math.cos(g * 1.6)) * 0.85 + 0.15; under = Math.cos(g * 1.6) < 0;
    } else {
      const th = -Math.PI / 2 + ph * Math.PI * 2; const p = tip8(th);
      ang = Math.atan2(p[1] - SHOULDER[1], p[0] - SHOULDER[0]); wlen = clamp(Math.hypot(p[0] - SHOULDER[0], p[1] - SHOULDER[1]) / 1.9, 48, 92);
      under = ph > 0.5; twist = 0.35 + 0.65 * Math.abs(Math.cos(ph * Math.PI * 2));
    }
    const out = [];
    if (t >= T_IDA - 0.5) { // corda de massinha seguindo a ponta da asa
      const n = Math.max(2, Math.round(60 * ph)); const pts = [];
      for (let k = 0; k <= n; k++) pts.push(tip8(-Math.PI / 2 + (k / 60) * Math.PI * 2));
      const rope = [];
      for (let k = 0; k < pts.length - 1; k++) { const L = (a) => { const c = Math.cos(T.r), s = Math.sin(T.r); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; }; const a = L(pts[k]), b = L(pts[k + 1]); rope.push({ t: 'c', x1: a[0], y1: a[1], x2: b[0], y2: b[1], r1: 5.5, r2: 5.5, z: 0, col: k / 60 < 0.5 ? COL.rope : '#ff8a5a', seed: 800 + (k % 9), k: 6, fp: 0 }); }
      if (rope.length) out.push({ prims: C.place(rope, { x: T.x, y: T.y, s: T.s, r: 0 }, CAM3), o: { zoom: CAM3.z, shadow: { dx: 16, dy: 22, blur: 16, op: 0.3 } } });
    }
    out.push(birdG(T, { wing: ang, twist, under, wlen, farWing: false }, CAM3));
    return out;
  },
  labels(t) {
    const L = [];
    const sc = ([lx, ly]) => { const T = { x: 420, y: 1010, s: 0.88, r: -0.12 }; const c = Math.cos(T.r), s = Math.sin(T.r); const wx = T.x + T.s * (lx * c - ly * s), wy = T.y + T.s * (lx * s + ly * c); return [(wx - CAM3.x) * CAM3.z + 540, (wy - CAM3.y) * CAM3.z + 960]; };
    const [ix, iy] = sc([-6 + 62, -138 - 70]), [vx, vy] = sc([-6 - 62, -138 - 70]);
    if (t > T_IDA - 0.15) L.push({ txt: 'IDA', x: ix + 30, y: iy - 40, col: COL.rope, a: clamp((t - T_IDA + 0.15) / 0.2) });
    if (t > T_VOLTA - 0.1) L.push({ txt: 'VOLTA', x: vx - 20, y: vy - 40, col: '#ff8a5a', a: clamp((t - T_VOLTA + 0.1) / 0.2) });
    return L;
  },
});
// 4 — chega, para, bebe, sai de costas
S.push({
  cam: CAM_WIDE, still: 2.6,
  groups(lt, pi, t) {
    const s = 0.95, tip0 = [MOUTH1[0] + 6, MOUTH1[1] + 2];
    const hov = [tip0[0] - 90, tip0[1] - 10];
    let tip, r, w = flap(pi);
    if (t < T_PARA + 0.1) { const u = seg(t, SH[3], T_PARA + 0.1); tip = [lerp(60, hov[0], u), lerp(hov[1] - 160, hov[1], u)]; r = lerp(0.12, -0.06, u); }
    else if (t < T_BEBE) { tip = [hov[0], hov[1] + Math.sin(t * 9) * 3]; r = -0.06; }
    else if (t < T_SAI) { const u = seg(t, T_BEBE, T_BEBE + 0.3); tip = [lerp(hov[0], tip0[0], u), lerp(hov[1], tip0[1], u)]; r = -0.08; }
    else { const u = seg(t, T_SAI, T_SAI + 1.1); tip = [tip0[0] - u * 200, tip0[1] - u * 40 + Math.sin(t * 9) * 3]; r = lerp(-0.08, -0.34, u); }
    const T = birdAtTip(tip, s, r);
    const out = [plantG(), smearG(T, pi), birdG(T, { wing: w })];
    if (t > T_SAI + 0.2) out.push({ prims: C.place(arrow(0, 0, 150, Math.PI, COL.arrow, 710), { x: T.x + 30, y: T.y + 150, s: 0.8 }, CAM_WIDE), o: { zoom: 1.25, shadow: { dx: 10, dy: 14, blur: 12, op: 0.4 } } });
    return out;
  },
});
// 5 — CTA: pairando, olhando pra gente
const CAM5 = { x: 600, y: 940, z: 1.5 };
S.push({
  cam: CAM5, still: 1.4,
  groups(lt, pi, t) {
    const T = birdAtTip([MOUTH1[0] - 110 + Math.sin(lt * 1.6) * 30, MOUTH1[1] - 10 + Math.sin(lt * 5) * 6], 0.8, -0.1 + Math.sin(lt * 1.6) * 0.08);
    return [plantG(CAM5), smearG(T, pi, CAM5), birdG(T, { wing: flap(pi), blink: pi % 17 === 3 }, CAM5)];
  },
  title(lt) { return [{ txt: 'JÁ VIU UM', size: 132, y: 375, col: '#fff3d6', k: pop(lt, 0) }, { txt: 'DE RÉ?', size: 180, y: 540, col: '#ffd53a', k: pop(lt, 0.17), rot: -0.03 }]; },
});
S.forEach((s, i) => { s.start = SH[i]; s.dur = (SH[i + 1] ?? DUR) - SH[i]; });

function pop(t, t0) { // stop-motion: 3 poses 0 -> 1.12 -> 1
  if (t < t0) return 0; const k = (t - t0) * POSE; return k < 1 ? 0.55 : k < 2 ? 1.1 : 1;
}
function plantG(cam = CAM_WIDE) { return { prims: C.place(plant(), { x: 0, y: 0, s: 1 }, cam), o: { zoom: cam.z, k: 8, shadow: { dx: 20 * cam.z, dy: 26 * cam.z, blur: 16 * cam.z, op: 0.32 } } }; }
function birdG(T, o, cam = CAM_WIDE) { return { prims: C.place(bird(o), T, cam), o: { zoom: cam.z * T.s, k: 7, shadow: { dx: 34 * cam.z, dy: 46 * cam.z, blur: 22 * cam.z, op: 0.3 } } }; }
function smearG(T, pi, cam = CAM_WIDE) { const j = (pi % 3) * 0.06; return { prims: C.place(smear(-1.55 - j, -2.95 + j), T, cam), o: { zoom: cam.z * T.s, alpha: 0.4, warp: 2.5, relief: 0.5 } }; }

module.exports = { S, DUR, SH, SIGN_T, FR, WORDS, F, FE, SFX, COL, bgFor, W, H, POSE };
