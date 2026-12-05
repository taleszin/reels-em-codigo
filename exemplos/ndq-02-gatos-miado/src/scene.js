// NATUREZA DO QUINTAL #2 — gato quase não mia pra outro gato (miado = filhote→mãe; adulto mantém o miado pra gente)
// Elenco: casal de frajolas de rabo peludo e olhos castanhos; o macho tem uma pinta preta no nariz.
const E = '../../../engine/lib/';
const L = require(E + 'ink');
const A = require(E + 'anim');
const { drawStick, POSE } = require(E + 'rig');
const core = require('../../../engine/core');
const { C, stroke, shape, ell, rrect, quad, fillPoly, handText, dot, hash } = L;
const { K, seg, pop, blink, clamp, EASE } = A;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');

const FLOOR = 1180;
const hipY = (s = 1, g = FLOOR) => g - 168 * s;
const F = i => FR[i].t0, FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };
const lerp = (a, b, u) => a + (b - a) * u;

// ---------- cenário ----------
function bg(ctx, top) { fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, FLOOR], [-3000, FLOOR]], top); }
function grass(ctx, y = FLOOR, col = '#a8c48a') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col, 0.55);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
  for (let i = 0; i < 30; i++) { const x = -400 + i * 63 + hash(i) * 30; stroke(ctx, [[x, y], [x + 6, y - 22]], { w: 4, color: '#5d8a4a' }); stroke(ctx, [[x + 10, y], [x + 18, y - 16]], { w: 4, color: '#5d8a4a' }); }
}
function tree(ctx, x, y, h = 330, t = 0) {
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 18 });
  stroke(ctx, quad([x, y], [x - 8, y - h * 0.5], [x + 6, y - h * 0.7], 10), { w: 9, color: '#8a6440' });
  const sw = Math.sin(t * 1.2 + x) * 4;
  shape(ctx, ell(x + sw, y - h * 0.86, 120, 92, 36), '#7fa66a', { w: 7 });
  shape(ctx, ell(x - 60 + sw, y - h * 0.76, 70, 56, 24), '#8db678', { w: 5 });
}
function bubble(ctx, x, y, w, h, tx, ty) {
  const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; pts.push([x + Math.cos(a) * w, y + Math.sin(a) * h]); }
  shape(ctx, [[x - w * 0.2, y + h * 0.7], [tx, ty], [x + w * 0.1, y + h * 0.85]], '#fffdf7', { w: 5 });
  shape(ctx, pts, '#fffdf7', { w: 6 });
}
function pot(ctx, x, y) {
  shape(ctx, [[x - 50, y - 90], [x + 50, y - 90], [x + 38, y], [x - 38, y]], '#c8643c', { w: 5 });
  for (const [a, h] of [[-0.4, 120], [0, 150], [0.35, 110], [-0.15, 90]]) { ctx.save(); ctx.translate(x, y - 90); ctx.rotate(a); shape(ctx, ell(0, -h / 2, 16, h / 2, 18), '#6f9a5a', { w: 4 }); ctx.restore(); }
}
// quintal: muro baixo ao fundo, árvore, a casa com a porta à direita
const DOOR_X = 860;
function quintal(ctx, t, tint = '#eaf0dc') {
  bg(ctx, tint);
  tree(ctx, 160, 940, 520, t);
  for (let x = -400; x < 600; x += 120) shape(ctx, rrect(x, 860, 118, 80, 2), '#e6d6b8', { w: 4 });  // muro de tijolo
  shape(ctx, rrect(600, 520, 900, 670, 2), '#efe0c2', { w: 6 });                                       // parede da casa
  shape(ctx, [[570, 530], [1050, 330], [1530, 530]], '#d9825a', { w: 6 });
  shape(ctx, rrect(DOOR_X - 100, 800, 200, 380, 6), '#b77d4e', { w: 6 });
  dot(ctx, DOOR_X + 70, 1000, 9);
  shape(ctx, rrect(640, 640, 90, 110, 4), '#cfe3ea', { w: 5 });
  grass(ctx);
  pot(ctx, 640, FLOOR);
}

