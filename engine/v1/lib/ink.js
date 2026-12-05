// Traço "à mão": espessura variável, tremor de baixa frequência e boil (o tremor
// muda de padrão N vezes por segundo, como animação desenhada quadro a quadro).
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('cap'), 'CapFont');

const C = {
  paper: '#f4ede0', paperDark: '#e6d9c2', ink: '#1f1c24', white: '#fffdf7',
  red: '#ff5a3c', redL: '#ffd3c4', teal: '#18a3bf', tealL: '#c4e8ef',
  choc: '#6b3a20', chocL: '#8f5433', yellow: '#ffe21a', bulb: '#ffd84a',
  green: '#8fd18a', pink: '#ff8a96',
};

const INK = { boil: 0, seed: 0, boilFps: 8, jitMul: 1 };

function hash(n) { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function vnoise(x, seed) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (hash(i + seed * 101.7) * (1 - u) + hash(i + 1 + seed * 101.7) * u) * 2 - 1;
}
function setFrame(t) { INK.boil = Math.floor(t * INK.boilFps + 1e-6); INK.seed = 0; }
function nextSeed() { INK.seed += 1; return INK.seed * 7.13 + INK.boil * 31.7; }

function resample(pts, ds) {
  const out = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1e-6) continue;
    let d = ds - carry;
    while (d <= L) { const u = d / L; out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]); d += ds; }
    carry = L - (d - ds);
  }
  const last = pts[pts.length - 1], pl = out[out.length - 1];
  if (Math.hypot(last[0] - pl[0], last[1] - pl[1]) > ds * 0.25) out.push(last);
  return out;
}

function smooth01(e0, e1, x) { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); }

// stroke: polígono preenchido (largura variável) ao longo da polyline
function stroke(ctx, pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const w = o.w ?? 7, jit = (o.jit ?? 1.5) * INK.jitMul, closed = !!o.closed;
  const seed = o.seed ?? nextSeed();
  const wvar = o.wvar ?? 0.28;
  const src = closed ? [...pts, pts[0]] : pts;
  let tot = 0; for (let i = 1; i < src.length; i++) tot += Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]);
  const ds = Math.max(o.ds ?? 4, tot / 260);
  const P = resample(src, ds);
  const n = P.length; if (n < 2) return;
  const Lp = [], Rp = [];
  const ph1 = hash(seed) * 6.28, ph2 = hash(seed + 1) * 6.28, ph3 = hash(seed + 2) * 6.28;
  const per = Math.max(1, Math.round(tot / 90));
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    const s = i / (n - 1);
    let off, ww;
    if (closed) {
      off = jit * (0.65 * Math.sin(6.2832 * per * s + ph1) + 0.35 * Math.sin(6.2832 * (per + 1) * s + ph2));
      ww = w * (1 + wvar * Math.sin(6.2832 * 2 * s + ph3));
    } else {
      off = jit * vnoise(i * ds / 38, seed);
      ww = w * (1 + wvar * vnoise(i * ds / 60, seed + 3));
      if (o.taper !== false) { const e = Math.min(s, 1 - s) * tot; ww *= 0.5 + 0.5 * smooth01(0, Math.min(26, tot * 0.3), e); }
    }
    const px = P[i][0] + nx * off, py = P[i][1] + ny * off;
    Lp.push([px + nx * ww / 2, py + ny * ww / 2]); Rp.push([px - nx * ww / 2, py - ny * ww / 2]);
    if (i === 0) Lp.start = [px, py, ww / 2];
    if (i === n - 1) Lp.end = [px, py, ww / 2];
  }
  ctx.fillStyle = o.color ?? C.ink;
  const ga = ctx.globalAlpha; if (o.alpha != null) ctx.globalAlpha = ga * o.alpha;
  ctx.beginPath();
  if (closed) {
    ctx.moveTo(Lp[0][0], Lp[0][1]); for (const p of Lp) ctx.lineTo(p[0], p[1]); ctx.closePath();
    ctx.moveTo(Rp[0][0], Rp[0][1]); for (const p of Rp) ctx.lineTo(p[0], p[1]); ctx.closePath();
    ctx.fill('evenodd');
  } else {
    ctx.moveTo(Lp[0][0], Lp[0][1]); for (const p of Lp) ctx.lineTo(p[0], p[1]);
    for (let i = Rp.length - 1; i >= 0; i--) ctx.lineTo(Rp[i][0], Rp[i][1]);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(Lp.start[0], Lp.start[1], Lp.start[2], 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(Lp.end[0], Lp.end[1], Lp.end[2], 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = ga;
}

function fillPoly(ctx, pts, color, alpha) {
  ctx.fillStyle = color; const ga = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = ga * alpha;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = ga;
}
// forma preenchida + contorno
function shape(ctx, pts, fill, o = {}) {
  if (fill) fillPoly(ctx, pts, fill, o.fillAlpha);
  if (o.w !== 0) stroke(ctx, pts, { ...o, closed: true });
}

// ---- geradores de pontos ----
function ell(cx, cy, rx, ry, n = 56, rot = 0, a0 = 0, a1 = Math.PI * 2) {
  const out = []; const cr = Math.cos(rot), sr = Math.sin(rot);
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const m = full ? n : n + 1;
  for (let i = 0; i < m; i++) {
    const a = a0 + (a1 - a0) * i / n; const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    out.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
  }
  return out;
}
function rrect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); const out = [];
  const corner = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + (Math.PI / 2) * i / 6; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI);
  return out;
}
function quad(p0, c, p1, n = 20) {
  const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]]); } return o;
}
function cubic(p0, c0, c1, p1, n = 28) {
  const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u;
    o.push([v * v * v * p0[0] + 3 * v * v * u * c0[0] + 3 * v * u * u * c1[0] + u * u * u * p1[0], v * v * v * p0[1] + 3 * v * v * u * c0[1] + 3 * v * u * u * c1[1] + u * u * u * p1[1]]); }
  return o;
}
// curva que passa por p0, pm, p1 (membro "mangueira")
function through(p0, pm, p1, n = 20) { const c = [2 * pm[0] - (p0[0] + p1[0]) / 2, 2 * pm[1] - (p0[1] + p1[1]) / 2]; return quad(p0, c, p1, n); }
function line(x0, y0, x1, y1) { return [[x0, y0], [x1, y1]]; }

