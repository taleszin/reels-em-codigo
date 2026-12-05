// NATUREZA DO QUINTAL #1 — o ganso que acha que é segurança (virada: os gansos do Capitólio, Lívio 5.47 / Plínio 10.51)
// Formato curto (~23 s), humor de situação. Cortes, ações e legenda saem dos tempos de fala (estimados na prévia; reais depois do align).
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

// ---------- elenco ----------
const ROMANO = { hat: 'galea', outfit: 'tunic', color: '#b8402e', armor: true, beltColor: '#5a3a22' };
const MANLIO = { ...ROMANO, stache: 'small', hairColor: '#3a2a1c', crestColor: '#e0b030' };
const GAULES = { hair: 'curly', hairColor: '#a0652e', stache: 'walrus', outfit: 'tunic', color: '#6f7d45', check: true, beltColor: '#3a2a1c' };
const GAULES2 = { ...GAULES, hairColor: '#d0a050', color: '#8a5a3a' };
const SHH = { armR: [2.6, 0.95] }; // dedo na boca

// ---------- GANSO (perfil olhando pra direita; (x,y) = pés no chão) ----------
// P: {x,y,s,flip,neck(0 em pé .. 1 esticado pra frente),honk(0..1 bico aberto),eyes,look,wing(0..1 bate),walk,sleep,bob,brow,blush}
function goose(ctx, P) {
  const s = P.s ?? 1, f = P.flip ?? 1;
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s);
  fillPoly(ctx, ell(0, 4, 92, 12), 'rgba(60,40,20,0.13)');
  const ph = P.walk ?? 0, walking = P.walk != null;
  // pernas e pés de pato
  [[-14, 0], [16, Math.PI]].forEach(([lx, o]) => {
    const sw = walking ? Math.sin(ph + o) * 14 : 0, up = walking ? Math.max(0, Math.sin(ph + o)) * 8 : 0;
    if (!P.sleep) stroke(ctx, [[lx, -50], [lx + sw, -4 - up]], { w: 8, color: ORANGE, taper: false });
    shape(ctx, [[lx + sw - 6, -up], [lx + sw + 28, -up], [lx + sw + 6, -12 - up]], ORANGE, { w: 4 });
  });
  const by = P.sleep ? -62 : -96;
  // rabo
  shape(ctx, [[-84, by - 18], [-132, by - 42], [-114, by + 6]], GOOSE, { w: 5 });
  // corpo
  shape(ctx, ell(-6, by, 90, P.sleep ? 46 : 52, 40, -0.1), GOOSE, { w: 6 });
  // asa
  ctx.save(); ctx.translate(-6, by - 8); ctx.rotate(-(P.wing ?? 0) * 0.95);
  shape(ctx, ell(-26, 0, 62, 27, 30, -0.12), WING, { w: 5 });
  for (const k of [0, 1, 2]) stroke(ctx, quad([-70 + k * 16, 6], [-50 + k * 16, 16], [-30 + k * 16, 10], 8), { w: 3, alpha: 0.5 });
  ctx.restore();
  if (P.vest) { // faixa "SEGURANÇA" atravessada no corpo
    ctx.save(); ctx.translate(-4, by - 4); ctx.rotate(-0.42);
    shape(ctx, rrect(-92, -20, 184, 40, 8), '#1f1c24', { w: 4 });
    ctx.font = 'bold 24px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe21a'; ctx.fillText('SEGURANÇA', 0, 1);
    ctx.restore();
  }
  if (P.paper) { // folha "CURRÍCULO" na ponta da asa
    ctx.save(); ctx.translate(70, by - 36); ctx.rotate(-0.12 + (P.paper - 1) * 0.6);
    shape(ctx, rrect(-6, -150, 150, 190, 6), '#fffdf7', { w: 5 });
    ctx.font = 'bold 26px "Arial Black"'; ctx.textAlign = 'center'; ctx.fillStyle = '#1f1c24'; ctx.fillText('CURRÍCULO', 69, -112);
    for (let k = 0; k < 4; k++) stroke(ctx, [[14, -70 + k * 26], [124 - (k % 2) * 30, -70 + k * 26]], { w: 4, alpha: 0.5 });
    handText(ctx, 'ROMA ✓', 69, 18, { size: 26, color: '#c8402e' });
    ctx.restore();
  }
  // pescoço + cabeça
  const nk = P.neck ?? 0, bob = P.bob ?? 0;
  let hx, hy;
  if (P.sleep) { hx = 34; hy = by - 52; }
  else {
    hx = lerp(92, 170, nk); hy = lerp(-262, -150, nk) + bob;
    const c = [lerp(40, 120, nk), lerp(-190, -120, nk)];
    stroke(ctx, quad([56, by - 14], c, [hx - 6, hy + 14], 16), { w: 46, color: C.ink, taper: false, jit: 0.3 });
    stroke(ctx, quad([56, by - 14], c, [hx - 6, hy + 14], 16), { w: 33, color: GOOSE, taper: false, jit: 0 });
  }
  shape(ctx, ell(hx, hy, 33, 28, 30), GOOSE, { w: 6 });
  // bico
  const hk = P.honk ?? 0;
  if (hk > 0.02) fillPoly(ctx, [[hx + 22, hy + 2], [hx + 60, hy + 2], [hx + 56, hy + 8 + hk * 24], [hx + 22, hy + 12]], '#5a1a14');
  shape(ctx, [[hx + 22, hy + 6], [hx + 58, hy + 8 + hk * 24], [hx + 24, hy + 16]], '#e0701a', { w: 4 });
  shape(ctx, [[hx + 20, hy - 10], [hx + 30, hy - 13], [hx + 68, hy + 1], [hx + 22, hy + 7]], ORANGE, { w: 4.5 });
  // olho
  const em = P.sleep ? 'closed' : (P.blink > 0.5 && (P.eyes ?? 'open') === 'open' ? 'closed' : (P.eyes ?? 'open'));
  eye(ctx, hx + 4, hy - 8, 9, em, P.look ?? [0.4, 0], 3.6);
  if (P.brow) stroke(ctx, [[hx - 12, hy - 28 - P.brow * 4], [hx + 18, hy - 22 + P.brow * 6]], { w: 5 });
  if (P.blush) fillPoly(ctx, ell(hx - 4, hy + 10, 9, 5, 14), 'rgba(255,120,110,0.45)');
  if (P.cap) { // boné preto de segurança
    shape(ctx, ell(hx - 2, hy - 18, 36, 24, 24, 0, Math.PI, Math.PI * 2).concat([[hx + 34, hy - 18]]), '#1f1c24', { w: 4 });
    shape(ctx, [[hx + 20, hy - 20], [hx + 62, hy - 14], [hx + 22, hy - 10]], '#1f1c24', { w: 4 });
    dot(ctx, hx - 2, hy - 30, 6, '#ffe21a');
  }
  if (P.stress) { // veia de nervoso + olho tremendo
    const k = P.stress; ctx.save(); ctx.translate(hx - 30, hy - 34); ctx.rotate(0.3);
    for (const a of [0, 1.57, 3.14, 4.71]) stroke(ctx, quad([Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a + 0.4) * 12, Math.sin(a + 0.4) * 12], [Math.cos(a) * 16 * k, Math.sin(a) * 16 * k], 6), { w: 4.5, color: '#d8402e' });
    ctx.restore();
  }
  if (P.laurel) for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.13); shape(ctx, ell(hx + Math.cos(a) * 36, hy + Math.sin(a) * 30, 10, 5, 10, a + 1.57), '#6f9a4a', { w: 3 }); }
  ctx.restore();
}

