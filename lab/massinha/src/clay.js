// clay.js — rasterizador 2.5D de MASSINHA (sem WebGL): cada objeto vira um campo de altura em pixels.
//  1) primitivas (elipsoide 'e' e cápsula afunilada 'c') -> altura por pixel, unidas por "smooth max" (a junção
//     fica arredondada, como massa apertada uma na outra); modo 'on' = pedaço achatado colado por cima (decalque com relevo)
//  2) relevo de superfície no espaço LOCAL de cada peça (a textura anda junto): calombos (fbm), grão fino e marcas de
//     digital (anéis concêntricos); uma parte da textura e a borda mudam a cada pose = "boiling" da massinha real
//  3) normal por diferença central, AO por cavidade (altura borrada - altura), luz chave quente + preenchimento frio,
//     rim light, especular largo e fraco (massa é fosca, um pouco oleosa onde tem digital)
//  4) sombra projetada: alfa borrado e deslocado, multiplicado no que já está atrás
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('cap'), 'CapFont');

// ---------- ruído ----------
function hash(ix, iy, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s + 17, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => 0.55 * vnoise(x, y, s) + 0.3 * vnoise(x * 2.1 + 3.1, y * 2.1 - 1.7, s + 1) + 0.15 * vnoise(x * 4.3, y * 4.3, s + 2);
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

// ---------- transformação: local da peça -> mundo -> tela ----------
// T = {x, y, s, r, cam:{x,y,z}}  (cam em mundo; tela 1080x1920 centrada)
function place(prims, T, cam, W = 1080, H = 1920) {
  const c = Math.cos(T.r || 0), s0 = Math.sin(T.r || 0), S = (T.s || 1), fl = T.flip ? -1 : 1;
  const k = S * cam.z;
  const P = (x, y) => { x *= fl; const wx = T.x + S * (x * c - y * s0), wy = T.y + S * (x * s0 + y * c); return [(wx - cam.x) * cam.z + W / 2, (wy - cam.y) * cam.z + H / 2]; };
  return prims.map(p => {
    const q = { ...p, px: k };
    if (p.t === 'e') { [q.x, q.y] = P(p.x, p.y); q.rx = p.rx * k; q.ry = p.ry * k; q.rot = (p.rot || 0) + (T.r || 0); }
    else { [q.x1, q.y1] = P(p.x1, p.y1); [q.x2, q.y2] = P(p.x2, p.y2); q.r1 = p.r1 * k; q.r2 = p.r2 * k; }
    q.z = (p.z || 0) * k; q.hz = p.hz != null ? p.hz * k : null;
    return q;
  });
}

// ---------- 1) raster do grupo ----------
function raster(prims, o = {}) {
  const W = o.W || 1080, H = o.H || 1920, pad = 3;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const bbs = prims.map(p => {
    let a, b, c, d;
    if (p.t === 'e') { const R = Math.max(p.rx, p.ry); a = p.x - R; b = p.y - R; c = p.x + R; d = p.y + R; }
    else { const R = Math.max(p.r1, p.r2); a = Math.min(p.x1, p.x2) - R; b = Math.min(p.y1, p.y2) - R; c = Math.max(p.x1, p.x2) + R; d = Math.max(p.y1, p.y2) + R; }
    a = Math.floor(a) - pad; b = Math.floor(b) - pad; c = Math.ceil(c) + pad; d = Math.ceil(d) + pad;
    x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d);
    return [a, b, c, d];
  });
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
  const w = x1 - x0, h = y1 - y0;
  if (w <= 2 || h <= 2) return null;
  const n = w * h;
  const G = { x0, y0, w, h, Hh: new Float32Array(n), A: new Float32Array(n), CR: new Float32Array(n), CG: new Float32Array(n), CB: new Float32Array(n), OW: new Int16Array(n).fill(-1), U: new Float32Array(n), V: new Float32Array(n), prims };
  const boil = o.boil || 0, wamp = (o.warp ?? 1.3) * (o.zoom || 1);
  const WX = new Float32Array(n), WY = new Float32Array(n);
  if (wamp) { const fz = 11 * (o.zoom || 1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + x0) / fz, Y = (y + y0) / fz; WX[y * w + x] = (vnoise(X, Y, boil + 1) - 0.5) * wamp; WY[y * w + x] = (vnoise(X + 9, Y - 4, boil + 1) - 0.5) * wamp; } }
  prims.forEach((p, k) => {
    if (!p.rgb) p.rgb = hex(p.col);
    const [a, b, c, d] = bbs[k];
    const xa = Math.max(a, x0), xb = Math.min(c, x1), ya = Math.max(b, y0), yb = Math.min(d, y1);
    const isE = p.t === 'e';
    const cs = isE ? Math.cos(p.rot || 0) : 0, sn = isE ? Math.sin(p.rot || 0) : 0;
    const rmin = isE ? Math.min(p.rx, p.ry) : Math.min(p.r1, p.r2);
    const sx = p.x2 - p.x1, sy = p.y2 - p.y1, L2 = sx * sx + sy * sy || 1, L = Math.sqrt(L2);
    const flat = p.flat || 1, kk = (p.k ?? o.k ?? 6) * (p.px || 1), sd = p.seed || k * 7 + 3;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
      // borda que "ferve": deslocamento do ponto de amostra muda a cada pose
      const wi = (y - y0) * w + (x - x0);
      const px = x + 0.5 + WX[wi], py = y + 0.5 + WY[wi];
      let d2, r, u, v;
      if (isE) {
        const dx = px - p.x, dy = py - p.y; const lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs;
        d2 = (lx / p.rx) ** 2 + (ly / p.ry) ** 2; r = p.hz != null ? p.hz : rmin; u = lx; v = ly;
      } else {
        const dx = px - p.x1, dy = py - p.y1; const t = clamp((dx * sx + dy * sy) / L2);
        const rr = p.r1 + (p.r2 - p.r1) * t; const qx = dx - sx * t, qy = dy - sy * t;
        d2 = (qx * qx + qy * qy) / (rr * rr); r = p.hz != null ? p.hz * rr / Math.max(p.r1, p.r2) : rr; u = t * L; v = (dx * sy - dy * sx) / L;
      }
      const d = Math.sqrt(d2);
      const rpx = isE ? rmin : r;
      const edge = clamp((1 - d) * Math.max(1.5, isE ? rmin : r) + 0.5);
      if (edge <= 0) continue;
      const prof = d < 1 ? Math.pow(1 - d2, 0.5 * flat) : 0;
      const i = (y - y0) * w + (x - x0);
      const A0 = G.A[i];
      let hv, wgt;
      if (p.mode === 'on') {               // decalque: só sobre o que já existe
        if (A0 <= 0) continue;
        hv = G.Hh[i] + r * prof; wgt = edge;
        G.Hh[i] = G.Hh[i] + (hv - G.Hh[i]) * edge;
      } else {
        hv = p.z + r * prof;
        if (A0 <= 0) { G.Hh[i] = hv; wgt = 1; }
        else {
          const old = G.Hh[i];
          const hd = Math.max(kk - Math.abs(hv - old), 0) / kk;
          const hn = Math.max(hv, old) + hd * hd * kk * 0.25;
          wgt = clamp((hv - old) / (0.9 * (p.px || 1)) + 0.5) * edge;
          G.Hh[i] = old + (hn - old) * Math.min(1, edge * 1.5);
        }
      }
      G.CR[i] += (p.rgb[0] - G.CR[i]) * wgt; G.CG[i] += (p.rgb[1] - G.CG[i]) * wgt; G.CB[i] += (p.rgb[2] - G.CB[i]) * wgt;
      if (wgt > 0.5 || G.OW[i] < 0) { G.OW[i] = k; G.U[i] = u / (p.px || 1); G.V[i] = v / (p.px || 1); }
      G.A[i] = Math.max(A0, edge);
    }
  });
  return G;
}

