// HISTÓRIAS DO ACERVO #3 — a Rua do Avião (Pirambu, 20/10/1973). Collab com @PirambuPensante.
// v3: o cartum é festivo ANTES da queda (palanque, povo, jatos em acrobacia com fumaça colorida); a queda é sugerida
// (o jato some atrás dos telhados, fumaça ao longe), sem explosão, fogo desenhado, rosto de vítima ou piloto. Depois do fogo, só páginas reais (arquivo Pirambu Pensante) com marcador laranja.
const fs = require('fs');
const path = require('path');
const E = '../../../engine/lib/';
const L = require(E + 'ink');
const A = require(E + 'anim');
const { drawStick, POSE, walk } = require(E + 'rig');
const core = require('../../../engine/core');
const { C, stroke, shape, ell, rrect, quad, fillPoly, handText, dot, hash } = L;
const { GlobalFonts, Image, createCanvas } = require('@napi-rs/canvas');
const { K, seg, pop, blink, clamp, EASE } = A;
const PROPS = require(E + 'props');
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');

GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal'), 'Jornal');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('jornal-italico'), 'JornalI');

const FLOOR = 1180;
const hipY = (s = 1, g = FLOOR) => g - 168 * s;
const ORANGE = '#e07a3c';
const F = i => FR[i].t0;
const FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };

// ---------- páginas reais (fotos do arquivo Pirambu Pensante) ----------
const IMG = {};
function img(n) {
  if (!IMG[n]) {
    // As páginas originais (arquivo do Pirambu Pensante) NÃO estão no repositório.
    // Coloque as suas em exemplos/phc-03-rua-do-aviao/acervo/<nome>.jpg, ou aponte ACERVO_DIR para outra pasta.
    // Sem o arquivo, entra um placeholder do mesmo tamanho lógico, e o resto da cena roda igual.
    const dir = process.env.ACERVO_DIR || path.join(__dirname, '../acervo');
    const f = path.join(dir, n + '.jpg');
    if (fs.existsSync(f)) { const im = new Image(); im.src = fs.readFileSync(f); IMG[n] = im; }
    else IMG[n] = placeholder(n);
  }
  return IMG[n];
}
function placeholder(n) {
  const w = 1200, h = 1700, cv = createCanvas(w, h), g = cv.getContext('2d');
  g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(60,45,30,0.18)';
  for (let y = 260; y < h - 120; y += 46) g.fillRect(90, y, w - 180 - ((y * 37) % 300), 14);
  g.strokeStyle = '#8a6d45'; g.lineWidth = 10; g.strokeRect(40, 40, w - 80, h - 80);
  g.fillStyle = '#5a4630'; g.textAlign = 'center'; g.font = '120px Jornal'; g.fillText('PÁGINA ' + n.toUpperCase(), w / 2, 190);
  g.font = '48px CapFont'; g.fillText('coloque a imagem em acervo/' + n + '.jpg', w / 2, h - 80);
  return cv;
}
// r = recorte [x, y, w, h] em frações da imagem; o.w = largura na tela; o.hl = [[caixa em frações da imagem, progresso 0..1]]
function photo(ctx, n, r, o) {
  const im = img(n);
  const sx = r[0] * im.width, sy = r[1] * im.height, sw = r[2] * im.width, sh = r[3] * im.height;
  const w = o.w, h = w * sh / sw;
  if ((o.s ?? 1) <= 0.01 || (o.a ?? 1) <= 0.01) return { w, h };
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); const s = o.s ?? 1; ctx.scale(s, s); ctx.globalAlpha = o.a ?? 1;
  const pad = o.pad ?? 16;
  fillPoly(ctx, rrect(-w / 2 - pad + 14, -h / 2 - pad + 20, w + 2 * pad, h + 2 * pad, 6), 'rgba(30,20,10,0.28)');
  shape(ctx, rrect(-w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad, 6), '#f1e7d0', { w: 5 });
  ctx.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  // tom sépia leve e escurecimento opcional
  ctx.fillStyle = 'rgba(120,80,30,0.10)'; ctx.fillRect(-w / 2, -h / 2, w, h);
  if (o.dark) { ctx.fillStyle = `rgba(18,12,8,${o.dark})`; ctx.fillRect(-w / 2, -h / 2, w, h); }
  for (const [b, k] of (o.hl || [])) {
    if (k <= 0) continue;
    const bx = -w / 2 + (b[0] * im.width - sx) / sw * w, by = -h / 2 + (b[1] * im.height - sy) / sh * h;
    const bw = b[2] * im.width / sw * w, bh = b[3] * im.height / sh * h;
    const box = rrect(bx - 10, by - 8, bw + 20, bh + 16, Math.min(40, bh / 3)); const all = box.concat(box.slice(0, 6));
    stroke(ctx, all.slice(0, Math.max(2, Math.floor(all.length * k))), { w: 11, color: ORANGE, alpha: 0.95, seed: 70 + b[1] * 10, taper: false });
  }
  if (o.cap) { // crédito da página, discreto, colado embaixo
    ctx.font = '30px CapFont'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(o.cap).width;
    fillPoly(ctx, rrect(-w / 2 - pad, -h / 2 - pad - 66, tw + 36, 52, 12), 'rgba(20,14,10,0.78)');
    ctx.fillStyle = '#f3e3c0'; ctx.fillText(o.cap, -w / 2 - pad + 18, -h / 2 - pad - 39);
  }
  ctx.restore();
  return { w, h };
}
// fundo escuro de mesa de arquivo, para as páginas
function desk(ctx, glow = 0.5) {
  fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, 5000], [-3000, 5000]], '#2a2119');
  for (let k = 4; k >= 1; k--) fillPoly(ctx, ell(540, 900, 520 + k * 160, 760 + k * 160, 40), `rgba(120,90,55,${0.05 * glow})`);
}

