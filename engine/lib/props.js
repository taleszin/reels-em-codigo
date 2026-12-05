// Adereços em linha: magnetron, Radarange, mesa, pipoca, ovo, patente, carimbo, etiqueta, micro-ondas.
const { C, stroke, shape, ell, rrect, quad, through, line, dot, fillPoly, handText, hash } = require('./ink');
const { EASE, clamp } = require('./anim');

const LW = 7;

function table(ctx, x0, x1, top, floor) {
  shape(ctx, rrect(x0, top, x1 - x0, 26, 6), '#d9b98c', { w: LW });
  stroke(ctx, [[x0 + 30, top + 26], [x0 + 26, floor]], { w: LW });
  stroke(ctx, [[x1 - 30, top + 26], [x1 - 26, floor]], { w: LW });
  stroke(ctx, [[x0 + 30, top + 26 + (floor - top) * 0.55], [x1 - 30, top + 26 + (floor - top) * 0.55]], { w: LW * 0.6 });
}

// magnetron de bancada: caixa + cilindro aletado + corneta (aponta pra direita) + antena de radar
function magnetron(ctx, x, y, t, o = {}) { // (x,y) = base esquerda sobre a mesa
  const w = 260, h = 170;
  shape(ctx, rrect(x, y - h, w, h, 14), C.tealL, { w: LW });
  for (let i = 0; i < 6; i++) stroke(ctx, [[x + 22 + i * 12, y - h + 26], [x + 22 + i * 12, y - h + 92]], { w: LW * 0.5 });
  // mostrador
  shape(ctx, ell(x + 190, y - h + 52, 30, 30, 30), C.white, { w: LW * 0.8 });
  const na = -2.3 + 1.2 * (0.5 + 0.5 * Math.sin(t * 7)) * (o.power ?? 1);
  stroke(ctx, [[x + 190, y - h + 52], [x + 190 + Math.cos(na) * 22, y - h + 52 + Math.sin(na) * 22]], { w: LW * 0.6, color: C.red });
  // luzinha
  const on = (Math.floor(t * 4) % 2) === 0;
  shape(ctx, ell(x + 140, y - h + 40, 11, 11, 16), on ? C.red : '#a33', { w: LW * 0.5 });
  // placa
  shape(ctx, rrect(x + 26, y - 56, 160, 38, 6), C.white, { w: LW * 0.6 });
  handText(ctx, 'MAGNETRON', x + 106, y - 37, { size: 26 });
  // corneta
  shape(ctx, [[x + w - 4, y - h + 70], [x + w + 70, y - h + 40], [x + w + 70, y - h + 140], [x + w - 4, y - h + 110]], C.white, { w: LW });
  // antena de radar girando no topo
  const sx = Math.cos(t * 3.2);
  stroke(ctx, [[x + 70, y - h], [x + 70, y - h - 40]], { w: LW });
  ctx.save(); ctx.translate(x + 70, y - h - 48); ctx.scale(0.25 + 0.75 * Math.abs(sx), 1);
  shape(ctx, ell(0, 0, 46, 20, 30, 0, Math.PI, Math.PI * 2).concat([[46, 0]]), sx > 0 ? C.white : '#cfd8dc', { w: LW * 0.7 });
  ctx.restore();
  return { horn: [x + w + 70, y - h + 90] };
}

// ondas: arcos que saem de (x,y) pra direção ang
function waves(ctx, x, y, t, o = {}) {
  const n = o.n ?? 4, maxR = o.maxR ?? 380, speed = o.speed ?? 1.3, ang = o.ang ?? 0, spread = o.spread ?? 0.55;
  for (let i = 0; i < n; i++) {
    const ph = ((t * speed + i / n) % 1);
    const r = 20 + ph * maxR;
    const a = (1 - ph) * (o.alpha ?? 1) * clamp(ph * 6);
    if (a <= 0.02) continue;
    const pts = [];
    for (let k = 0; k <= 16; k++) { const aa = ang - spread + 2 * spread * k / 16; const zz = r + 6 * Math.sin(k * 2.2 + t * 20); pts.push([x + Math.cos(aa) * zz, y + Math.sin(aa) * zz]); }
    stroke(ctx, pts, { w: (o.w ?? 9) * (1 - ph * 0.5), color: o.color ?? C.teal, alpha: a });
  }
}