function dot(ctx, x, y, r, color = C.ink) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }

// texto "mão" com contorno
function handText(ctx, txt, x, y, o = {}) {
  const size = o.size ?? 60;
  ctx.font = `${o.weight ?? 'bold'} ${size}px ${o.font ?? '"Marker Felt"'}`;
  ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  if (o.outline) { ctx.lineJoin = 'round'; ctx.lineWidth = o.outline; ctx.strokeStyle = o.outlineColor ?? C.ink; ctx.strokeText(txt, 0, 0); }
  ctx.fillStyle = o.color ?? C.ink; ctx.fillText(txt, 0, 0);
  ctx.restore();
}

// textura de papel (tile)
function makePaper() {
  const S = 512, cv = createCanvas(S, S), g = cv.getContext('2d');
  const img = g.createImageData(S, S); const d = img.data;
  const base = [0xf4, 0xed, 0xe0];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const lo = (vnoise(x / 40 + Math.floor(y / 40) * 0.37, 3) + vnoise(y / 55, 9)) * 2.2; // manchas suaves (repetição disfarçada pelo grão)
    const n = (hash(x * 1.37 + y * 913.1) - 0.5) * 9 + lo;
    d[i] = base[0] + n; d[i + 1] = base[1] + n; d[i + 2] = base[2] + n * 1.1; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // fibras
  for (let k = 0; k < 140; k++) {
    const x = hash(k * 3.1) * S, y = hash(k * 7.7) * S, a = hash(k * 1.9) * 6.28, L = 6 + hash(k * 5.3) * 18;
    g.strokeStyle = `rgba(120,95,60,${0.05 + hash(k) * 0.06})`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  return cv;
}

module.exports = { C, INK, hash, vnoise, setFrame, nextSeed, stroke, fillPoly, shape, ell, rrect, quad, cubic, through, line, dot, handText, makePaper, smooth01, createCanvas };