// ---------- cenário em traço ----------
function ground(ctx, y = FLOOR, col = 'rgba(170,140,100,0.16)') {
  fillPoly(ctx, [[-3000, y], [4000, y], [4000, y + 4000], [-3000, y + 4000]], col);
  stroke(ctx, [[-1500, y], [2600, y]], { w: 7, jit: 2 });
}
function sky(ctx, c = [222, 230, 228], a = 0.6, yb = FLOOR) {
  fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, yb - 2], [-3000, yb - 2]], `rgba(${c[0]},${c[1]},${c[2]},${a})`);
}
function cloud(ctx, cx, cy, r, col = '#eef0ee', w = 6) {
  const pts = []; const n = 6;
  for (let i = 0; i < n * 8; i++) { const a = i / (n * 8) * 6.283; const k = 1 + 0.15 * Math.abs(Math.sin(a * n / 2)); pts.push([cx + Math.cos(a) * r * 1.5 * k, cy + Math.sin(a) * r * 0.55 * k]); }
  shape(ctx, pts, col, { w });
}
// casas baixas do Pirambu (porta, janela, telhado de telha)
const CORES = ['#e9b9a0', '#a9cfd2', '#ecd78f', '#c8d9a4', '#e3c3d6', '#f0d2a8'];
function casas(ctx, y = FLOOR, x0 = -300, n = 9, seed = 1, o = {}) {
  let x = x0;
  for (let i = 0; i < n; i++) {
    const w = 210 + hash(i * 3.1 + seed) * 90, h = 200 + hash(i * 5.7 + seed) * 70;
    const col = CORES[Math.floor(hash(i * 7.3 + seed) * CORES.length)];
    shape(ctx, rrect(x, y - h, w, h, 3), o.mono ? '#d8cbb4' : col, { w: 6 });
    shape(ctx, [[x - 14, y - h], [x + w / 2, y - h - 70], [x + w + 14, y - h]], o.mono ? '#b9a68a' : '#c9775a', { w: 6 });
    shape(ctx, rrect(x + w * 0.18, y - 130, 56, 130, 4), '#7a5a40', { w: 5 });
    shape(ctx, rrect(x + w * 0.58, y - h + 60, 60, 56, 4), '#f6efe0', { w: 5 });
    stroke(ctx, [[x + w * 0.58 + 30, y - h + 60], [x + w * 0.58 + 30, y - h + 116]], { w: 3 });
    x += w + 6;
  }
}
function coqueiro(ctx, x, y, h = 520, t = 0) {
  stroke(ctx, quad([x, y], [x + 30, y - h * 0.5], [x + 10, y - h], 14), { w: 22 });
  stroke(ctx, quad([x, y], [x + 30, y - h * 0.5], [x + 10, y - h], 14), { w: 12, color: '#a07a52' });
  const tx = x + 10, ty = y - h; const sw = Math.sin(t * 1.3 + x) * 0.06;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + sw; const L2 = 190;
    shape(ctx, quad([tx, ty], [tx + Math.cos(a) * L2 * 0.6, ty + Math.sin(a) * L2 * 0.6 - 40], [tx + Math.cos(a) * L2, ty + Math.sin(a) * L2 + 60], 12).concat(quad([tx + Math.cos(a) * L2, ty + Math.sin(a) * L2 + 60], [tx + Math.cos(a) * L2 * 0.5, ty + Math.sin(a) * L2 * 0.5], [tx, ty], 10)), '#79a85e', { w: 5 });
  }
}
// placa de rua + tabuleta pintada
function placas(ctx, x, y, t, k2 = 1, hl = 0) {
  shape(ctx, rrect(x - 300, y - 60, 600, 110, 10), '#2f5d8a', { w: 6 });
  ctx.font = '50px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4f1e6';
  ctx.fillText('R. GOMES PARENTE', x, y - 4);
  if (k2 <= 0.01) return;
  ctx.save(); ctx.translate(x + 10, y + 140); ctx.rotate(-0.04 + Math.sin(t * 1.4) * 0.01); ctx.scale(k2, k2);
  shape(ctx, rrect(-210, -55, 420, 110, 8), '#c9a06a', { w: 6 });
  for (let i = 0; i < 3; i++) stroke(ctx, [[-200, -30 + i * 30], [200, -28 + i * 30]], { w: 2, alpha: 0.25 });
  handText(ctx, 'RUA DO AVIÃO', 0, 4, { size: 66, color: '#7a2418' });
  if (hl > 0) { const box = rrect(-232, -76, 464, 152, 40); const all = box.concat(box.slice(0, 6)); stroke(ctx, all.slice(0, Math.max(2, Math.floor(all.length * hl))), { w: 11, color: ORANGE, taper: false, seed: 9 }); }
  ctx.restore();
}
// jato Xavante (asa reta, tanques na ponta, cauda alta), em perfil de cima/de lado simplificado
function jato(ctx, x, y, ang, s = 1, smoke = 0, t = 0, sy = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s * sy);
  if (smoke > 0) for (let i = 1; i < 9; i++) fillPoly(ctx, ell(-110 - i * 46, 6 + Math.sin(t * 6 + i) * 3, 22 + i * 5, 14 + i * 3, 16), `rgba(250,250,246,${smoke * (1 - i / 9) * 0.8})`);
  shape(ctx, [[-50, -8], [10, -66], [44, -66], [30, -8]], '#cfd3d4', { w: 5 });      // asa de trás
  shape(ctx, [[-100, -6], [-40, -16], [70, -16], [118, -2], [70, 14], [-90, 12]], '#e9ece9', { w: 6 }); // fuselagem
  shape(ctx, [[-96, -6], [-112, -46], [-82, -46], [-66, -10]], '#cfd3d4', { w: 5 });  // deriva
  shape(ctx, ell(58, -18, 24, 12, 16), '#9ab8c8', { w: 4 });                       // cabine
  shape(ctx, [[-44, 6], [8, 64], [44, 64], [28, 6]], '#e1e4e1', { w: 5 });            // asa da frente
  shape(ctx, ell(28, 66, 20, 8, 14), '#d8dcd9', { w: 4 });                          // tanque na ponta
  ctx.restore();
}
function bandeirolas(ctx, x0, x1, y, sag = 40, t = 0) {
  const n = 14; const pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI) * sag]); }
  stroke(ctx, pts, { w: 4 });
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const mx = (ax + bx) / 2, my = (ay + by) / 2;
    shape(ctx, [[ax + 4, ay], [bx - 4, by], [mx, my + 52 + Math.sin(t * 3 + i) * 4]], i % 2 ? '#3d8a4a' : '#e9c43a', { w: 4 });
  }
}
function palanque(ctx, x, y, w = 760) {
  shape(ctx, rrect(x - w / 2, y - 150, w, 150, 4), '#d8c7a6', { w: 6 });
  for (let i = 0; i < 6; i++) stroke(ctx, [[x - w / 2 + 10 + i * w / 6, y - 150], [x - w / 2 + 10 + i * w / 6, y]], { w: 3, alpha: 0.35 });
  shape(ctx, rrect(x - w / 2 - 20, y - 168, w + 40, 26, 6), '#b89a6c', { w: 5 });
}