// barra de chocolate solta (na mão), melt 0..1
function chocBar(ctx, x, y, ang, melt = 0, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  // embalagem
  shape(ctx, rrect(-22, 10, 44, 56, 4), C.red, { w: LW * 0.7 });
  handText(ctx, 'CHOCO', 0, 40, { size: 15, color: C.white, rot: -Math.PI / 2 });
  // parte derretida caída
  const m = melt;
  const pts = [[-22, 12], [-22 - m * 10, -40 + m * 30]].concat(
    quad([-22 - m * 12, -44 + m * 34], [-4, -70 + m * 10 + m * 60], [24 + m * 14, -30 + m * 50], 12)).concat([[22, 12]]);
  shape(ctx, pts, m > 0.2 ? C.chocL : C.choc, { w: LW * 0.7 });
  if (m < 0.3) { stroke(ctx, [[-20, -22], [20, -22]], { w: 2.5, alpha: 0.6 }); stroke(ctx, [[0, -50], [0, 10]], { w: 2.5, alpha: 0.6 }); }
  ctx.restore();
}

function drips(ctx, x, y, t, n = 2, len = 60, seed = 0) {
  for (let i = 0; i < n; i++) {
    const ph = ((t * 0.9 + hash(seed + i)) % 1);
    const yy = y + ph * len; const a = 1 - ph;
    shape(ctx, ell(x + i * 10 - 5, yy, 5, 7, 14), C.chocL, { w: 2.5, fillAlpha: a });
  }
}

function bulb(ctx, x, y, s, t) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // raios
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.36; const r0 = 78, r1 = 112 + 10 * Math.sin(t * 18 + i);
    stroke(ctx, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]], { w: 8, color: C.ink });
  }
  shape(ctx, ell(0, -6, 52, 54, 40, 0, Math.PI * 0.78, Math.PI * 2.22).concat([[18, 56], [-18, 56]]), C.bulb, { w: 8 });
  shape(ctx, rrect(-20, 54, 40, 32, 6), '#b9c4ca', { w: 7 });
  stroke(ctx, [[-20, 66], [20, 66]], { w: 4 }); stroke(ctx, [[-20, 76], [20, 76]], { w: 4 });
  stroke(ctx, quad([-12, 30], [0, -10], [12, 30], 10), { w: 4 });
  fillPoly(ctx, ell(-20, -24, 9, 14, 12, 0.5), '#ffffff', 0.8);
  ctx.restore();
}

function qmark(ctx, x, y, s) {
  if (s <= 0.01) return;
  handText(ctx, '?', x, y, { size: 150 * s, color: C.red, outline: 10, outlineColor: C.ink });
}

function bowl(ctx, x, y, w = 150) {
  shape(ctx, [[x - w / 2, y - 60]].concat(quad([x - w / 2, y - 60], [x, y + 50], [x + w / 2, y - 60], 16)), C.red, { w: LW });
  stroke(ctx, ell(x, y - 60, w / 2, 12, 30), { w: LW * 0.7, closed: true });
}

function popcornPiece(ctx, x, y, r, rot, seed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const pts = []; const N = 36;
  for (let i = 0; i < N; i++) { const a = i / N * 6.283; const rr = r * (0.78 + 0.28 * Math.abs(Math.sin(a * 2.5 + seed))); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  shape(ctx, pts, '#fff6dc', { w: 4.5, jit: 0.6 });
  fillPoly(ctx, ell(r * 0.2, r * 0.25, r * 0.3, r * 0.22, 12), '#ffcf4a');
  ctx.restore();
}
function kernel(ctx, x, y, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); shape(ctx, ell(0, 0, 9, 12, 14), '#ffc93a', { w: 3.5, jit: 0.3 }); ctx.restore(); }

