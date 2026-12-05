// NATUREZA DO QUINTAL #1 — o joão-de-barro prende a fêmea? (lenda × explicação: casal constrói junto; ninho fechado = abelha)
// Formato curto (~24 s). Cortes, ações e legenda saem dos tempos de fala (estimados na prévia; reais depois do align).
const E = '../../../engine/lib/';
const L = require(E + 'ink');
const A = require(E + 'anim');
const { drawStick, POSE, walk } = require(E + 'rig');
const { dog, cat, eye } = require(E + 'creatures');
const core = require('../../../engine/core');
const { C, stroke, shape, ell, rrect, quad, fillPoly, handText, dot, hash } = L;
const { GlobalFonts } = require('@napi-rs/canvas');
const { K, seg, pop, blink, clamp, EASE } = A;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal'), 'Jornal');

const FLOOR = 1180;
const hipY = (s = 1, g = FLOOR) => g - 168 * s;
const F = i => FR[i].t0, FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };
const lerp = (a, b, u) => a + (b - a) * u;
const ORANGE = '#f08a24', GOOSE = '#fbfaf5', WING = '#e6e8ea', STONE = '#d8c6a0', TERRA = '#c8643c';

function bg(ctx, top, bottom = top) { // céu chapado (com degradê simples em 2 faixas)
  fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, FLOOR], [-3000, FLOOR]], top);
  if (bottom !== top) fillPoly(ctx, [[-3000, 600], [4000, 600], [4000, FLOOR], [-3000, FLOOR]], bottom, 0.5);
}
function ground(ctx, y = FLOOR, col = 'rgba(150,120,85,0.16)') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
}
function grass(ctx, y = FLOOR, col = '#a8c48a') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col, 0.55);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
  for (let i = 0; i < 26; i++) { const x = -200 + i * 63 + hash(i) * 30; stroke(ctx, [[x, y], [x + 6, y - 22]], { w: 4, color: '#5d8a4a' }); stroke(ctx, [[x + 10, y], [x + 18, y - 16]], { w: 4, color: '#5d8a4a' }); }
}
function cloud(ctx, cx, cy, r, col = '#fffdf7', w = 6) {
  const pts = []; const n = 7;
  for (let i = 0; i < n * 8; i++) { const a = i / (n * 8) * 6.283; const k = 1 + 0.15 * Math.abs(Math.sin(a * n / 2)); pts.push([cx + Math.cos(a) * r * 1.5 * k, cy + Math.sin(a) * r * 0.62 * k]); }
  shape(ctx, pts, col, { w });
}
function moon(ctx, x, y, r) {
  for (let k = 3; k >= 1; k--) fillPoly(ctx, ell(x, y, r * (1 + 0.3 * k), r * (1 + 0.3 * k), 40), 'rgba(255,245,200,0.06)');
  shape(ctx, ell(x, y, r, r, 40), '#fff3c4', { w: 6 });
  fillPoly(ctx, ell(x - r * 0.3, y - r * 0.2, r * 0.18, r * 0.15, 16), 'rgba(200,180,120,0.35)');
}
function stars(ctx, n = 30) { for (let i = 0; i < n; i++) dot(ctx, -300 + hash(i * 3.1) * 1700, -400 + hash(i * 5.7) * 1100, 3 + hash(i) * 3, '#fff3c4'); }
function temple(ctx, x, y, s = 1, label = '') { // templo de colunas (base em y)
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, rrect(-200, -30, 400, 30, 2), '#efe6d2', { w: 6 });
  for (let i = 0; i < 5; i++) shape(ctx, rrect(-170 + i * 80, -230, 34, 200, 3), '#f4ecdc', { w: 5 });
  shape(ctx, rrect(-200, -262, 400, 34, 2), '#efe6d2', { w: 6 });
  shape(ctx, [[-215, -262], [0, -360], [215, -262]], '#efe6d2', { w: 6 });
  if (label) handText(ctx, label, 0, -246, { size: 26, font: 'Jornal', color: C.ink });
  ctx.restore();
}
function rock(ctx, x, top, w, base = FLOOR + 300, col = STONE) { // morro/rochedo (topo plano em 'top')
  const pts = [[x - w * 0.62, base], [x - w * 0.55, top + 260], [x - w * 0.48, top + 120], [x - w * 0.42, top], [x + w * 0.42, top], [x + w * 0.47, top + 140], [x + w * 0.56, top + 300], [x + w * 0.64, base]];
  shape(ctx, pts, col, { w: 7 });
  for (let i = 0; i < 7; i++) stroke(ctx, [[x - w * 0.4 + hash(i) * w * 0.8, top + 80 + i * 60], [x - w * 0.4 + hash(i) * w * 0.8 + 50, top + 96 + i * 60]], { w: 4, alpha: 0.35 });
}
function romeCity(ctx, y = FLOOR, light = 1) { // casas romanas de telha
  const H = [[-120, 260, 210], [130, 340, 190], [360, 220, 230], [610, 300, 200], [840, 250, 230], [1080, 330, 200]];
  H.forEach(([x, h, w], i) => {
    const col = ['#ead9b8', '#e3cfa8', '#efe0c2'][i % 3];
    shape(ctx, rrect(x, y - h, w, h, 2), col, { w: 6 });
    shape(ctx, [[x - 16, y - h + 4], [x + w / 2, y - h - 60], [x + w + 16, y - h + 4]], TERRA, { w: 6 });
    for (let k = 0; k < 2; k++) shape(ctx, rrect(x + 30 + k * (w - 100), y - h + 60, 40, 56, 3), light ? '#c9b48c' : '#ffd77a', { w: 4 });
  });
}
function smoke(ctx, x, y, t, a = 0.5) { for (let i = 0; i < 4; i++) { const u = ((t * 0.18 + i / 4) % 1); fillPoly(ctx, ell(x + Math.sin(u * 5 + i) * 30, y - u * 360, 40 + u * 70, 30 + u * 50, 24), 'rgba(140,130,120,1)', a * (1 - u) * 0.5); } }
function fence(ctx, x0, x1, y = FLOOR, h = 150, col = '#d9b98a') {
  for (let x = x0; x <= x1; x += 70) shape(ctx, [[x - 22, y], [x - 22, y - h], [x, y - h - 22], [x + 22, y - h], [x + 22, y]], col, { w: 5 });
  shape(ctx, rrect(x0 - 30, y - h * 0.75, x1 - x0 + 60, 20, 3), shadeC(col), { w: 4 });
  shape(ctx, rrect(x0 - 30, y - h * 0.3, x1 - x0 + 60, 20, 3), shadeC(col), { w: 4 });
}
function shadeC(c) { return c === '#d9b98a' ? '#c9a676' : c; }
function tree(ctx, x, y, h = 330, t = 0) {
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 18 });
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 9, color: '#8a6440' });
  const sw = Math.sin(t * 1.2 + x) * 4;
  shape(ctx, ell(x + sw, y - h * 0.86, 120, 92, 36), '#7fa66a', { w: 7 });
  shape(ctx, ell(x - 60 + sw, y - h * 0.76, 70, 56, 24), '#8db678', { w: 5 });
}
function zzz(ctx, x, y, t, s = 1) {
  for (let i = 0; i < 3; i++) { const u = ((t * 0.5 + i / 3) % 1); ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); handText(ctx, 'z', x + u * 50 * s, y - u * 110 * s, { size: (34 + i * 8) * s, color: '#5a6a8a' }); ctx.restore(); }
}
function bubble(ctx, x, y, w, h, tx, ty) { // balão de fala com rabinho apontando (tx,ty)
  const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; pts.push([x + Math.cos(a) * w, y + Math.sin(a) * h]); }
  shape(ctx, [[x - w * 0.2, y + h * 0.7], [tx, ty], [x + w * 0.1, y + h * 0.85]], '#fffdf7', { w: 5 });
  shape(ctx, pts, '#fffdf7', { w: 6 });
}
function soundLines(ctx, x, y, t, a = 1, dir = 1) {
  for (let k = 0; k < 3; k++) { const r = 40 + k * 34 + (t * 120 % 34); stroke(ctx, quad([x + dir * r * 0.5, y - r * 0.8], [x + dir * r, y], [x + dir * r * 0.5, y + r * 0.8], 12), { w: 6, alpha: a * (1 - k * 0.25) }); }
}
function scroll(ctx, x, y, w, open, lines) {
  const ww = w * open;
  shape(ctx, rrect(x - ww / 2, y - 200, ww, 400, 6), '#f3e3c0', { w: 6 });
  for (const sx of [-1, 1]) shape(ctx, rrect(x + sx * ww / 2 - 22, y - 230, 44, 460, 20), '#d9b98a', { w: 6 });
  if (open > 0.85) lines.forEach(([txt, size, dy, col], i) => { ctx.save(); ctx.globalAlpha = clamp((open - 0.85) / 0.15); handText(ctx, txt, x, y + dy, { size, font: 'Jornal', color: col || C.ink }); ctx.restore(); });
}
function barrel(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, ell(0, 0, 70, 52, 30), '#b07a45', { w: 6 });
  shape(ctx, ell(0, 0, 34, 26, 24), '#c99260', { w: 4 });
  stroke(ctx, ell(0, 0, 58, 43, 30), { w: 4, color: '#5a4a3a', closed: true });
  ctx.restore();
}
function litter(ctx, x, y, t) { // liteira com almofada roxa e dourada
  stroke(ctx, [[x - 330, y], [x + 330, y]], { w: 14, color: '#7a5030', taper: false });
  shape(ctx, rrect(x - 150, y - 60, 300, 60, 10), '#d8b040', { w: 6 });
  shape(ctx, ell(x, y - 70, 140, 34, 30), '#7a3a8a', { w: 6 });
  for (let i = 0; i < 5; i++) dot(ctx, x - 120 + i * 60, y - 30, 6, '#fff3c4');
}

