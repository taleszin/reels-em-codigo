// Motor de pixel art 2.5D: a cena é desenhada em 180x320 como MATERIAL + brilho-base por pixel.
// Depois: light map (soma das luzes) -> brilho final -> índice na rampa do material com dithering Bayer 4x4
// -> halo (bloom) também dithered na rampa de brilho. Tudo sai da paleta fixa: nenhum pixel fora dela, nada borrado.
const LW = 180, LH = 320;

// ---------- paleta (24 cores) ----------
const PAL_HEX = [
  '#07081a', '#0e1230', '#161f4a', '#213066', '#31477f',   // 0-4 céu noturno
  '#9fb0e0', '#eef2ff',                                     // 5-6 estrelas
  '#06120e', '#0c271f', '#143d2c', '#1f5838', '#367640', '#68a646', '#b3dc58', // 7-13 mato
  '#3a2633',                                                // 14 sombra quente (corpo do bicho)
  '#e2f77a', '#fffbd2',                                     // 15-16 luz do vaga-lume
  '#241624', '#5a2f35', '#bf6a3a', '#f4b65a',               // 17-20 quente (casa, janela, âmbar)
  '#d9506a',                                                // 21 rosa do escudo (pronoto)
  '#8a9cc4', '#4b5d8c',                                     // 22-23 névoa / asas
];
const PAL = PAL_HEX.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const LUM = PAL.map(([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b);
const R = {
  SKY: [0, 1, 2, 3, 4],
  VEG: [7, 8, 9, 10, 11, 12, 13],
  DARKVEG: [7, 8, 9, 10, 11, 12],
  WARM: [17, 18, 19, 20],
  WOOD: [7, 17, 14, 18, 19],
  FOG: [2, 3, 23, 22],
  HILL: [0, 1, 2, 23],
  BODY: [0, 17, 14, 18, 19],
  PINK: [17, 18, 21, 21, 20],
  WING: [23, 22, 5, 6],
  GLOW: [12, 13, 15, 16],
  AMBER: [18, 19, 20, 16],
  STONE: [1, 2, 23, 22, 5],
};
const RAMPS = Object.values(R); const RAMP_ID = {}; Object.keys(R).forEach((k, i) => RAMP_ID[k] = i);
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

// ---------- utilidades ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const ease = u => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function noise1(x) { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), smooth(f)); }
function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  const h = (a, b) => hash(a * 57.3 + b * 131.9);
  return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fy);
}

// ---------- buffer de quadro ----------
function Frame() {
  const n = LW * LH;
  const f = {
    mat: new Uint8Array(n), base: new Float32Array(n), resp: new Float32Array(n), fix: new Int16Array(n),
    light: new Float32Array(n), glow: new Int8Array(n), glowA: new Int8Array(n), lights: [], out: new Uint8Array(n),
    dx: new Int16Array(n), dy: new Int16Array(n), ox: 0, oy: 0,
  };
  f.clear = () => { f.mat.fill(0); f.base.fill(0); f.resp.fill(0); f.fix.fill(-1); f.light.fill(0); f.glow.fill(0); f.glowA.fill(0); f.lights = []; f.ox = 0; f.oy = 0; };
  // âncora do pontilhado: pixels desenhados depois disso usam bayer(x+ox, y+oy) -> o padrão anda junto com a camada
  f.anchor = (ox = 0, oy = 0) => { f.ox = Math.round(ox); f.oy = Math.round(oy); };
  // pixel iluminável: rampa + brilho-base (0..1) + resposta à luz
  f.px = (x, y, ramp, base, resp = 1) => {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= LW || y >= LH) return;
    const i = y * LW + x; f.mat[i] = RAMP_ID[ramp]; f.base[i] = base; f.resp[i] = resp; f.fix[i] = -1; f.dx[i] = f.ox; f.dy[i] = f.oy;
  };
  // pixel de cor fixa (emissivo / não iluminado)
  f.fx = (x, y, idx) => {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= LW || y >= LH) return;
    f.fix[y * LW + x] = idx;
  };
  // luz: ilumina (raio r) e faz halo (raio rg). int 0..~1.5
  f.addLight = (x, y, r, int, rg = r * 0.25, gint = int, tint = 'GLOW') => { if (int > 0.01) f.lights.push({ x, y, r, int, rg, gint, tint }); };
  return f;
}

