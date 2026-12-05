// NATUREZA DO QUINTAL — lab "papel 2.5D": a lagartixa solta o rabo pra fugir; o rabo segue se mexendo; o novo vem de cartilagem.
const P = require('./paper');
const { seg, clamp, lerp, K, track, piece, blob, smooth, rect, pin, EASE } = P;
const { lagartixa, raboSolto, gatoCabeca, gatoPata, frames, ORIG } = require('./bichos');
const { FLOOR_Y, WALL_TOP } = require('./cenario');
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');

const F = i => FR[i].t0, FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); if (!w) throw new Error('palavra ' + re); return w.t0; };
const T_SOLTA = wordT(0, /^solta/), T_RABO = wordT(0, /^rabo/), T_FUGIR = wordT(0, /^fugir/);
const T_MEX = wordT(1, /^mexendo/), T_DISTR = wordT(1, /^distraindo/), T_PEGAR = wordT(1, /^pegar/);
const T_CRESCE = wordT(2, /^cresce/), T_DIF = wordT(2, /^diferente/), T_OSSO = wordT(2, /^ossinhos/), T_TUBO = wordT(2, /^tubo/);
const B = [0, F(1) - 0.15, F(2) - 0.25, F(3) - 0.2];
const DUR = Math.round((FE(3) + 2.4) * 30) / 30; B.push(DUR);
const T_DET = T_RABO + 0.02;                 // o rabo solta
const SFX = { solta: T_DET, flips: [T_MEX + 0.05, T_PEGAR + 0.1], card: T_DIF, card2: T_TUBO - 0.05 };

// ---------- plano 1: a pata vem, o rabo solta, ela foge ----------
const LZ_Y = 1010, LZ_S = 1.5;
function liz1(t) {   // lagartixa andando para a esquerda (cabeça à esquerda)
  const walkEnd = T_DET + 0.08;
  const x0 = 640, slow = 80;   // un/s andando
  let x = x0 - slow * Math.min(t, walkEnd);
  const fast = Math.max(0, t - walkEnd);
  x -= 1300 * fast * fast / (fast + 0.15);
  const ph = t < walkEnd ? t * 7 : walkEnd * 7 + (t - walkEnd) * 26;
  return { x, y: LZ_Y - 30 * seg(t, walkEnd, walkEnd + 0.6, 'inOut'), rot: Math.PI + 0.06 * Math.sin(t * 2) - 0.12 * seg(t, walkEnd, walkEnd + 0.4), s: LZ_S, phase: ph, walk: t < walkEnd ? 0.7 : 1.0, tail: t < T_DET ? 'orig' : 'stub', look: t > T_DET - 0.2 && t < walkEnd ? -0.25 : 0 };
}
// raiz do rabo (mundo) no instante do desprendimento
const L0 = liz1(T_DET - 0.001);
const ROOT0 = (() => { const { T0 } = frames(L0); const c = Math.cos(L0.rot), s = Math.sin(L0.rot); return { x: L0.x + (c * T0.x - s * T0.y) * LZ_S, y: L0.y + (s * T0.x + c * T0.y) * LZ_S, a: L0.rot + T0.a }; })();
const LAND = { x: ROOT0.x + 30, y: FLOOR_Y + 70 };
// pose do rabo solto em qualquer t >= T_DET
function rabo(t) {
  const u = t - T_DET, fall = seg(t, T_DET, T_DET + 0.5, 'in');
  let x = lerp(ROOT0.x, LAND.x, seg(t, T_DET, T_DET + 0.5, 'lin')), y = lerp(ROOT0.y, LAND.y, fall);
  let a = ROOT0.a + Math.sin(fall * Math.PI) * 0.9 - 0.12 * fall;
  // pulos (flip) — o rabo salta e gira
  for (const tf of SFX.flips) { const k = seg(t, tf, tf + 0.42, 'lin'); if (k > 0 && k < 1) { y -= Math.sin(k * Math.PI) * 70; a += Math.sin(k * Math.PI) * 0.7; } }
  const amp = u < 0 ? 0 : 0.38 * Math.min(1, u * 6) * (0.75 + 0.25 * Math.cos(u * 1.3));
  const bends = ORIG.map((_, i) => amp * Math.sin(2 * Math.PI * 3.2 * u - i * 0.75) * (i === 0 ? 0.4 : 1));
  const z = lerp(200, 140, fall);
  return { R: { x, y, a }, bends, z };
}
// pata do gato (plano 1): IK até o meio do rabo
const SH1 = { x: 1330, y: 760 };
function pata1(t) {
  const tail = { x: ROOT0.x + 200, y: ROOT0.y + 6 };
  const rest = { x: 1480, y: 760 };
  const inn = seg(t, T_DET - 0.6, T_DET - 0.04, 'back'), out = seg(t, T_DET + 0.35, T_DET + 0.9, 'inOut');
  const k = inn * (1 - out);
  return { x: lerp(rest.x, tail.x, k), y: lerp(rest.y, tail.y, k) - 30 * Math.sin(Math.PI * clamp((t - (T_DET - 0.6)) / 0.56)) };
}