// partícula balística determinística que para no chão
function ballistic(i, tl, ox, oy, floorY, o = {}) {
  const vx = (hash(i * 3.7 + 1) - 0.5) * (o.vx ?? 1000), vy = -(o.vy0 ?? 700) - hash(i * 5.1 + 2) * (o.vy ?? 700), g = o.g ?? 2600;
  const fy = floorY - oy; // >0
  const tland = (-vy + Math.sqrt(vy * vy + 2 * g * fy)) / g;
  const tt = Math.min(tl, tland);
  return { x: ox + vx * tt, y: oy + vy * tt + 0.5 * g * tt * tt, rot: (hash(i * 9.3) - 0.5) * 14 * tt, landed: tl >= tland };
}

function egg(ctx, x, y, s, crack, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, ell(0, -40, 32, 42, 36), '#fffaf0', { w: LW * 0.8 });
  if (crack > 0) {
    const pts = [[-30, -40], [-18, -50], [-8, -36], [4, -52], [14, -38], [28, -46]];
    const n = Math.max(2, Math.round(pts.length * crack));
    stroke(ctx, pts.slice(0, n), { w: 3.5 });
  }
  ctx.restore();
}
function eggCup(ctx, x, y) {
  shape(ctx, [[x - 34, y - 46], [x + 34, y - 46], [x + 20, y - 14], [x + 30, y], [x - 30, y], [x - 20, y - 14]], C.red, { w: LW * 0.8 });
}

function splat(ctx, x, y, s, rot = 0) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const pts = []; const N = 20;
  for (let i = 0; i < N; i++) { const a = i / N * 6.283; const r = i % 2 ? 70 : 150 + 30 * hash(i); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  shape(ctx, pts, '#fffaf0', { w: 8 });
  shape(ctx, ell(8, 6, 46, 40, 30), '#ffc21a', { w: 7 });
  ctx.restore();
}
function burst(ctx, x, y, s, color = C.red, n = 14, r0 = 120, r1 = 220) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283; const r = i % 2 ? r0 : r1 * (0.85 + 0.3 * hash(i * 1.7)); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  shape(ctx, pts, color, { w: 8 });
  ctx.restore();
}

function speedLines(ctx, cx, cy, t, n = 18, r0 = 420, r1 = 900, alpha = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + hash(i) * 0.3; const k = (t * 3 + hash(i * 3)) % 1;
    const a0 = r0 + k * 120, a1 = a0 + 120 + hash(i * 7) * 180;
    stroke(ctx, [[cx + Math.cos(a) * a0, cy + Math.sin(a) * a0], [cx + Math.cos(a) * a1, cy + Math.sin(a) * a1]], { w: 6, alpha });
  }
}

function patentDoc(ctx, x, y, w, h, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  fillPoly(ctx, rrect(-w / 2 + 14, -h / 2 + 16, w, h, 8), 'rgba(60,40,20,0.16)');
  shape(ctx, rrect(-w / 2, -h / 2, w, h, 8), '#fffaf0', { w: LW });
  handText(ctx, 'PATENTE', 0, -h / 2 + 80, { size: 84 });
  stroke(ctx, [[-w / 2 + 60, -h / 2 + 128], [w / 2 - 60, -h / 2 + 128]], { w: 5 });
  handText(ctx, '"Método de tratar alimentos"', 0, -h / 2 + 170, { size: 30, weight: 'normal' });
  // desenho técnico
  const dx = -w / 2 + 70, dy = -h / 2 + 220;
  stroke(ctx, rrect(dx, dy, 220, 160, 8), { w: 4, closed: true });
  stroke(ctx, rrect(dx + 20, dy + 30, 120, 100, 6), { w: 3.5, closed: true });
  for (let i = 0; i < 3; i++) stroke(ctx, quad([dx + 40 + i * 30, dy + 50], [dx + 60 + i * 30, dy + 80], [dx + 40 + i * 30, dy + 110], 8), { w: 3, color: C.teal });
  dot(ctx, dx + 180, dy + 60, 9, C.red);
  // linhas de texto rabiscadas
  for (let i = 0; i < 9; i++) {
    const yy = dy + 20 + i * 30; const xs = i < 5 ? dx + 250 : dx; const xe = w / 2 - 60 - (i % 3) * 30;
    if (yy > h / 2 - 50) break;
    stroke(ctx, Array.from({ length: 12 }, (_, k) => [xs + (xe - xs) * k / 11, yy + Math.sin(k * 2.3 + i) * 3]), { w: 3, alpha: 0.55 });
  }
  for (let i = 0; i < 4; i++) { const yy = dy + 300 + i * 30; if (yy > h / 2 - 40) break; stroke(ctx, Array.from({ length: 14 }, (_, k) => [dx + (w - 140) * k / 13, yy + Math.sin(k * 2.1 + i) * 3]), { w: 3, alpha: 0.55 }); }
  ctx.restore();
}