// ---------- FRAJOLA ----------
const BLK = '#2f2c34', WHT = '#fbfaf5', PINK = '#f2a7a0', IRIS = '#9a6528', IRIS2 = '#c08a3e';
// cauda peluda: círculos sobrepostos ao longo da curva (contorno de tinta por baixo)
function fluffyTail(ctx, pts, r0) {
  const rs = pts.map((p, k) => { const u = k / (pts.length - 1); return r0 * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1))) + 3 * Math.sin(k * 2.7); });
  pts.forEach((p, k) => fillPoly(ctx, ell(p[0], p[1], rs[k] + 6, rs[k] + 6, 18), C.ink));
  pts.forEach((p, k) => fillPoly(ctx, ell(p[0], p[1], rs[k], rs[k], 18), BLK));
  for (let k = 2; k < pts.length; k += 3) { const [x, y] = pts[k], r = rs[k]; stroke(ctx, [[x - r * 0.5, y - r * 0.2], [x - r * 0.1, y + r * 0.1]], { w: 2.5, color: '#55505c' }); }
}
// cabeça de frente (vira com 'turn' -1..1); origem = centro da cabeça
function fjHead(ctx, P, t) {
  const tn = P.turn || 0, dx = tn * 30;
  const eyes = P.eyes || (P.blink ? 'closed' : 'open');
  for (const sd of [-1, 1]) {   // orelhas
    const ex = sd * 44 + dx * 0.35;
    shape(ctx, [[ex - sd * 30, -30], [ex + sd * 4, -86], [ex + sd * 30, -26]], BLK, { w: 6 });
    fillPoly(ctx, [[ex - sd * 16, -36], [ex + sd * 3, -70], [ex + sd * 18, -34]], PINK, 0.8);
  }
  shape(ctx, ell(0, 0, 68, 58, 40), BLK, { w: 6 });
  // máscara branca: faixa entre os olhos + focinho e queixo
  fillPoly(ctx, [[dx - 7, -44], [dx + 7, -44], [dx + 22, 6], [dx - 22, 6]], WHT);
  fillPoly(ctx, ell(dx, 26, 38, 28, 28), WHT);
  if (Math.abs(tn) > 0.6) { const sx = Math.sign(tn); shape(ctx, ell(sx * 62, 22, 18, 15, 18), WHT, { w: 5 }); }
  // olhos castanhos
  for (const sd of [-1, 1]) {
    const x = dx + sd * 26 - tn * (sd === Math.sign(tn) ? 4 : -2), y = -8;
    if (eyes === 'closed') { stroke(ctx, quad([x - 13, y], [x, y + 7], [x + 13, y], 8), { w: 5, color: WHT }); continue; }
    if (eyes === 'happy') { stroke(ctx, quad([x - 13, y + 3], [x, y - 10], [x + 13, y + 3], 8), { w: 5, color: WHT }); continue; }
    const big = eyes === 'big' ? 1.15 : 1, lk = P.look || [tn * 0.5, 0];
    shape(ctx, ell(x, y, 15 * big, 16 * big, 22), IRIS, { w: 4 });
    fillPoly(ctx, ell(x - 3, y + 4, 9 * big, 9 * big, 16), IRIS2, 0.7);
    fillPoly(ctx, ell(x + lk[0] * 4, y + lk[1] * 4, 5.5 * big, 11 * big, 16), C.ink);
    dot(ctx, x + lk[0] * 4 + 4, y - 6, 3.6, '#ffffff');
  }
  // nariz rosa; o macho tem a pinta preta
  const nx = Math.abs(tn) > 0.6 ? Math.sign(tn) * 70 : dx, ny = Math.abs(tn) > 0.6 ? 14 : 16;
  shape(ctx, [[nx - 9, ny - 4], [nx + 9, ny - 4], [nx, ny + 6]], PINK, { w: 3 });
  if (P.spot) fillPoly(ctx, ell(nx + 4, ny - 2, 6.5, 5.5, 14), C.ink);
  // boca
  const mx = Math.abs(tn) > 0.6 ? nx - Math.sign(tn) * 4 : dx, my = ny + 8;
  const mo = P.meow || 0;
  if (mo > 0.05) { shape(ctx, ell(mx, my + 10 * mo, 9 + 4 * mo, 12 * mo + 2, 18), '#5a2a2e', { w: 3.5 }); fillPoly(ctx, ell(mx, my + 16 * mo, 6, 4 * mo + 1, 12), PINK); }
  else stroke(ctx, quad([mx - 10, my + 4], [mx - 4, my + 9], [mx, my + 2], 8).concat(quad([mx, my + 2], [mx + 4, my + 9], [mx + 10, my + 4], 8)), { w: 3 });
  // bigodes brancos
  for (const sd of [-1, 1]) for (const dy of [-3, 5]) stroke(ctx, [[mx + sd * 24, my - 4 + dy * 0.4], [mx + sd * 74, my - 10 + dy * 1.8]], { w: 2.4, color: '#ffffff', jit: 0.3 });
}
// P: {x,y(chão),s,flip,pose:'sit'|'stand', walk(fase|null), tailUp 0..1, turn, eyes, blink, look, meow 0..1, spot, kid, tilt}
function fj(ctx, P, t) {
  const s = P.s ?? 1, f = P.flip ?? 1, kid = !!P.kid;
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s);
  fillPoly(ctx, ell(0, 4, P.pose === 'sit' ? 80 : 110, 12), 'rgba(60,40,20,0.14)');
  const sway = Math.sin(t * 1.6 + (P.seed || 0)) * 8;
  const hs = kid ? 1.32 : 1;
  const head = (hx, hy) => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(P.tilt || 0); ctx.scale(hs, hs); if (f < 0) ctx.scale(-1, 1); fjHead(ctx, { ...P, turn: (P.turn || 0) * f }, t); ctx.restore(); };
  if (P.pose === 'sit') {
    const up = P.tailUp || 0;
    fluffyTail(ctx, quad([30, -20], [150 + sway, lerp(-10, -120, up)], [lerp(120, 70, up) + sway, lerp(-110, -260, up)], 18), 21);
    for (const sd of [-1, 1]) shape(ctx, ell(sd * 50, -34, 42, 36, 24), BLK, { w: 6 });
    shape(ctx, ell(0, -84, 72, 92, 40), BLK, { w: 6 });
    fillPoly(ctx, ell(0, -92, 34, 62, 28), WHT);   // peito branco
    for (const sd of [-1, 1]) { stroke(ctx, [[sd * 16, -70], [sd * 20, -12]], { w: 4, alpha: 0.6 }); shape(ctx, ell(sd * 22, -8, 22, 13, 18), WHT, { w: 5 }); }
    head(0, -186);
  } else {
    const ph = P.walk ?? 0, walking = P.walk != null, up = P.tailUp || 0;
    fluffyTail(ctx, quad([-84, -104], [lerp(-170, -120, up) + sway * 0.6, lerp(-90, -210, up)], [lerp(-190, -70, up) + sway, lerp(-40, -300, up)], 18), 21);
    const legs = [[-58, 0], [-36, Math.PI], [44, Math.PI / 2], [64, Math.PI * 1.5]];
    legs.forEach(([lx, o]) => {
      const sw = walking ? Math.sin(ph + o) * 16 : 0, lift = walking ? Math.max(0, Math.sin(ph + o)) * 10 : 0;
      stroke(ctx, [[lx, -70], [lx + sw, -8 - lift]], { w: 24 }); stroke(ctx, [[lx, -70], [lx + sw, -8 - lift]], { w: 14, color: BLK });
      shape(ctx, ell(lx + sw + 4, -8 - lift, 15, 10, 14), WHT, { w: 4 });
    });
    shape(ctx, ell(0, -96, 96, 46, 40), BLK, { w: 6 });
    fillPoly(ctx, ell(30, -66, 52, 14, 24), WHT);
    stroke(ctx, ell(0, -96, 96, 46, 40), { w: 6, closed: true });
    head(96, -150);
  }
  ctx.restore();
}
const GUTO = { spot: true, seed: 0 };          // o macho (pinta no nariz)
const MEL = { s: 0.92, seed: 2 };              // a fêmea
const meowEnv = (t, t0, d = 0.55) => (t > t0 && t < t0 + d ? Math.sin(Math.PI * (t - t0) / d) : 0);
const miau = (ctx, x, y, txt, k, size = 54, tail = [x - 60, y + 90]) => {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  bubble(ctx, x, y, 30 + txt.length * size * 0.32, size * 0.95, tail[0], tail[1]);
  handText(ctx, txt, x, y + 4, { size, color: C.ink, font: 'Marker Felt' }); ctx.restore();
};
const quiet = (ctx, x, y, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; bubble(ctx, x, y, 62, 40, x - 26, y + 70); for (let k = -1; k <= 1; k++) dot(ctx, x + k * 22, y + 2, 7); ctx.restore(); };