// ---------- câmera ----------
// {x,y,z: dolly, f: plano em foco}
const CAM = [
  K({ x: 600, y: 1000, z: -1060, f: 220 }, [[0, {}], [B[1], { x: 640, y: 1050, z: -940 }, 'sine']]),
  K({ x: 640, y: 1050, z: -940, f: 220 }, [[B[1], {}], [B[1] + 1.3, { x: LAND.x + 140, y: 1400, z: -560, f: 150 }, 'inOut'], [B[2] + 0.3, { x: LAND.x + 90, y: 1385, z: -520 }, 'sine']]),
  K({ x: 620, y: 1060, z: -700, f: 210 }, [[B[2] - 0.3, {}], [B[3], { x: 540, y: 1080, z: -790 }, 'sine']]),
  K({ x: 540, y: 1080, z: -790, f: 220 }, [[B[3], {}], [B[3] + 0.5, { z: -800 }], [DUR - 0.3, { x: 560, y: 1000, z: -1220, f: 230 }, 'inOut']]),
];

// ---------- planos ----------
const shots = [
  { // 1 gancho
    state(t) {
      const L = liz1(t), dyn = [];
      dyn.push({ z: 200, draw: g => lagartixa(g, L, t) });
      if (t >= T_DET) { const r = rabo(t); dyn.push({ z: r.z, draw: g => raboSolto(g, r.R, r.bends, LZ_S) }); }
      const p = pata1(t); if (t > T_DET - 0.65) dyn.push({ z: 185, draw: g => gatoPata(g, SH1.x, SH1.y, p.x, p.y, { L1: 320, L2: 300, flip: -1, wrist: 0.1 }) });
      return { cam: track(CAM[0], t), dyn, warm: 0 };
    },
  },
  { // 2 o rabo segue se mexendo e distrai o gato
    state(t) {
      const r = rabo(t), dyn = [];
      dyn.push({ z: r.z, draw: g => raboSolto(g, r.R, r.bends, LZ_S) });
      const cl = seg(t, B[1], B[2], 'lin');
      const ex = seg(t, B[1], B[1] + 0.8, 'out'), cu = seg(t, B[1] + 0.2, B[1] + 0.9);
      dyn.push({ z: 200, draw: g => lagartixa(g, { x: lerp(-180, 470, ex) + 20 * Math.sin(cl * 3), y: lerp(1450, 1130, seg(t, B[1] + 0.3, B[2], 'lin')), rot: lerp(-0.25, -Math.PI / 2, cu) + 0.15 * Math.sin(t * 3), s: 1.5, phase: t * 22, walk: 1, tail: 'stub' }, t) });
      // cabeça do gato entra pela direita e acompanha o rabo
      const hk = seg(t, T_DISTR - 0.9, T_DISTR - 0.1, 'out');
      const fl = SFX.flips.reduce((a, tf) => a + Math.sin(Math.PI * seg(t, tf, tf + 0.42, 'lin')), 0);
      const tx = r.R.x + 110, ty = r.R.y;
      const hx = lerp(LAND.x + 560, LAND.x + 330, hk), hy = 1250 - 20 * fl;
      const lk = [clamp((tx - hx) / 260, -1, 1), clamp((ty - hy) / 200, -1, 1)];
      dyn.push({ z: 40, draw: g => gatoCabeca(g, { x: hx, y: hy, s: 0.95, tilt: -0.28 + 0.12 * Math.sin(t * 2.2) - 0.1 * fl, look: lk, wide: fl > 0.3, ear: 0.08 * fl, body: [150, 200] }) });
      // pata tenta pegar no "pegar"
      const pk = seg(t, T_PEGAR - 0.35, T_PEGAR + 0.05, 'back') * (1 - seg(t, T_PEGAR + 0.45, T_PEGAR + 0.9));
      if (pk > 0.01) dyn.push({ z: 120, draw: g => gatoPata(g, LAND.x + 520, FLOOR_Y + 320, lerp(LAND.x + 470, r.R.x + 230, pk), lerp(FLOOR_Y + 260, r.R.y + 10, pk), { L1: 150, L2: 140, flip: 1, wrist: -0.3 }) });
      return { cam: track(CAM[1], t), dyn, warm: 0.15 };
    },
  },
  { // 3 semanas depois: o rabo cresce de novo, mas é diferente
    state(t) {
      const g1 = seg(t, B[2], T_CRESCE + 0.9, 'inOut');
      const L = { x: 560, y: 1080, rot: -Math.PI / 2 + 0.22, s: 1.6, phase: 0, walk: 0, bend: 0.04 * Math.sin(t * 1.4), look: 0.12 * Math.sin(t * 0.9), tail: 'regen', regen: lerp(0.06, 1, g1), tailBends: [0.06, 0.05, 0.05, 0.04, 0.04, 0.03] };
      return { cam: track(CAM[2], t), dyn: [{ z: 200, draw: g => lagartixa(g, L, t) }], warm: 0.6 };
    },
  },
  { // 4 CTA: plano aberto do diorama
    state(t) {
      const L = { x: 560, y: 1080, rot: -Math.PI / 2 + 0.22, s: 1.6, phase: 0, walk: 0, bend: 0.04 * Math.sin(t * 1.4), look: lerp(0.1, -0.35, seg(t, B[3] + 0.4, B[3] + 0.9)), tail: 'regen', regen: 1, tailBends: [0.06, 0.05, 0.05, 0.04, 0.04, 0.03] };
      const up = seg(t, B[3] + 0.8, B[3] + 1.6, 'out');
      return { cam: track(CAM[3], t), dyn: [
        { z: 60, draw: g => gatoCabeca(g, { x: lerp(-60, 150, up), y: 1260, s: 0.8, flip: true, tilt: -0.2, look: [-0.7, -0.8], blink: (t % 3.1) > 2.95, body: [150, 200] }) },
        { z: 200, draw: g => lagartixa(g, L, t) },
      ], warm: 0.8 };
    },
  },
];
shots.forEach((s, i) => { s.t0 = B[i]; s.t1 = B[i + 1]; });
const TRANS = [null, { type: 'dissolve', tw: 0.22 }, { type: 'dissolve', tw: 0.3 }];   // entre 1→2 é contínuo; 2→3 pula semanas
// 1→2 também contínuo: mesma câmera e mesmo rabo

