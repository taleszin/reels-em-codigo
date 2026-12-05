// Papel recortado: peças com borda branca de tesoura, textura de fibra presa à peça e sombra curta.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('cap'), 'CapFont');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('marker'), 'Marker');

const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const EASE = {
  lin: u => u, in: u => u * u, out: u => 1 - Math.pow(1 - u, 3),
  inOut: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  sine: u => 0.5 - 0.5 * Math.cos(Math.PI * u),
  back: u => { const s = 1.4, v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v; },
};
const seg = (t, a, b, e = 'inOut') => EASE[e](clamp((t - a) / (b - a)));
// keyframes: [[t, {..}, ease]] com herança parcial
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i], [t0, v0] = keys[i - 1];
    if (t < t1) { const u = EASE[e || 'inOut'](clamp((t - t0) / (t1 - t0))); const o = {}; for (const k in v1) o[k] = lerp(v0[k] ?? v1[k], v1[k], u); return o; }
  }
  return keys[keys.length - 1][1];
}
function K(base, list) { let cur = base; return list.map(([t, v, e]) => { cur = { ...cur, ...v }; return [t, cur, e]; }); }

// ---------- textura de papel (fibras + pintas), gerada uma vez ----------
const TEX = createCanvas(384, 384);
{
  const g = TEX.getContext('2d'); let s = 1;
  const r = () => hash(s++);
  for (let i = 0; i < 7000; i++) { const d = r() < 0.55; g.fillStyle = d ? `rgba(70,45,20,${0.04 + r() * 0.08})` : `rgba(255,255,255,${0.05 + r() * 0.12})`; const w = 1 + r() * 2.2; g.fillRect(r() * 384, r() * 384, w, w); }
  for (let i = 0; i < 260; i++) {
    const x = r() * 384, y = r() * 384, a = r() * 6.28, L = 6 + r() * 22;
    g.strokeStyle = r() < 0.5 ? `rgba(80,50,25,${0.05 + r() * 0.06})` : `rgba(255,255,255,${0.10 + r() * 0.1})`; g.lineWidth = 0.8 + r() * 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * L * 0.6, y + Math.sin(a + 0.5) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
}
let PAT = null;
const pat = g => (PAT = PAT || g.createPattern(TEX, 'repeat'));

// ---------- geometria ----------
// contorno de tesoura: pequenas facetas e tremor determinístico
function blob(cx, cy, rx, ry, o = {}) {
  const n = o.n ?? 30, j = o.j ?? 0.025, seed = o.seed ?? 1, a0 = o.a0 ?? 0;
  const pts = [];
  for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, k = 1 + (hash(seed * 31 + i) - 0.5) * 2 * j; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
// curva fechada suave (Catmull-Rom) por pontos de controle
function smooth(ctrl, per = 6, j = 0, seed = 3) {
  const out = [], n = ctrl.length;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const jj = j ? (hash(seed * 17 + i * per + k) - 0.5) * j : 0;
      out.push([f(p0[0], p1[0], p2[0], p3[0]) + jj, f(p0[1], p1[1], p2[1], p3[1]) + jj]);
    }
  }
  return out;
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function bbox(pts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }

// PEÇA de papel: sombra curta (luz vem da esquerda), borda branca de recorte, cor, textura presa à peça, sombreado lateral
function piece(g, pts, color, o = {}) {
  const B = o.border ?? 5;
  g.save();
  g.lineJoin = 'round';
  if (o.shadow !== false) { const sd = o.sd ?? 1; g.shadowColor = `rgba(45,22,8,${o.sa ?? 0.34})`; g.shadowBlur = 9 * sd; g.shadowOffsetX = 5 * sd; g.shadowOffsetY = 4 * sd; }
  path(g, pts);
  if (B > 0) { g.strokeStyle = o.edge ?? '#fdf8ec'; g.lineWidth = B * 2; g.stroke(); g.shadowColor = 'transparent'; }
  g.fillStyle = color; g.fill();
  g.shadowColor = 'transparent';
  g.save(); path(g, pts); g.clip();
  const [x0, y0, x1, y1] = bbox(pts);
  if (o.shade !== false) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(255,236,200,0.20)'); gr.addColorStop(0.55, 'rgba(255,236,200,0)'); gr.addColorStop(1, 'rgba(60,25,10,0.16)');
    g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  if (o.tex !== false) { g.globalAlpha = o.texA ?? 1; g.fillStyle = pat(g); g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  if (o.inner) o.inner(g);
  g.restore();
  g.restore();
}
// pino de cut-out (latão) com sombrinha
function pin(g, x, y, r = 5) {
  g.save();
  g.shadowColor = 'rgba(40,20,5,0.45)'; g.shadowBlur = 3; g.shadowOffsetX = 1.5; g.shadowOffsetY = 1.5;
  g.fillStyle = '#b98d42'; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = '#f0d58e'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 6.283); g.fill();
  g.restore();
}

module.exports = { createCanvas, hash, clamp, lerp, EASE, seg, track, K, blob, smooth, rect, path, bbox, piece, pin, TEX, pat };