// ---------- planos ----------
// história linear, sempre seguindo o macho: filhote chama a mãe → cresce → com gato fala de rabo/nariz → com você, mia
const S = [];
const CUT = (i, d = 0.2) => Math.max(FE(i - 1) + 0.03, F(i) - d);
const T_FILHOTE = wordT(1, /filhote/), T_MAE = wordT(1, /mãe/);
const T_CRESCE = wordT(2, /grande/), T_RABO = wordT(2, /rabo/), T_NARIZ = wordT(2, /^nariz/);
const T_GUARDA = wordT(3, /fica/), T_VOCE = wordT(3, /gente/), T_SO = wordT(0, /^Só/);
const B = [0, CUT(1), CUT(2), CUT(3)];
const DUR = Math.round((FE(4) + 1.8) * 30) / 30;
B.push(DUR);
const at = (i, tg) => tg - B[i];
const M_KID = B[1] + 0.15, M_ADULT = FE(3) + 0.05, M_CTA = FE(4) + 0.25;
const SFX = { filhote: M_KID, adulto: M_ADULT, cta: M_CTA };   // o mix lê daqui

// 1 GANCHO — o casal sentado lado a lado, um olhando pro outro, em silêncio
S.push({
  still: 1.3,
  cam: K({ x: 540, y: 960, z: 1.15 }, [[0, {}], [B[1], { z: 1.24, y: 980 }, 'sine']]),
  draw(ctx, t) {
    quintal(ctx, t);
    const so = seg(t, T_SO - 0.15, T_SO + 0.25, 'inOut');   // "Só pra você": os dois viram pra câmera
    fj(ctx, { ...MEL, x: 380, y: FLOOR, pose: 'sit', turn: lerp(0.5, 0, so), look: so > 0.5 ? [0, 0.2] : null, eyes: so > 0.5 ? 'big' : null, blink: so > 0.5 ? 0 : blink(t, 2) }, t);
    fj(ctx, { ...GUTO, x: 700, y: FLOOR, pose: 'sit', flip: -1, turn: lerp(0.5, 0, so), look: so > 0.5 ? [0, 0.2] : null, eyes: so > 0.5 ? 'big' : null, tilt: 0.08 * so, blink: so > 0.5 ? 0 : blink(t, 5) }, t);
    quiet(ctx, 330, 800, seg(t, 0.6, 0.9, 'out')); quiet(ctx, 760, 790, seg(t, 1.0, 1.3, 'out'));
  },
});
// 2 "O miado começa no filhote: é assim que ele chama a mãe." — ele, filhote, mia; a mãe vem
S.push({
  still: 1.3,
  cam: K({ x: 400, y: 1000, z: 1.45 }, [[0, {}], [at(1, T_MAE - 0.6), { z: 1.45 }], [at(1, T_MAE + 0.5), { z: 1.2, x: 470 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[1];
    quintal(ctx, t);
    const come = seg(tg, T_MAE - 1.0, T_MAE + 0.3, 'out');
    fj(ctx, { ...MEL, x: lerp(1150, 660, come), y: FLOOR, pose: 'stand', flip: -1, walk: come > 0 && come < 0.98 ? tg * 9 : null, tailUp: 0.9, turn: 0.6 }, tg);
    const mw = Math.max(meowEnv(tg, M_KID, 0.5), meowEnv(tg, M_KID + 1.0, 0.45) * 0.8);
    fj(ctx, { ...GUTO, kid: true, s: 0.7, x: 360, y: FLOOR, pose: 'sit', turn: lerp(0, 0.5, come), meow: mw, eyes: come > 0.9 ? 'happy' : 'big' }, tg);
    miau(ctx, 230, 860, 'miau', pop(tg, M_KID, 0.3) * (1 - seg(tg, T_MAE + 0.3, T_MAE + 0.6)), 50, [320, 930]);
  },
});
// 3 "Depois que cresce, com outro gato ele conversa de outro jeito: rabo em pé e nariz com nariz." — ele cresce andando até ela; rabo em pé; nariz com nariz
const G2X = 760, MEET = G2X - 2 * 96 * 0.95 - 150;
S.push({
  still: 4.6,
  cam: K({ x: 520, y: 960, z: 1.0 }, [[0, {}], [at(2, T_RABO), { z: 1.05 }, 'sine'], [at(2, T_NARIZ - 0.1), { z: 1.6, x: (MEET + G2X) / 2, y: 1010 }, 'inOut']]),
  draw(ctx, t) {
    const tg = t + B[2];
    quintal(ctx, t);
    const w = seg(tg, B[2], T_NARIZ - 0.15, 'inOut'), touch = tg > T_NARIZ - 0.05;
    const gr = seg(tg, T_CRESCE - 0.3, T_CRESCE + 0.9, 'inOut');
    const x = lerp(90, MEET, w);
    fj(ctx, { ...MEL, s: 0.95, x: G2X, y: FLOOR, pose: 'stand', flip: -1, tailUp: seg(tg, T_RABO + 0.3, T_RABO + 0.8, 'out') * 0.8, turn: 0.9, eyes: touch ? 'closed' : null, blink: blink(tg, 6) }, tg);
    fj(ctx, { ...GUTO, kid: gr < 0.5, s: lerp(0.6, 1.0, gr), x, y: FLOOR, pose: 'stand', walk: w < 0.98 ? tg * 8 : null, tailUp: seg(tg, T_RABO - 0.3, T_RABO + 0.3, 'out'), turn: 0.9, eyes: touch ? 'closed' : null, blink: blink(tg, 3) }, tg);
    const lb = seg(tg, T_RABO + 0.05, T_RABO + 0.35, 'out') * (1 - seg(tg, T_NARIZ - 0.5, T_NARIZ - 0.2));
    if (lb > 0) {   // anotação: rabo em pé = "oi"
      ctx.save(); ctx.globalAlpha = lb; const ax = x - 80, ay = 700;
      stroke(ctx, quad([ax + 40, ay + 30], [ax + 70, ay + 80], [ax + 20, ay + 140], 10), { w: 5 });
      stroke(ctx, [[ax + 8, ay + 116], [ax + 20, ay + 140], [ax + 44, ay + 124]], { w: 5 });
      handText(ctx, '= "oi!"', ax + 40, ay, { size: 70, color: '#c8302a', font: 'Marker Felt' });
      ctx.restore();
    }
  },
});
// 4 "O miado, ele guarda pra você." + CTA — sentados, a câmera abre e mostra a pessoa; ele vira e mia pra ela
const YOU = { ...POSE.idle, hair: 'side', outfit: 'sweater', color: '#5d7a9a' };
S.push({
  still: 3.2,
  cam: K({ x: 400, y: 980, z: 1.25 }, [[0, {}], [at(3, T_GUARDA - 0.2), { z: 1.25 }], [at(3, T_GUARDA + 0.7), { x: 580, y: 940, z: 1.05 }, 'inOut'], [at(3, DUR), { z: 1.12 }, 'sine']]),
  draw(ctx, t) {
    const tg = t + B[3];
    quintal(ctx, t);
    drawStick(ctx, { ...YOU, x: DOOR_X + 20, y: hipY(1.05), s: 1.05, face: tg > M_ADULT + 0.2 ? 'smile' : 'neutral', look: [-0.8, 0.6], blink: blink(tg, 7) });
    fj(ctx, { ...MEL, x: 250, y: FLOOR, pose: 'sit', turn: 0.4, blink: blink(tg, 2) }, tg);
    const turnYou = seg(tg, T_VOCE - 0.4, T_VOCE + 0.1, 'inOut');
    const mw = Math.max(meowEnv(tg, M_ADULT, 0.6), meowEnv(tg, M_CTA, 0.55));
    fj(ctx, { ...GUTO, x: 560, y: FLOOR, pose: 'sit', turn: lerp(-0.4, 0.5, turnYou), look: turnYou > 0.5 ? [0.7, -0.7] : null, tilt: -0.12 * turnYou, meow: mw, blink: mw > 0 ? 0 : blink(tg, 4) }, tg);
    miau(ctx, 650, 790, 'MIAU', pop(tg, M_ADULT, 0.3) * (1 - seg(tg, F(4) - 0.1, F(4) + 0.2)), 58, [600, 880]);
    miau(ctx, 650, 790, 'miau?', pop(tg, M_CTA, 0.3), 52, [600, 880]);
  },
});

S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });
const D = (tw = 0.3) => ({ type: 'dissolve', tw });
const TRANS = [D(0.3), D(0.35), D(0.35)];

// ---------- camada de tela ----------
const BIG = (g, txt, y, size, col = '#fffdf7', rot = -0.02) => handText(g, txt, 540, y, { size, color: col, outline: 12, outlineColor: C.ink, rot });
const TXT = [
  { t0: 0, t1: B[1], draw(g, t) {
    const dy = 6 * (1 - seg(t, 0, 0.35, 'out'));
    BIG(g, 'GATO QUASE NÃO MIA', 360 + dy, 92);
    BIG(g, 'PRA OUTRO GATO', 470 + dy, 96, '#fffdf7', -0.03);
    const k = pop(t, T_SO - 0.06, 0.35);
    if (k > 0) { g.save(); g.translate(540, 590); g.scale(k, k); g.translate(-540, -590); BIG(g, 'SÓ PRA VOCÊ', 590, 110, '#ffe21a', -0.04); g.restore(); }
  } },
  { t0: F(4) - 0.1, t1: DUR, draw(g, t) {
    const k = pop(t, F(4) - 0.1, 0.4);
    g.save(); g.translate(540, 0); g.scale(k, k); g.translate(-540, 0);
    BIG(g, 'O SEU MIA', 360, 96);
    BIG(g, 'PEDINDO O QUÊ?', 475, 96, '#ffe21a', -0.03);
    handText(g, 'conta aqui ↓', 540, 575, { size: 58, color: '#fffdf7', outline: 9, outlineColor: C.ink, font: 'Marker Felt', rot: -0.02 });
    g.restore();
  } },
];

// ---------- legendas karaokê (1–4 palavras por bloco, saindo de words.json) ----------
function blocks() {
  const out = [];
  const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const fis = Object.keys(byF).map(Number).sort((a, b) => a - b);
  for (const fi of fis) {
    const ws = byF[fi].map(w => ({ ...w, w: w.w.toUpperCase() }));
    const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'DAS', 'DOS', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PARA', 'PRA', 'PROS', 'É', 'EM', 'NOS', 'COMO', 'FOI', 'POR', 'NEM', 'MAS', 'SÓ', 'SEU', 'ELE']);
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
const SIGN_T = FE(4) + 0.6;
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
