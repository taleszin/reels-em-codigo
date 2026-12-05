// HISTÓRIAS DO ACERVO #2 — o dia em que Fortaleza vaiou o sol (30/01/1942)
// Storytelling calmo: a narração (narracao.wav) conduz; planos e legendas saem dos tempos de fala (frases.json / words.json).
const E = '../../../engine/lib/';
const L = require(E + 'ink');
const A = require(E + 'anim');
const { drawStick, POSE, walk } = require(E + 'rig');
const core = require('../../../engine/core');
const { C, stroke, shape, ell, rrect, quad, fillPoly, handText, dot, hash } = L;
const { GlobalFonts } = require('@napi-rs/canvas');
const { K, step, seg, pop, blink, clamp, EASE } = A;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');

GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal'), 'Jornal');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal-italico'), 'JornalI');

const FLOOR = 1180;
const hipY = (s = 1, g = FLOOR) => g - 168 * s;
const ORANGE = '#e07a3c', NEWS = '#efe2c2';
const F = i => FR[i].t0;                    // início da frase i (s, global)
const FE = i => FR[i].t1;                   // fim da frase i
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };

// ---------- elenco (anos 40, sem caricatura) ----------
const SEU = { hat: 'palheta', outfit: 'suit', color: '#d9cfb8', stache: 'small', hairColor: '#4a3a2c' };
const DONA = { hair: 'bun', outfit: 'dress', color: '#7d9cc4', hairColor: '#2e2218' };
const MOCO = { hat: 'fedora', hatColor: '#6a5a48', outfit: 'vest', color: '#8a5a3a' };
const MENINO = { hat: 'cap', capColor: '#5f7a52', outfit: 'sweater', color: '#c98a4a', s: 0.72 };
const PROF = { glasses: 'round', outfit: 'suit', color: '#4f5560', hair: 'slick', hairColor: '#8a8a8a', stache: 'walrus' };
const MOCA = { hair: 'curly', outfit: 'dress', color: '#c8604a', hairColor: '#3a2618' };
const REP = { hat: 'fedora', hatColor: '#4d4038', outfit: 'suit', color: '#6b7a8a', hairColor: '#2a2018' };
const VO = { hair: 'slick', hairColor: '#cfcfcf', outfit: 'vest', color: '#7a6a5a', stache: 'walrus', glasses: 'round' };
const NETA = { hair: 'bun', outfit: 'dress', color: '#e0a03a', hairColor: '#3a2618', s: 0.7 };

// rosto de quem vaia brincando (não é raiva): olhos risonhos, boca em "u"
const BOO = { eyes: 'happy', mouth: 'o', brow: 0.3, browY: 0.6 };
// mãos em concha na boca
const CUP = { armL: [-2.35, -2.05], armR: [2.35, 2.05] };
const LOOKUP = { look: [0, -1], headTilt: 0 };

