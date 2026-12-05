// NDQ lab — pixel art 2.5D noturna: o vaga-lume pisca pra paquerar (código por espécie, a fêmea responde).
// Dois "mundos" na mesma escala de pixel (180x320, ampliado 6x): QUINTAL (plano aberto, bichos de 1 px)
// e MATO (macro, vaga-lume de ~28 px). Cada mundo tem 6 camadas em parallax; a câmera só translada
// (nunca dá zoom), então o tamanho do pixel é sempre o mesmo. Troca de mundo = dissolve Bayer 8x8.
const P = require('./pix');
const { drawFirefly, LOFF } = require('./sprite');
const { LW, LH, R, disc, ellipse, line, clamp, lerp, smooth, ease, hash, noise1, noise2, bayer } = P;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');
const F = i => FR[i].t0, FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };

// ---------- linha do tempo (v2: ritmo calmo) ----------
const T_MACRO = F(1) - 0.35;          // quintal -> mato
const T_WIDE = F(4) - 0.5;
const T_PAN = F(2) - 0.9, PAN = 2.6;  // câmera desce do céu até a folha (revela a fêmea em "a fêmea fica")            // mato -> quintal (CTA)
const XF = 0.9;                        // dissolve longo
const DUR = +(FE(4) + 1.9).toFixed(2);
const SIGN_T = FE(4) + 0.25;          // cartão final
// piscada lenta: sobe ~0,45 s, segura, desce ~0,55 s com smoothstep (nunca liga-desliga de 1 quadro)
function pulse(t, t0, hold = 0.2, up = 0.45, down = 0.55) { const u = t - t0; if (u < 0 || u > up + hold + down) return 0; if (u < up) return smooth(u / up); if (u < up + hold) return 1; return 1 - smooth((u - up - hold) / down); }
const STEP = 1.3;                                      // intervalo entre as 2 piscadas do código (< 1 Hz)
const CODE_P2 = [F(1) + 0.1];                          // voando
const CODE_P3 = [wordT(2, /^mato/) - 0.3];             // lá em cima, enquanto a câmera revela a fêmea
const FEM = [CODE_P3[0] + STEP + 1.2 + 0.35];          // ela responde depois do código + atraso fixo
const T_DESCE = Math.max(wordT(3, /^desce/) - 0.5, FEM[0] + 1.0), T_POUSA = T_DESCE + 1.5;
const maleFlash = (t, codes) => Math.max(0, ...codes.map(c => Math.max(pulse(t, c), pulse(t, c + STEP))));
const femFlash = t => Math.max(0, ...FEM.map(c => pulse(t, c, 0.5, 0.5, 0.6)));
const breathe = (t, ph = 0) => 0.72 + 0.14 * Math.sin(2 * Math.PI * t / 4 + ph);   // casal junto: respiração de 4 s
const SFX = { macho: [...CODE_P2, ...CODE_P3].flatMap(c => [c, c + STEP]), femea: FEM, macro: T_MACRO, wide: T_WIDE };

