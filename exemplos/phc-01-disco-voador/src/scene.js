// HISTÓRIAS DO ACERVO #1 — o espião alemão e o disco voador (O Nordeste / Correio do Ceará, 1947–1950)
const E = '../../../engine/v1/lib/';
const L = require(E + 'ink');
const A = require(E + 'anim');
const { drawStick, POSE, walk } = require(E + 'rig');
const PR = require(E + 'props');
const core = require('../../../engine/v1/core');
const { C, stroke, shape, ell, rrect, quad, fillPoly, handText, dot, hash, GlobalFonts } = { ...L, GlobalFonts: require('@napi-rs/canvas').GlobalFonts };
const { K, track, step, seg, pop, blink, clamp, EASE } = A;

GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal'), 'Jornal');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal-italico'), 'JornalI');

const FLOOR = 1180;
const hipY = (s = 1, g = FLOOR) => g - 168 * s;
const ORANGE = '#e07a3c', GOLD = '#d9a45f', NEWS = '#efe2c2';

// ---------- elenco ----------
const SPY = { hat: 'fedora', glasses: 'shades', stache: 'small', outfit: 'suit', color: '#a08a5c', hatColor: '#4d4038', hairColor: '#c9a25a' };
const YANK = { hat: 'cap', capColor: '#3d6fb0', outfit: 'sweater', color: '#c44b3b' };
const ZE = { hat: 'couro', outfit: 'vest', color: '#5b6e4a', stache: 'walrus', hairColor: '#3a2a1c' };
const MARIA = { hair: 'bun', outfit: 'dress', color: '#c8604a', hairColor: '#3a2618' };
const OF1 = { hat: 'kepi', outfit: 'suit', color: '#5c6b3a', stache: 'walrus', hairColor: '#555' };
const OF2 = { hat: 'kepi', outfit: 'suit', color: '#55633a', glasses: 'round' };