// ---------- 2) relevo: calombo, grão, digitais, sulcos ----------
function fpPatches(p) {
  if (p._fp) return p._fp;
  const sd = p.seed || 1, out = [];
  const ext = p.t === 'e' ? [p.rx / p.px, p.ry / p.px] : [Math.hypot(p.x2 - p.x1, p.y2 - p.y1) / p.px, Math.max(p.r1, p.r2) / p.px];
  const nfp = p.fp ?? 3;
  for (let j = 0; j < nfp; j++) {
    const cx = p.t === 'e' ? (hash(j, 1, sd) - 0.5) * 1.3 * ext[0] : hash(j, 1, sd) * ext[0];
    const cy = (hash(j, 2, sd) - 0.5) * 1.2 * ext[1];
    out.push([cx, cy, 10 + 12 * hash(j, 3, sd), hash(j, 4, sd) * 6.28]);
  }
  return (p._fp = out);
}
function relief(G, o = {}) {
  const { w, h, Hh, A, OW, U, V, prims } = G; const boil = o.boil || 0, amp = o.relief ?? 1;
  const OIL = new Float32Array(w * h); G.OIL = OIL;
  for (let i = 0; i < w * h; i++) {
    if (A[i] <= 0) continue;
    const p = prims[OW[i]]; const k = p.px || 1, sd = p.seed || OW[i] * 7 + 3;
    const u = U[i], v = V[i]; const ra = (p.rough ?? 1) * amp;
    let dh = (fbm(u / 13, v / 13, sd) - 0.5) * 2.0 * ra;                       // calombos estáveis
    dh += (vnoise(u / 9, v / 9, sd + 31 + boil) - 0.5) * 0.9 * ra;              // calombos que fervem
    dh += (vnoise(u / 1.6, v / 1.6, sd + 5 + boil) - 0.5) * 0.28 * ra;          // grão fino
    // marca de espátula: risco alongado
    dh += (vnoise(u / 30, v / 1.8, sd + 77) - 0.5) * 0.35 * ra;
    let oil = 0;
    for (const [fx, fy, R, ph] of fpPatches(p)) {
      const dx = u - fx, dy = v - fy; const rr = Math.sqrt(dx * dx * (1 + 0.6 * Math.sin(ph)) + dy * dy * 1.5);
      if (rr < R) { const win = clamp(Math.cos(Math.atan2(dy, dx) - ph) * 1.4 + 0.2); const f = Math.pow(1 - rr / R, 1.2) * win; dh += Math.sin(rr * 1.6 + ph + vnoise(u / 3, v / 3, sd) * 3) * 0.5 * f * ra - 0.7 * f * f * ra; oil = Math.max(oil, f); }
    }
    if (p.groove) dh += Math.sin(v * p.groove) * 0.9 * ra;
    if (p.rgroove) dh += Math.sin(Math.atan2(v, u) * p.rgroove) * 0.8 * ra;
    Hh[i] += dh * k * A[i]; OIL[i] = oil;
  }
}