// ---------- cenário comum ----------
function sky(f, t, horizon = 0.62, oy = 0) {
  f.anchor(0, Math.round(oy));
  for (let y = 0; y < LH; y++) {
    const v = 0.1 + 0.62 * Math.pow(clamp((y + oy) / (LH * horizon)), 1.5);
    for (let x = 0; x < LW; x++) f.px(x, y, 'SKY', v, 0.15);
  }
  // estrelas (posição fixa por hash, piscam devagar); faixa mais densa na diagonal
  for (let k = 0; k < 230; k++) {
    const x = Math.floor(hash(k * 3.1) * LW), y0 = Math.floor(hash(k * 7.7) * 260), y = y0 - Math.round(oy);
    if (y < 0 || y >= LH) continue;
    const band = Math.abs((x * 0.9 + y0) - 170) < 40 ? 1 : 0;
    if (!band && hash(k * 1.3) < 0.45) continue;
    // cintilação rara e lenta: 1 em 6 estrelas, ciclo de 9–15 s, só entre 2 tons vizinhos
    const big = hash(k * 9.1) > 0.93, slow = hash(k * 2.7) < 0.17;
    const tw = slow ? 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / (9 + hash(k) * 6) + k * 2.1) : 1;
    const base = big || hash(k * 5.9) > 0.6 ? 6 : 5;
    f.fx(x, y, slow && tw < 0.3 ? base - 1 : base);
    if (big) { f.fx(x - 1, y, 4); f.fx(x + 1, y, 4); f.fx(x, y - 1, 4); f.fx(x, y + 1, 4); }
  }
}
function moon(f, x, y) {
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const d = i * i + j * j, d2 = (i - 4) * (i - 4) + (j + 2) * (j + 2);
    if (d <= 49 && d2 > 36) f.fx(x + i, y + j, (i + j) < -3 ? 6 : 5);
    else if (d <= 81 && d > 49 && bayer(x + i, y + j) < 0.35) f.fx(x + i, y + j, 3);
  }
}
// folha de capim: curva de base (x,y) até a ponta; s=0 base, s=1 ponta
function blade(f, x, y, h, lean, sway, w, ramp, b0, b1, resp = 1, taper = 0.85) {
  const n = Math.max(2, Math.ceil(h));
  for (let k = 0; k <= n; k++) {
    const s = k / n, px = x + (lean + sway) * s * s * h * 0.5, py = y - s * h;
    const ww = Math.max(1, Math.round(w * (1 - s * taper)));
    for (let q = 0; q < ww; q++) f.px(px + q - (ww >> 1), py, ramp, lerp(b0, b1, s) + (q === ww - 1 && ww > 1 ? 0.08 : 0), resp);
  }
}
function fog(f, t, y0, y1, dens, ox, seed, base = 0.32) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(LH, y1); y++) {
    const band = Math.sin(Math.PI * (y - y0) / (y1 - y0));
    for (let x = 0; x < LW; x++) {
      const n = noise2((x + ox) * 0.045 + t * 0.12 + seed, y * 0.11 + seed);
      const d = band * dens * smooth((n - 0.3) / 0.6);
      if (bayer(x + f.ox, y + f.oy) < d) f.px(x, y, 'FOG', base + 0.1 * n, 0.9);
    }
  }
}