// ---------- cenário / adereços ----------
function ground(ctx, y = FLOOR, col = 'rgba(150,105,55,0.13)') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
}
function disk(ctx, x, y, r, color) { fillPoly(ctx, ell(x, y, r, r, 80), color); }
function sparkle(ctx, x, y, s, color = C.yellow) {
  if (s <= 0.01) return;
  const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const r = i % 2 ? 9 * s : 30 * s; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  shape(ctx, pts, color, { w: 4 });
}
// disco voador: (x,y) centro; s escala; t tempo; o.beam, o.tilt
function saucer(ctx, x, y, s, t, o = {}) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3.1) * 8 * (o.bob ?? 1)); ctx.rotate(o.tilt ?? Math.sin(t * 2.3) * 0.05); ctx.scale(s, s * (o.squash ?? 1));
  if (o.beam) fillPoly(ctx, [[-40, 20], [40, 20], [150, 420], [-150, 420]], '#fff6a8', 0.55 * o.beam);
  if (o.glow) disk(ctx, 0, 0, 230, `rgba(255,240,150,${0.35 * o.glow})`);
  shape(ctx, ell(0, -34, 70, 60, 30, 0, Math.PI, Math.PI * 2).concat([[70, -34]]), '#bfe8f2', { w: 7 });
  stroke(ctx, quad([-36, -66], [-20, -84], [4, -88], 8), { w: 5, color: '#ffffff', alpha: 0.8 });
  shape(ctx, ell(0, 0, 170, 44, 50), '#9aa8b4', { w: 8 });
  stroke(ctx, quad([-160, 4], [0, 26], [160, 4], 16), { w: 5, alpha: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 3; const cx = Math.cos(a) * 128; if (Math.sin(a) < -0.1) continue;
    const on = (Math.floor(t * 6) + i) % 2 === 0;
    shape(ctx, ell(cx, 8 + Math.sin(a) * 10, 13, 9, 14), on ? C.yellow : C.red, { w: 3.5 });
  }
  ctx.restore();
}
function briefcase(ctx, x, y, open, t) { // (x,y) = centro da base da maleta
  ctx.save(); ctx.translate(x, y);
  shape(ctx, rrect(-150, -150, 300, 150, 14), '#7a4a2a', { w: 8 });
  stroke(ctx, [[-150, -100], [150, -100]], { w: 4, alpha: 0.5 });
  shape(ctx, rrect(-34, -176, 68, 30, 10), '#5a361f', { w: 6 });
  dot(ctx, -90, -128, 9, '#f2c14e'); dot(ctx, 90, -128, 9, '#f2c14e');
  // tampa abrindo pra trás
  const a = open * 1.9;
  ctx.save(); ctx.translate(-150, -150); ctx.rotate(-a);
  shape(ctx, rrect(0, -44, 300, 44, 10), '#8a5a35', { w: 7 }); stroke(ctx, [[20, -22], [280, -22]], { w: 4, alpha: 0.4 });
  ctx.restore();
  if (open > 0.3) fillPoly(ctx, rrect(-140, -160, 280, 22, 6), '#3b2414', clamp((open - 0.3) * 3));
  ctx.restore();
}
function cloudPuff(ctx, cx, cy, r, color, w = 7) {
  const pts = []; const n = 9; for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * 6.283; const k = 1 + 0.16 * Math.abs(Math.sin(a * n / 2)); pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * 0.78 * k]); }
  shape(ctx, pts, color, { w });
}
function mushroom(ctx, x, y, s) { // y = chão
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, [[-50, 0], [50, 0], [34, -260], [-34, -260]], '#c9b8a0', { w: 7 });
  cloudPuff(ctx, 0, -300, 150, '#e0cdb0');
  cloudPuff(ctx, -60, -330, 70, '#f0dfc4', 5); cloudPuff(ctx, 70, -320, 60, '#f0dfc4', 5);
  cloudPuff(ctx, 0, -10, 110, '#d8c4a6', 6);
  handText(ctx, 'BUM', 0, -300, { size: 70, color: C.red, outline: 8, outlineColor: C.ink, rot: -0.1 });
  ctx.restore();
}
function blueprint(ctx, x, y, w, h, rot, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  fillPoly(ctx, rrect(-w / 2 + 12, -h / 2 + 14, w, h, 6), 'rgba(40,30,20,0.18)');
  shape(ctx, rrect(-w / 2, -h / 2, w, h, 6), '#3f74b8', { w: 7 });
  for (let i = 1; i < 6; i++) stroke(ctx, [[-w / 2 + i * w / 6, -h / 2 + 8], [-w / 2 + i * w / 6, h / 2 - 8]], { w: 2, color: '#ffffff', alpha: 0.18 });
  for (let i = 1; i < 4; i++) stroke(ctx, [[-w / 2 + 8, -h / 2 + i * h / 4], [w / 2 - 8, -h / 2 + i * h / 4]], { w: 2, color: '#ffffff', alpha: 0.18 });
  const sw = w * 0.32;
  stroke(ctx, ell(0, h * 0.05, sw, sw * 0.26, 40), { w: 5, color: '#ffffff', closed: true });
  stroke(ctx, ell(0, h * 0.05 - sw * 0.2, sw * 0.42, sw * 0.36, 30, 0, Math.PI, Math.PI * 2), { w: 5, color: '#ffffff' });
  stroke(ctx, [[-sw, h * 0.32], [sw, h * 0.32]], { w: 3, color: '#ffffff' });
  stroke(ctx, [[-sw, h * 0.28], [-sw, h * 0.36]], { w: 3, color: '#ffffff' }); stroke(ctx, [[sw, h * 0.28], [sw, h * 0.36]], { w: 3, color: '#ffffff' });
  handText(ctx, 'SECRETO', w * 0.27, -h * 0.36, { size: 30, color: '#ffffff', rot: 0.06 });
  ctx.restore();
}
function magnifier(ctx, p, a) {
  ctx.translate(p[0], p[1]); ctx.rotate(-a + Math.PI);
  stroke(ctx, [[0, 0], [0, 70]], { w: 12 });
  shape(ctx, ell(0, 120, 52, 52, 30), 'rgba(200,235,245,0.55)', { w: 8 });
  stroke(ctx, quad([-24, 100], [-18, 86], [-4, 80], 6), { w: 4, color: '#ffffff' });
}
function coqueiro(ctx, x, y, h, t) {
  const top = [x + 40, y - h];
  stroke(ctx, quad([x, y], [x - 20, y - h * 0.5], top, 16), { w: 22 });
  stroke(ctx, quad([x, y], [x - 20, y - h * 0.5], top, 16), { w: 12, color: '#a57a4a' });
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.5 + i) * 0.05; const L0 = 150;
    const e = [top[0] + Math.cos(a) * L0, top[1] + Math.sin(a) * L0 * 0.6 + 50];
    const m = [top[0] + Math.cos(a) * L0 * 0.55, top[1] + Math.sin(a) * L0 * 0.55 - 20];
    stroke(ctx, quad(top, m, e, 12), { w: 26, color: '#4f8a3e' });
    stroke(ctx, quad(top, m, e, 12), { w: 5 });
  }
  dot(ctx, top[0] - 8, top[1] + 14, 14, '#6b4a22'); dot(ctx, top[0] + 14, top[1] + 18, 14, '#6b4a22');
}
function sun(ctx, x, y, r, t) {
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 0.3; stroke(ctx, [[x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18)], [x + Math.cos(a) * (r + 48), y + Math.sin(a) * (r + 48)]], { w: 7, color: '#f2a93b' }); }
  shape(ctx, ell(x, y, r, r, 40), '#ffd84a', { w: 7 });
}
function coluna(ctx, x, y) { // Coluna da Hora (Praça do Ferreira), simplificada
  shape(ctx, rrect(x - 60, y - 40, 120, 40, 4), '#d9cbb0', { w: 7 });
  shape(ctx, [[x - 34, y - 40], [x + 34, y - 40], [x + 28, y - 520], [x - 28, y - 520]], '#ece1c9', { w: 7 });
  shape(ctx, rrect(x - 56, y - 640, 112, 120, 10), '#ece1c9', { w: 7 });
  shape(ctx, ell(x, y - 580, 40, 40, 30), '#fffdf7', { w: 6 });
  stroke(ctx, [[x, y - 580], [x, y - 606]], { w: 5 }); stroke(ctx, [[x, y - 580], [x + 18, y - 574]], { w: 5 });
  shape(ctx, [[x - 40, y - 640], [x + 40, y - 640], [x, y - 690]], '#c9b8a0', { w: 6 });
}
function bench(ctx, x, y) {
  stroke(ctx, [[x - 110, y - 60], [x + 110, y - 60]], { w: 12, color: '#8a5a33' });
  stroke(ctx, [[x - 110, y - 60], [x - 110, y - 60]], { w: 7 });
  stroke(ctx, [[x - 90, y - 60], [x - 90, y]], { w: 7 }); stroke(ctx, [[x + 90, y - 60], [x + 90, y]], { w: 7 });
}
function moth(ctx, x, y, t) {
  const f = Math.sin(t * 30) * 0.6;
  fillPoly(ctx, ell(x, y, 6, 14, 12), C.ink);
  shape(ctx, ell(x - 16, y - 4, 16, 10 * (0.5 + Math.abs(f)), 14), '#cbbfa8', { w: 3 });
  shape(ctx, ell(x + 16, y - 4, 16, 10 * (0.5 + Math.abs(f)), 14), '#cbbfa8', { w: 3 });
}
function stampMark(ctx, x, y, s, rot, txt) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.globalAlpha = 0.92;
  stroke(ctx, rrect(-230, -80, 460, 160, 18), { w: 13, color: '#d8342a', closed: true });
  stroke(ctx, rrect(-210, -62, 420, 124, 12), { w: 5, color: '#d8342a', closed: true });
  handText(ctx, txt, 0, 4, { size: 96, color: '#d8342a', font: 'CapFont' });
  ctx.globalAlpha = 1;
  ctx.restore();
}
function signBoard(ctx, x, y, txt) {
  stroke(ctx, [[x, y], [x, y - 230]], { w: 9 });
  shape(ctx, rrect(x - 90, y - 300, 180, 80, 8), '#fffdf7', { w: 7 });
  handText(ctx, txt, x, y - 260, { size: 50, font: 'CapFont' });
}