// ---------- cenário ----------
function ground(ctx, y = FLOOR, col = 'rgba(150,120,85,0.16)') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
}
function sky(ctx, warm = 0, grey = 0, yb = FLOOR) { // céu: cinza de chuva -> claro/quente
  const a = [204, 207, 206], b = [255, 232, 176];
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * warm));
  fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, yb - 2], [-3000, yb - 2]], `rgba(${c[0]},${c[1]},${c[2]},${0.55 + 0.25 * grey})`);
}
function cloud(ctx, cx, cy, r, col = '#c9cdd0', w = 7) {
  const pts = []; const n = 7;
  for (let i = 0; i < n * 8; i++) { const a = i / (n * 8) * 6.283; const k = 1 + 0.15 * Math.abs(Math.sin(a * n / 2)); pts.push([cx + Math.cos(a) * r * 1.5 * k, cy + Math.sin(a) * r * 0.62 * k]); }
  shape(ctx, pts, col, { w });
}
function rain(ctx, t, alpha, x0 = -200, x1 = 1300, y0 = -200, y1 = FLOOR, n = 70) {
  if (alpha <= 0.01) return;
  for (let i = 0; i < n; i++) {
    const sp = 1300 + hash(i * 3.3) * 500; const H = y1 - y0 + 200;
    const yy = y0 + ((hash(i * 7.1) * H + t * sp) % H) - 100; const xx = x0 + hash(i * 1.7) * (x1 - x0) - (yy - y0) * 0.12;
    if (yy > y1) continue;
    stroke(ctx, [[xx, yy], [xx - 9, yy + 46]], { w: 4, color: '#6f8aa0', alpha: alpha * 0.75, taper: false, jit: 0 });
  }
}
function puddle(ctx, x, y, w, t, rip = 1) {
  fillPoly(ctx, ell(x, y, w, w * 0.16, 30), 'rgba(110,140,160,0.30)');
  for (let k = 0; k < 2; k++) { const ph = ((t * 0.9 + k * 0.5 + x * 0.001) % 1); const r = 10 + ph * w * 0.55; stroke(ctx, ell(x + (k ? 30 : -25), y, r, r * 0.18, 24), { w: 3, color: '#6f8aa0', alpha: (1 - ph) * 0.6 * rip, closed: true }); }
}
// sol com carinha de cartum
function sunC(ctx, x, y, r, t, o = {}) {
  const face = o.face || 'calm'; const glow = o.glow ?? 0.4; const rot = t * 0.15;
  if (glow > 0) for (let k = 3; k >= 1; k--) fillPoly(ctx, ell(x, y, r * (1 + 0.35 * k), r * (1 + 0.35 * k), 40), `rgba(255,214,90,${0.07 * glow})`);
  const rl = o.rays ?? 1;
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + rot; const r0 = r + 20, r1 = r + 20 + (40 + 16 * (i % 2)) * rl; if (rl > 0.02) stroke(ctx, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], { w: 9, color: '#f2a93b' }); }
  shape(ctx, ell(x, y, r, r, 48), '#ffd84a', { w: 8 });
  fillPoly(ctx, ell(x - r * 0.52, y + r * 0.22, r * 0.16, r * 0.1, 20), 'rgba(255,120,80,0.35)');
  fillPoly(ctx, ell(x + r * 0.52, y + r * 0.22, r * 0.16, r * 0.1, 20), 'rgba(255,120,80,0.35)');
  const ex = r * 0.3, ey = y - r * 0.12, bl = o.blink || 0;
  const eyeOpen = (cx) => { const h = r * 0.13 * (1 - bl) + 1; fillPoly(ctx, ell(cx, ey, r * 0.075, h, 18), C.ink); };
  if (face === 'shock') {
    for (const s of [-1, 1]) { shape(ctx, ell(x + s * ex, ey, r * 0.13, r * 0.15, 20), '#fffdf7', { w: 5 }); dot(ctx, x + s * ex, ey + 4, r * 0.05, C.ink); }
    shape(ctx, ell(x, y + r * 0.42, r * 0.13, r * 0.17, 20), '#7a2a20', { w: 5 });
    for (const s of [-1, 1]) stroke(ctx, [[x + s * ex - r * 0.12, ey - r * 0.3], [x + s * ex + r * 0.12, ey - r * 0.34]], { w: 6 });
  } else if (face === 'smug') {
    for (const s of [-1, 1]) { fillPoly(ctx, ell(x + s * ex, ey + 2, r * 0.085, r * 0.06, 16), C.ink); stroke(ctx, [[x + s * ex - r * 0.13, ey - r * 0.04], [x + s * ex + r * 0.13, ey - r * 0.04]], { w: 6 }); }
    stroke(ctx, quad([x - r * 0.28, y + r * 0.34], [x + r * 0.05, y + r * 0.5], [x + r * 0.34, y + r * 0.28], 14), { w: 7 });
  } else if (face === 'wink') {
    eyeOpen(x - ex); stroke(ctx, quad([x + ex - r * 0.12, ey], [x + ex, ey - r * 0.08], [x + ex + r * 0.12, ey], 8), { w: 6 });
    stroke(ctx, quad([x - r * 0.3, y + r * 0.3], [x, y + r * 0.55], [x + r * 0.3, y + r * 0.3], 14), { w: 7 });
  } else if (face === 'hope') {
    eyeOpen(x - ex); eyeOpen(x + ex);
    for (const s of [-1, 1]) stroke(ctx, [[x + s * ex - r * 0.1, ey - r * 0.26], [x + s * ex + r * 0.1, ey - r * 0.3 + s * 0.02 * r]], { w: 5 });
    stroke(ctx, quad([x - r * 0.18, y + r * 0.36], [x, y + r * 0.46], [x + r * 0.18, y + r * 0.36], 12), { w: 6 });
  } else if (face === 'proud') {
    for (const s of [-1, 1]) stroke(ctx, quad([x + s * ex - r * 0.12, ey + 4], [x + s * ex, ey - r * 0.1], [x + s * ex + r * 0.12, ey + 4], 10), { w: 6 });
    shape(ctx, quad([x - r * 0.34, y + r * 0.26], [x, y + r * 0.7], [x + r * 0.34, y + r * 0.26], 16).concat([[x - r * 0.34, y + r * 0.26]]), '#7a2a20', { w: 6 });
  } else { // calm
    eyeOpen(x - ex); eyeOpen(x + ex);
    stroke(ctx, quad([x - r * 0.25, y + r * 0.32], [x, y + r * 0.48], [x + r * 0.25, y + r * 0.32], 12), { w: 6 });
  }
}
// Coluna da Hora (inaugurada em 1933 na Praça do Ferreira), simplificada
function coluna(ctx, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, rrect(-70, -46, 140, 46, 4), '#d9cbb0', { w: 7 });
  shape(ctx, [[-36, -46], [36, -46], [30, -560], [-30, -560]], '#ece1c9', { w: 7 });
  for (const yy of [-180, -330, -470]) stroke(ctx, [[-32, yy], [32, yy]], { w: 4, alpha: 0.35 });
  shape(ctx, rrect(-62, -690, 124, 130, 10), '#ece1c9', { w: 7 });
  shape(ctx, ell(0, -625, 44, 44, 30), '#fffdf7', { w: 6 });
  const hh = -Math.PI / 2 + (t * 0.02), mm = -Math.PI / 2 + t * 0.2;
  stroke(ctx, [[0, -625], [Math.cos(hh + 2.1) * 20, -625 + Math.sin(hh + 2.1) * 20]], { w: 6 });
  stroke(ctx, [[0, -625], [Math.cos(mm) * 32, -625 + Math.sin(mm) * 32]], { w: 4 });
  shape(ctx, [[-46, -690], [46, -690], [0, -745]], '#c9b8a0', { w: 6 });
  ctx.restore();
}
function bench(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stroke(ctx, [[-120, -64], [120, -64]], { w: 14, color: '#f3efe6' }); stroke(ctx, [[-120, -64], [120, -64]], { w: 4, alpha: 0.6 });
  stroke(ctx, [[-120, -110], [120, -110]], { w: 12, color: '#f3efe6' }); stroke(ctx, [[-120, -110], [120, -110]], { w: 4, alpha: 0.6 });
  stroke(ctx, [[-96, -64], [-96, 0]], { w: 7 }); stroke(ctx, [[96, -64], [96, 0]], { w: 7 });
  stroke(ctx, [[-104, -110], [-96, -64]], { w: 6 }); stroke(ctx, [[104, -110], [96, -64]], { w: 6 });
  ctx.restore();
}
function poste(ctx, x, y, h = 520) {
  stroke(ctx, [[x, y], [x, y - h]], { w: 9 });
  stroke(ctx, quad([x, y - h], [x + 10, y - h - 40], [x + 46, y - h - 34], 8), { w: 7 });
  shape(ctx, [[x + 30, y - h - 34], [x + 62, y - h - 34], [x + 56, y - h - 2], [x + 36, y - h - 2]], '#f6e7b0', { w: 5 });
}
function tree(ctx, x, y, h = 330, t = 0) {
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 18 });
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 9, color: '#8a6440' });
  const sw = Math.sin(t * 1.2 + x) * 4;
  shape(ctx, ell(x + sw, y - h * 0.86, 120, 92, 36), '#7fa66a', { w: 7 });
  shape(ctx, ell(x - 60 + sw, y - h * 0.76, 70, 56, 24), '#8db678', { w: 5 });
}
// casario ao fundo (sobrados + o prédio alto do Excelsior Hotel, de 1931)
function casario(ctx, y = FLOOR, light = 0) {
  const tone = (a, b) => light ? b : a;
  const blds = [[-260, 230, 300, '#e9dcc4', '#f6e3bd'], [-20, 200, 250, '#dcd0bb', '#efdcb5'], [190, 260, 620, '#e3d7c3', '#f4e2bf'], [460, 210, 280, '#e8d6c0', '#f7e0bc'], [680, 240, 330, '#dfd3be', '#f1ddb8'], [930, 260, 270, '#e6d9c2', '#f5e1bb'], [1200, 240, 300, '#dcd0bb', '#efdcb5']];
  for (const [x, w, h, a, b] of blds) {
    shape(ctx, rrect(x, y - h, w, h, 4), tone(a, b), { w: 6 });
    const rows = Math.floor((h - 70) / 95), cols = Math.max(2, Math.floor(w / 80));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wx = x + (c + 0.5) * w / cols - 16, wy = y - h + 40 + r * 95;
      fillPoly(ctx, rrect(wx, wy, 32, 52, 14), light ? 'rgba(120,90,60,0.35)' : 'rgba(80,80,90,0.32)');
    }
    stroke(ctx, [[x - 8, y - h], [x + w + 8, y - h]], { w: 7, taper: false });
  }
}
function umbrella(ctx, x, y, s, open = 1, col = '#3d3a44') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stroke(ctx, [[0, 0], [0, -150]], { w: 6 });
  const w = 30 + 110 * open, h = 20 + 50 * open;
  shape(ctx, quad([-w, -150], [0, -150 - h * 2], [w, -150], 18).concat([[w * 0.5, -142], [0, -150], [-w * 0.5, -142]]), col, { w: 6 });
  ctx.restore();
}