// ---------- MUNDO 1: QUINTAL (plano aberto) ----------
const WFLIES = Array.from({ length: 18 }, (_, k) => ({
  x: -40 + hash(k * 5.3) * 290, y: 196 + hash(k * 2.9) * 110, ph: hash(k * 8.1) * 9, sp: 0.15 + hash(k) * 0.25,
  amber: hash(k * 4.4) < 0.3, per: 5 + hash(k * 6.6) * 4,
}));
const WBLADES = Array.from({ length: 420 }, (_, k) => ({ x: -60 + hash(k * 1.7) * 330, y: 236 + Math.pow(hash(k * 3.3), 0.8) * 110, h: 4 + hash(k * 9.9) * 9, lean: (hash(k * 2.2) - 0.5) * 1.2, ph: hash(k * 4.4) * 6 }));
function quintal(f, t, cx, cy) {
  const o = fac => [Math.round(cx * fac), Math.round(cy * fac)];
  // L0 céu + lua
  sky(f, t, 0.68, cy * 0.05);
  moon(f, 142 - Math.round(cx * 0.05), 78 - Math.round(cy * 0.05));
  // L1 linha de árvores ao longe
  { const [ox, oy] = o(0.15); f.anchor(ox, oy);
    for (let x = 0; x < LW; x++) {
      const wx = x + ox, top = 190 - 26 * noise1(wx * 0.06) - 22 * Math.pow(noise1(wx * 0.021 + 7), 3) - oy;
      for (let y = Math.max(0, Math.floor(top)); y < LH; y++) f.px(x, y, 'HILL', 0.42 - 0.2 * clamp((y - top) / 60), 0.15);
    } }
  // L2 casa com janela acesa + muro
  { const [ox, oy] = o(0.35); f.anchor(ox, oy); const hx = 96 - ox, hy = 160 - oy;
    for (let y = hy; y < hy + 70; y++) for (let x = hx; x < hx + 86; x++) f.px(x, y, 'WOOD', 0.28 + 0.04 * ((y >> 2) & 1), 0.9);
    for (let j = 0; j < 30; j++) for (let x = hx - 6 + j; x < hx + 92 - j; x++) f.px(x, hy - j, 'WOOD', j < 2 ? 0.45 : 0.16 + 0.05 * ((x + j) % 4 === 0), 0.7); // telhado
    const wx = hx + 18, wy = hy + 18;
    for (let y = wy; y < wy + 20; y++) for (let x = wx; x < wx + 16; x++) f.fx(x, y, (x === wx + 7 || y === wy + 9) ? 18 : (y < wy + 9 && x < wx + 7 ? 16 : 20));
    for (let y = hy + 30; y < hy + 70; y++) for (let x = hx + 52; x < hx + 70; x++) f.px(x, y, 'WOOD', 0.08, 0.6);   // porta
    f.addLight(wx + 8, wy + 10, 46, 0.55, 22, 0.75, 'AMBER');
    for (let y = hy + 40; y < hy + 70; y++) for (let x = -10; x < hx; x++) f.px(x, y, 'STONE', 0.3 + ((x + (y >> 2) * 3) % 8 === 0 || y % 4 === 0 ? -0.1 : 0), 0.6); // muro
  }
  // L3 moitas
  { const [ox, oy] = o(0.6); f.anchor(ox, oy);
    for (let x = 0; x < LW; x++) {
      const wx = x + ox, top = 226 - 18 * noise1(wx * 0.08 + 3) - 8 * noise1(wx * 0.3) - oy + Math.sin(t * 0.5 + wx * 0.05) * 0.6;
      for (let y = Math.max(0, Math.floor(top)); y < LH; y++) f.px(x, y, 'DARKVEG', 0.2 + 0.18 * noise2(wx * 0.2, y * 0.2) - 0.1 * clamp((y - top) / 30), 0.8);
    }
    fog(f, t, 214 - oy, 250 - oy, 0.55, ox, 3.1);
  }
  // L4 gramado + vaga-lumes
  { const [ox, oy] = o(1); f.anchor(ox, oy);
    for (let y = Math.max(0, 238 - oy); y < LH; y++) for (let x = 0; x < LW; x++) f.px(x, y, 'VEG', 0.16 + 0.1 * noise2((x + ox) * 0.15, (y + oy) * 0.3), 1);
    for (const b of WBLADES) { const sw = Math.sin(t * 0.6 + b.ph + b.x * 0.03) * 1.0; blade(f, b.x - ox, b.y - oy, b.h * (0.7 + 0.5 * (b.y - 236) / 110), b.lean, sw, 1, 'VEG', 0.18, 0.5); }
    for (const w of WFLIES) {
      const x = w.x + 14 * Math.sin(t * w.sp + w.ph) + 6 * noise1(t * 0.7 + w.ph * 3) - ox, y = w.y + 8 * Math.sin(t * w.sp * 1.3 + w.ph * 2) - oy - 10;
      const ph = (t + w.ph * 3) % w.per; const on = pulse(ph, 0, w.amber ? 0.6 : 0.2, 0.5, 0.6);
      if (on > 0.1) { f.fx(x, y, on > 0.6 ? 16 : 15); f.addLight(x, y, 22, 0.8 * on, 7, 1.05 * on, w.amber ? 'AMBER' : 'GLOW'); }
      else f.px(x, y, 'BODY', 0.3, 0.5);
    }
  }
  // casal no gramado (aparece no fim: os dois acesos juntos, perto da câmera)
  if (t > T_WIDE - XF) { const [ox, oy] = o(1);   // o casal: dois pontinhos acesos juntos, respirando devagar
    for (const [px, py, k] of [[128, 262, 0], [146, 262, 1]]) { const v = breathe(t, k * 1.4), X = px - ox, Y = py - oy, d = k ? 1 : -1;
      f.px(X - d, Y, 'BODY', 0.3, 1); f.px(X - 2 * d, Y, 'PINK', 0.6, 1); f.fx(X, Y, 16); f.fx(X + d, Y, 15);
      f.addLight(X, Y, 30, 0.8 * v, 7, 1.15 * v); } }
  // L5 capim alto na frente (quase preto, só a luz desenha o contorno)
  { const [ox, oy] = o(1.6); f.anchor(ox, oy);
    for (let k = 0; k < 26; k++) { const bx = -40 + hash(k * 11.1) * 300, side = (bx - ox) < 50 || (bx - ox) > 130;
      if (!side) continue;
      blade(f, bx - ox, 350 - oy, 70 + hash(k * 3.7) * 70, (hash(k * 5.5) - 0.5) * 1.4, Math.sin(t * 0.45 + k) * 1.8, 3, 'DARKVEG', 0.03, 0.12, 0.9); }
  }
}