// ---------- cenários ----------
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

// ---------- planos ----------
// câmera: tela = (mundo - cam)*z + (540,960). Ganso com pés em ~y 1200 de tela (legenda fica embaixo, em 1355).
const S = [];
const CUT = (i, d = 0.2) => Math.max(FE(i - 1) + 0.03, F(i) - d);
const ESC = [1, 2, 3].map(i => wordT(i, /grita/));   // os 3 "ele grita"
const B = [0, CUT(1), CUT(2), CUT(3), CUT(4), CUT(5), CUT(6)];
const DUR = Math.round((FE(6) + 1.3) * 30) / 30;
B.push(DUR);
const at = (i, tg) => tg - B[i];
const HONKS = [0.0, ...ESC.map(t => t - 0.06)];   // tempos globais dos grasnados (o mix lê daqui)
const honkAt = (tg, d = 0.55) => { for (const h of HONKS) if (tg >= h && tg < h + d) return Math.sin((tg - h) / d * Math.PI); return 0; };
const camY = (z, feetScreen = 1200, feetWorld = FLOOR + 30) => feetWorld - (feetScreen - 960) / z;
const quintal = (ctx, t) => {
  bg(ctx, '#f1ecd2');
  tree(ctx, 1080, FLOOR - 60, 520, t);
  shape(ctx, rrect(-260, FLOOR - 420, 420, 420, 4), '#efd9b0', { w: 6 });
  shape(ctx, [[-290, FLOOR - 416], [-50, FLOOR - 560], [190, FLOOR - 416]], TERRA, { w: 6 });
  shape(ctx, rrect(-40, FLOOR - 230, 90, 230, 4), '#9a6a40', { w: 5 });
  fillPoly(ctx, [[-3000, FLOOR], [4000, FLOOR], [4000, 5000], [-3000, 5000]], '#e8d2b4'); // piso de cerâmica
  for (let i = -6; i < 22; i++) stroke(ctx, [[i * 120, FLOOR], [i * 120 - 260, FLOOR + 700]], { w: 3, alpha: 0.25 });
  for (let j = 1; j < 6; j++) stroke(ctx, [[-1500, FLOOR + j * 90], [2600, FLOOR + j * 90]], { w: 3, alpha: 0.2 });
  stroke(ctx, [[-1500, FLOOR], [2600, FLOOR]], { w: 7, jit: 2 });
};
const portao = (ctx) => { // grade do portão (o "posto" do segurança)
  for (let x = 640; x <= 1240; x += 52) stroke(ctx, [[x, FLOOR], [x, FLOOR - 330]], { w: 9, color: '#4a4a52' });
  for (const y of [FLOOR - 320, FLOOR - 170]) stroke(ctx, [[620, y], [1260, y]], { w: 10, color: '#4a4a52', taper: false });
};
const SEG = { vest: true, cap: true };
const sepia = (ctx, a = 0.12) => fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, 5000], [-3000, 5000]], 'rgba(150,110,60,1)', a);