// ---------- camada de tela ----------
const INK = '#2b2118', CREAM = '#fff6e2', YEL = '#ffd21a';
// tira de papel com texto (título)
function strip(g, txt, cx, cy, size, k, o = {}) {
  if (k <= 0) return;
  g.save();
  g.font = `${size}px CapFont`; const w = g.measureText(txt).width + size * 0.7, h = size * 1.22;
  g.translate(cx + (1 - k) * (o.from ?? -60), cy); g.rotate((o.rot ?? -0.02) + (1 - k) * 0.08); g.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); g.globalAlpha = clamp(k * 2);
  const pts = []; const n = 14; for (let i = 0; i <= n; i++) pts.push([-w / 2 + w * i / n, -h / 2 + (P.hash(i + size) - 0.5) * 5]); for (let i = n; i >= 0; i--) pts.push([-w / 2 + w * i / n, h / 2 + (P.hash(i * 3 + size) - 0.5) * 5]);
  piece(g, pts, o.bg ?? CREAM, { border: 6, sd: 1.6, sa: 0.4 });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.parts) { let x = -g.measureText(txt).width / 2; g.textAlign = 'left'; for (const [s, c] of o.parts) { g.fillStyle = c; g.fillText(s, x, 4); x += g.measureText(s).width; } }
  else { g.fillStyle = o.color ?? INK; g.fillText(txt, 0, 4); }
  g.restore();
}
// cartão comparando os rabos
function cardRabos(g, t) {
  const k = seg(t, T_DIF - 0.1, T_DIF + 0.35, 'back'), k2 = seg(t, T_TUBO - 0.1, T_TUBO + 0.3, 'back');
  const out = seg(t, B[3] - 0.35, B[3] - 0.05);
  if (k <= 0 || out >= 1) return;
  const x0 = 80, y0 = 300, w = 920, h = 380;
  g.save(); g.globalAlpha = 1 - out;
  g.translate(540, y0 + h / 2 + (1 - k) * 40); g.rotate(0.015 - (1 - k) * 0.05); g.scale(0.92 + 0.08 * k, 0.92 + 0.08 * k); g.translate(-540, -(y0 + h / 2));
  piece(g, rect(x0, y0, w, h), '#fffaf0', { border: 0, sd: 2, sa: 0.4 });
  g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle';
  const row = (y, label, sub, subCol, drawTail, a) => {
    g.save(); g.globalAlpha *= a;
    g.font = '44px CapFont'; g.fillStyle = INK; g.fillText(label, x0 + 40, y - 52);
    g.font = '40px CapFont'; g.fillStyle = subCol; g.fillText(sub, x0 + 40 + g.measureText(label).width * 1.03 + 22, y - 50);
    drawTail(y); g.restore();
  };
  const tailOutline = (y, col) => { const pts = []; const L = 760, xs = x0 + 70; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([xs + L * u, y - 30 * (1 - u * 0.85)]); } for (let i = 20; i >= 0; i--) { const u = i / 20; pts.push([xs + L * u, y + 30 * (1 - u * 0.85)]); } piece(g, pts, col, { border: 4, sd: 0.8 }); return { xs, L }; };
  row(y0 + 135, 'ANTES:', 'ossinhos', '#a0522d', y => {
    const { xs, L } = tailOutline(y, '#ecd2a8');
    for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, r = 22 * (1 - u * 0.8); piece(g, smooth([[xs + L * u - 22 * (1 - u * 0.6), y - r * 0.6], [xs + L * u, y - r * 0.4], [xs + L * u + 22 * (1 - u * 0.6), y - r * 0.6], [xs + L * u + 22 * (1 - u * 0.6), y + r * 0.6], [xs + L * u, y + r * 0.4], [xs + L * u - 22 * (1 - u * 0.6), y + r * 0.6]], 3), '#fbf6ea', { border: 2, sd: 0.4, edge: '#9b7a55' }); }
  }, 1);
  row(y0 + 300, 'AGORA:', 'tubo de cartilagem', '#2f7d8c', y => {
    const { xs, L } = tailOutline(y, '#c9b294');
    piece(g, smooth([[xs, y - 14], [xs + L * 0.5, y - 9], [xs + L * 0.97, y - 3], [xs + L * 0.97, y + 3], [xs + L * 0.5, y + 9], [xs, y + 14]], 4), '#cfe6ea', { border: 2, sd: 0.4, edge: '#5f8f99' });
  }, clamp(k2 * 1.5));
  g.restore();
}
function badge(g) {
  const x = 60, y = 214, h = 58;
  g.save(); g.font = '34px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = 'NATUREZA DO QUINTAL', w = 74 + g.measureText(t1).width + 26;
  piece(g, smooth([[x + h / 2, y], [x + w - h / 2, y], [x + w, y + h / 2], [x + w - h / 2, y + h], [x + h / 2, y + h], [x, y + h / 2]], 5), CREAM, { border: 5, sd: 1.2, sa: 0.35 });
  folha(g, x + 38, y + h / 2, 19);
  g.fillStyle = INK; g.fillText(t1, x + 64, y + h / 2 + 2);
  g.restore();
}
function folha(g, x, y, s, col = '#5d8a4a') {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  piece(g, smooth([[0, s], [s * 0.85, 0], [0, -s], [-s * 0.85, 0]], 5), col, { border: 2.5, sd: 0.4, tex: false });
  g.strokeStyle = '#fdf6e0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, s * 0.9); g.lineTo(0, -s * 0.8); g.stroke();
  g.restore();
}
const SIGN_T = FE(3) + 0.5;
function OVER(g, t) {
  badge(g);
  if (t < B[1] + 0.1) {   // gancho: título grande desde o 1º quadro
    const o = seg(t, B[1] - 0.25, B[1] + 0.1);
    g.save(); g.globalAlpha = 1 - o;
    strip(g, 'A LAGARTIXA SOLTA', 540, 380, 84, t < 0.02 ? 1 : seg(t, -0.2, 0.25, 'out'), { rot: -0.025 });
    strip(g, 'O PRÓPRIO RABO', 540, 496, 104, seg(t, 0.05, 0.4, 'back'), { rot: 0.02, from: 60, parts: [['O PRÓPRIO ', INK], ['RABO', '#c8401e']] });
    g.restore();
  }
  // "semanas depois"
  const sd = seg(t, B[2] - 0.05, B[2] + 0.3, 'out') * (1 - seg(t, T_DIF - 0.3, T_DIF));
  if (sd > 0) strip(g, 'semanas depois…', 540, 360, 60, sd, { rot: -0.03, bg: '#fde9b8' });
  cardRabos(g, t);
  if (t >= F(3) - 0.15) {
    const k1 = seg(t, F(3) - 0.15, F(3) + 0.2, 'out'), k2 = seg(t, F(3) + 0.3, F(3) + 0.65, 'back');
    strip(g, 'JÁ VIU UM RABO', 540, 360, 92, k1, { rot: -0.02 });
    strip(g, 'DESSES PULANDO AÍ?', 540, 476, 86, k2, { rot: 0.018, from: 60, parts: [['DESSES ', INK], ['PULANDO', '#c8401e'], [' AÍ?', INK]] });
  }
  if (t >= SIGN_T) {
    const k = EASE.out(clamp((t - SIGN_T) / 0.6));
    const w = 820, h = 160, x0 = 540, y0 = 1330;
    g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.3); g.translate(x0, y0 + (1 - k) * 30); g.rotate(-0.015);
    piece(g, rect(-w / 2, 0, w, h), CREAM, { border: 7, sd: 1.8, sa: 0.4 });
    folha(g, -w / 2 + 84, h / 2, 42);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '52px CapFont'; g.fillStyle = INK; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 150, 60);
    g.font = '38px CapFont'; g.fillStyle = '#4f7a34'; g.fillText('@naturezadoquintal', -w / 2 + 152, 116);
    g.restore();
  }
}