// ---------- MUNDO 2: MATO (macro) ----------
const LEAF = { x: 40, y: 190, w: 160 };                  // folha onde a fêmea fica (coordenadas do palco)
const FEM_P = { x: 160, y: 168 };
const BOKEH = Array.from({ length: 7 }, (_, k) => ({ x: -30 + hash(k * 3.9) * 260, y: -60 + hash(k * 7.3) * 260, r: 3 + hash(k * 2.1) * 4, per: 5 + hash(k) * 3, ph: hash(k * 5.7) * 4, amber: k % 3 !== 0 }));
const MBLADES3 = Array.from({ length: 42 }, (_, k) => ({ x: -40 + hash(k * 2.3) * 300, h: 60 + hash(k * 4.1) * 150, lean: (hash(k * 6.2) - 0.5) * 0.35, ph: hash(k) * 6, w: 3 + Math.floor(hash(k * 8.8) * 3) }));
const MBLADES4 = Array.from({ length: 22 }, (_, k) => ({ x: -30 + hash(k * 9.3) * 280, h: 40 + hash(k * 1.9) * 110, lean: (hash(k * 3.2) - 0.5) * 0.45, ph: hash(k * 2) * 6, w: 4 }));
// câmera do mato (palco): voa com o macho, depois desce até a folha
function macroCam(t) {
  const u1 = smooth((t - T_MACRO) / (T_PAN + 0.1 - T_MACRO)), u2 = ease((t - T_PAN) / PAN), u3 = smooth((t - T_PAN - PAN) / 7);
  return { cx: lerp(lerp(-70, -52, u1), 36, u2) + 4 * u3, cy: lerp(-95, 0, u2) + 2 * u3 };
}
function maleP(t) {
  const hov = tt => ({ x: 80 + 3 * Math.sin(tt * 0.9), y: 72 + 2 * Math.sin(tt * 1.3) });
  if (t < T_PAN) { const u = smooth((t - T_MACRO) / (T_PAN - T_MACRO)); return { x: lerp(-20, 30, u), y: 30 + 4 * Math.sin(t * 1.2), dir: 1, fly: true }; }
  if (t < T_DESCE) { const u = ease((t - T_PAN) / PAN), h = hov(t); return { x: lerp(30, h.x, u), y: lerp(30 + 4 * Math.sin(t * 1.2), h.y, u), dir: 1, fly: true }; }
  const u = ease((t - T_DESCE) / (T_POUSA - T_DESCE)), h = hov(T_DESCE);
  return { x: lerp(h.x, 90, u), y: lerp(h.y, 165, u) - 8 * Math.sin(Math.PI * u), dir: 1, fly: u < 0.97 };
}
function mato(f, t, cx, cy) {
  const o = fac => [Math.round(cx * fac), Math.round(cy * fac)];
  // L0 céu
  sky(f, t, 1.25, cy * 0.06 - 60);
  // L1 horizonte: árvores e a casa pequenininha com a janela acesa
  { const [ox, oy] = o(0.12); f.anchor(ox, oy);
    for (let x = 0; x < LW; x++) { const wx = x + ox, top = 214 - 30 * noise1(wx * 0.05 + 2) - oy;
      for (let y = Math.max(0, Math.floor(top)); y < LH; y++) f.px(x, y, 'HILL', 0.4 - 0.25 * clamp((y - top) / 50), 0.1); }
    const hx = 120 - ox, hy = 194 - oy;
    for (let y = hy; y < hy + 18; y++) for (let x = hx; x < hx + 24; x++) f.px(x, y, 'WOOD', 0.2, 0.3);
    for (let j = 0; j < 8; j++) for (let x = hx - 2 + j; x < hx + 26 - j; x++) f.px(x, hy - j, 'WOOD', 0.12, 0.3);
    for (let y = hy + 5; y < hy + 10; y++) for (let x = hx + 5; x < hx + 10; x++) f.fx(x, y, 20);
    f.addLight(hx + 7, hy + 7, 14, 0.3, 7, 0.55, 'AMBER');
  }
  // L2 vaga-lumes de OUTRAS espécies, fora de foco (bokeh pontilhado), cada um no seu ritmo
  { const [ox, oy] = o(0.35); f.anchor(ox, oy);
    for (const b of BOKEH) {
      const ph = (t + b.ph * 2) % b.per, on = pulse(ph, 0, b.amber ? 0.8 : 0.3, 0.6, 0.8);
      const x = Math.round(b.x - ox + 6 * Math.sin(t * 0.25 + b.ph)), y = Math.round(b.y - oy + 4 * Math.sin(t * 0.3 + b.ph * 2));
      if (on < 0.05) continue;
      for (let j = -b.r; j <= b.r; j++) for (let i = -b.r; i <= b.r; i++) { const d = Math.sqrt(i * i + j * j) / b.r;
        if (d <= 1 && bayer(i + 8, j + 8) < on * (0.75 - 0.35 * d)) f.fx(x + i, y + j, b.amber ? (d < 0.5 ? 20 : 19) : (d < 0.5 ? 15 : 13)); }
    }
    fog(f, t, 236 - oy, 300 - oy, 0.5, ox, 5.3, 0.25);
  }
  // L3 capim do meio
  { const [ox, oy] = o(0.65); f.anchor(ox, oy);
    for (const b of MBLADES3) blade(f, b.x - ox, 330 - oy, b.h, b.lean, Math.sin(t * 0.5 + b.ph) * 1.6, b.w, 'DARKVEG', 0.08, 0.34, 0.75, 0.6);
    for (let y = Math.max(0, 318 - oy); y < LH; y++) for (let x = 0; x < LW; x++) f.px(x, y, 'DARKVEG', 0.1, 0.6);
    fog(f, t, 255 - oy, 330 - oy, 0.6, ox, 1.7, 0.3);
  }
  // L4 palco: folha larga, capim, chão
  const [ox, oy] = o(1); f.anchor(ox, oy);
  for (const b of MBLADES4) blade(f, b.x - ox, 300 - oy, b.h, b.lean, Math.sin(t * 0.55 + b.ph) * 1.3, b.w, 'VEG', 0.14, 0.5, 1, 0.65);
  { const sw = Math.round(Math.sin(t * 0.5) * 0.6), lx = LEAF.x - ox, ly = LEAF.y - oy + sw;
    blade(f, lx + 8, 300 - oy, 300 - LEAF.y - 2, 0.15, 0, 2, 'VEG', 0.14, 0.3, 1);   // talo
    for (let i = 0; i <= LEAF.w; i++) { const u = i / LEAF.w, half = 9 * Math.sin(Math.PI * Math.pow(u, 0.8)), cyy = ly - 7 * Math.sin(Math.PI * u * 0.9) + 4 * u * u;
      for (let j = -half; j <= half * 0.55; j++) { const top = j < 0; const vein = Math.abs(j) < 0.6 || (Math.abs(j + (i % 9) * 0.6 - 3) < 0.5 && top);
        f.px(lx + i, cyy + j, 'VEG', vein ? 0.52 : (top ? 0.36 - 0.12 * (j / -half) : 0.16), 1); }
      f.px(lx + i, cyy - half, 'VEG', 0.5, 1);
    }
  }
  for (let y = Math.max(0, 296 - oy); y < LH; y++) for (let x = 0; x < LW; x++) f.px(x, y, 'VEG', 0.06 + 0.06 * noise2((x + ox) * 0.3, y * 0.3), 0.8);
  // fêmea na folha (olhando pro macho)
  const fem = Math.max(femFlash(t), t > T_POUSA - 0.6 ? breathe(t, 1.4) * smooth((t - T_POUSA + 0.6) / 1.0) : 0);
  drawFirefly(f, FEM_P.x - ox, FEM_P.y - oy, { dir: -1, on: fem, t, lightR: 90 });
  f.anchor(ox, oy);
  // macho: rastro de luz do código (como foto de longa exposição) + ele
  const m = maleP(t), codes = t < 5.4 ? CODE_P2 : CODE_P3;
  if (t < T_DESCE) for (let s = 0.02; s < 1.6; s += 1 / 120) { const tt = t - s, on = maleFlash(tt, codes); if (on < 0.5) continue;
    const q = maleP(tt), x = q.x + LOFF[0] - ox, y = q.y + LOFF[1] - oy, k = 1 - s / 1.6;
    if (bayer(Math.round(q.x + LOFF[0]), Math.round(q.y + LOFF[1])) < k + 0.25) { const c = k > 0.6 ? 16 : (k > 0.3 ? 15 : 13); f.fx(x, y, c); f.fx(x, y + 1, k > 0.5 ? 15 : 13); } }
  const mon = t < T_DESCE ? maleFlash(t, codes) : breathe(t) * smooth((t - T_DESCE) / 1.2);
  drawFirefly(f, m.x - ox, m.y - oy, { dir: m.dir, on: mon, fly: m.fly, t, lightR: 90 });
    // L5 capim gigante na frente (silhueta com contorno de luz)
  { const [ox5, oy5] = o(1.7); f.anchor(ox5, oy5);
    for (let k = 0; k < 9; k++) { const bx = -60 + k * 42 + hash(k * 4.4) * 20, xs = bx - ox5;
      if (xs > 40 && xs < 150) continue;
      blade(f, xs, 360 - oy5, 150 + hash(k * 2.5) * 90, (hash(k * 7.1) - 0.5) * 0.8, Math.sin(t * 0.4 + k) * 2, 9, 'DARKVEG', 0.02, 0.1, 0.85, 0.7); }
  }
}