// acumula light map e halo
function computeLight(f) {
  for (const L of f.lights) {
    const x0 = Math.max(0, Math.floor(L.x - L.r)), x1 = Math.min(LW - 1, Math.ceil(L.x + L.r));
    const y0 = Math.max(0, Math.floor(L.y - L.r)), y1 = Math.min(LH - 1, Math.ceil(L.y + L.r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - L.x, dy = y - L.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < L.r) { const u = 1 - d / L.r; f.light[y * LW + x] += L.int * u * u; }
      // halo: nível quantizado POR LUZ, com o pontilhado preso na própria luz (não ferve quando ela anda)
      if (d < L.rg) { const u = 1 - d / L.rg, g = L.gint * u * u * u, bb = bayer(x - Math.round(L.x), y - Math.round(L.y));
        const lv = Math.floor(g * 3.2 + (bb - 0.5) * 1.1), buf = L.tint === 'AMBER' ? f.glowA : f.glow, i = y * LW + x; if (lv > buf[i]) buf[i] = lv; }
    }
  }
}

// resolve material+luz -> índice da paleta
function shade(f, amb = 0.85) {
  computeLight(f);
  const out = f.out;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const i = y * LW + x; const b = bayer(x + f.dx[i], y + f.dy[i]);
    let idx;
    if (f.fix[i] >= 0) idx = f.fix[i];
    else {
      const ramp = RAMPS[f.mat[i]], n = ramp.length;
      const v = f.base[i] * amb + f.light[i] * f.resp[i];
      const q = clamp(v, 0, 1) * (n - 1) + (b - 0.5) * 0.95;
      idx = ramp[clamp(Math.round(q), 0, n - 1)];
    }
    // halo/bloom dithered: só clareia (aditivo)
    for (const [lv, GR] of [[f.glow[i], R.GLOW], [f.glowA[i], R.AMBER]]) {
      if (lv >= 1) { const c = GR[Math.min(GR.length - 1, lv - 1)]; if (LUM[c] > LUM[idx]) idx = c; }
    }
    out[i] = idx;
  }
  return out;
}

// transição: dissolve por padrão Bayer 8x8 (A -> B)
const B8 = (() => { const m = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]; return m.flat().map(v => (v + 0.5) / 64); })();
function ditherMix(a, b, u, out) {
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = y * LW + x; out[i] = B8[(y & 7) * 8 + (x & 7)] < u ? b[i] : a[i]; }
  return out;
}

// ---------- primitivas ----------
function disc(f, cx, cy, r, ramp, base, resp = 1, shadeFn) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r * r) f.px(x, y, ramp, shadeFn ? shadeFn(dx / r, dy / r) : base, resp);
  }
}
function ellipse(f, cx, cy, rx, ry, ramp, base, resp = 1, shadeFn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1) f.px(x, y, ramp, shadeFn ? shadeFn(dx, dy) : base, resp);
  }
}
function line(f, x0, y0, x1, y1, ramp, base, resp = 1, fixIdx = -1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) {
    if (fixIdx >= 0) f.fx(x0, y0, fixIdx); else f.px(x0, y0, ramp, base, resp);
    if (x0 === x1 && y0 === y1) break; const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

// converte índices -> RGBA (para putImageData)
function toRGBA(idx, rgba) {
  for (let i = 0; i < idx.length; i++) { const c = PAL[idx[i]]; rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = 255; }
  return rgba;
}

module.exports = { LW, LH, PAL, PAL_HEX, R, Frame, shade, ditherMix, disc, ellipse, line, toRGBA, clamp, lerp, smooth, ease, hash, noise1, noise2, bayer };