// ---------- elenco (anos 70, sem caricatura) ----------
const PELE = ['#f3dcc4', '#d9ad84', '#b9845a', '#8f5f3f'];
const AUT = { outfit: 'suit', color: '#3f4650', hair: 'slick', hairColor: '#2a2a2a', skin: PELE[0] };
const AUT2 = { outfit: 'suit', color: '#55524a', hair: 'slick', hairColor: '#6a6a6a', glasses: 'round', skin: PELE[1] };
const AUT3 = { outfit: 'suit', color: '#2e3a4a', hair: 'slick', hairColor: '#3a2a1a', stache: 'small', skin: PELE[1] };
const POVO = [
  { outfit: 'dress', color: '#d9785a', hair: 'bun', hairColor: '#2a1c12', skin: PELE[2] },
  { outfit: 'vest', color: '#6a8aa8', hair: 'curly', hairColor: '#1e1510', skin: PELE[3] },
  { outfit: 'sweater', color: '#e0b04a', hair: 'side', hairColor: '#3a2618', skin: PELE[1], s: 0.72 },
  { outfit: 'dress', color: '#7da36a', hair: 'curly', hairColor: '#24170f', skin: PELE[2] },
  { hat: 'palheta', outfit: 'vest', color: '#a8826a', stache: 'small', hairColor: '#2a1c12', skin: PELE[1] },
  { outfit: 'sweater', color: '#c4584a', hair: 'spiky', hairColor: '#1e1510', skin: PELE[3], s: 0.7 },
];
const VOVO = { outfit: 'dress', color: '#8a7aa8', hair: 'bun', hairColor: '#d8d8d8', glasses: 'round', skin: PELE[2] };
const JOVEM = { outfit: 'sweater', color: '#3d7a6a', hair: 'curly', hairColor: '#1e1510', skin: PELE[3] };
const UP = [0, -1];
const APONTA = { armR: [2.45, 0.15] };

// ---------- planos sobre a fala ----------
const CUT = (i, d = 0.3) => Math.max(FE(i - 1) + 0.03, F(i) - d);
// planos: 0 rua · 1 capas · 2 avenida · 3 palanque · 4 jatos · 5 relógio · 6 queda (frases 6–8) · 7 multidão · 8 jornais · 9 família
// · 10 piloto (12–13) · 11 suspensa · 12 rua · 13 arquivo · 14 CTA · 15 assinatura
const B = [0, CUT(1), CUT(2), CUT(3), CUT(4), CUT(5), CUT(6), CUT(9, 0.15), CUT(10), CUT(11), CUT(12), CUT(14), CUT(15), CUT(16), CUT(17), CUT(18, 0.4)];
const DUR = Math.round((FE(18) + 1.5) * 30) / 30;
B.push(DUR);
const S = [];
const at = (i, tg) => tg - B[i];

// rua (1º e penúltimo plano: loop)
function rua(ctx, t, o = {}) {
  sky(ctx, [236, 228, 206], 0.6);
  cloud(ctx, 900, 560, 80); cloud(ctx, 160, 520, 60);
  casas(ctx, FLOOR, -320, 8, 3);
  coqueiro(ctx, 990, FLOOR, 560, t);
  ground(ctx, FLOOR);
  placas(ctx, 520, 640, t, o.k2 ?? 1, o.hl ?? 0);
}

// 1 GANCHO — "Tem uma rua no Pirambu que o pessoal chama de Rua do Avião."
S.push({
  still: 2.4,
  cam: K({ x: 540, y: 820, z: 1.0 }, [[0, {}], [4, { y: 800, z: 1.06 }, 'sine']]),
  draw(ctx, t) {
    const tr = at(0, wordT(0, /^Rua$/));
    rua(ctx, t, { k2: 1, hl: seg(t, tr + 0.3, tr + 1.1, 'inOut') });
    // sombra de um jato cruzando a parede
    const u = seg(t, 1.0, 2.2, 'inOut');
    if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha = 0.16 * Math.sin(u * Math.PI); ctx.filter = 'blur(6px)'; jato(ctx, -200 + u * 1500, 980 - u * 120, -0.1, 1.6); ctx.restore(); }
    const dy = 8 * (1 - seg(t, 0, 0.5, 'out'));
    handText(ctx, 'PIRAMBU · FORTALEZA', 540, 300 + dy, { size: 50, color: '#4a3a2a', font: 'Jornal' });
    handText(ctx, 'A RUA DO AVIÃO', 540, 400 + dy, { size: 116, color: '#ffe21a', outline: 13, outlineColor: C.ink, rot: -0.02 });
  },
});