// ---------- título pixelado (desenhado na própria grade de 180x320) ----------
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('cap'), 'CapFont');
const TITLE = ['VAGA-LUME', 'PISCA PRA', 'PAQUERAR'];
const TMASK = TITLE.map(s => {
  const c = createCanvas(LW, 30), g = c.getContext('2d'); g.font = '22px CapFont'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.fillText(s, LW / 2, 15); const d = g.getImageData(0, 0, LW, 30).data;
  const m = new Uint8Array(LW * 30); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 120 ? 1 : 0; return m;
});
function title(f, t) {
  const fade = 1 - clamp((t - (T_MACRO - 0.5)) / 0.6);
  TMASK.forEach((m, k) => {
    const y0 = 52 + k * 23, a = clamp((t - (0.05 + k * 0.35)) / 0.5) * fade;
    if (a <= 0) return;
    const at = (x, y) => x >= 0 && y >= 0 && x < LW && y < 30 && m[y * LW + x];
    for (let y = -2; y < 32; y++) for (let x = 0; x < LW; x++) {
      if (bayer(x, y0 + y) >= a) continue;
      if (at(x, y)) f.fx(x, y0 + y, y < 13 ? 16 : 15);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x - 1, y - 1) || at(x + 1, y + 1)) f.fx(x, y0 + y, 0);
      else if (at(x - 1, y - 2) || at(x, y - 2)) f.fx(x, y0 + y, 1);
    }
  });
}