// ---------- legenda karaokê: blocos de 1–4 palavras ----------
function blocks() {
  const out = [];
  const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PRA', 'SE', 'SEM', 'SÓ', 'MAS', 'IA', 'QUEM', 'JÁ']);
  const fis = [...new Set(WORDS.map(w => w.f))];
  for (const fi of fis) {
    const ws = WORDS.filter(w => w.f === fi).map(w => ({ ...w, w: w.w.toUpperCase() }));
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w)) { clauses.push(c); c = []; } });
    if (c.length) clauses.push(c);
    for (const cl of clauses) {
      const n = cl.length, best = Array(n + 1).fill(null); best[0] = { cost: 0, cuts: [] };
      for (let i = 1; i <= n; i++) for (let k = 1; k <= Math.min(4, i); k++) {
        const prev = best[i - k]; if (!prev) continue;
        const blk = cl.slice(i - k, i), len = blk.reduce((a, x) => a + x.w.length, 0) + k - 1;
        let cost = Math.pow(len - 13, 2) * 0.15 + (len > 20 ? 400 : 0) + 5;
        if (i < n && FUNC.has(blk[k - 1].w)) cost += 60;
        if (k === 1 && n > 1) cost += 40;
        if (!best[i] || prev.cost + cost < best[i].cost) best[i] = { cost: prev.cost + cost, cuts: [...prev.cuts, i] };
      }
      let a = 0; for (const b of best[n].cuts) { out.push(cl.slice(a, b)); a = b; }
    }
  }
  return out.map((ws, i, arr) => {
    const t0 = ws[0].t0 - 0.05, end = ws[ws.length - 1].t1, nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.05 : 99;
    return { t0, t1: nx - end < 0.6 ? nx : end + 0.4, words: ws.map(w => ({ w: w.w, t0: w.t0, t1: w.t1 })) };
  });
}
const KARA = blocks();
function karaoke(g, t) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = 96, maxW = 900, age = t - b.t0, left = b.t1 - t;
  g.save(); g.font = `${size}px CapFont`;
  const sp = g.measureText(' ').width;
  let lines = [b.words];
  const wd = ws => ws.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (ws.length - 1);
  if (wd(b.words) > maxW && b.words.length > 1) { let best = null; for (let s = 1; s < b.words.length; s++) { const m = Math.max(wd(b.words.slice(0, s)), wd(b.words.slice(s))); if (!best || m < best[0]) best = [m, [b.words.slice(0, s), b.words.slice(s)]]; } lines = best[1]; }
  const widths = lines.map(wd), fit = Math.min(1, maxW / Math.max(...widths));
  const s = (0.95 + 0.05 * EASE.out(clamp(age / 0.2))) * fit;
  g.globalAlpha = EASE.out(clamp(age / 0.1)) * clamp(left / 0.1);
  g.translate(540, 1478); g.scale(s, s);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = size * 1.06, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -widths[j] / 2;
    const segs = ln.map(w => { const o = { ...w, x }; x += g.measureText(w.w).width + sp; return o; });
    for (const sg of segs) { g.fillStyle = g.strokeStyle = 'rgba(35,18,6,0.35)'; g.lineWidth = size * 0.2; g.strokeText(sg.w, sg.x + 3, y + 8); g.fillText(sg.w, sg.x + 3, y + 8); }
    for (const sg of segs) { g.strokeStyle = '#21170f'; g.lineWidth = size * 0.2; g.strokeText(sg.w, sg.x, y); }
    for (const sg of segs) {
      const on = clamp((t - sg.t0) / 0.07), past = clamp((t - sg.t1) / 0.12), hl = on * (1 - past);
      const base = on > 0 ? [255, 249, 234] : [238, 228, 208], hc = [255, 214, 26];
      const c = base.map((v, k) => Math.round(v + (hc[k] - v) * hl));
      g.fillStyle = `rgb(${c})`; g.fillText(sg.w, sg.x, y);
    }
  });
  g.restore();
}

module.exports = { shots, TRANS, OVER, karaoke, DUR, B, SFX, FR, WORDS, stills: [1.2, T_DET + 0.25, B[1] + 1.6, T_PEGAR, T_CRESCE + 0.4, T_TUBO + 0.5, B[3] + 1.2, DUR - 0.4] };