function stampMark(ctx, x, y, s, rot) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  stroke(ctx, rrect(-170, -78, 340, 156, 18), { w: 12, color: C.red, closed: true });
  handText(ctx, 'PEDIDO · 1945', 0, -18, { size: 56, color: C.red });
  handText(ctx, 'RAYTHEON', 0, 38, { size: 40, color: C.red });
  // falhas de tinta
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) dot(ctx, (hash(i * 1.3) - 0.5) * 340, (hash(i * 2.9) - 0.5) * 156, 1.5 + hash(i * 4.1) * 4, 'rgba(0,0,0,0.6)');
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
function stamp(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  shape(ctx, rrect(-150, -40, 300, 50, 10), '#7b4a2a', { w: LW });
  fillPoly(ctx, rrect(-140, 8, 280, 14, 4), C.red);
  shape(ctx, rrect(-40, -150, 80, 112, 20), '#c98f5a', { w: LW });
  shape(ctx, ell(0, -175, 62, 46, 30), '#c98f5a', { w: LW });
  ctx.restore();
}

// Radarange 1947: armário alto. (x,y)= canto inferior esquerdo
function radarange(ctx, x, y, w, h, t, o = {}) {
  shape(ctx, rrect(x, y - h, w, h, 16), '#cfe3e8', { w: LW * 1.1 });
  // painel de cima
  stroke(ctx, [[x + 10, y - h + 120], [x + w - 10, y - h + 120]], { w: LW * 0.7 });
  shape(ctx, rrect(x + 30, y - h + 26, w - 60, 56, 8), C.white, { w: LW * 0.7 });
  handText(ctx, 'RADARANGE', x + w / 2, y - h + 55, { size: 40 });
  // porta com janela
  const dy0 = y - h + 150;
  shape(ctx, rrect(x + 28, dy0, w - 56, 200, 12), '#bcd7de', { w: LW * 0.9 });
  const glow = o.glow ?? 0.6 + 0.2 * Math.sin(t * 9);
  shape(ctx, rrect(x + 58, dy0 + 30, w - 116, 130, 8), `rgba(255,180,60,${glow})`, { w: LW * 0.7 });
  stroke(ctx, [[x + w - 46, dy0 + 70], [x + w - 46, dy0 + 130]], { w: LW * 1.1, taper: false });
  // botões
  for (let i = 0; i < 3; i++) shape(ctx, ell(x + 70 + i * ((w - 140) / 2), dy0 + 245, 20, 20, 20), i === 1 ? C.red : C.white, { w: LW * 0.7 });
  // grade de ventilação
  for (let i = 0; i < 5; i++) stroke(ctx, [[x + 50, y - 150 + i * 22], [x + w - 50, y - 150 + i * 22]], { w: LW * 0.5 });
  // pés
  stroke(ctx, [[x + 30, y], [x + 30, y + 6]], { w: LW * 2, taper: false });
  stroke(ctx, [[x + w - 30, y], [x + w - 30, y + 6]], { w: LW * 2, taper: false });
}