// ---------- personagens ----------
const MUD = '#b07a4a', MUD2 = '#9a6438', MUD3 = '#c99467', DARK = '#3a2414', WAX = '#e8b43a';
const RUF = '#c98a4e', RUF2 = '#a8612c', BELLY = '#f1dcc0';
// NINHO (forno de barro). (x,y) = base apoiada no galho. P: {s, door 0..1 (barro), wax 0..1 (cera), build 0..1, cut 0..1 (corte), old (abandonado), peek (olhos da fêmea na porta), look}
function nest(ctx, P) {
  const s = P.s ?? 1; ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s, s);
  if (P.build != null && P.build < 1) { ctx.beginPath(); ctx.rect(-400, -248 * P.build - 4, 800, 400); ctx.clip(); }
  const cut = P.cut || 0;
  // interior (aparece no corte)
  if (cut > 0) {
    shape(ctx, ell(0, -112, 168, 124, 44), MUD2, { w: 7 });
    shape(ctx, ell(0, -106, 140, 98, 40), '#e8cfa6', { w: 4 });
    // parede interna: separa o corredor da entrada da câmara dos ovos
    stroke(ctx, quad([-18, -10], [-34, -150], [70, -176], 14), { w: 26, color: MUD2 });
    stroke(ctx, quad([-18, -10], [-34, -150], [70, -176], 14), { w: 16, color: MUD });
    for (let k = 0; k < 6; k++) stroke(ctx, [[20 + k * 16, -12], [44 + k * 14, -26 - (k % 2) * 6]], { w: 4, color: '#c9a45a' });
    [[52, -30], [84, -28], [68, -44]].forEach(([ex, ey]) => shape(ctx, ell(ex, ey, 15, 19, 18), '#fffdf7', { w: 4 }));
    if (cut > 0.6) {
      ctx.save(); ctx.globalAlpha = (cut - 0.6) / 0.4;
      handText(ctx, 'corredor', -92, -190, { size: 30, color: C.ink, font: 'Marker Felt' });
      handText(ctx, 'ovos', 70, -96, { size: 30, color: C.ink, font: 'Marker Felt' });
      stroke(ctx, quad([-92, -172], [-110, -130], [-96, -80], 6), { w: 4 });
      ctx.restore();
    }
  }
  if (cut < 1) {
    ctx.save(); ctx.globalAlpha = 1 - cut;
    shape(ctx, ell(0, -112, 168, 124, 44), MUD, { w: 7 });
    for (let k = 0; k < 16; k++) { const a = hash(k * 2.3) * Math.PI, r = 40 + hash(k * 7.1) * 100; const x = Math.cos(a) * r * 1.2, y = -112 - Math.sin(a) * r * 0.85; stroke(ctx, [[x - 12, y], [x + 12, y + 2]], { w: 4, color: MUD2, alpha: 0.6 }); }
    if (P.old) { stroke(ctx, [[30, -228], [44, -190], [36, -160], [52, -120]], { w: 4, color: '#6a4a2a' }); }
    // porta (lado esquerdo da frente)
    shape(ctx, rrect(-122, -118, 78, 104, 38), DARK, { w: 6 });
    if (P.peek) { eye(ctx, -96, -70, 9, P.peek, P.look || [0.4, 0], 3.5); eye(ctx, -70, -70, 9, P.peek, P.look || [0.4, 0], 3.5); }
    const plug = (f, col, hex) => {
      if (f <= 0) return; ctx.save(); ctx.beginPath(); ctx.roundRect(-122, -118, 78, 104, 38); ctx.clip();
      const h = 108 * f; fillPoly(ctx, [[-130, -10], [-36, -10], [-36, -10 - h], [-130, -10 - h]], col);
      for (let y = -24; y > -10 - h; y -= 18) stroke(ctx, hex ? [[-118, y], [-50, y]] : [[-118, y], [-50, y + 3]], { w: 3, color: hex ? '#c08a1c' : MUD3, alpha: 0.8 });
      if (hex) for (let y = -30; y > -10 - h; y -= 18) for (let x = -110; x < -50; x += 20) stroke(ctx, [[x + ((y / 18) % 2 ? 10 : 0), y], [x + ((y / 18) % 2 ? 10 : 0), y + 18]], { w: 2.5, color: '#c08a1c', alpha: 0.7 });
      ctx.restore();
      stroke(ctx, rrect(-122, -118, 78, 104, 38), { w: 6 });
    };
    plug(P.door || 0, MUD2, false);
    plug(P.wax || 0, WAX, true);
    ctx.restore();
  }
  if (P.web) { stroke(ctx, quad([-150, -60], [-100, -150], [-40, -220], 10), { w: 2.5, alpha: 0.5, color: '#888' }); stroke(ctx, quad([-150, -60], [-60, -80], [-30, -150], 10), { w: 2.5, alpha: 0.4, color: '#888' }); }
  ctx.restore();
}
// JOÃO-DE-BARRO (perfil pra direita; (x,y) = pés). P: {s, flip, eyes, look, mad, carry (bolinha de barro no bico), sing, wing, hop, tilt}
function bird(ctx, P) {
  const s = P.s ?? 1, f = P.flip ?? 1;
  ctx.save(); ctx.translate(P.x, P.y - (P.hop || 0)); ctx.scale(s * f, s); ctx.rotate(P.tilt || 0);
  fillPoly(ctx, ell(0, 2 + (P.hop || 0) / s, 40, 7), 'rgba(60,40,20,0.15)');
  stroke(ctx, [[-6, -50], [-12, 0]], { w: 6, color: '#6a6a72', taper: false }); stroke(ctx, [[8, -50], [10, 0]], { w: 6, color: '#6a6a72', taper: false });
  shape(ctx, [[-36, -72], [-112, -116], [-104, -136], [-30, -96]], '#b8692e', { w: 5 });
  shape(ctx, ell(0, -86, 60, 40, 30, -0.35), RUF, { w: 6 });
  fillPoly(ctx, ell(14, -74, 40, 24, 24, -0.35), BELLY);
  ctx.save(); ctx.translate(-12, -96); ctx.rotate(-0.3 - (P.wing || 0) * 0.9); shape(ctx, ell(0, 0, 42, 20, 20), RUF2, { w: 5 }); ctx.restore();
  shape(ctx, ell(44, -136, 29, 27, 26), RUF, { w: 6 });
  fillPoly(ctx, ell(54, -118, 15, 11, 16), '#fbf3e6');
  const op = P.sing ? 7 : 0;
  shape(ctx, [[66, -142], [108, -134 + op * 0.2], [68, -130]], '#3a3030', { w: 4 });
  if (op) shape(ctx, [[66, -128], [100, -124 + op], [68, -124]], '#3a3030', { w: 4 });
  stroke(ctx, [[32, -152], [62, -151]], { w: 5, color: '#f2e2c4', taper: false });
  eye(ctx, 50, -140, 8, P.eyes || 'open', P.look || [0.5, 0], 4);
  if (P.mad) stroke(ctx, [[36, -160], [62, -150]], { w: 6 });
  if (P.carry) shape(ctx, ell(114, -128, 14, 13, 14), MUD2, { w: 4 });
  ctx.restore();
}
function bee(ctx, P, t) {
  const s = P.s ?? 1, f = P.flip ?? 1; ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s);
  const fl = Math.sin(t * 90) * 0.5;
  ctx.save(); ctx.globalAlpha = 0.75; ctx.translate(-4, -16); ctx.rotate(-0.4 + fl * 0.6); shape(ctx, ell(-6, -10, 13, 20, 16), '#ffffff', { w: 3 }); ctx.restore();
  shape(ctx, ell(0, 0, 26, 18, 20), '#f2c230', { w: 4.5 });
  for (const x of [-8, 6]) stroke(ctx, [[x, -16], [x + 2, 16]], { w: 6, color: '#1f1c24', taper: false });
  shape(ctx, [[-25, -2], [-36, 0], [-25, 4]], '#1f1c24', { w: 2 });
  shape(ctx, ell(28, -2, 12, 12, 14), '#1f1c24', { w: 3 });
  dot(ctx, 32, -5, 3.5, '#fffdf7');
  stroke(ctx, quad([32, -12], [36, -26], [44, -30], 6), { w: 3 });
  ctx.restore();
}