// ---------- 3) luz ----------
function integral(Hh, A, w, h) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const i = y * w + x; row += A[i] > 0 ? Hh[i] : 0; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
  return I;
}
function boxAt(I, w, h, x, y, r) {
  const xa = Math.max(0, x - r), xb = Math.min(w, x + r + 1), ya = Math.max(0, y - r), yb = Math.min(h, y + r + 1);
  const W1 = w + 1; return (I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa]) / ((2 * r + 1) * (2 * r + 1));
}
const KEY = (() => { const v = [-0.5, -0.68, 0.72]; const l = Math.hypot(...v); return v.map(x => x / l); })();
const FILL = (() => { const v = [0.75, 0.05, 0.55]; const l = Math.hypot(...v); return v.map(x => x / l); })();
const HV = (() => { const v = [KEY[0], KEY[1], KEY[2] + 1]; const l = Math.hypot(...v); return v.map(x => x / l); })();
// compõe o grupo sombreado sobre img (ImageData.data, W x H)
function shade(G, img, W, o = {}) {
  const { x0, y0, w, h, Hh, A, CR, CG, CB, OIL } = G;
  const I = integral(Hh, A, w, h); const z = o.zoom || 1;
  const r1 = Math.max(2, Math.round(4 * z)), r2 = Math.max(4, Math.round(13 * z));
  const lk = o.light ?? 1, alpha = o.alpha ?? 1;
  const at = (i, j) => (j >= 0 && j < w * h && A[j] > 0 ? Hh[j] : (A[i] > 0 ? Math.min(Hh[i], 0) : 0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; const a = A[i] * alpha; if (a <= 0.003) continue;
    const hl = x > 0 ? at(i, i - 1) : Hh[i], hr = x < w - 1 ? at(i, i + 1) : Hh[i];
    const hu = y > 0 ? at(i, i - w) : Hh[i], hd = y < h - 1 ? at(i, i + w) : Hh[i];
    let nx = -(hr - hl) * 0.5, ny = -(hd - hu) * 0.5, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const H0 = Hh[i];
    const cav = Math.max(0, boxAt(I, w, h, x, y, r1) - H0) / z * 0.7 + Math.max(0, boxAt(I, w, h, x, y, r2) - H0) / z * 0.3;
    const ao = clamp(1 - cav * 0.028, 0.35, 1);
    const ndl = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
    const key = clamp((ndl + 0.25) / 1.25) ** 1.25;
    const fil = clamp(nx * FILL[0] + ny * FILL[1] + nz * FILL[2]);
    const ndh = clamp(nx * HV[0] + ny * HV[1] + nz * HV[2]);
    const oil = OIL ? OIL[i] : 0;
    const spec = (Math.pow(ndh, 10) * 0.07 + Math.pow(ndh, 45) * (0.05 + 0.12 * oil)) * lk;
    const rim = Math.pow(1 - nz, 2.2) * clamp(nx * 0.75 - ny * 0.66) * 0.5;
    const up = 0.5 - ny * 0.5;
    const cr = CR[i], cg = CG[i], cb = CB[i];
    // difusa: quente na luz, mais saturada e fria na sombra (bounce da própria massa)
    const L0 = 0.26 + 0.08 * up, Lk = 0.92 * key * lk;
    let r = cr * (L0 * 0.95 + Lk * 1.0 + fil * 0.20) + cr * cr * 0.10 * (1 - key);
    let g = cg * (L0 * 1.0 + Lk * 0.94 + fil * 0.24) + cg * cg * 0.10 * (1 - key);
    let b = cb * (L0 * 1.12 + Lk * 0.82 + fil * 0.30) + cb * cb * 0.10 * (1 - key);
    r = r * ao + spec + rim * 0.95; g = g * ao + spec * 0.97 + rim * 0.92; b = b * ao + spec * 0.9 + rim * 0.85;
    const X = x0 + x, Y = y0 + y; const j = (Y * W + X) * 4;
    img[j] = img[j] * (1 - a) + clamp(r) * 255 * a;
    img[j + 1] = img[j + 1] * (1 - a) + clamp(g) * 255 * a;
    img[j + 2] = img[j + 2] * (1 - a) + clamp(b) * 255 * a;
  }
}

// ---------- 4) sombra projetada ----------
function blur1(src, w, h, r, hor) {
  const out = new Float32Array(w * h); const inv = 1 / (2 * r + 1);
  if (hor) for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { out[o + x] = s * inv; s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
  else for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += src[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s * inv; s += src[Math.min(h - 1, y + r + 1) * w + x] - src[Math.max(0, y - r) * w + x]; } }
  return out;
}
function castShadow(G, img, W, H, { dx = 20, dy = 30, blur = 12, op = 0.35, tint = [0.32, 0.3, 0.42] } = {}) {
  const r = Math.max(1, Math.round(blur / 2)); const pad = r * 3;
  const w = G.w + 2 * pad, h = G.h + 2 * pad; let s = new Float32Array(w * h);
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) s[(y + pad) * w + x + pad] = G.A[y * G.w + x];
  for (let k = 0; k < 2; k++) { s = blur1(s, w, h, r, true); s = blur1(s, w, h, r, false); }
  const ox = G.x0 - pad + Math.round(dx), oy = G.y0 - pad + Math.round(dy);
  for (let y = 0; y < h; y++) { const Y = oy + y; if (Y < 0 || Y >= H) continue; for (let x = 0; x < w; x++) {
    const X = ox + x; if (X < 0 || X >= W) continue; const v = s[y * w + x] * op; if (v < 0.003) continue;
    const j = (Y * W + X) * 4; img[j] *= 1 - v * (1 - tint[0]); img[j + 1] *= 1 - v * (1 - tint[1]); img[j + 2] *= 1 - v * (1 - tint[2]);
  } }
}