// ---------- quadro inteiro (índices da paleta, 180x320) ----------
const fA = P.Frame(), fB = P.Frame(); const MIX = new Uint8Array(LW * LH);
function wideCam(t) {
  if (t < T_WIDE) { const u = smooth(t / (T_MACRO + XF)); return { cx: lerp(0, 10, u), cy: lerp(0, 3, u) }; }
  const u = ease((t - T_WIDE + XF / 2) / 3.6); return { cx: lerp(40, 48, smooth((t - T_WIDE) / (DUR - T_WIDE))), cy: lerp(90, 6, u) };
}
function renderWorld(fr, t, which) {
  fr.clear();
  if (which === 'wide') { const c = wideCam(t); quintal(fr, t, c.cx, c.cy); if (t < T_MACRO + XF) title(fr, t); }
  else { const c = macroCam(t); mato(fr, t, c.cx, c.cy); }
  return Uint8Array.from(P.shade(fr, 1.0));
}
function frameIdx(t) {
  const segs = [['wide', 0, T_MACRO], ['macro', T_MACRO, T_WIDE], ['wide', T_WIDE, DUR + 1]];
  const k = segs.findIndex(s => t >= s[1] && t < s[2]);
  const cur = segs[k], nxt = segs[k + 1];
  const a = renderWorld(fA, t, cur[0]);
  // dissolve: começa XF/2 antes da troca e termina XF/2 depois (os dois mundos renderizados nesse intervalo)
  if (nxt && t > cur[2] - XF / 2) { const b = renderWorld(fB, t, nxt[0]); return P.ditherMix(a, b, 0.5 + (t - cur[2]) / XF, MIX).slice(); }
  const prv = segs[k - 1];
  if (prv && t < cur[1] + XF / 2) { const b = renderWorld(fB, t, prv[0]); return P.ditherMix(b, a, 0.5 + (t - cur[1]) / XF, MIX).slice(); }
  return a;
}

module.exports = { DUR, FR, WORDS, SFX, SIGN_T, frameIdx, T_MACRO, T_WIDE, T_POUSA, CODE_P2, CODE_P3, FEM };