// ---------- cenário ----------
const BR = 1110;  // altura do galho onde o ninho fica
const ceu = (ctx, t, tint = '#eaf0dc') => {
  bg(ctx, tint);
  fillPoly(ctx, [[-3000, 1350], [4000, 1350], [4000, 5000], [-3000, 5000]], '#dfe6cc');
  shape(ctx, rrect(-200, 1180, 520, 420, 4), '#efe0c2', { w: 5, alpha: 0.6 });  // parede da casa ao fundo
  shape(ctx, [[-230, 1186], [60, 1080], [350, 1186]], '#d9825a', { w: 5 });
  tree(ctx, 980, 1450, 560, t);
};
const galho = (ctx, t) => {
  stroke(ctx, quad([1300, BR + 10], [700, BR - 6], [-80, BR + 34], 16), { w: 44 });
  stroke(ctx, quad([1300, BR + 10], [700, BR - 6], [-80, BR + 34], 16), { w: 32, color: '#8a6440' });
  stroke(ctx, quad([210, BR + 20], [140, BR - 50], [90, BR - 110], 8), { w: 14 });
  for (const [x, y, r] of [[96, BR - 116, 0.5], [130, BR - 70, -0.4], [1060, BR - 18, 0.3], [1180, BR, -0.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r + Math.sin(t * 1.4 + x) * 0.05); shape(ctx, ell(0, -24, 16, 30, 16), '#7fa66a', { w: 4 }); ctx.restore(); }
};

// ---------- planos ----------
const S = [];
const CUT = (i, d = 0.2) => Math.max(FE(i - 1) + 0.03, F(i) - d);
const T_QUANDO = wordT(0, /quando/) - 0.15, T_TRAI = wordT(0, /trai/), T_TRANCA = wordT(0, /tranca/), T_BARRO = wordT(0, /^barro/);
const T_VERD = wordT(1, /verdade/), T_JUNTOS = wordT(2, /juntos/), T_APAR = wordT(3, /aparecem/) - 0.12;
const T_ABELHA = wordT(4, /abelha/), T_MUDOU = wordT(4, /mudou/), T_ABAND = wordT(4, /abandonada/);
const B = [0, T_QUANDO, CUT(1), CUT(2), T_APAR, CUT(4), CUT(5)];
const DUR = Math.round((FE(5) + 1.6) * 30) / 30;
B.push(DUR);
const at = (i, tg) => tg - B[i];
const SFX = { canto: [0.1, T_JUNTOS - 0.1], zumbido: T_ABELHA - 0.35 };   // o mix lê daqui
const NX = 500;  // ninho
const legend = (ctx, tg) => {   // a lenda encenada (usada no plano 2 e congelada no 3)
  const door = seg(tg, T_TRANCA, T_BARRO + 0.35, 'inOut');
  nest(ctx, { x: NX, y: BR, s: 1.35, door, peek: tg > T_TRAI - 0.3 && door < 0.8 ? (door > 0.4 ? 'shock' : 'open') : null, look: [0.6, 0] });
  const arr = seg(tg, T_TRAI - 0.4, T_TRAI + 0.3, 'out');
  const work = tg > T_TRANCA - 0.1 && tg < T_BARRO + 0.4;
  bird(ctx, { x: -150 + 360 * arr, y: BR - 2, s: 1.2, mad: true, eyes: 'open', look: [0.7, 0.1], carry: work && (tg * 2.2) % 1 < 0.55, hop: work ? Math.abs(Math.sin(tg * 7)) * 10 : 0, tilt: work ? Math.sin(tg * 7) * 0.08 : 0 });
  if (tg > T_TRAI && tg < T_TRANCA) handText(ctx, '!', 300, BR - 330, { size: 90, color: '#d8402e', outline: 8, outlineColor: C.ink });
};

// 1 GANCHO — ninho de porta fechada; título na camada de tela
S.push({
  still: 1.0,
  cam: K({ x: 520, y: 960, z: 1.12 }, [[0, {}], [B[1], { z: 1.18, y: 960 }, 'sine']]),
  draw(ctx, t) { ceu(ctx, t); galho(ctx, t); nest(ctx, { x: NX, y: BR, s: 1.35, door: 1 }); },
});
// 2 a lenda: a fêmea entra, o macho chega bravo e empareda a porta
S.push({
  still: 4.5,
  cam: K({ x: 500, y: 960, z: 1.0 }, [[0, {}], [at(1, T_TRANCA), { z: 1.06 }, 'sine'], [at(1, T_BARRO + 0.4), { z: 1.25, x: 400, y: 980 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[1];
    ceu(ctx, t); galho(ctx, t);
    // fêmea entra pela porta antes do "trai"
    const fin = seg(tg, T_QUANDO + 0.2, T_TRAI - 0.2, 'inOut');
    if (fin < 1) bird(ctx, { x: 60 + 300 * fin, y: BR - 4 - 60 * fin, s: 1.1 * (1 - 0.35 * fin), eyes: 'open', look: [0.6, 0], hop: Math.abs(Math.sin(fin * 12)) * 12 });
    legend(ctx, tg);
  },
});
// 3 "Não é verdade." — a cena congela (sépia), racha e se desfaz; carimbo LENDA na camada de tela
S.push({
  still: 0.3,
  cam: K({ x: 400, y: 980, z: 1.25 }, [[0, {}]]),
  draw(ctx, t) {
    const tg = t + B[2];
    ceu(ctx, 0); galho(ctx, 0); legend(ctx, T_BARRO + 0.5);
    fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, 5000], [-3000, 5000]], 'rgba(120,100,80,1)', 0.25 * seg(tg, B[2], B[2] + 0.25));
    const cr = seg(tg, T_VERD - 0.1, T_VERD + 0.25, 'out');
    if (cr > 0) for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + 0.3, L = (260 + hash(k * 3.3) * 300) * cr, pts = [[430, 900]];
      for (let j = 1; j <= 4; j++) { const r = L * j / 4, da = (hash(k * 7 + j) - 0.5) * 0.35; pts.push([430 + Math.cos(a + da) * r, 900 + Math.sin(a + da) * r]); }
      stroke(ctx, pts, { w: 5, color: '#fffdf7' }); stroke(ctx, pts, { w: 2.5 });
    }
    const fade = seg(tg, B[3] - 0.45, B[3], 'in');
    if (fade > 0) fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, 5000], [-3000, 5000]], '#fffdf7', fade);
  },
  shakes: [],
});
// 4 "Os dois constroem a casa juntos." — o casal leva bolinhas de barro e a casa cresce; depois o corte mostra o corredor e os ovos
S.push({
  still: 1.2,
  cam: K({ x: 520, y: 960, z: 1.0 }, [[0, {}], [at(3, T_JUNTOS), { z: 1.08 }, 'sine'], [at(3, T_JUNTOS + 0.9), { z: 1.6, x: 500, y: 1000 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[3];
    ceu(ctx, t); galho(ctx, t);
    const bd = 0.15 + 0.85 * seg(tg, B[3], T_JUNTOS + 0.2, 'inOut');
    const cut = seg(tg, T_JUNTOS + 0.55, T_JUNTOS + 1.2, 'inOut');
    nest(ctx, { x: NX, y: BR, s: 1.35, build: bd, cut });
    if (cut < 0.5) {
      const a = 1 - cut * 2; ctx.save(); ctx.globalAlpha = a;
      const ph = (tg * 1.6) % 1, ph2 = (tg * 1.6 + 0.5) % 1;
      bird(ctx, { x: 150 - 40 * Math.sin(ph * Math.PI), y: BR, s: 1.15, carry: ph < 0.5, hop: Math.abs(Math.sin(tg * 6)) * 8, look: [0.6, -0.2], sing: tg > T_JUNTOS && tg < T_JUNTOS + 0.5 });
      bird(ctx, { x: 870 + 40 * Math.sin(ph2 * Math.PI), y: BR - 6, s: 1.15, flip: -1, carry: ph2 < 0.5, hop: Math.abs(Math.sin(tg * 6 + 1)) * 8, look: [0.6, -0.2], sing: tg > T_JUNTOS && tg < T_JUNTOS + 0.5 });
      ctx.restore();
    }
  },
});
// 5 "...que aparecem fechados?" — ninho fechado no alto do poste, ninguém em volta
S.push({
  still: 0.6,
  cam: K({ x: 540, y: 900, z: 0.95 }, [[0, {}], [B[5] - B[4], { z: 1.02 }, 'sine']]),
  draw(ctx, t) {
    ceu(ctx, t, '#e6ecd8');
    stroke(ctx, [[540, 1800], [540, 1060]], { w: 40 }); stroke(ctx, [[540, 1800], [540, 1060]], { w: 28, color: '#9a8a74' });
    stroke(ctx, [[380, 1080], [700, 1080]], { w: 26 }); stroke(ctx, [[380, 1080], [700, 1080]], { w: 16, color: '#9a8a74' });
    nest(ctx, { x: 560, y: 1066, s: 1.2, wax: 1, web: true });
  },
});
// 6 "Quem fechou foi uma abelha, que se mudou pra casa abandonada." — ninho vazio (teia), a abelha chega e sela com cera
S.push({
  still: 2.2,
  cam: K({ x: 500, y: 960, z: 1.1 }, [[0, {}], [at(5, T_MUDOU), { z: 1.35, x: 420, y: 990 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[5];
    ceu(ctx, t, '#e6ecd8'); galho(ctx, t);
    const wax = seg(tg, T_MUDOU - 0.2, T_ABAND + 0.9, 'inOut');
    nest(ctx, { x: NX, y: BR, s: 1.35, wax, web: true });
    const fl = seg(tg, T_ABELHA - 0.5, T_ABELHA + 0.6, 'out');
    const at_ = tg > T_ABELHA + 0.6;
    const bx = at_ ? NX - 112 + Math.sin(tg * 5) * 30 : 1200 - (1200 - (NX - 112)) * fl;
    const by = at_ ? BR - 140 - 130 * wax + Math.sin(tg * 9) * 6 : 700 + 300 * fl + Math.sin(tg * 6) * 30;
    if (tg > T_ABELHA - 0.6) bee(ctx, { x: bx, y: by, s: 1.15, flip: -1 }, tg);
  },
});
// 7 CTA — o ninho selado no galho, pergunta na tela
S.push({
  still: 1.0,
  cam: K({ x: 500, y: 960, z: 1.1 }, [[0, {}], [3.0, { z: 1.2 }, 'sine']]),
  draw(ctx, t) {
    const tg = t + B[6];
    ceu(ctx, t); galho(ctx, t);
    nest(ctx, { x: NX, y: BR, s: 1.35, wax: 1 });
    bee(ctx, { x: 820 + Math.sin(tg * 1.3) * 120, y: 760 + Math.sin(tg * 2.1) * 40, s: 0.8, flip: Math.cos(tg * 1.3) > 0 ? 1 : -1 }, tg);
  },
});

S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });
S[2].shakes = [[at(2, T_VERD), 0.15]];
const D = (tw = 0.3) => ({ type: 'dissolve', tw });
const TRANS = [D(0.25), { type: 'cut', tw: 0 }, D(0.25), D(0.3), D(0.3), D(0.35)];

// textos grandes da camada de tela
const BIG = (g, txt, y, size, col = '#fffdf7', rot = -0.02) => handText(g, txt, 540, y, { size, color: col, outline: 12, outlineColor: C.ink, rot });
const TXT = [
  { t0: 0, t1: B[1], draw(g, t) {
    const dy = 6 * (1 - seg(t, 0, 0.35, 'out'));
    BIG(g, 'O JOÃO-DE-BARRO', 360 + dy, 92);
    BIG(g, 'PRENDE A FÊMEA?', 480 + dy, 104, '#ffe21a', -0.03);
  } },
  { t0: T_VERD - 0.08, t1: B[3], draw(g, t) {
    const k = 1 + 0.6 * (1 - seg(t, T_VERD - 0.08, T_VERD + 0.12, 'out'));
    g.save(); g.translate(540, 470); g.rotate(-0.12); g.scale(k, k); g.globalAlpha = Math.min(1, (t - T_VERD + 0.08) / 0.1) * (1 - seg(t, B[3] - 0.4, B[3]));
    shape(g, rrect(-230, -78, 460, 156, 18), 'rgba(255,253,247,0.85)', { w: 0 });
    stroke(g, rrect(-230, -78, 460, 156, 18), { w: 12, color: '#c8302a' });
    handText(g, 'LENDA', 0, 4, { size: 116, color: '#c8302a' });
    g.restore();
  } },
  { t0: F(5) - 0.1, t1: DUR, draw(g, t) {
    const k = pop(t, F(5) - 0.1, 0.4);
    g.save(); g.translate(540, 0); g.scale(k, k); g.translate(-540, 0);
    BIG(g, 'JÁ VIU UM NINHO', 360, 88);
    BIG(g, 'FECHADO POR AÍ?', 470, 96, '#ffe21a', -0.03);
    g.restore();
  } },
];

// ---------- legendas karaokê (1–4 palavras por bloco, saindo de words.json) ----------
const MERGE = [];
function blocks() {
  const out = [];
  const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const fis = Object.keys(byF).map(Number).sort((a, b) => a - b);
  for (const fi of fis) {
    let ws = byF[fi].map(w => ({ ...w }));
    for (const [seq, rep] of MERGE) {
      const i0 = ws.findIndex((w, k) => seq.every((q, j) => ws[k + j] && ws[k + j].w.toLowerCase().replace(/[,.]/g, '') === q));
      if (i0 >= 0) { const last = ws[i0 + seq.length - 1]; const p = (last.w.match(/[,.]$/) || [''])[0]; ws.splice(i0, seq.length, { w: rep + p, t0: ws[i0].t0, t1: last.t1, f: fi }); }
    }
    ws = ws.map(w => ({ ...w, w: w.w.toUpperCase() }));
    const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'DAS', 'DOS', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PARA', 'PRA', 'É', 'EM', 'NOS', 'COMO', 'FOI', 'POR', 'NEM', 'MAS', 'SÓ', 'HÁ', 'UNS']);
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w) || /\.\.\.$/.test(w.w)) { clauses.push(c); c = []; } });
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

// ---------- selo "Natureza do Quintal" + cartão final ----------
function leaf(g, x, y, s, col = '#5d8a4a') {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  shape(g, quad([0, s], [s * 0.9, 0], [0, -s], 12).concat(quad([0, -s], [-s * 0.9, 0], [0, s], 12)), col, { w: 3.5, jit: 0 });
  stroke(g, [[0, s], [0, -s * 0.8]], { w: 3, color: '#fffdf7', jit: 0 });
  g.restore();
}
const SIGN_T = FE(5) + 0.4;
function OVER(g, t) {
  {
    const x = core.SAFE.left + 8, y = core.SAFE.top + 18, h = 60;
    g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const t1 = 'NATUREZA DO QUINTAL';
    const w = 70 + g.measureText(t1).width + 28;
    g.globalAlpha = 0.92; L.setFrame(0); L.INK.seed = 100;
    g.fillStyle = 'rgba(20,14,10,0.22)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 30); g.fill();
    g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke();
    leaf(g, x + 36, y + h / 2, 20);
    g.fillStyle = C.ink; g.fillText(t1, x + 62, y + h / 2 + 1);
    g.restore();
  }
  for (const x of TXT) if (t >= x.t0 && t < x.t1) { g.save(); L.setFrame(t); x.draw(g, t); g.restore(); }
  if (t < SIGN_T) return;
  const k = EASE.out(clamp((t - SIGN_T) / 0.7));
  const w = 860, h = 170, x0 = 540, y0 = 1300;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.35);
  g.translate(x0, y0 - (1 - k) * 24);
  L.setFrame(t); L.INK.seed = 500;
  fillPoly(g, rrect(-w / 2 + 8, 10, w, h, 26), 'rgba(20,14,10,0.22)');
  shape(g, rrect(-w / 2, 0, w, h, 26), '#fffdf7', { w: 6 });
  leaf(g, -w / 2 + 90, h / 2, 46);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '54px CapFont'; g.fillStyle = C.ink; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 160, 66);
  g.font = '36px "Marker Felt"'; g.fillStyle = '#5d7a3a'; g.fillText('@naturezadoquintal', -w / 2 + 162, 124);
  g.restore();
}

module.exports = { S, TRANS, CAPS: [], KARA, CUES: [], CARD: null, BADGE: null, MUSIC: {}, OVER, HAND: 0.3, B, DUR, FR, WORDS, at, wordT, SFX };