// desenha um grupo inteiro: raster -> relevo -> sombra -> luz
function drawGroup(img, W, H, prims, o = {}) {
  const G = raster(prims, { ...o, W, H }); if (!G) return null;
  relief(G, o);
  if (o.shadow) castShadow(G, img, W, H, o.shadow);
  shade(G, img, W, o);
  return G;
}

// ---------- letras de massinha a partir de uma máscara de texto ----------
// lines: [{txt, size, y, col, x?}] ; retorna nada, compõe direto em img
function clayText(img, W, H, lines, o = {}) {
  const pad = 40;
  for (const L of lines) {
    const font = `${L.size}px CapFont`;
    const m = createCanvas(10, 10).getContext('2d'); m.font = font;
    const tw = Math.ceil(m.measureText(L.txt).width) + 2 * pad, th = Math.ceil(L.size * 1.25) + 2 * pad;
    const cv = createCanvas(tw, th); const g = cv.getContext('2d');
    g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff';
    g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = L.size * 0.07; // engorda a letra (massa)
    g.save(); g.translate(tw / 2, th / 2); g.rotate(L.rot || 0); g.scale(L.k ?? 1, L.k ?? 1); g.strokeText(L.txt, 0, 0); g.fillText(L.txt, 0, 0); g.restore();
    const d = g.getImageData(0, 0, tw, th).data; const n = tw * th;
    let a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] / 255;
    const r = Math.max(2, Math.round(L.size * 0.05));
    let b = a; for (let k = 0; k < 2; k++) { b = blur1(b, tw, th, r, true); b = blur1(b, tw, th, r, false); }
    const X0 = Math.round((L.x ?? W / 2) - tw / 2), Y0 = Math.round(L.y - th / 2);
    const G = { x0: 0, y0: 0, w: 0, h: 0 };
    // recorta para dentro da tela
    const xa = Math.max(0, X0), ya = Math.max(0, Y0), xb = Math.min(W, X0 + tw), yb = Math.min(H, Y0 + th);
    G.x0 = xa; G.y0 = ya; G.w = xb - xa; G.h = yb - ya; const nn = G.w * G.h;
    Object.assign(G, { Hh: new Float32Array(nn), A: new Float32Array(nn), CR: new Float32Array(nn), CG: new Float32Array(nn), CB: new Float32Array(nn), OW: new Int16Array(nn), U: new Float32Array(nn), V: new Float32Array(nn) });
    const rgb = hex(L.col || '#ffd53a'); const px = L.size / 120;
    const wamp = 0.8 * px, boil = o.boil || 0;
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      const sx = x + xa - X0 + (vnoise(x / 9, y / 9, boil + 3) - 0.5) * wamp, sy = y + ya - Y0 + (vnoise(x / 9 + 5, y / 9, boil + 3) - 0.5) * wamp;
      const xi = clamp(Math.round(sx), 0, tw - 1), yi = clamp(Math.round(sy), 0, th - 1);
      const i = y * G.w + x, s = yi * tw + xi;
      const al = clamp((b[s] - 0.32) * 4);
      if (al <= 0) continue;
      G.A[i] = al; G.Hh[i] = Math.sqrt(clamp(b[s])) * L.size * 0.2; G.CR[i] = rgb[0]; G.CG[i] = rgb[1]; G.CB[i] = rgb[2];
      G.OW[i] = 0; G.U[i] = (x + xa) / px; G.V[i] = (y + ya) / px;
    }
    G.prims = [{ px, seed: L.seed || 501, fp: 5, t: 'e', rx: tw / 2, ry: th / 2, rough: 0.45 }];
    relief(G, { ...o, relief: 1 });
    castShadow(G, img, W, H, { dx: 5 * px * 1.6, dy: 10 * px * 1.6, blur: 10 * px * 1.6, op: 0.75, tint: [0.12, 0.09, 0.12] });
    shade(G, img, W, { zoom: px });
  }
}

module.exports = { hash, vnoise, fbm, clamp, hex, place, raster, relief, shade, castShadow, drawGroup, clayText, blur1 };