// 2 "E o nome não é à toa." — três capas batendo, rápido
S.push({
  still: 1.4,
  cam: K({ x: 540, y: 860, z: 1.0 }, [[0, {}], [4, { z: 1.05 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx);
    const P = [
      ['a06', [0.04, 0.12, 0.92, 0.86], 470, 760, -0.06, 0.05],
      ['a10', [0, 0.22, 1, 0.66], 620, 900, 0.05, 0.38],
      ['a02', [0, 0.07, 1, 0.9], 520, 980, -0.02, 0.71],
    ];
    P.forEach(([n, r, x, y, rot, t0], i) => {
      const k = clamp((t - t0) / 0.22); if (k <= 0) return;
      const sc = 1.35 - 0.35 * EASE.out(k); const later = P.slice(i + 1).filter(p => t > p[5]).length;
      photo(ctx, n, r, { x, y: y - later * 20, w: 700 - later * 30, rot: rot * (1 + (1 - k)), s: sc, a: Math.min(1, k * 3), dark: later * 0.25 });
    });
    const ky = seg(t, 0.95, 1.35, 'out');
    if (ky > 0) { ctx.save(); ctx.globalAlpha = ky; handText(ctx, '1973', 540, 380, { size: 190, font: 'Jornal', color: '#f3e3c0', outline: 10, outlineColor: '#1b120c' }); ctx.restore(); }
  },
});

// 3 "No sábado, vinte de outubro de 1973, Fortaleza inaugurava a Avenida Leste-Oeste." — a avenida nova (foto da época)
S.push({
  still: 2.6,
  cam: K({ x: 540, y: 860, z: 1.0 }, [[0, {}], [5, { x: 560, y: 880, z: 1.08 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx);
    photo(ctx, 'a03', [0.01, 0.1, 0.98, 0.83], { x: 540, y: 760, w: 900, rot: -0.015, s: 0.96 + 0.04 * pop(t, 0, 0.6, 'out'), cap: 'Av. Leste-Oeste · Correio do Ceará, out. 1973' });
    const k = seg(t, 0.2, 0.9, 'out');
    ctx.save(); ctx.globalAlpha = k;
    fillPoly(ctx, rrect(130, 330 + (1 - k) * 20, 820, 120, 16), '#fffdf7');
    stroke(ctx, rrect(130, 330 + (1 - k) * 20, 820, 120, 16), { w: 5, closed: true });
    handText(ctx, 'SÁBADO · 20/10/1973', 540, 392 + (1 - k) * 20, { size: 62, font: 'Jornal', color: C.ink });
    ctx.restore();
  },
});

// 4 "Tinha ministro, governador e prefeito no palanque, e o bairro inteiro na rua pra ver a festa."
S.push({
  still: 1.4,
  cam: null,
  draw(ctx, t) {
    sky(ctx, [232, 236, 230], 0.6, 760);
    bandeirolas(ctx, -60, 1140, 240, 60, t);
    palanque(ctx, 540, 760);
    [[AUT2, 330], [AUT, 540], [AUT3, 750]].forEach(([c, x], i) => drawStick(ctx, { ...c, x, y: hipY(0.9, 610), s: 0.9, ...(i === 1 ? { armR: [1.2, -0.6] } : POSE.idle), face: 'neutral', look: [0, -0.3], blink: blink(t, i + 1) }));
    // microfone
    stroke(ctx, [[600, 610], [600, 470]], { w: 5 }); shape(ctx, ell(600, 460, 12, 18, 14), '#555', { w: 4 });
    // a rua, embaixo: o povo olhando pra cima
    fillPoly(ctx, [[-3000, 900], [4000, 900], [4000, 3000], [-3000, 3000]], 'rgba(170,140,100,0.16)');
    casas(ctx, 1500, -300, 8, 11, { mono: true });
    ground(ctx, 1500);
    POVO.forEach((c, i) => {
      const x = 110 + i * 175, s = c.s || 0.92;
      drawStick(ctx, { ...c, x, y: hipY(s, 1500), s, ...(i === 2 ? APONTA : POSE.idle), face: i === 2 ? 'smile' : 'neutral', look: UP, blink: blink(t, i + 4) });
    });
  },
});

// 5 "Pra abrir a solenidade, quatro jatos Xavante da Base Aérea faziam acrobacias por cima das casas."
// o momento caricato do vídeo: os quatro jatos dão looping com fumaça colorida e o povo vibra (antes de qualquer tragédia)
const FUM = ['#3d9a4a', '#f0c52a', '#2f6db0', '#fffdf7'];
function acro(i, tt) {                      // trajetória cicloide: entra pela esquerda e dá um looping sobre as casas
  const u = tt - i * 0.22, vx = 300, R = 210, om = 2.3;
  const x = -260 + vx * u - R * Math.sin(om * Math.max(0, u - 0.6)) - i * 40;
  const y = 600 + i * 26 - R * (1 - Math.cos(om * Math.max(0, u - 0.6)));
  return [x, y];
}
S.push({
  still: 3.0,
  cam: K({ x: 540, y: 780, z: 1.0 }, [[0, {}], [5, { y: 760, z: 1.03 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, [214, 228, 236], 0.7, FLOOR + 300);
    cloud(ctx, 200, 300, 80); cloud(ctx, 880, 240, 100);
    bandeirolas(ctx, -60, 1140, 1040, 40, t);
    for (let i = 3; i >= 0; i--) {
      const pts = []; for (let k = 40; k >= 0; k--) { const tk = t - k * 0.04; if (tk - i * 0.22 < 0) continue; pts.push(acro(i, tk)); }
      if (pts.length > 2) stroke(ctx, pts, { w: 22, color: FUM[i], alpha: 0.75, taper: true, seed: i });
      const [x, y] = acro(i, t), [x2, y2] = acro(i, t + 0.02);
      jato(ctx, x, y, Math.atan2(y2 - y, x2 - x), 0.8, 0, t);
    }
    casas(ctx, FLOOR + 300, -300, 8, 5);
    ground(ctx, FLOOR + 300);
    POVO.slice(0, 5).forEach((c, i) => {
      const s = 0.72 * (c.s || 1); const pula = Math.max(0, Math.sin(t * 7 + i * 1.3)) * 22 * seg(t, 0.8, 1.4);
      drawStick(ctx, { ...c, x: 120 + i * 210, y: hipY(s, FLOOR + 300) - pula, s, ...(i % 2 ? POSE.armsUp : APONTA), face: t > 1 ? 'happy' : 'smile', look: UP, blink: blink(t, i) });
    });
  },
});

// 6 "Eram dez e vinte da manhã," — o relógio; a música cala
S.push({
  still: 1.2,
  cam: K({ x: 540, y: 860, z: 0.96 }, [[0, {}], [3, { z: 1.08 }, 'sine']]),
  draw(ctx, t) {
    fillPoly(ctx, [[-3000, -3000], [4000, -3000], [4000, 5000], [-3000, 5000]], '#efe6d2');
    const cx = 540, cy = 860, R = 330;
    shape(ctx, ell(cx, cy, R + 30, R + 30, 64), '#3a332c', { w: 8 });
    shape(ctx, ell(cx, cy, R, R, 64), '#fffdf7', { w: 6 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; stroke(ctx, [[cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40)], [cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10)]], { w: i % 3 ? 5 : 10 }); }
    const sec = t * 6.283 / 60 * 6;
    const ah = -Math.PI / 2 + (10 + 20 / 60) / 12 * 6.283, am = -Math.PI / 2 + 20 / 60 * 6.283 + sec * 0.002;
    stroke(ctx, [[cx, cy], [cx + Math.cos(ah) * R * 0.5, cy + Math.sin(ah) * R * 0.5]], { w: 16 });
    stroke(ctx, [[cx, cy], [cx + Math.cos(am) * R * 0.78, cy + Math.sin(am) * R * 0.78]], { w: 10 });
    const as = -Math.PI / 2 + Math.floor(t * 1) / 60 * 6.283 * 1;
    stroke(ctx, [[cx, cy], [cx + Math.cos(as) * R * 0.85, cy + Math.sin(as) * R * 0.85]], { w: 4, color: '#c44b3b' });
    dot(ctx, cx, cy, 16);
    handText(ctx, '10H20', 540, 370, { size: 110, font: 'Jornal', color: C.ink });
  },
});

// 7 QUEDA, sóbria — "quando um deles saiu da formação / e caiu sobre as casas da Rua Gomes Parente. / O fogo tomou conta das casas."
// v3: nada de explosão nem fogo desenhado. O jato sai da formação, desce com um rastro fino e some atrás dos telhados.
// Sobe uma coluna de fumaça ao longe, o céu apaga, o povo fica parado olhando. Escurece e entram as páginas.
const GQ = FLOOR + 300;
function rogue(tt) {
  const td = at(6, wordT(7, /caiu/)), tg = at(6, wordT(7, /Gomes/));
  const w = seg(tt, 0.25, td, 'inOut'), d = seg(tt, td, tg + 0.1, 'in');
  const x = 250 + tt * 70 + w * 90 + d * 110;
  const y = 470 + w * 90 + d * 1000;
  const ang = -0.12 + w * 0.25 + d * 0.9;
  return { x, y, ang, w, d };
}
S.push({
  still: null,
  cam: null,
  draw(ctx, t) {
    const tg = at(6, wordT(7, /Gomes/)), ti = tg + 0.12, dur = B[7] - B[6];
    const apaga = seg(t, ti, ti + 2.5, 'inOut');
    sky(ctx, [214, 228, 236], 0.7, GQ);
    if (apaga > 0) { ctx.fillStyle = `rgba(120,116,110,${0.35 * apaga})`; ctx.fillRect(-3000, -3000, 8000, GQ + 2998); }
    cloud(ctx, 860, 300, 110);
    [[0, -120], [0, 120], [-160, 0]].forEach(([dx, dy]) => jato(ctx, 580 + dx + t * 330, 470 + dy - t * 30, -0.12, 0.95, 1, t));
    // rastro e jato só acima da linha dos telhados: atrás das casas ele some de vez (sem vazar no chão nem nos vãos)
    ctx.save(); ctx.beginPath(); ctx.rect(-3000, -3000, 8000, GQ - 210 + 3000); ctx.clip();
    for (let k = 60; k >= 1; k--) {
      const tk = t - k * 0.02; if (tk < 0.3 || tk > ti) continue;
      const p = rogue(tk);
      fillPoly(ctx, ell(p.x - 80 * Math.cos(p.ang), p.y - 80 * Math.sin(p.ang), 12 + k * 0.55, 9 + k * 0.4, 14), `rgba(150,146,140,${clamp(p.w * 1.5) * (1 - k / 61) * 0.35 * (1 - seg(t, ti, ti + 0.8))})`);
    }
    if (t < ti) { const p = rogue(t); jato(ctx, p.x, p.y, p.ang, 1.05, 0, t); }
    ctx.restore();
    // fumaça ao longe, atrás das casas
    const ix = rogue(tg).x;
    const sm = clamp((t - ti) / 3);
    if (sm > 0) for (let i = 0; i < 9; i++) {
      const k = clamp(sm * 1.5 - i * 0.07); if (k <= 0) continue;
      fillPoly(ctx, ell(ix + Math.sin(i * 1.7 + t * 0.4) * 50 * k + i * 18 * k, GQ - 260 - i * 80 * k, 60 + i * 12 * k, 46 + i * 9 * k, 20), `rgba(90,84,80,${0.55 * k})`);
    }
    casas(ctx, GQ, -300, 8, 7);
    ground(ctx, GQ);
    // o povo para e olha; ninguém corre, ninguém faz careta
    [[110, POVO[1]], [250, POVO[2]], [860, POVO[3]], [1010, POVO[4]]].forEach(([x, c], i) => {
      const s = 0.82 * (c.s || 1); const viu = t > ti;
      drawStick(ctx, { ...c, x, y: hipY(s, GQ), s, ...(i === 1 && !viu ? APONTA : POSE.idle), face: viu ? 'sad' : 'neutral', look: viu ? [ix > x ? 1 : -1, -0.4] : UP, blink: blink(t, i + 2) });
    });
    const dk = seg(t, dur - 0.7, dur, 'in');
    if (dk > 0) { ctx.fillStyle = `rgba(16,12,10,${0.9 * dk})`; ctx.fillRect(-3000, -3000, 8000, 9000); }
  },
});

// 8 "Tinha tanta gente e tanto carro em volta que o socorro quase não conseguia passar."
S.push({
  still: 2.0,
  cam: K({ x: 560, y: 880, z: 1.06 }, [[0, {}], [5, { x: 520, y: 900, z: 1.0 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx, 0.3);
    // só a multidão em volta dos destroços (fora o medalhão com o rosto de uma vítima)
    photo(ctx, 'a05', [0.25, 0.16, 0.75, 0.62], { x: 540, y: 760, w: 960, a: seg(t, 0, 0.4, 'out'), cap: 'O Povo, 22/10/1973 · Arquivo Pirambu Pensante' });
  },
});

// 9 "Os jornais de segunda-feira contaram treze vítimas." (sem marcador nas manchetes com 'mata'/'mortos') — Correio (manchete) e O Povo entrando
S.push({
  still: null,
  cam: null,
  draw(ctx, t) {
    desk(ctx);
    const tc = at(8, wordT(10, /jornais/)), tp = at(8, wordT(10, /segunda/)), tt = at(8, wordT(10, /treze/));
    photo(ctx, 'a02', [0, 0.07, 1, 0.9], { x: 540, y: 880, w: 920, rot: 0.01, dark: 0.3 * seg(t, tp + 0.2, tp + 0.6), cap: 'Correio do Ceará · segunda, 22/10/1973' });
    const kp = seg(t, tp + 0.15, tp + 0.6, 'out');
    photo(ctx, 'a10', [0, 0.2, 1, 0.68], { x: 560, y: 900 + (1 - kp) * 1200, w: 860, rot: -0.03, cap: 'O Povo · segunda, 22/10/1973' });
  },
});

// 10 "Numa das casas, uma família inteira se foi: o pai, a mãe e os quatro filhos." — sem zoom nos rostos
S.push({
  still: 2.6,
  cam: K({ x: 540, y: 880, z: 1.0 }, [[0, {}], [5, { z: 1.03 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx, 0.3);
    const tf = at(9, wordT(11, /família/));
    photo(ctx, 'a01', [0, 0.17, 1, 0.68], { x: 540, y: 780, w: 940, dark: 0.18, cap: 'Correio do Ceará · Arquivo Pirambu Pensante' });
  },
});

// 11 "O piloto também não sobreviveu. Era um tenente novo, casado fazia seis meses."
S.push({
  still: 2.0,
  cam: K({ x: 540, y: 860, z: 1.0 }, [[0, {}], [4, { z: 1.05 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx, 0.3);
    photo(ctx, 'a02', [0.01, 0.46, 0.26, 0.38], { x: 540, y: 780, w: 500, rot: -0.02, dark: 0.1, cap: 'Correio do Ceará, 22/10/1973' });
  },
});

// 12 "A inauguração foi suspensa ali mesmo." — o palanque vazio; carimbo
S.push({
  still: 1.8,
  cam: K({ x: 540, y: 800, z: 1.02 }, [[0, {}], [3, { z: 0.98 }, 'sine']]),
  draw(ctx, t) {
    sky(ctx, [206, 206, 200], 0.6, 760);
    bandeirolas(ctx, -60, 1140, 240, 110, 0);
    palanque(ctx, 540, 760);
    stroke(ctx, [[600, 610], [600, 470]], { w: 5 }); shape(ctx, ell(600, 460, 12, 18, 14), '#555', { w: 4 });
    fillPoly(ctx, [[-3000, 760], [4000, 760], [4000, 3000], [-3000, 3000]], 'rgba(150,140,125,0.18)');
    // fita da inauguração, inteira, caída
    stroke(ctx, quad([120, 1060], [540, 1130], [960, 1060], 20), { w: 18, color: '#c44b3b' });
    const ts = at(11, wordT(14, /suspensa/));
    const k = pop(t, ts - 0.05, 0.35, 'backHard');
    if (k > 0.01) {
      ctx.save(); ctx.translate(540, 900); ctx.rotate(-0.12); ctx.scale(1.4 - 0.4 * k, 1.4 - 0.4 * k); ctx.globalAlpha = Math.min(1, k * 2);
      stroke(ctx, rrect(-300, -80, 600, 160, 18), { w: 12, color: '#b3261e', closed: true });
      ctx.font = '96px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b3261e'; ctx.fillText('SUSPENSA', 0, 6);
      ctx.restore();
    }
  },
});

// 13 "Hoje muita gente passa pela Leste-Oeste sem conhecer essa história. No Pirambu, ninguém esqueceu, e a Gomes Parente ficou conhecida como a Rua do Avião." — volta à rua do gancho
S.push({
  still: 3.6,
  cam: K({ x: 540, y: 860, z: 0.94 }, [[0, {}], [6, { x: 530, y: 760, z: 1.08 }, 'sine']]),
  draw(ctx, t) {
    const tr = at(12, wordT(15, /^Avião/));
    rua(ctx, t, { k2: 1, hl: seg(t, tr - 0.5, tr + 0.4, 'inOut') });
    drawStick(ctx, { ...JOVEM, x: -60 + t * 30, y: hipY(0.9), s: 0.9, ...walk(t, 4, 0.35), face: 'neutral', look: [1, 0], blink: blink(t, 2) });
    drawStick(ctx, { ...POVO[0], x: 1120 - t * 25, y: hipY(0.88), s: 0.88, ...walk(t + 1, 4, 0.3), face: 'neutral', look: [-1, 0], blink: blink(t, 3) });
  },
});

// 14 "Essas páginas de jornal são do arquivo do Pirambu Pensante." — os volumes encadernados de outubro de 1973
S.push({
  still: 1.6,
  cam: K({ x: 540, y: 900, z: 1.0 }, [[0, {}], [4, { y: 920, z: 1.07 }, 'sine']]),
  draw(ctx, t) {
    desk(ctx);
    photo(ctx, 'a14', [0, 0.18, 1, 0.82], { x: 540, y: 880, w: 940, rot: 0.01, cap: 'Arquivo do Pirambu Pensante' });
    const k = pop(t, 0.5, 0.5, 'springSoft');
    if (k > 0.01) {
      ctx.save(); ctx.translate(540, 470); ctx.scale(k, k);
      fillPoly(ctx, rrect(-330, -56, 660, 112, 56), '#fffdf7'); stroke(ctx, rrect(-330, -56, 660, 112, 56), { w: 5, closed: true });
      ctx.font = '58px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink; ctx.fillText('@PirambuPensante', 0, 4);
      ctx.restore();
    }
  },
});

// 15 CTA — "Se você é do Pirambu, pergunta pra alguém mais velho da sua família onde estava naquele sábado de manhã, e conta aqui nos comentários o que ouviu."
// o neto chega e pergunta; a avó lembra (balão com os jatos e a fumaça); sobe o card de comentário com a pergunta pro público.
function balao(ctx, x, y, w, h, tx, ty, col = '#fffdf7') {
  shape(ctx, rrect(x - w / 2, y - h / 2, w, h, 34), col, { w: 6 });
  shape(ctx, [[x - 40, y + h / 2 - 4], [x + 20, y + h / 2 - 4], [tx, ty]], col, { w: 5 });
  fillPoly(ctx, rrect(x - w / 2 + 6, y + h / 2 - 16, w - 12, 12, 4), col);
}
S.push({
  still: null,
  cam: K({ x: 540, y: 880, z: 1.04 }, [[0, {}], [6, { z: 1.0 }, 'sine']]),
  draw(ctx, t) {
    const tq = at(14, wordT(17, /pergunta/)), ts = at(14, wordT(17, /sábado/)), tc = at(14, wordT(17, /comentários/));
    sky(ctx, [236, 228, 206], 0.6);
    casas(ctx, FLOOR, -320, 8, 3);
    ground(ctx, FLOOR);
    // calçada: a avó sentada no banco
    shape(ctx, rrect(200, FLOOR - 120, 170, 20, 4), '#b08860', { w: 5 }); stroke(ctx, [[220, FLOOR - 100], [220, FLOOR]], { w: 6 }); stroke(ctx, [[350, FLOOR - 100], [350, FLOOR]], { w: 6 });
    const lembra = t > ts;
    drawStick(ctx, { ...VOVO, x: 285, y: hipY() - 60, ...POSE.idle, legL: [-1.4, 1.4], legR: [-1.2, 1.3], armR: lembra ? [2.5 + Math.sin(t * 3) * 0.12, 0.1] : [1.7, -0.5],
      face: lembra ? 'sad' : t > tq + 0.4 ? 'puzzled' : 'neutral', look: lembra ? [0.4, -1] : [1, 0], blink: blink(t, 7) });
    // o neto chega andando e para na frente dela
    const kw = seg(t, 0, Math.max(0.6, tq - 0.1), 'out'); const anda = kw < 0.98;
    drawStick(ctx, { ...JOVEM, x: 1000 - kw * 420, y: hipY(0.9), s: 0.9, ...(anda ? walk(t, 5, 0.4) : { armR: [1.0, -0.3] }), face: t > tq ? 'puzzled' : 'neutral', look: [-1, 0], blink: blink(t, 8) });
    // pergunta do neto
    const kq = pop(t, tq, 0.45, 'springSoft') * (1 - seg(t, ts + 0.2, ts + 0.5));
    if (kq > 0.01) {
      ctx.save(); ctx.translate(640, 640); ctx.scale(kq, kq); ctx.translate(-640, -640);
      balao(ctx, 640, 640, 560, 190, 640, 820);
      handText(ctx, 'VÓ, ONDE A SENHORA', 640, 600, { size: 50, color: C.ink });
      handText(ctx, 'TAVA NAQUELE SÁBADO?', 640, 668, { size: 50, color: C.ink });
      ctx.restore();
    }
    // lembrança da avó: o céu com os jatos e a fumaça (balão de pensamento)
    const kl = pop(t, ts + 0.1, 0.55, 'springSoft') * (1 - seg(t, tc - 0.4, tc - 0.1));
    if (kl > 0.01) {
      ctx.save(); ctx.translate(430, 560); ctx.scale(kl, kl);
      [[-150, 260, 18], [-110, 210, 26]].forEach(([x, y, r]) => shape(ctx, ell(x, y, r, r, 18), '#fffdf7', { w: 5 }));
      shape(ctx, ell(0, 0, 330, 190, 48), '#dfe9ee', { w: 7 });
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 322, 182, 0, 0, 6.283); ctx.clip();
      [[-150, -50], [-60, -105], [-60, 5]].forEach(([x, y]) => jato(ctx, x + (t - ts) * 50, y, -0.12, 0.42, 1, t));
      for (let k = 0; k < 7; k++) fillPoly(ctx, ell(90 + k * 14, -40 + k * 16, 14 + k * 3, 11 + k * 2, 14), `rgba(58,50,46,${0.8 - k * 0.09})`);
      jato(ctx, 200, 60, 1.0, 0.42, 0, t);
      ctx.save(); ctx.translate(0, 182); ctx.scale(0.45, 0.45); casas(ctx, 0, -760, 8, 4); ctx.restore();
      ctx.restore(); ctx.restore();
    }
    // card de comentário pro público
    const kc = pop(t, tc - 0.25, 0.5, 'backHard');
    if (kc > 0.01) {
      ctx.save(); ctx.translate(540, 520); ctx.scale(kc, kc); ctx.rotate(-0.025);
      fillPoly(ctx, rrect(-392, -112, 800, 236, 30), 'rgba(20,14,10,0.25)');
      shape(ctx, rrect(-400, -120, 800, 236, 30), '#fffdf7', { w: 7 });
      shape(ctx, rrect(-360, -70, 120, 96, 26), '#ffe21a', { w: 6 }); shape(ctx, [[-330, 20], [-292, 22], [-338, 62]], '#ffe21a', { w: 5 });
      for (let i = 0; i < 3; i++) dot(ctx, -330 + i * 30, -22, 8 + 2 * Math.sin(t * 7 + i), C.ink);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '50px CapFont'; ctx.fillStyle = C.ink;
      ctx.fillText('É DO PIRAMBU?', -200, -38); ctx.font = '40px CapFont'; ctx.fillText('PERGUNTA EM CASA', -200, 18);
      ctx.font = '32px "Marker Felt"'; ctx.fillStyle = '#8a5a2a'; ctx.fillText('e conta aqui nos comentários ↓', -200, 74);
      ctx.restore();
    }
  },
});

// 16 ASSINATURA — "E segue o Portal da História do Ceará pra não perder a próxima." — a rua do 1º plano (loop) + card
S.push({
  still: 1.4,
  cam: K({ x: 540, y: 820, z: 1.0 }, [[0, {}], [3, { z: 0.98 }, 'sine']]),
  draw(ctx, t) { rua(ctx, t, { k2: 1 }); },
});

// câmeras que dependem dos tempos de fala
{
  const i4 = at(3, wordT(3, /^bairro/));
  S[3].cam = K({ x: 540, y: 560, z: 1.0 }, [[0, {}], [Math.max(0.5, i4 - 0.6), { y: 600 }, 'sine'], [i4 + 0.3, { y: 1180, z: 1.0 }, 'sine'], [9, { y: 1200 }]]);
  S[3].still = i4 + 1.0;
  const td = at(6, wordT(7, /caiu/)), tg = at(6, wordT(7, /Gomes/)), ti = tg + 0.12;
  S[6].cam = K({ x: 500, y: 660, z: 1.06 }, [[0, {}], [td, { x: 540, y: 720, z: 1.04 }, 'sine'], [ti + 0.3, { x: 560, y: 960, z: 1.0 }, 'inOut'], [12, { y: 900, z: 0.96 }, 'sine']]);
  S[6].still = ti + 1.6;
  const tp = at(8, wordT(10, /segunda/));
  S[8].cam = K({ x: 540, y: 700, z: 1.2 }, [[0, {}], [tp, { y: 680 }, 'sine'], [tp + 0.7, { x: 560, y: 900, z: 1.02 }, 'inOut'], [9, {}]]);
  S[8].still = tp + 1.4;
  S[11].shakes = [[at(11, wordT(14, /suspensa/)) + 0.12, 0.3]];
  S[14].still = at(14, wordT(17, /sábado/)) + 0.7;
}
S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });

const D = (tw = 0.38) => ({ type: 'dissolve', tw });
// 1-2 push (o gancho chama as capas), dissolves; queda->multidão corte seco no escuro
const TRANS = [{ type: 'push', tw: 0.28 }, D(0.3), D(0.35), D(0.35), D(0.3), D(0.25), { type: 'cut' }, D(0.35), D(0.35), D(0.4), D(0.4), D(0.45), D(0.4), D(0.35), D(0.4)];

// ---------- legendas karaokê ----------
const SHOW = { 'vinte': '20', 'treze': '13' };
function blocks() {
  const out = [];
  const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const fis = Object.keys(byF).map(Number).sort((a, b) => a - b);
  for (const fi of fis) {
    if (fi === 18) continue;
    let ws = byF[fi].map(w => ({ ...w }));
    const i0 = ws.findIndex(w => w.w === 'mil' && fi === 2);
    if (i0 >= 0) { const j = ws.findIndex(w => /^três/.test(w.w)); ws.splice(i0, j - i0 + 1, { w: '1973,', t0: ws[i0].t0, t1: ws[j].t1, f: fi }); }
    const k0 = ws.findIndex(w => w.w === 'dez');
    if (k0 >= 0 && fi === 5) ws.splice(k0, 3, { w: '10H20', t0: ws[k0].t0, t1: ws[k0 + 2].t1, f: fi });
    ws = ws.map(w => ({ ...w, w: (SHOW[w.w] || w.w).toUpperCase() }));
    const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'DAS', 'DOS', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PARA', 'PRA', 'É', 'EM', 'NOS', 'COMO', 'FOI', 'POR', 'SE', 'SOBRE']);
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
    return { t0, t1, size: 96, words: ws.map(w => ({ w: w.w, t0: w.t0, t1: w.t1 })) };
  });
}
const KARA = blocks();
// no plano das páginas, a legenda sobe um pouco para não cobrir o crédito
const CAPS = [];

// ---------- selo + assinatura ----------
const SIGN_T = B[15] + 0.2;
function OVER(g, t) {
  {
    const x = core.SAFE.left + 8, y = core.SAFE.top + 18, h = 60;
    g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const t1 = 'HISTÓRIAS DO ACERVO', t2 = '#3';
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
  const w = 820, h = 250, x0 = core.SAFE.left + 20 + w / 2, y0 = 1200;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.35);
  g.translate(x0, y0 + (1 - k) * 30);
  L.setFrame(t); L.INK.seed = 500;
  fillPoly(g, rrect(-w / 2 + 8, 10, w, h, 26), 'rgba(20,14,10,0.22)');
  shape(g, rrect(-w / 2, 0, w, h, 26), '#fffdf7', { w: 6 });
  core.triskle(g, -w / 2 + 95, 95, 56, '#b8782e', 10);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '46px CapFont'; g.fillStyle = C.ink; g.fillText('PORTAL DA HISTÓRIA', -w / 2 + 180, 62);
  g.fillText('DO CEARÁ', -w / 2 + 180, 112);
  g.font = '32px "Marker Felt"'; g.fillStyle = '#8a5a2a'; g.fillText('o acervo dos jornais antigos', -w / 2 + 182, 158);
  g.font = '36px CapFont'; g.fillStyle = '#2f5d8a'; g.fillText('em parceria com @PirambuPensante', -w / 2 + 40, 214);
  g.restore();
}

module.exports = { S, TRANS, CAPS, KARA, CUES: [], CARD: null, BADGE: null, MUSIC: {}, OVER, HAND: 0.3, B, DUR, FR, WORDS, at, wordT };