// 1 GANCHO — "Gente, o ganso aqui de casa acha que é segurança." — grasnado no quadro 0 (título na camada de tela)
S.push({
  still: 1.2,
  cam: K({ x: 560, y: camY(1.15), z: 1.15 }, [[0, {}], [3.6, { z: 1.22, y: camY(1.22) }, 'sine']]),
  draw(ctx, t) {
    quintal(ctx, t); portao(ctx);
    const hk = honkAt(t);
    goose(ctx, { x: 470, y: FLOOR + 30, s: 1.25, ...SEG, neck: 0.3 + 0.45 * hk, honk: hk, wing: hk * 0.6, eyes: 'open', brow: 0.8, look: [0.4, 0.1], bob: Math.sin(t * 3) * 2, blink: t > 1 ? blink(t, 2.6) : 0 });
    if (hk > 0) soundLines(ctx, 780, 840, t, hk, 1);
  },
});

// 2–4 os três alarmes, um plano cada (carteiro / folha / vento); placar na camada de tela
function alarme(k) {
  return {
    still: 0.6,
    cam: K({ x: 560, y: camY(1.05), z: 1.05 }, [[0, {}], [at(k + 1, ESC[k]) - 0.1, { z: 1.08, y: camY(1.08) }, 'sine'], [at(k + 1, ESC[k]) + 0.25, { z: 1.14 + 0.04 * k, y: camY(1.14 + 0.04 * k), x: 590 }, 'out']]),
    draw(ctx, t) {
      const tg = t + B[k + 1], e = ESC[k], after = tg > e - 0.12;
      quintal(ctx, t); portao(ctx);
      if (k === 0) { // carteiro passa do lado de fora; no grito, sai correndo
        const c = seg(tg, F(1) - 0.2, e - 0.1, 'inOut'), run = tg > e;
        drawStick(ctx, { hat: 'cap', capColor: '#e0b030', outfit: 'sweater', color: '#3d6aa0', x: 1260 - 330 * c + (run ? (tg - e) * 520 : 0), y: hipY(0.8), s: 0.8, ...walk(tg, run ? 13 : 6, run ? 0.6 : 0.35), face: run ? 'shock' : 'neutral', look: run ? [1, 0] : [-1, 0], flip: run ? -1 : 1 });
        if (run && tg < e + 0.5) handText(ctx, '!', 980, FLOOR - 400, { size: 90, color: '#ff5a3c', outline: 8, outlineColor: C.ink });
      }
      if (k === 1) { // folha caindo bem na frente do portão
        const u = seg(tg, F(2) - 0.2, e - 0.05, 'inOut');
        ctx.save(); ctx.translate(860 + Math.sin(u * 7) * 70, 640 + u * (FLOOR - 650)); ctx.rotate(Math.sin(u * 9) * 0.8); shape(ctx, ell(0, 0, 32, 15, 16), '#8db678', { w: 4 }); stroke(ctx, [[-28, 0], [28, 0]], { w: 3 }); ctx.restore();
      }
      if (k === 2) for (let j = 0; j < 4; j++) { // vento: só uns riscos no ar
        const u = ((tg - F(3)) * 0.7 + j / 4) % 1;
        stroke(ctx, quad([1260 - u * 1000, 640 + j * 110], [1160 - u * 1000, 610 + j * 110], [1060 - u * 1000, 640 + j * 110], 10), { w: 5, alpha: 0.55, color: '#8a9aa8' });
      }
      const hk = honkAt(tg, 0.55 + 0.1 * k);
      goose(ctx, { x: 470, y: FLOOR + 30, s: 1.15, ...SEG, neck: after ? 0.7 + 0.1 * k : 0.15, honk: Math.min(1, hk * (1 + 0.15 * k)), wing: hk * (0.6 + 0.2 * k), eyes: after ? 'open' : 'squint', brow: 1, stress: after ? 1 : 0.4 * k, look: [1, k === 1 ? -0.3 : 0], bob: -hk * 10 });
      if (hk > 0) soundLines(ctx, 760, 900, t, hk, 1);
    },
  };
}
S.push(alarme(0), alarme(1), alarme(2));