// ---------- recorte de jornal (texto do índice do PHC, sem inventar o corpo) ----------
function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryL; }
  if (cur) lines.push(cur); return lines;
}
function clipping(ctx, x, y, rot, s, o) {
  if (s <= 0.01) return;
  const w = o.w; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `${o.headSize}px Jornal`;
  const hl = o.head ? wrap(ctx, o.head, w - 130) : [];
  const lh = o.headSize * 1.1;
  const mastH = 120, headTop = mastH + 56;
  const bodyN = o.bodyLines ?? 5;
  const h = headTop + hl.length * lh + bodyN * 30 + (o.quote ? 90 : 0) + 70;
  const pts = []; const sd = o.seed || 1;
  const jag = (i, k) => (hash(i * 3.7 + sd * 11 + k) - 0.5) * 16;
  for (let i = 0; i <= 24; i++) pts.push([-w / 2 + (w * i) / 24, jag(i, 1)]);
  for (let i = 1; i <= 24; i++) pts.push([w / 2 + jag(i, 2), (h * i) / 24]);
  for (let i = 23; i >= 0; i--) pts.push([-w / 2 + (w * i) / 24, h + jag(i, 3)]);
  for (let i = 23; i >= 1; i--) pts.push([-w / 2 + jag(i, 4), (h * i) / 24]);
  fillPoly(ctx, pts.map(([a, b]) => [a + 16, b + 20]), 'rgba(50,30,10,0.22)');
  shape(ctx, pts, NEWS, { w: 5, jit: 0.8 });
  for (let i = 0; i < 7; i++) fillPoly(ctx, ell(-w / 2 + 60 + hash(i * 5 + sd) * (w - 120), 40 + hash(i * 9 + sd) * (h - 80), 30 + hash(i) * 40, 20 + hash(i * 2) * 30, 18), 'rgba(170,120,50,0.08)');
  ctx.fillStyle = '#231d18'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${o.mastSize || 70}px Jornal`; ctx.fillText(o.mast, 0, 62);
  stroke(ctx, [[-w / 2 + 34, mastH - 18], [w / 2 - 34, mastH - 18]], { w: 3, taper: false, jit: 0.3 });
  stroke(ctx, [[-w / 2 + 34, mastH - 8], [w / 2 - 34, mastH - 8]], { w: 2, taper: false, jit: 0.3 });
  ctx.font = '28px JornalI'; ctx.fillStyle = '#4a3d30'; ctx.fillText(o.date, 0, mastH + 16);
  ctx.font = `${o.headSize}px Jornal`; ctx.fillStyle = '#16110d';
  hl.forEach((ln, i) => ctx.fillText(ln, 0, headTop + lh * (i + 0.5)));
  if (o.hl > 0 && hl.length) {
    const hy0 = headTop - 10, hy1 = headTop + hl.length * lh + 6;
    const box = rrect(-w / 2 + 26, hy0 - 6, w - 52, hy1 - hy0 + 18, 40); const all = box.concat(box.slice(0, 6));
    stroke(ctx, all.slice(0, Math.max(2, Math.floor(all.length * o.hl))), { w: 10, color: ORANGE, alpha: 0.9, seed: 77, taper: false });
  }
  const by = headTop + hl.length * lh + 34;
  for (let c = 0; c < 2; c++) for (let i = 0; i < bodyN; i++) {
    const x0 = -w / 2 + 40 + c * (w / 2 - 20), x1 = x0 + w / 2 - 60 - (i === bodyN - 1 ? 90 : 0);
    stroke(ctx, [[x0, by + i * 30], [x1, by + i * 30]], { w: 6, color: '#8b7d68', alpha: 0.55, taper: false, jit: 0.4, seed: 300 + c * 20 + i });
  }
  if (o.quote) { // trecho citado, com marcador
    const qy = by + bodyN * 30 + 30;
    ctx.font = `${o.quoteSize || 50}px JornalI`; ctx.fillStyle = '#16110d'; ctx.fillText(o.quote, 0, qy);
    const qw = ctx.measureText(o.quote).width;
    if (o.qhl > 0) { const box = rrect(-qw / 2 - 30, qy - 44, qw + 60, 88, 40); const all = box.concat(box.slice(0, 6)); stroke(ctx, all.slice(0, Math.max(2, Math.floor(all.length * o.qhl))), { w: 10, color: ORANGE, alpha: 0.9, seed: 79, taper: false }); }
  }
  ctx.restore();
}
const COR42 = { w: 860, mast: 'CORREIO DO CEARÁ', mastSize: 62, date: 'Fortaleza · janeiro de 1942', head: 'População celebra inverno com grande satisfação', headSize: 72, bodyLines: 4, seed: 4 };
const UNI42 = { w: 760, mast: 'UNITÁRIO', mastSize: 66, date: 'Fortaleza · janeiro de 1942', head: 'Alegria com os prenúncios da estação chuvosa', headSize: 54, bodyLines: 3, seed: 7 };
const POVO42 = { w: 860, mast: 'O POVO', mastSize: 84, date: 'Fortaleza · 30 de janeiro de 1942', head: '', headSize: 60, bodyLines: 6, seed: 11, quote: '“...alegres circunstantes...”', quoteSize: 56 };

// ---------- montagem dos planos sobre a fala ----------
// fronteiras (s, globais): um pouco antes de cada frase-chave começar
// corte entre planos: ~0,3 s antes da frase, sem invadir a fala anterior
const CUT = (i, d = 0.3) => Math.max(FE(i - 1) + 0.03, F(i) - d);
const B = [0, CUT(1), CUT(2, 0.35), CUT(3), CUT(4), CUT(5), CUT(6), CUT(10, 0.45), CUT(11), Math.max(CUT(13, 0.35), wordT(12, /vaia/) + 1.5), CUT(14), CUT(15, 0.35), CUT(18, 0.4), CUT(19, 0.4), CUT(21, 0.45)];
const DUR = Math.round((FE(21) + 1.1) * 30) / 30;   // ~1 s de respiro final com a assinatura
B.push(DUR);
const S = [];
const at = (i, tg) => tg - B[i];            // tempo global -> local do plano i
const praca = (ctx, t, o = {}) => {        // a praça (cenário do 1º e do último plano)
  sky(ctx, o.warm ?? 0.4, o.grey ?? 0);
  casario(ctx, FLOOR - 40, o.warm > 0.5);
  ground(ctx, FLOOR, o.wet ? 'rgba(120,120,125,0.18)' : 'rgba(170,140,100,0.16)');
  fillPoly(ctx, [[-3000, FLOOR - 40], [4000, FLOOR - 40], [4000, FLOOR], [-3000, FLOOR]], 'rgba(150,130,100,0.18)');
  coluna(ctx, 300, FLOOR, 1, t);
  poste(ctx, 760, FLOOR, 500); poste(ctx, -120, FLOOR, 500);
  tree(ctx, 1020, FLOOR, 360, t);
  bench(ctx, 620, FLOOR);
};

// 1 GANCHO — "Uma multidão em Fortaleza já vaiou o sol." — título forte desde o 1º quadro; o sol leva a vaia
S.push({
  still: 2.4,
  cam: K({ x: 540, y: 900, z: 1.0 }, [[0, {}], [3.4, { y: 880, z: 1.04 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.6);
    const tw = at(0, wordT(0, /vaiou/));
    sunC(ctx, 590, 745, 130, t, { face: t > tw + 0.2 ? 'shock' : 'calm', glow: 0.6, blink: blink(t, 4) });
    for (let i = 0; i < 3; i++) {
      const u = clamp((t - tw - 0.05 - i * 0.12) / 1.6); if (u <= 0) continue;
      ctx.save(); ctx.globalAlpha = Math.min(1, u * 4) * (1 - Math.max(0, u - 0.75) * 4);
      handText(ctx, 'UUUU', 280 + i * 220, 1120 - u * 280 - i * 30, { size: 70 - i * 6, color: '#fffdf7', outline: 9, outlineColor: C.ink, rot: -0.08 + i * 0.08 });
      ctx.restore();
    }
    ground(ctx, FLOOR, 'rgba(170,140,100,0.16)');
    casario(ctx, FLOOR - 40, true);
    // título do gancho: visível e legível já no quadro 0 (só um leve assentar)
    const k = 1; const dy = 8 * (1 - seg(t, 0, 0.5, 'out'));
    ctx.save(); ctx.globalAlpha = k;
    handText(ctx, 'FORTALEZA JÁ', 540, 300 + dy, { size: 104, color: '#fffdf7', outline: 12, outlineColor: C.ink, rot: -0.02 });
    handText(ctx, 'VAIOU O SOL', 540, 425 + dy, { size: 128, color: '#ffe21a', outline: 13, outlineColor: C.ink, rot: -0.02 });
    stroke(ctx, [[250, 500], [250 + 580 * seg(t, 0.15, 0.9, 'inOut'), 496]], { w: 9, color: ORANGE, taper: false });
    ctx.restore();
  },
});

// 2 "Parece lenda, mas saiu no jornal. E o final é a melhor parte." — a praça em 1942; empurra devagar pra Coluna da Hora
S.push({
  still: 2.6,
  cam: K({ x: 560, y: 820, z: 0.92 }, [[0, {}], [5.2, { x: 470, y: 780, z: 1.05 }, 'sine']]),
  draw(ctx, t) {
    praca(ctx, t, { warm: 0.35 });
    const w1 = walk(t, 4.2, 0.35);
    drawStick(ctx, { ...SEU, x: 760 - t * 26, y: hipY(0.8), s: 0.8, ...w1, face: 'neutral', look: [-1, 0], blink: blink(t, 1) });
    drawStick(ctx, { ...DONA, x: 120 + t * 20, y: hipY(0.76), s: 0.76, ...walk(t + 1, 4, 0.3), face: 'smile', look: [1, 0], blink: blink(t, 2) });
    const k = seg(t, 0.3, 1.2, 'out');
    if (k > 0) { ctx.save(); ctx.globalAlpha = k; handText(ctx, 'FORTALEZA · 1942', 560, 330 + (1 - k) * 20, { size: 76, font: 'Jornal', color: '#4a3a2a' }); stroke(ctx, [[330, 380], [330 + 460 * seg(t, 0.7, 1.7, 'inOut'), 380]], { w: 5, color: ORANGE, taper: false }); ctx.restore(); }
  },
});

// 3 "Era trinta de janeiro, e o dia amanheceu chovendo."
S.push({
  still: 2.2,
  cam: K({ x: 540, y: 880, z: 1.0 }, [[0, {}], [3.4, { x: 560, y: 900, z: 1.07 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0, 1);
    cloud(ctx, 260, 330, 130, '#b9bec2'); cloud(ctx, 760, 280, 150, '#c3c7ca'); cloud(ctx, 520, 420, 120, '#aeb4b8');
    casario(ctx, FLOOR - 40, false);
    ground(ctx, FLOOR, 'rgba(120,120,125,0.2)');
    puddle(ctx, 330, FLOOR + 70, 120, t); puddle(ctx, 820, FLOOR + 110, 90, t + 0.3);
    // folhinha do calendário presa no poste
    poste(ctx, 160, FLOOR, 520);
    const k = pop(t, 0.25, 0.6, 'springSoft');
    ctx.save(); ctx.translate(250, 640); ctx.rotate(-0.04); ctx.scale(k, k);
    shape(ctx, rrect(-10, 0, 260, 300, 10), '#fffdf7', { w: 7 });
    fillPoly(ctx, rrect(-10, 0, 260, 70, 10), '#c44b3b');
    ctx.font = '40px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fffdf7'; ctx.fillText('JANEIRO', 120, 37);
    ctx.font = '150px Jornal'; ctx.fillStyle = C.ink; ctx.fillText('30', 120, 175);
    ctx.font = '36px Jornal'; ctx.fillText('1942', 120, 265);
    ctx.restore();
    drawStick(ctx, { ...SEU, hat: null, hair: 'slick', x: 700, y: hipY(), armR: [2.75, 0.25], armL: [-0.3, 0.2], face: 'neutral', look: [-0.3, -0.8], blink: blink(t, 3) });
    umbrella(ctx, 770, 860, 1.0, seg(t, 0.6, 1.4, 'out'));
    rain(ctx, t, 1);
  },
});

// 4 "No Ceará, chuva é boa notícia." — gente feliz debaixo da chuva
S.push({
  still: 1.4,
  cam: K({ x: 540, y: 920, z: 1.06 }, [[0, {}], [2.6, { x: 540, y: 900, z: 1.0 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.1, 1);
    cloud(ctx, 300, 300, 150, '#b9bec2'); cloud(ctx, 820, 360, 130, '#c3c7ca');
    ground(ctx, FLOOR, 'rgba(120,120,125,0.2)');
    puddle(ctx, 560, FLOOR + 90, 170, t);
    // planta brotando
    const g = seg(t, 0.3, 1.8, 'out');
    stroke(ctx, [[900, FLOOR], [900, FLOOR - 120 * g]], { w: 7, color: '#4f8a3e' });
    if (g > 0.3) { shape(ctx, ell(870, FLOOR - 100 * g, 30 * g, 14 * g, 16, -0.5), '#7fb35a', { w: 5 }); shape(ctx, ell(932, FLOOR - 120 * g, 30 * g, 14 * g, 16, 0.5), '#7fb35a', { w: 5 }); }
    drawStick(ctx, { ...DONA, x: 330, y: hipY(), ...POSE.armsUp, face: 'happy', look: [0, -1], blink: 0 });
    const j = Math.max(0, Math.sin(clamp((t - 0.8) / 0.5) * Math.PI)) * 40;
    drawStick(ctx, { ...MENINO, x: 590, y: hipY(0.72) - j, ...POSE.armsUp, face: 'laugh', look: [0, -0.6], blink: 0 });
    drawStick(ctx, { ...SEU, x: 760, y: hipY(), armL: [-1.3, -0.2], armR: [1.3, 0.2], face: 'smile', look: [-0.6, -0.8], blink: blink(t, 6) });
    rain(ctx, t, 0.9);
  },
});

// 5 "Naquele mês, os jornais festejavam o inverno, a estação das chuvas." — páginas do acervo
S.push({
  still: 2.8,
  cam: K({ x: 540, y: 760, z: 1.0 }, [[0, {}], [4.6, { x: 540, y: 740, z: 1.06 }, 'sine']]),
  draw(ctx, t) {
    fillPoly(ctx, ell(540, 760, 470, 470, 60), '#dfe6e8');
    clipping(ctx, 560, 300 + (1 - pop(t, 0.9, 0.7, 'out')) * 40, 0.05, 0.78 * pop(t, 0.9, 0.6, 'out'), { ...UNI42, hl: 0 });
    const k = pop(t, 0.1, 0.7, 'out');
    clipping(ctx, 500, 430 + (1 - k) * 40, -0.03, 0.92 * k, { ...COR42, hl: seg(t, at(4, wordT(4, /festejavam/)), at(4, wordT(4, /festejavam/)) + 0.9, 'inOut') });
  },
});

// 6 "Na Praça do Ferreira, muita gente olhava para o céu."
const crowd = (ctx, t, o = {}) => {
  const look = o.look || [0, -1]; const boo = o.boo || 0; const bt = o.bt ?? 0;
  const P = (base, x, s, i, extra = {}) => {
    const b = clamp((boo - i * 0.06) * 3);
    const pose = b > 0.5 ? CUP : (extra.pose || POSE.idle);
    const bob = b > 0.5 ? Math.sin((t + i) * 9) * 4 : 0;
    drawStick(ctx, { ...base, x, y: hipY(s) + bob, s, ...pose, face: b > 0.5 ? 'neutral' : (extra.face || 'neutral'), faceO: b > 0.5 ? BOO : null, look, blink: b > 0.5 ? 0 : blink(t, i + 2), lean: b > 0.5 ? -0.05 : 0 });
  };
  P(PROF, 170, 0.94, 0, { pose: { armL: [-0.9, -1.3], armR: [0.9, 1.3] } });
  P(MOCA, 360, 0.9, 1);
  P(SEU, 560, 1.0, 2, { pose: POSE.hips });
  P(MENINO, 720, 0.72, 3);
  P(MOCO, 880, 0.96, 4, { pose: POSE.crossed });
};
S.push({
  still: 2.0,
  cam: K({ x: 540, y: 980, z: 1.08 }, [[0, {}], [3.6, { x: 540, y: 880, z: 1.0 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.05, 1);
    cloud(ctx, 200, 250, 150, '#b9bec2'); cloud(ctx, 700, 200, 170, '#c3c7ca');
    casario(ctx, FLOOR - 40, false);
    ground(ctx, FLOOR, 'rgba(120,120,125,0.18)');
    coluna(ctx, -10, FLOOR, 0.9, t);
    rain(ctx, t, clamp(1 - t / 2.5) * 0.6);
    crowd(ctx, t, { look: [0.1, -1] });
  },
});

// 7 "O sol tentou aparecer. Uma vez. Outra vez. E as nuvens voltavam." — o céu, plano longo
S.push({
  still: at(6, F(7)) + 0.5,
  cam: K({ x: 540, y: 700, z: 1.0 }, [[0, {}], [6.0, { x: 540, y: 690, z: 1.08 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.1, 1, FLOOR + 340);
    // aberturas: "Uma vez" e "Outra vez"; fecha em "E as nuvens voltavam"
    const o1 = seg(t, at(6, F(7)) - 0.3, at(6, F(7)) + 0.3, 'inOut') * (1 - seg(t, at(6, F(8)) - 0.35, at(6, F(8)) - 0.05, 'inOut'));
    const o2 = seg(t, at(6, F(8)) - 0.05, at(6, F(8)) + 0.45, 'inOut') * (1 - seg(t, at(6, F(9)) + 0.1, at(6, F(9)) + 0.9, 'inOut'));
    const try0 = seg(t, 0.3, 1.2, 'inOut') * (1 - seg(t, 1.2, 1.7, 'inOut')) * 0.35;
    const open = Math.max(o1, o2 * 1.1, try0);
    const sx = 540 + (o2 > o1 ? 70 : -40);
    sunC(ctx, sx, 640, 150, t, { face: open > 0.3 ? 'hope' : 'calm', glow: 0.3 + 0.4 * open, blink: blink(t, 9) });
    const g = open * 330;
    cloud(ctx, 300 - g, 600, 180, '#b3b9bd'); cloud(ctx, 790 + g, 660, 190, '#c0c5c8');
    cloud(ctx, 540, 860 + open * 160, 170, '#aab0b4'); cloud(ctx, 560 - g * 0.3, 430 - open * 120, 150, '#c6cacc');
    ground(ctx, FLOOR + 380); casario(ctx, FLOOR + 340, false);
  },
});

// 8 "Até que ele venceu as nuvens, e brilhou." — as nuvens se abrem e a luz esquenta
S.push({
  still: 2.4,
  cam: K({ x: 540, y: 760, z: 1.06 }, [[0, {}], [3.2, { x: 540, y: 760, z: 0.96 }, 'sine']]),
  draw(ctx, t) {
    const tb = at(7, wordT(10, /brilhou/));
    const w = seg(t, 0.4, tb + 0.4, 'inOut');
    sky(ctx, w, 1 - w, FLOOR + 40);
    const sh = seg(t, tb - 0.2, tb + 0.5, 'out');
    sunC(ctx, 600, 470, 150 + 18 * sh, t, { face: sh > 0.5 ? 'proud' : 'hope', glow: 0.4 + 0.8 * w, rays: 0.6 + 0.6 * sh });
    if (sh > 0) for (let i = 0; i < 3; i++) { const a = i * 2.1 + t; const r = 260 + (t * 120 + i * 90) % 280; const s2 = 0.5 + 0.5 * Math.sin(t * 5 + i); dot(ctx, 540 + Math.cos(a) * r, 560 + Math.sin(a) * r, 6 * s2 * sh, '#fff3b0'); }
    const g = w * 760;
    cloud(ctx, 240 - g, 560, 190, '#b3b9bd'); cloud(ctx, 840 + g, 600, 200, '#c0c5c8');
    cloud(ctx, 540 - g * 0.2, 860 + w * 400, 180, '#aab0b4');
    casario(ctx, FLOOR + 40, w > 0.5); ground(ctx, FLOOR + 80, 'rgba(170,140,100,0.16)');
  },
});

// 9 "E a praça respondeu, com uma vaia." — o único pico do vídeo; a câmera sobe com o "UUU" até o sol
S.push({
  still: null,
  cam: null, // definido abaixo (depende do tempo da palavra)
  draw(ctx, t) {
    const tv = at(8, wordT(12, /vaia/));
    sky(ctx, 1, 0);
    sunC(ctx, 790, 170, 150, t, { face: t > tv + 0.9 ? 'shock' : 'proud', glow: 1, rays: 1.1 });
    casario(ctx, FLOOR - 40, true);
    ground(ctx, FLOOR, 'rgba(170,140,100,0.16)');
    coluna(ctx, -10, FLOOR, 0.9, t);
    crowd(ctx, t, { look: [0.1, -1], boo: clamp((t - tv + 0.12) / 0.4) });
    for (let i = 0; i < 6; i++) {
      const u = clamp((t - tv - 0.1 - i * 0.1) / 2.2); if (u <= 0) continue;
      ctx.save(); ctx.globalAlpha = Math.min(1, u * 5) * (1 - Math.max(0, u - 0.8) * 5);
      handText(ctx, i % 2 ? 'UUUU' : 'UUUUU', 180 + (i % 3) * 330 + (i > 2 ? 120 : 0), 760 - u * 760, { size: 70 + (i % 2) * 8, color: '#fffdf7', outline: 9, outlineColor: C.ink, rot: -0.1 + (i % 3) * 0.1 });
      ctx.restore();
    }
  },
});

// 10 "Um repórter do jornal O Povo passava por ali."
S.push({
  still: 1.8,
  cam: K({ x: 540, y: 880, z: 1.0 }, [[0, {}], [3.0, { x: 600, y: 880, z: 1.05 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.95, 0);
    casario(ctx, FLOOR - 40, true);
    ground(ctx, FLOOR, 'rgba(170,140,100,0.16)');
    const stop = seg(t, 0, 1.5, 'out');
    const x = 120 + stop * 520;
    const wk = t < 1.5 ? walk(t, 6, 0.4 * (1 - stop)) : {};
    const writing = t > 1.6;
    drawStick(ctx, {
      ...REP, x, y: hipY(), ...POSE.idle, ...wk, ...(writing ? { armL: [-0.9, -1.4], armR: [0.7, 1.2 + Math.sin(t * 14) * 0.12] } : {}),
      face: writing ? 'smile' : 'neutral', look: writing ? [0.2, 0.6] : [-0.4, -0.5], blink: blink(t, 5),
      prop: writing ? (c, hd) => { const p = hd.L.p; shape(c, rrect(p[0] - 4, p[1] - 50, 70, 90, 6), '#fffdf7', { w: 5 }); for (let i = 0; i < 3; i++) stroke(c, [[p[0] + 8, p[1] - 30 + i * 20], [p[0] + 52, p[1] - 30 + i * 20]], { w: 3, alpha: 0.5 }); } : null,
    });
    // ao fundo, a multidão ainda vaiando, pequena
    for (let i = 0; i < 4; i++) drawStick(ctx, { ...[SEU, MOCA, MOCO, PROF][i], x: 860 + i * 70 - 120, y: hipY(0.5, FLOOR - 30), s: 0.5, ...CUP, faceO: BOO, look: [0, -1], blink: 0 });
  },
});

// 11 "Na edição daquele mesmo dia, chamou a multidão de 'alegres circunstantes'." — página recriada, sem manchete inventada
S.push({
  still: 3.4,
  cam: K({ x: 540, y: 820, z: 1.0 }, [[0, {}], [4.8, { x: 540, y: 820, z: 1.07 }, 'sine']]),
  draw(ctx, t) {
    fillPoly(ctx, ell(540, 820, 470, 470, 60), '#f7e6c0');
    const k = pop(t, 0.05, 0.7, 'out');
    const tq = at(10, wordT(14, /alegres/));
    clipping(ctx, 540, 260 + (1 - k) * 40, -0.02, k, { ...POVO42, qhl: seg(t, tq - 0.1, tq + 0.9, 'inOut') });
  },
});

// 12 "E o sol? Não foi embora. Quem foi embora foi a multidão." — tilt do sol pra praça esvaziando
S.push({
  still: 3.6,
  cam: null,
  draw(ctx, t) {
    const tq = at(11, F(17));
    sky(ctx, 1, 0);
    sunC(ctx, 790, -120, 160, t, { face: t < at(11, F(16)) - 0.1 ? 'calm' : 'smug', glow: 1, rays: 1.1, blink: blink(t, 11) });
    casario(ctx, FLOOR - 40, true);
    ground(ctx, FLOOR, 'rgba(170,140,100,0.16)');
    bench(ctx, 540, FLOOR + 10);
    const u = seg(t, tq - 0.2, tq + 1.7, 'in');
    const L0 = [[SEU, 470, -1, 1.0], [MOCA, 330, -1, 0.9], [MOCO, 640, 1, 0.96], [MENINO, 760, 1, 0.72], [PROF, 210, -1, 0.94]];
    L0.forEach(([c, x, d, s], i) => {
      const uu = clamp(u * 1.2 - i * 0.05);
      const wk = uu > 0 ? walk(t + i, 7, 0.45) : POSE.idle;
      drawStick(ctx, { ...c, x: x + d * uu * 800, y: hipY(s), s, ...wk, face: uu > 0 ? 'whistle' : 'neutral', sweat: uu > 0 ? 0.9 : 0, look: uu > 0 ? [d, 0] : [0, -1], blink: blink(t, i) });
    });
  },
});

// 13 "E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol." — a mesma praça, de 1942 a hoje
S.push({
  still: 3.6,
  cam: K({ x: 540, y: 840, z: 1.0 }, [[0, {}], [5.4, { x: 520, y: 820, z: 1.06 }, 'sine']]),
  draw(ctx, t) {
    const td = at(12, wordT(18, /hoje/));
    const m = seg(t, td - 0.2, td + 0.9, 'inOut');
    praca(ctx, t, { warm: 0.8 });
    sunC(ctx, 820, 380, 100, t, { face: t > at(12, wordT(18, /vaiou/)) ? 'wink' : 'calm', glow: 0.7, blink: blink(t, 13) });
    // "1942" vira "HOJE" na placa
    ctx.save(); ctx.translate(560, 560); ctx.rotate(-0.03);
    shape(ctx, rrect(-150, -60, 300, 120, 14), '#fffdf7', { w: 7 });
    ctx.font = '78px Jornal'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 1 - m; ctx.fillStyle = C.ink; ctx.fillText('1942', 0, 6);
    ctx.globalAlpha = m; ctx.font = '70px CapFont'; ctx.fillStyle = '#c44b3b'; ctx.fillText('HOJE', 0, 6);
    ctx.restore();
    // gente de hoje e de ontem olhando o sol e rindo
    drawStick(ctx, { ...MOCA, hair: 'side', x: 470, y: hipY(0.9), s: 0.9, armR: [2.5, 0.2], face: 'laugh', look: [1, -0.8], blink: 0 });
    drawStick(ctx, { ...MOCO, hat: null, hair: 'spiky', outfit: 'sweater', color: '#3d7a5a', x: 640, y: hipY(0.94), s: 0.94, ...POSE.hips, face: 'smile', look: [1, -0.8], blink: blink(t, 4) });
    drawStick(ctx, { ...MENINO, hat: null, hair: 'curly', x: 790, y: hipY(0.7), s: 0.7, ...POSE.armsUp, face: 'happy', look: [0.6, -1], blink: 0 });
  },
});

// 14 CTA: "E na sua cidade, qual é a história que todo mundo conta? Conte pra gente nos comentários."
S.push({
  still: 3.2,
  cam: K({ x: 540, y: 900, z: 1.04 }, [[0, {}], [5.4, { x: 540, y: 900, z: 1.0 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, 0.7);
    tree(ctx, 900, FLOOR, 420, t); tree(ctx, 120, FLOOR, 380, t + 2);
    ground(ctx, FLOOR, 'rgba(170,140,100,0.16)');
    bench(ctx, 540, FLOOR, 1.15);
    const talk = Math.sin(t * 9) > 0.2 && t < at(13, FE(19)) ? 'smile' : 'smile';
    drawStick(ctx, { ...VO, x: 470, y: hipY() - 40, ...POSE.idle, legL: [-1.4, 1.4], legR: [-1.2, 1.3], armR: [1.8 + Math.sin(t * 3) * 0.2, -0.4], face: talk, look: [0.6, 0], blink: blink(t, 7) });
    drawStick(ctx, { ...NETA, x: 660, y: hipY(0.7) - 30, s: 0.7, ...POSE.cheeks, legL: [-1.4, 1.4], legR: [-1.2, 1.3], face: 'love', look: [-0.6, 0], blink: blink(t, 8) });
    // balão com o sol vaiado: a história que se conta
    const k = pop(t, 0.6, 0.6, 'springSoft');
    if (k > 0.01) {
      ctx.save(); ctx.translate(470, 470); ctx.scale(k, k);
      shape(ctx, ell(0, 0, 230, 150, 50), '#fffdf7', { w: 7 });
      shape(ctx, [[-40, 130], [-10, 140], [-70, 220]], '#fffdf7', { w: 6 });
      sunC(ctx, -60, 0, 62, t, { face: 'shock', glow: 0, rays: 0.6 });
      handText(ctx, 'UUU', 110, -10, { size: 52, color: C.ink, rot: -0.1 });
      ctx.restore();
    }
    // ícone de comentário quando ele pede pra contar
    const kc = pop(t, at(13, F(20)), 0.5, 'springSoft');
    if (kc > 0.01) {
      ctx.save(); ctx.translate(760, 700); ctx.scale(kc, kc);
      shape(ctx, rrect(-100, -70, 200, 130, 30), '#ffe9a8', { w: 7 });
      shape(ctx, [[-40, 56], [0, 60], [-60, 110]], '#ffe9a8', { w: 6 });
      for (let i = 0; i < 3; i++) dot(ctx, -50 + i * 50, -6, 13 + 3 * Math.sin(t * 6 + i), C.ink);
      ctx.restore();
    }
  },
});

// 15 ASSINATURA — volta à praça do 1º plano (loop), card do Portal
S.push({
  still: 1.8,
  cam: K({ x: 560, y: 820, z: 0.94 }, [[0, {}], [3.5, { x: 540, y: 820, z: 0.92 }, 'sine']]),
  draw(ctx, t) {
    praca(ctx, t, { warm: 0.6 });
    sunC(ctx, 880, 360, 90, t, { face: 'calm', glow: 0.6, blink: blink(t, 15) });
  },
});

// câmeras que dependem de tempos de palavra
{
  const tv = at(8, wordT(12, /vaia/));
  S[8].cam = K({ x: 540, y: 900, z: 1.0 }, [[0, {}], [tv - 0.05, { x: 540, y: 880, z: 1.02 }, 'sine'], [tv + 0.25, { z: 1.08 }, 'out'], [tv + 0.6, {}], [tv + 1.9, { y: 330, z: 1.0 }, 'sine'], [9, {}]]);
  S[8].shakes = [[tv + 0.05, 0.35]];
  S[8].still = tv + 0.6;
  const t1 = at(11, F(16)), t2 = at(11, F(17));
  S[11].cam = K({ x: 540, y: -110, z: 1.0 }, [[0, {}], [t2 - 0.75, { y: -80 }, 'sine'], [t2 + 0.2, { x: 540, y: 800, z: 0.8 }, 'sine'], [9, { y: 810, z: 0.82 }, 'sine']]);
}
S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });

// transições: dissolves e drifts lentos; um push na virada para a vaia
const D = (tw = 0.38) => ({ type: 'dissolve', tw });
const TRANS = [D(0.3), D(0.35), D(0.3), { type: 'push', tw: 0.32 }, D(0.35), D(0.4), { type: 'drift', tw: 0.4 }, { type: 'push', tw: 0.26 }, D(0.32), { type: 'pushUp', tw: 0.32 }, D(0.35), D(0.4), { type: 'drift', tw: 0.38 }, D(0.4)];

// ---------- legendas karaokê (1–4 palavras por bloco, saindo de words.json) ----------
const SHOW = { 'mil novecentos e quarenta e dois,': '1942,', 'trinta': '30' };
function blocks() {
  const out = [];
  const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const fis = Object.keys(byF).map(Number).sort((a, b) => a - b);
  for (const fi of fis) {
    if (fi === 21) continue; // a assinatura fica no card
    let ws = byF[fi].map(w => ({ ...w }));
    // junta "mil novecentos e quarenta e dois," num token "1942,"
    const i0 = ws.findIndex(w => w.w === 'mil');
    if (i0 >= 0) { const j = ws.findIndex(w => w.w === 'dois,'); ws.splice(i0, j - i0 + 1, { w: '1942,', t0: ws[i0].t0, t1: ws[j].t1, f: fi }); }
    ws = ws.map(w => ({ ...w, w: (SHOW[w.w] || w.w).toUpperCase() }));
    // quebra em orações (pontuação) e cada oração em blocos de 1–4 palavras por programação dinâmica:
    // blocos equilibrados (~12–16 letras), sem terminar em palavra de ligação
    const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'DAS', 'DOS', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PARA', 'PRA', 'É', 'EM', 'NOS', 'COMO', 'FOI', 'POR']);
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w)) { clauses.push(c); c = []; } });
    if (c.length) clauses.push(c);
    for (let i = clauses.length - 2; i >= 0; i--) if (clauses[i].length === 1 && !/[.?!]$/.test(clauses[i][0].w)) clauses.splice(i, 2, clauses[i].concat(clauses[i + 1]));
    for (const cl of clauses) {
      const n = cl.length; const best = Array(n + 1).fill(null); best[0] = { cost: 0, cuts: [] };
      for (let i = 1; i <= n; i++) for (let k = 1; k <= Math.min(4, i); k++) {
        const prev = best[i - k]; if (!prev) continue;
        const blk = cl.slice(i - k, i); const len = blk.reduce((a, x) => a + x.w.length, 0) + k - 1;
        let cost = Math.pow(len - 14, 2) * 0.15 + (len > 22 ? 400 : 0);
        if (i < n && FUNC.has(blk[k - 1].w)) cost += 60;
        if (k === 1 && n > 1) cost += 60;
        cost += 5;
        const tot = prev.cost + cost;
        if (!best[i] || tot < best[i].cost) best[i] = { cost: tot, cuts: [...prev.cuts, i] };
      }
      let a = 0; for (const b of best[n].cuts) { out.push(cl.slice(a, b)); a = b; }
    }
  }
  return out.map((ws, i, arr) => {
    const t0 = ws[0].t0 - 0.06; const endSpeech = ws[ws.length - 1].t1;
    const nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.06 : 99;
    const t1 = nx - endSpeech < 0.7 ? nx : endSpeech + 0.45;
    return { t0, t1, words: ws.map(w => ({ w: w.w, t0: w.t0, t1: w.t1 })) };
  });
}
const KARA = blocks();
const CAPS = [];

// ---------- selo da série + assinatura do Portal ----------
const SIGN_T = B[14] + 0.25;
function OVER(g, t) {
  // selo "HISTÓRIAS DO ACERVO #2" com triskle, discreto no alto
  {
    const x = core.SAFE.left + 8, y = core.SAFE.top + 18, h = 60;
    g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const t1 = 'HISTÓRIAS DO ACERVO', t2 = '#2';
    const w1 = g.measureText(t1).width, w2 = g.measureText(t2).width; const w = 70 + w1 + 12 + w2 + 26;
    g.globalAlpha = 0.92; L.setFrame(0); L.INK.seed = 100;
    g.fillStyle = 'rgba(20,14,10,0.22)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 30); g.fill();
    g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke();
    core.triskle(g, x + 36, y + h / 2, 22, '#b8782e', 5.5);
    g.fillStyle = C.ink; g.fillText(t1, x + 62, y + h / 2 + 1); g.fillStyle = '#c44b3b'; g.fillText(t2, x + 62 + w1 + 12, y + h / 2 + 1);
    g.restore();
  }
  if (t < SIGN_T) return;
  const k = EASE.out(clamp((t - SIGN_T) / 0.7));
  const w = 820, h = 190, x0 = core.SAFE.left + 20 + w / 2, y0 = 1250;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.35);
  g.translate(x0, y0 + (1 - k) * 30);
  L.setFrame(t); L.INK.seed = 500;
  fillPoly(g, rrect(-w / 2 + 8, 10, w, h, 26), 'rgba(20,14,10,0.22)');
  shape(g, rrect(-w / 2, 0, w, h, 26), '#fffdf7', { w: 6 });
  core.triskle(g, -w / 2 + 95, h / 2, 56, '#b8782e', 10);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '46px CapFont'; g.fillStyle = C.ink; g.fillText('PORTAL DA HISTÓRIA', -w / 2 + 180, 62);
  g.fillText('DO CEARÁ', -w / 2 + 180, 112);
  g.font = '32px "Marker Felt"'; g.fillStyle = '#8a5a2a'; g.fillText('o acervo dos jornais antigos', -w / 2 + 182, 158);
  g.restore();
}

module.exports = { S, TRANS, CAPS, KARA, CUES: [], CARD: null, BADGE: null, MUSIC: {}, OVER, HAND: 0.35, B, DUR, FR, WORDS, at, wordT };
