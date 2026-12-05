// Easing, keyframes com merge parcial, mola, piscada, tremor de câmera.
const { vnoise, hash } = require('./ink');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const EASE = {
  lin: u => u,
  in: u => u * u * u,
  out: u => 1 - Math.pow(1 - u, 3),
  inOut: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  // padrões contidos (overshoot ~3-5%); os fortes (punch, backHard) ficam só pros 2-3 picos do vídeo
  back: u => { const s = 1.1; const v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v; },
  backHard: u => { const s = 1.9; const v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v; },
  spring: u => 1 - Math.exp(-8 * u) * Math.cos(2.5 * Math.PI * u),
  springSoft: u => 1 - Math.exp(-6 * u) * Math.cos(2.2 * Math.PI * u),
  punch: u => 1 - Math.exp(-7 * u) * Math.cos(3.2 * Math.PI * u),
  sine: u => 0.5 - 0.5 * Math.cos(Math.PI * u),
  anticip: u => { const s = 1.7 * 1.525; return u < 0.5 ? (Math.pow(2 * u, 2) * ((s + 1) * 2 * u - s)) / 2 : (Math.pow(2 * u - 2, 2) * ((s + 1) * (u * 2 - 2) + s) + 2) / 2; },
  step: u => (u < 1 ? 0 : 1),
};

function deepLerp(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => deepLerp(v, b[i], u));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const o = { ...a }; for (const k in b) o[k] = k in a ? deepLerp(a[k], b[k], u) : b[k]; return o;
  }
  return u < 0.5 ? a : b;
}
function deepMerge(a, b) {
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const o = { ...a }; for (const k in b) o[k] = k in a ? deepMerge(a[k], b[k]) : b[k]; return o;
  }
  return b === undefined ? a : b;
}
// keys: [[t, parcial, ease], ...] — cada chave herda da anterior
function K(base, list) {
  const out = []; let cur = base;
  for (const [t, v, e] of list) { cur = deepMerge(cur, v); out.push([t, cur, e]); }
  return out;
}
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
      return deepLerp(v0, v1, EASE[e || 'inOut']((t - t0) / (t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}
// valor discreto
function step(list, t) { let v = list[0][1]; for (const [t0, x] of list) if (t >= t0) v = x; return v; }
// 0..1 entre t0 e t1 com ease
function seg(t, t0, t1, e = 'inOut') { return EASE[e](clamp((t - t0) / (t1 - t0))); }
// pop de mola 0→1 a partir de t0
function pop(t, t0, dur = 0.35, e = 'spring') { if (t < t0) return 0; return EASE[e](clamp((t - t0) / dur)); }
// piscada automática
function blink(t, seed = 0, period = 2.6) {
  const off = hash(seed) * period; const ph = ((t + off) % period + period) % period;
  return ph < 0.11 ? Math.sin(ph / 0.11 * Math.PI) : 0;
}
// tremor de impacto
function shake(t, hits, amp = 16) {
  let x = 0, y = 0, r = 0;
  for (const [t0, a = 1] of hits) {
    const d = t - t0; if (d < 0 || d > 0.6) continue;
    const k = Math.exp(-d * 8) * a * amp;
    x += k * Math.sin(d * 71); y += k * Math.cos(d * 59); r += k * 0.0009 * Math.sin(d * 47);
  }
  return [x, y, r];
}
function handheld(t, seed = 0) {
  return [7 * vnoise(t * 0.9, seed + 1) + 3 * vnoise(t * 2.3, seed + 4), 7 * vnoise(t * 0.8, seed + 2) + 3 * vnoise(t * 2.1, seed + 5), 0.004 * vnoise(t * 0.7, seed + 3)];
}

module.exports = { EASE, clamp, deepLerp, deepMerge, K, track, step, seg, pop, blink, shake, handheld };