function priceTag(ctx, ax, ay, ang, s = 1) {
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  stroke(ctx, [[0, 0], [0, 110]], { w: 4 });
  ctx.translate(0, 110); ctx.scale(s, s);
  shape(ctx, [[-70, 20], [0, -10], [70, 20], [70, 150], [-70, 150]], C.white, { w: LW });
  dot(ctx, 0, 14, 7, C.paperDark);
  handText(ctx, '$$$$', 0, 88, { size: 60, color: C.red });
  ctx.restore();
}
function bill(ctx, x, y, rot, flap) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(flap)));
  shape(ctx, rrect(-46, -24, 92, 48, 5), C.green, { w: 4.5 });
  handText(ctx, '$', 0, 2, { size: 34, color: '#2f6b2c' });
  ctx.restore();
}
function wallet(ctx, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  shape(ctx, rrect(-34, -24, 68, 48, 8), '#8a5a33', { w: 5 });
  stroke(ctx, [[-34, -4], [34, -4]], { w: 3 });
  ctx.restore();
}

function kgWeight(ctx, x, y, s) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stroke(ctx, ell(0, -110, 34, 28, 24, 0, Math.PI, Math.PI * 2), { w: 10 });
  shape(ctx, [[-90, -90], [90, -90], [120, 40], [-120, 40]], C.ink, { w: 8 });
  handText(ctx, '340 kg', 0, -20, { size: 58, color: C.yellow });
  ctx.restore();
}

function microwave(ctx, x, y, w, h, t, o = {}) { // (x,y)= canto inferior esquerdo
  shape(ctx, rrect(x, y - h, w, h, 14), C.white, { w: LW });
  const wx = x + 22, wy = y - h + 22, ww = w * 0.64, wh = h - 44;
  const lit = o.lit ?? 1;
  shape(ctx, rrect(wx, wy, ww, wh, 8), lit > 0.5 ? '#ffd98a' : '#4b5560', { w: LW * 0.8 });
  // prato girando + saquinho
  const ang = t * 2.4;
  ctx.save(); ctx.beginPath(); ctx.rect(wx + 4, wy + 4, ww - 8, wh - 8); ctx.clip();
  stroke(ctx, ell(wx + ww / 2, wy + wh - 18, ww * 0.38, 10, 24), { w: 4, closed: true, alpha: 0.6 });
  const inf = o.inflate ?? 0;
  ctx.save(); ctx.translate(wx + ww / 2, wy + wh - 30); ctx.scale(0.55 + 0.45 * Math.abs(Math.cos(ang)), 1);
  shape(ctx, rrect(-40 - inf * 8, -36 - inf * 22, 80 + inf * 16, 40 + inf * 22, 14 + inf * 10), C.red, { w: 4.5 });
  ctx.restore();
  ctx.restore();
  // painel
  const px = x + w * 0.64 + 34;
  shape(ctx, rrect(px, wy + 4, w - (px - x) - 18, 34, 5), '#28323a', { w: 4 });
  handText(ctx, o.display ?? '0:00', px + (w - (px - x) - 18) / 2, wy + 22, { size: 26, color: '#7dffb0', font: '"Courier New"' });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) dot(ctx, px + 16 + c * 30, wy + 62 + r * 22, 6, '#9aa7ae');
}

function counter(ctx, x0, x1, top, floor) {
  shape(ctx, [[x0, top + 30], [x1, top + 30], [x1, floor], [x0, floor]], '#f0c9a3', { w: LW });
  shape(ctx, rrect(x0 - 10, top, x1 - x0 + 20, 32, 6), '#e8e2d6', { w: LW });
  for (let x = x0 + 40; x < x1 - 100; x += 250) {
    stroke(ctx, rrect(x, top + 60, 210, floor - top - 90, 10), { w: LW * 0.6, closed: true });
    stroke(ctx, [[x + 180, top + 90], [x + 180, top + 140]], { w: LW, taper: false });
  }
}
function tiles(ctx, x0, x1, y0, y1, step = 90) {
  for (let y = y0; y < y1; y += step) stroke(ctx, [[x0, y], [x1, y]], { w: 3, alpha: 0.25, jit: 1 });
  for (let x = x0; x < x1; x += step) stroke(ctx, [[x, y0], [x, y1]], { w: 3, alpha: 0.25, jit: 1 });
}

module.exports = { table, magnetron, waves, chocBar, drips, bulb, qmark, bowl, popcornPiece, kernel, ballistic, egg, eggCup, splat, burst, speedLines, patentDoc, stampMark, stamp, radarange, priceTag, bill, wallet, kgWeight, microwave, counter, tiles };