// 5 "E isso vem de longe: dizem que, em Roma, uns gansos acordaram os soldados quando o inimigo subiu de noite."
// Capitólio à noite, em sépia: gansos no alto; no "acordaram" grasnam e o soldado acorda; no "inimigo subiu" os gauleses escalam.
S.push({
  still: 2.0,
  cam: K({ x: 540, y: 860, z: 1.0 }, [[0, {}], [at(4, wordT(4, /inimigo/)) - 0.3, { z: 1.08, y: 880 }, 'sine'], [at(4, FE(4)), { z: 1.0, y: 960, x: 560 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[4];
    const ta = wordT(4, /acordaram/), ti = wordT(4, /inimigo/);
    bg(ctx, '#2c3350', '#4a4a60');
    stars(ctx, 30); moon(ctx, 880, 320, 60);
    rock(ctx, 540, 1000, 1240, 2600, '#8a7f6a');
    temple(ctx, 740, 1000, 0.75, 'IVNO');
    const hk = tg > ta - 0.08 ? Math.max(0, Math.sin((tg - ta) * 9)) * (tg < FE(4) ? 1 : 0) : 0;
    [[200, 0.8], [380, 0.86]].forEach(([x, s], i) => goose(ctx, { x, y: 1000, s, neck: hk > 0 ? 0.6 : 0.1, honk: hk, wing: hk * 0.6, eyes: 'open', look: [0.3, 0.4], bob: Math.sin(t * 3 + i) * 3 }));
    if (hk > 0) soundLines(ctx, 520, 720, t, hk, 1);
    const awake = tg > ta + 0.35;
    drawStick(ctx, { ...MANLIO, x: 960, y: hipY(0.8, 1000), s: 0.8, face: awake ? 'shock' : 'neutral', faceO: awake ? {} : { eyes: 'closed', mouth: 'flat' }, look: [-1, 0.3] });
    if (!awake) zzz(ctx, 1010, 720, t, 0.8);
    // gauleses subindo pela encosta (entram no "inimigo")
    const c = seg(tg, ti - 0.3, ti + 1.6, 'out');
    [[GAULES, 0], [GAULES2, 1]].forEach(([G, i]) => drawStick(ctx, { ...G, x: 120 + i * 230 + c * 60, y: hipY(0.75, 1950 - c * 760 + i * 60), s: 0.75, face: tg > ti + 0.8 ? 'shock' : 'sus', look: [1, -0.6], armL: [-2.6, -0.4], armR: [-2.4, 0.4] }));
    sepia(ctx, 0.16);
  },
});

// 6 "Os cachorros?... Dormiram." — cão roncando no Capitólio, a pausa segura
S.push({
  still: 0.8,
  cam: K({ x: 540, y: camY(1.3, 1180), z: 1.3 }, [[0, {}], [3.0, { z: 1.4, y: camY(1.4, 1180) }, 'sine']]),
  draw(ctx, t) {
    const tg = t + B[5];
    const td = wordT(5, /Dormiram/);
    bg(ctx, '#2c3350', '#4a4a60'); stars(ctx, 20);
    temple(ctx, 820, FLOOR, 0.8, 'IVNO');
    ground(ctx, FLOOR, 'rgba(150,120,85,0.35)');
    dog(ctx, { x: 470, y: FLOOR + 10, s: 1.1, lie: true, eyes: 'closed', mouth: 'smile', tail: 0, body: '#c9a27a' });
    zzz(ctx, 590, 990, t, tg > td ? 1.3 : 1);
    sepia(ctx, 0.16);
  },
});

// 7 "O seu também é desses?" — de volta ao quintal; o ganso encara a câmera e chega perto
S.push({
  still: 1.2,
  cam: K({ x: 560, y: camY(1.1), z: 1.1 }, [[0, {}], [2.6, { z: 1.35, y: camY(1.35, 1230), x: 520 }, 'inOut']]),
  draw(ctx, t) {
    quintal(ctx, t); portao(ctx);
    goose(ctx, { x: 470, y: FLOOR + 30, s: 1.25, ...SEG, neck: seg(t, 0.3, 2.0, 'inOut') * 0.45, eyes: 'squint', brow: 0.8, look: [-0.4, 0.4], bob: Math.sin(t * 2) * 2 });
  },
});

S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });
[1, 2, 3].forEach(i => { S[i].shakes = [[at(i, ESC[i - 1]), 0.12 + 0.05 * (i - 1)]]; });

const D = (tw = 0.3) => ({ type: 'dissolve', tw });
const TRANS = [{ type: 'push', tw: 0.2 }, { type: 'push', tw: 0.18 }, { type: 'push', tw: 0.18 }, D(0.4), D(0.3), D(0.4)];

// textos grandes da camada de tela (não seguem a câmera)
const TXT = [
  { t0: 0, t1: B[1], draw(g, t) {
    const dy = 6 * (1 - seg(t, 0, 0.35, 'out'));
    handText(g, 'ELE ACHA QUE É', 540, 400 + dy, { size: 84, color: '#fffdf7', outline: 12, outlineColor: C.ink, rot: -0.02 });
    handText(g, 'SEGURANÇA', 540, 520 + dy, { size: 140, color: '#ffe21a', outline: 14, outlineColor: C.ink, rot: -0.03 });
  } },
  { t0: B[1], t1: B[4], draw(g, t) {
    const n = ESC.filter(e => t >= e - 0.06).length, k = n ? pop(t, ESC[n - 1] - 0.06, 0.3) : 1;
    g.save(); g.translate(540, 400); g.scale(k, k);
    shape(g, rrect(-300, -58, 600, 116, 18), '#1f1c24', { w: 5 });
    handText(g, `ALARMES HOJE: ${n}`, 0, 2, { size: 64, color: n ? '#ff5a3c' : '#ffe21a' });
    g.restore();
  } },
  { t0: B[4], t1: wordT(4, /uns/) + 0.2, draw(g, t) {
    const a = clamp((t - B[4]) / 0.3) * clamp((wordT(4, /uns/) + 0.2 - t) / 0.3);
    g.save(); g.globalAlpha = a;
    handText(g, 'ROMA, ~390 a.C.', 540, 420, { size: 80, color: '#fff3c4', outline: 10, outlineColor: C.ink });
    g.restore();
  } },
  { t0: wordT(5, /Dormiram/) - 0.05, t1: B[6], draw(g, t) {
    const k = pop(t, wordT(5, /Dormiram/) - 0.05, 0.35);
    g.save(); g.translate(540, 470); g.scale(k, k);
    handText(g, 'DORMIRAM', 0, 0, { size: 130, color: '#fffdf7', outline: 13, outlineColor: C.ink, rot: 0.04 });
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
const SIGN_T = F(6) + 0.3;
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
  const w = 860, h = 170, x0 = 540, y0 = 330;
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

module.exports = { S, TRANS, CAPS: [], KARA, CUES: [], CARD: null, BADGE: null, MUSIC: {}, OVER, HAND: 0.3, B, DUR, FR, WORDS, at, wordT, HONKS, ESC };