// ---------- recorte de jornal (texto fiel ao banco do PHC) ----------
function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryL; }
  if (cur) lines.push(cur); return lines;
}
// o: {w, mast, date, head, headSize, kicker, body (linhas cinzas), hl (0..1 marcador), seed}
function clipping(ctx, x, y, rot, s, o) {
  if (s <= 0.01) return;
  const w = o.w; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `${o.headSize}px Jornal`;
  const hl = wrap(ctx, o.head, w - 130);
  const lh = o.headSize * 1.08;
  const top = 0, mastH = 120, headTop = mastH + (o.kicker ? 86 : 48);
  const h = headTop + hl.length * lh + (o.bodyLines ?? 5) * 26 + 70;
  // borda rasgada
  const pts = []; const sd = o.seed || 1;
  const jag = (i, k) => (hash(i * 3.7 + sd * 11 + k) - 0.5) * 16;
  for (let i = 0; i <= 24; i++) pts.push([-w / 2 + (w * i) / 24, top + jag(i, 1)]);
  for (let i = 1; i <= 24; i++) pts.push([w / 2 + jag(i, 2), top + (h * i) / 24]);
  for (let i = 23; i >= 0; i--) pts.push([-w / 2 + (w * i) / 24, top + h + jag(i, 3)]);
  for (let i = 23; i >= 1; i--) pts.push([-w / 2 + jag(i, 4), top + (h * i) / 24]);
  fillPoly(ctx, pts.map(([a, b]) => [a + 16, b + 20]), 'rgba(50,30,10,0.22)');
  shape(ctx, pts, NEWS, { w: 5, jit: 0.8 });
  // manchas de papel velho
  for (let i = 0; i < 7; i++) fillPoly(ctx, ell(-w / 2 + 60 + hash(i * 5 + sd) * (w - 120), 40 + hash(i * 9 + sd) * (h - 80), 30 + hash(i) * 40, 20 + hash(i * 2) * 30, 18), 'rgba(170,120,50,0.08)');
  // cabeçalho
  ctx.fillStyle = '#231d18'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${o.mastSize || 70}px Jornal`; ctx.fillText(o.mast, 0, 62);
  stroke(ctx, [[-w / 2 + 34, mastH - 18], [w / 2 - 34, mastH - 18]], { w: 3, taper: false, jit: 0.3 });
  stroke(ctx, [[-w / 2 + 34, mastH - 8], [w / 2 - 34, mastH - 8]], { w: 2, taper: false, jit: 0.3 });
  ctx.font = '26px JornalI'; ctx.fillStyle = '#4a3d30'; ctx.fillText(o.date, 0, mastH + 14);
  if (o.kicker) { ctx.font = '30px Jornal'; ctx.fillStyle = '#231d18'; ctx.fillText(o.kicker, 0, mastH + 52); }
  // manchete
  ctx.font = `${o.headSize}px Jornal`; ctx.fillStyle = '#16110d';
  hl.forEach((ln, i) => ctx.fillText(ln, 0, headTop + lh * (i + 0.5)));
  // marcador laranja em volta da manchete
  if (o.hl > 0) {
    const hy0 = headTop - 10, hy1 = headTop + hl.length * lh + 6;
    const box = rrect(-w / 2 + 26, hy0 - 6, w - 52, hy1 - hy0 + 18, 40);
    const all = box.concat(box.slice(0, 6));
    const n = Math.max(2, Math.floor(all.length * o.hl));
    stroke(ctx, all.slice(0, n), { w: 10, color: ORANGE, alpha: 0.9, seed: 77, taper: false });
  }
  // corpo de texto (linhas cinzas, ilegíveis de propósito)
  const by = headTop + hl.length * lh + 30;
  for (let c = 0; c < 2; c++) for (let i = 0; i < (o.bodyLines ?? 5); i++) {
    const x0 = -w / 2 + 40 + c * (w / 2 - 20), x1 = x0 + w / 2 - 60 - (i === (o.bodyLines ?? 5) - 1 ? 90 : 0);
    stroke(ctx, [[x0, by + i * 26], [x1, by + i * 26]], { w: 6, color: '#8b7d68', alpha: 0.55, taper: false, jit: 0.4, seed: 300 + c * 20 + i });
  }
  ctx.restore();
}

const NOR47 = { w: 820, mast: 'O NORDESTE', date: 'Fortaleza · julho de 1947', kicker: 'FACTO DO DIA', head: '"Discos voadores" estão causando espécie. Haverá "discos voadores"? E existem?', headSize: 62, bodyLines: 4, seed: 3 };
const NOR48 = { w: 860, mast: 'O NORDESTE', date: 'Fortaleza · novembro de 1948', head: 'Espião alemão ofereceu invento disco voador às autoridades brasileiras', headSize: 76, bodyLines: 4, seed: 5 };
const NOR48b = { w: 820, mast: 'O NORDESTE', date: 'novembro de 1948', head: 'Oficiais examinarão projeto de poderoso engenho que seria a única defesa contra a bomba atômica', headSize: 54, bodyLines: 3, seed: 6, mastSize: 56 };
const COR48 = { w: 860, mast: 'CORREIO DO CEARÁ', mastSize: 62, date: 'Fortaleza · dezembro de 1948', head: 'CIENTISTA E ESPIÃO ALEMÃO OFERECE ÀS FORÇAS ARMADAS O SEGREDO DO DISCO VOADOR', headSize: 64, bodyLines: 4, seed: 8 };
const NOR49 = { w: 860, mast: 'O NORDESTE', date: 'Fortaleza · 28 de dezembro de 1949', head: 'INVESTIGAÇÃO SOBRE DISCOS VOADORES ENCERRA CASOS DE BURLAS E HISTERIA', headSize: 56, bodyLines: 4, seed: 9 };

// ---------- planos ----------
const S = [];

// 1 GANCHO — espião abre a maleta e sai um disco voador
S.push({
  dur: 3.0, still: 2.0,
  cam: K({ x: 540, y: 900, z: 1.55 }, [[0, {}], [0.45, {}], [1.5, { x: 540, y: 820, z: 1.0 }, 'inOut'], [3.0, { z: 1.04 }, 'lin']]),
  shakes: [],
  draw(ctx, t) {
    ground(ctx);
    disk(ctx, 540, 700, 430, '#2f3a52');
    for (let i = 0; i < 16; i++) dot(ctx, 200 + hash(i * 3) * 680, 340 + hash(i * 7) * 600, 3 + hash(i) * 4, '#fff6c8');
    const op = seg(t, 0.2, 0.55, 'out');
    const rise = seg(t, 0.5, 1.5, 'out');
    // maleta numa mesinha
    stroke(ctx, [[400, 1010], [400, FLOOR]], { w: 8 }); stroke(ctx, [[680, 1010], [680, FLOOR]], { w: 8 });
    shape(ctx, rrect(360, 990, 360, 26, 6), '#8a5a33', { w: 7 });
    briefcase(ctx, 540, 990, op, t);
    saucer(ctx, 540, 940 - rise * 330, 0.25 + rise * 0.75, t, { glow: rise, beam: rise * 0.8 });
    [0, 1, 2, 3].forEach(i => sparkle(ctx, 360 + i * 120, 520 + (i % 2) * 80, pop(t, 1.2 + i * 0.12, 0.4) * (0.8 + 0.2 * Math.sin(t * 8 + i))));
    drawStick(ctx, {
      ...SPY, x: 870, y: hipY(), ...POSE.idle, armL: [-1.25, -0.5], armR: [0.3, -0.2], lean: -0.05,
      face: step([[0, 'smug'], [2.1, 'smug']], t), look: [-0.6, 0], blink: 0, headTilt: -0.08,
    });
  },
});

// 2 1947 — alvoroço nos EUA
S.push({
  dur: 3.1, still: 2.2,
  cam: K({ x: 540, y: 860, z: 1.0 }, [[0, {}], [3.3, { x: 560, z: 1.08 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    ground(ctx);
    disk(ctx, 540, 640, 380, C.tealL);
    signBoard(ctx, 230, FLOOR, 'EUA');
    [[0.1, 380, 1.6], [0.7, 520, 1.1], [1.3, 640, 1.9]].forEach(([t0, yy, sp], i) => {
      const u = (t - t0) * sp * 0.55; if (u < 0 || u > 1.3) return;
      const xx = -200 + u * 1500; saucer(ctx, xx, yy + Math.sin(u * 6) * 30, 0.42, t + i, { tilt: -0.15 });
      PR.speedLines && stroke(ctx, [[xx - 230, yy], [xx - 360, yy]], { w: 5, alpha: 0.4 });
    });
    drawStick(ctx, { ...YANK, x: 620, y: hipY(), ...POSE.idle, armR: [2.6, 0.2], armL: [-0.5, 0.4], face: 'shock', look: [-0.3, -1], blink: blink(t, 2) });
    drawStick(ctx, { ...YANK, capColor: '#d8a12a', color: '#3d7a5a', x: 840, y: hipY(0.92), s: 0.92, ...POSE.ears, face: 'gasp', look: [-0.6, -1], hair: null });
  },
});

// 3 FORTALEZA 1947 — o jornal pergunta
S.push({
  dur: 3.8, still: 3.1,
  cam: K({ x: 540, y: 900, z: 1.0 }, [[0, {}], [1.6, {}], [2.6, { x: 540, y: 700, z: 1.12 }, 'inOut'], [3.8, { z: 1.15 }, 'lin']]),
  shakes: [],
  draw(ctx, t) {
    ground(ctx);
    coqueiro(ctx, 130, FLOOR, 520, t);
    const k = pop(t, 0.35, 0.5, 'springSoft');
    clipping(ctx, 520, 215, -0.03, k * 0.8, { ...NOR47, hl: seg(t, 1.8, 2.6, 'inOut') });
    drawStick(ctx, {
      ...ZE, x: 640, y: hipY(), ...POSE.idle, armL: [-0.9, -1.3], armR: [0.9, 1.3],
      face: step([[0, 'neutral'], [1.6, 'puzzled']], t), look: [0, -0.6], blink: blink(t, 4),
      prop: (c, hd) => { const p = hd.L.p, q = hd.R.p; shape(c, rrect(p[0] - 6, p[1] - 20, q[0] - p[0] + 12, 100, 4), NEWS, { w: 5 }); for (let i = 0; i < 3; i++) stroke(c, [[p[0] + 12, p[1] + 6 + i * 22], [q[0] - 12, p[1] + 6 + i * 22]], { w: 4, alpha: 0.5 }); },
    });
    PR.qmark(ctx, 800, 800, pop(t, 1.7, 0.4, 'springSoft') * 0.6);
  },
});

// 4 A MANCHETE — novembro de 1948
S.push({
  dur: 4.0, still: 3.2,
  cam: K({ x: 540, y: 760, z: 1.0 }, [[0, {}], [4.0, { y: 740, z: 1.06 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    disk(ctx, 540, 760, 470, C.redL);
    const peek = seg(t, 2.2, 2.8, 'out') - seg(t, 3.6, 4.0, 'in') * 0;
    drawStick(ctx, { ...SPY, x: 790 + peek * 160, y: 780, s: 1.0, ...POSE.idle, armL: [-1.6, -0.6], ground: false, shadow: false, face: step([[0, 'smug'], [3.0, 'wink']], t), glasses: t > 2.9 ? null : 'shades', look: [-0.8, 0], headTilt: -0.15, lean: -0.12 });
    const k = pop(t, 0.05, 0.55, 'springSoft');
    clipping(ctx, 500, 330, 0.02, k, { ...NOR48, hl: seg(t, 1.0, 1.9, 'inOut') });
  },
});

// 5 BOMBA ATÔMICA — a "única defesa"
S.push({
  dur: 3.8, still: 2.4,
  cam: K({ x: 520, y: 1000, z: 1.12 }, [[0, {}], [1.55, { z: 1.14 }], [1.75, { x: 500, y: 980, z: 1.26 }, 'out'], [3.8, { z: 1.22 }, 'inOut']]),
  shakes: [[1.6, 0.55]],
  draw(ctx, t) {
    ground(ctx);
    disk(ctx, 470, 760, 400, '#ffe9b0');
    const m = seg(t, 0.2, 1.3, 'out');
    mushroom(ctx, 190, FLOOR - 30, 0.45 + m * 0.5);
    // cidade pequenininha
    for (let i = 0; i < 4; i++) shape(ctx, rrect(380 + i * 72, FLOOR - 80 - (i % 3) * 34, 60, 80 + (i % 3) * 34, 4), '#e7d6bb', { w: 5 });
    const f = seg(t, 1.2, 1.6, 'out');
    saucer(ctx, 520, 800 + (1 - f) * -900, 0.5, t, { glow: f * 0.8 });
    const sh = seg(t, 1.55, 1.9, 'out');
    if (sh > 0) { const d = ell(520, FLOOR, 230 * sh, 330 * sh, 60, 0, Math.PI, Math.PI * 2); fillPoly(ctx, d, 'rgba(24,163,191,0.2)'); stroke(ctx, d, { w: 8, color: C.teal, alpha: 0.85 }); }
    drawStick(ctx, { ...SPY, x: 820, y: hipY(), ...POSE.idle, armL: [-1.9, -0.3], armR: [0.4, -0.1], face: step([[0, 'smug'], [1.7, 'laugh']], t), look: [-1, -0.3], jump: Math.max(0, Math.sin(clamp((t - 1.7) / 0.5) * Math.PI)) * 30 });
  },
});

// 6 OFICIAIS EXAMINAM
S.push({
  dur: 3.6, still: 2.6,
  cam: K({ x: 540, y: 880, z: 1.0 }, [[0, {}], [3.6, { x: 520, z: 1.07 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    ground(ctx);
    disk(ctx, 540, 720, 400, C.tealL);
    PR.table(ctx, 250, 830, 930, FLOOR);
    blueprint(ctx, 540, 880, 420, 160, -0.02, t);
    const sc = Math.sin(t * 7) * 0.25;
    drawStick(ctx, { ...OF1, x: 300, y: hipY(), ...POSE.idle, armR: [1.5 + Math.sin(t * 1.6) * 0.15, 0.5], lean: 0.18, face: 'sus', look: [1, 0.6], blink: blink(t, 6), propR: magnifier });
    drawStick(ctx, { ...OF2, x: 650, y: hipY(), ...POSE.idle, armR: [2.7 + sc * 0.3, 0.9 + sc], face: 'puzzled', look: [-0.5, 0.5], blink: blink(t, 7) });
    drawStick(ctx, { ...SPY, x: 900, y: hipY(0.95), s: 0.95, ...POSE.idle, armL: [-0.9, 1.6 + Math.sin(t * 12) * 0.2], armR: [0.9, -1.6 - Math.sin(t * 12) * 0.2], face: 'smug', look: [-1, 0] });
    clipping(ctx, 540, 250, -0.02, pop(t, 0.9, 0.5, 'springSoft') * 0.82, { ...NOR48b, hl: 0 });
  },
});

// 7 CORREIO DO CEARÁ — mês seguinte
S.push({
  dur: 3.5, still: 2.6,
  cam: K({ x: 540, y: 820, z: 1.0 }, [[0, {}], [0.95, { z: 1.0 }], [1.1, { z: 1.06 }, 'out'], [3.5, { z: 1.1 }, 'inOut']]),
  shakes: [[0.95, 0.6]],
  draw(ctx, t) {
    disk(ctx, 540, 760, 470, C.redL);
    clipping(ctx, 470, 300, -0.07, 0.88, { ...NOR48, hl: 1 });
    const k = seg(t, 0.55, 0.95, 'in');
    if (t > 0.5) clipping(ctx, 560 + (1 - k) * 60, 420 - (1 - k) * 260, 0.04, 1.4 - 0.4 * k, { ...COR48, hl: seg(t, 1.5, 2.3, 'inOut') });
    if (t > 0.95 && t < 1.4) PR.burst(ctx, 560, 640, (1 - seg(t, 0.95, 1.4)) * 1.4, 'rgba(255,226,26,0.5)', 14, 300, 420);
  },
});

// 8 VIRADA — dezembro de 1949: "burlas e histeria"
S.push({
  dur: 3.9, still: 2.9,
  cam: K({ x: 540, y: 800, z: 1.0 }, [[0, {}], [1.3, { z: 1.02 }], [1.45, { x: 540, y: 760, z: 1.1 }, 'out'], [3.9, { z: 1.12 }, 'inOut']]),
  shakes: [[1.4, 0.8]],
  draw(ctx, t) {
    disk(ctx, 540, 760, 470, '#e6dccb');
    clipping(ctx, 540, 300, -0.02, pop(t, 0.05, 0.5, 'springSoft'), { ...NOR49, hl: seg(t, 2.3, 3.0, 'inOut') });
    // carimbo
    const sk = t < 1.4 ? 0 : 1 + 0.25 * Math.exp(-(t - 1.4) * 14);
    const sy = t < 1.4 ? -400 + seg(t, 1.05, 1.4, 'in') * 400 : 0;
    if (t > 1.05 && t < 1.4) stampMark(ctx, 600, 815 + sy, 1.3, -0.1, 'BURLA');
    stampMark(ctx, 600, 815, sk, -0.1, 'BURLA');
    // disquinho murcho caindo
  },
});

// 9 SUMIU — e o invento?
S.push({
  dur: 2.7, still: 2.0,
  cam: K({ x: 540, y: 920, z: 1.12 }, [[0, {}], [2.9, { z: 1.2 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    ground(ctx);
    disk(ctx, 540, 860, 330, '#e6dccb');
    briefcase(ctx, 540, FLOOR, 1, t);
    const u = seg(t, 0.5, 2.6, 'lin');
    ctx.save(); ctx.translate(540 + Math.sin(u * 9) * 90 + u * 120, 1000 - u * 380); ctx.scale(2.2, 2.2); moth(ctx, 0, 0, t); ctx.restore();
    stroke(ctx, [[640, 1060], [700, 1040]], { w: 4, alpha: 0.4 }); stroke(ctx, [[440, 1060], [380, 1040]], { w: 4, alpha: 0.4 });
  },
});

// 10 FORTALEZA, 1950 — disco cruzando o céu
const praca = (ctx, t, o = {}) => {
  ground(ctx, FLOOR, 'rgba(160,140,110,0.16)');
  disk(ctx, 540, 600, 420, '#ffe3a8');
  coluna(ctx, 250, FLOOR);
  coqueiro(ctx, 960, FLOOR, 460, t);
  bench(ctx, 820, FLOOR);
};
S.push({
  dur: 3.8, still: 2.2,
  cam: K({ x: 540, y: 880, z: 1.0 }, [[0, {}], [3.8, { y: 860, z: 1.05 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    praca(ctx, t);
    const u = seg(t, 0.4, 3.2, 'inOut');
    saucer(ctx, -200 + u * 1400, 470 - Math.sin(u * Math.PI) * 120, 0.5, t, { tilt: -0.1 });
    const look = [-1 + u * 2, -1];
    drawStick(ctx, { ...ZE, x: 470, y: hipY(), ...POSE.idle, armR: [2.4 - u * 0.4, 0.2], face: 'gasp', look, blink: 0 });
    drawStick(ctx, { ...MARIA, x: 680, y: hipY(0.94), s: 0.94, ...POSE.cheeks, face: 'shock', look, blink: blink(t, 9) });
  },
});

// 11 CTA — mesma praça, o disco estaciona
S.push({
  dur: 4.8, still: 3.9,
  cam: K({ x: 540, y: 860, z: 1.05 }, [[0, {}], [4.8, { z: 1.0 }, 'inOut']]),
  shakes: [],
  draw(ctx, t) {
    praca(ctx, t);
    saucer(ctx, 640, 470, 0.5, t, { glow: 0.5, tilt: Math.sin(t * 2) * 0.04 });
    drawStick(ctx, { ...ZE, x: 470, y: hipY(), ...(t > 1.2 ? { armL: [-0.9, -1.7], armR: [0.9, 1.7] } : POSE.idle), face: t > 1.2 ? 'smile' : 'neutral', look: t > 1.2 ? [0, 0] : [0.6, -0.8], blink: blink(t, 3) });
    drawStick(ctx, { ...MARIA, x: 700, y: hipY(0.94), s: 0.94, ...POSE.hips, face: 'smug', look: [0.6, -0.8], blink: blink(t, 5) });
  },
});

const TRANS = ['slide', 'slide', 'whip', 'slide', 'dissolve', 'slide', 'whip', 'slide', 'dissolve', 'dissolve'];

let acc0 = 0; const ST = S.map(s => { const v = acc0; acc0 += s.dur; return v; });

const CAPS = [
  [0.1, 'UM ESPIÃO OFERECEU *ISSO*'], [1.5, 'PRAS FORÇAS ARMADAS DO *BRASIL*'],
  [ST[1] + 0.15, 'EM 1947, OS EUA TAVAM'], [ST[1] + 1.4, 'EM *ALVOROÇO* COM DISCO VOADOR'],
  [ST[2] + 0.15, 'AQUI NO CEARÁ, O JORNAL'], [ST[2] + 1.6, 'SE PERGUNTAVA: *EXISTEM?*'],
  [ST[3] + 0.15, 'AÍ, EM 1948, SAI *ISSO*', { until: ST[3] + 1.2 }], [ST[3] + 2.4, 'NÃO ERA PIADA. ERA *NOTÍCIA*'],
  [ST[4] + 0.15, 'O INVENTO SERIA A *ÚNICA DEFESA*'], [ST[4] + 1.6, 'CONTRA A BOMBA *ATÔMICA*'],
  [ST[5] + 0.15, 'E OFICIAIS IAM *EXAMINAR*'], [ST[5] + 1.7, 'O PROJETO. SÉRIO, *MACHO*'],
  [ST[6] + 0.15, 'NO MÊS SEGUINTE, OUTRO JORNAL'], [ST[6] + 1.6, 'AGORA ELE ERA *CIENTISTA*'],
  [ST[7] + 0.15, 'UM ANO DEPOIS, A INVESTIGAÇÃO'], [ST[7] + 1.45, 'DOS DISCOS DEU EM *BURLA*'], [ST[7] + 2.6, 'E *HISTERIA*'],
  [ST[8] + 0.15, 'E O INVENTO DO ESPIÃO?'], [ST[8] + 1.3, '*SUMIU* DAS PÁGINAS'],
  [ST[9] + 0.15, 'MAS EM 1950, EM *FORTALEZA*...'], [ST[9] + 1.8, 'O POVO DISSE TER *VISTO UM*'],
  [ST[10] + 0.15, 'TÁ TUDO NO *JORNAL* DA ÉPOCA'], [ST[10] + 1.5, 'NA TUA CIDADE ALGUÉM JÁ VIU *DISCO VOADOR*?', { size: 100 }], [ST[10] + 3.2, 'ENTÃO *CONTA AÍ*'],
];

const BADGE = { label: 'HISTÓRIAS DO ACERVO', num: '#1' };
const SIGN_T = ST[10] + 3.2;

// assinatura final do Portal (no alto, fora da zona da legenda)
function OVER(g, t) {
  if (t < SIGN_T) return;
  const k = EASE.springSoft(clamp((t - SIGN_T) / 0.5));
  const x0 = 470, y0 = 330, w = 840, h = 150;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.2);
  g.translate(x0 - w / 2 + w / 2, y0 + (1 - k) * -40);
  L.setFrame(t); L.INK.seed = 500;
  fillPoly(g, rrect(-w / 2 + 8, 10, w, h, 24), 'rgba(20,14,10,0.22)');
  shape(g, rrect(-w / 2, 0, w, h, 24), '#fffdf7', { w: 6 });
  core.triskle(g, -w / 2 + 80, h / 2, 46, '#b8782e', 9);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '40px CapFont'; g.fillStyle = C.ink; g.fillText('PORTAL DA HISTÓRIA DO CEARÁ', -w / 2 + 150, 56);
  g.font = '32px "Marker Felt"'; g.fillStyle = '#8a5a2a'; g.fillText('o acervo dos jornais antigos', -w / 2 + 152, 106);
  g.restore();
}

// ---------- som (~4–5 por 10 s, silêncio antes do clímax) ----------
const CUES = [];
const cue = (type, t, o = {}) => CUES.push({ type, t, ...o });
cue('click', 0.22, { k: 1 }); cue('ufo', 0.5, { t1: 2.95, k: 1 }); cue('ting', 1.25);
cue('whoosh', ST[1] - 0.2, { k: 0.5 }); cue('ufo', ST[1] + 0.2, { t1: ST[1] + 2.6, k: 1.3 }); cue('boing', ST[1] + 1.4, { k: 0.8 });
cue('whoosh', ST[2] - 0.2, { k: 0.5 }); cue('paper', ST[2] + 0.35); cue('boing', ST[2] + 1.7, { k: 0.7 });
cue('whoosh', ST[3] - 0.12, { k: 1 }); cue('paper', ST[3] + 0.05, { k: 1.2 }); cue('slide', ST[3] + 1.0); cue('pop', ST[3] + 2.95, { k: 1.1 });
cue('whoosh', ST[4] - 0.2, { k: 0.5 }); cue('rise', ST[4] + 0.2, { t1: ST[4] + 1.3 }); cue('boom', ST[4] + 1.6);
cue('paper', ST[5] + 0.9); cue('grr', ST[5] + 1.8, { k: 0.6 });
cue('whoosh', ST[6] - 0.2, { k: 0.5 }); cue('thud', ST[6] + 0.95, { k: 1 }); cue('slide', ST[6] + 1.5);
// silêncio: ST[7]-0.55 .. ST[7]+0.25 sem música
cue('whoosh', ST[7] - 0.12, { k: 1 }); cue('stamp', ST[7] + 1.4); cue('sting2', ST[7] + 1.5);
cue('cricket', ST[8] + 0.4); cue('flutter', ST[8] + 1.2);
cue('ufo', ST[9] + 0.3, { t1: ST[9] + 3.3, k: 0.9 }); 
cue('ting', ST[10] + 1.5); cue('ding', SIGN_T);

const MUSIC = { bpm: 116, transpose: 0, endBefore: 0.6, gaps: [[ST[7] - 0.55, ST[7] + 0.3], [ST[8], ST[8] + 1.4]], lead: [[ST[1] - 0.1, ST[3]], [ST[9], 99]] };

module.exports = { S, TRANS, CAPS, CUES, CARD: null, BADGE, MUSIC, OVER };
