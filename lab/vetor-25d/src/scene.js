// NDQ lab — estilo "vetor 2.5D": formas geométricas, gradiente, rim light, sombra de contato,
// 6 camadas em parallax com câmera 3D de verdade (cada camada a uma distância d; escala = d/(d - Z)).
// Um plano vira o outro pelo movimento da câmera (mergulho/zoom-through), sem corte.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { clamp, lerp, smooth, smoother, E, spring, track, hash } = require('./motion');
GlobalFonts.registerFromPath(require('../../../engine/fontes').fonte('cap'), 'CapFont');

const W = 1080, H = 1920, FPS = 30;
const FR = require('./frases.json').frases;
const WORDS = require('./words.json');
const F = i => FR[i].t0, FE = i => FR[i].t1;
const DUR = +(FE(FR.length - 1) + 3.0).toFixed(2);
const SIGN_T = FE(3) + 0.55;

// ---------- paleta (6 famílias) ----------
const PAL = {
  sky0: '#1f3556', sky1: '#3f6488', sky2: '#d99a78', sky3: '#f7d39b',  // céu: azul-ardósia -> pêssego
  sage0: '#7e9c9a', sage1: '#5d8079',                                    // morros/atmosfera
  leaf0: '#3f6b52', leaf1: '#2a4a3b', leaf2: '#6f9a63',                  // verdes
  soil0: '#b5794c', soil1: '#6b4130', soil2: '#2c1b17',                   // terra
  ant0: '#a63d24', ant1: '#5a1d14', antRim: '#ffc08a',                  // formiga
  mint: '#86f2cf', cream: '#fff6e4', sun: '#ffe1a6', yellow: '#ffe21a',
};

// ---------- câmera ----------
// zoom do plano do chão (s); Z = 1000*(1 - 1/s). X/Y em unidades do chão.
const D_GROUND = 1000, AY = 1010;   // AY = altura da mira na tela
const tDive0 = F(1) - 0.35, tDive1 = F(1) + 1.25;
const tOut0 = FE(2) + 0.1, tOut1 = F(3) + 1.6;
const ZK = [[0, Math.log(1.18)], [tDive0, Math.log(1.36)], [tDive1, Math.log(3.7)], [FE(1), Math.log(3.4)], [FE(2), Math.log(2.4)], [tOut1, Math.log(1.08)], [DUR, Math.log(1.12)]];
const YK = [[0, -130], [tDive0, -110], [tDive1, -30], [FE(2), -45], [tOut1, -140], [DUR, -138]];

// ---------- heroína: a formiga que acha a comida ----------
const NEST_X = -300, FOOD_X = 345, HERO_X0 = 268;
const tGrab = F(1) + 0.15, tTurn0 = F(1) + 0.35, tTurn1 = F(1) + 0.85, tWalk = F(1) + 0.75, tHome = FE(2) + 1.0;
const HV = (HERO_X0 - (NEST_X + 25)) / (tHome - tWalk);
function heroX(t) {
  if (t < tWalk) return HERO_X0;
  const tau = t - tWalk, a = 0.35;                    // arranque suave (sem velocidade em degrau)
  const d = tau < a ? HV * tau * tau / (2 * a) : HV * (tau - a / 2);
  return HERO_X0 - d;
}
const heroT = x => { // quando a heroína passou em x (para o rastro fresco)
  const d = HERO_X0 - x, a = 0.35;
  if (d <= 0) return tWalk;
  const da = HV * a / 2;
  return d < da ? tWalk + Math.sqrt(2 * a * d / HV) : tWalk + d / HV + a / 2;
};
function camX(t) {
  const keyX = track([[0, -10], [tDive0, 40], [tOut1, 0], [DUR, 6]], t);
  const w = smoother(tDive0, tDive1, t) * (1 - smoother(tOut0, tOut1, t));
  return lerp(keyX, heroX(t) - 55, w);
}
function cam(t) {
  const s = Math.exp(track(ZK, t));
  return { X: camX(t), Y: track(YK, t), Z: D_GROUND * (1 - 1 / s), s };
}
// transforma o contexto para uma camada à distância d (conteúdo desenhado em coords "da tela em Z=0" relativas à mira)
function layer(g, c, d, sc = 1) {
  const k = d / (d - c.Z);
  g.setTransform(sc * k, 0, 0, sc * k, sc * 540, sc * AY);
  g.translate(-c.X * 1000 / d, -c.Y * 1000 / d);
  return k;
}

// ---------- utilidades de desenho ----------
const glowSprite = (() => {
  const c = createCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(200,255,236,1)'); gr.addColorStop(0.25, 'rgba(134,242,207,0.75)');
  gr.addColorStop(0.6, 'rgba(90,210,180,0.18)'); gr.addColorStop(1, 'rgba(90,210,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
})();
const warmSprite = (() => {
  const c = createCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,236,190,0.9)'); gr.addColorStop(0.5, 'rgba(255,200,140,0.25)'); gr.addColorStop(1, 'rgba(255,190,130,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
})();
function blob(g, spr, x, y, r, a) { if (a <= 0.003) return; g.globalAlpha = Math.min(1, a); g.drawImage(spr, x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; }
function ellPath(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); }
// volume: crescente de rim light no alto-esquerda + gradiente + brilho especular
function solid(g, x, y, rx, ry, rot, base, dark, rim, spec = 0.3) {
  ellPath(g, x, y, rx, ry, rot); g.fillStyle = rim; g.fill();
  const gr = g.createLinearGradient(x, y - ry, x + rx * 0.3, y + ry);
  gr.addColorStop(0, base); gr.addColorStop(1, dark);
  ellPath(g, x + rx * 0.035, y + ry * 0.08, rx * 0.985, ry * 0.95, rot); g.fillStyle = gr; g.fill();
  if (spec > 0) { ellPath(g, x - rx * 0.32, y - ry * 0.45, rx * 0.32, ry * 0.18, rot - 0.3); g.fillStyle = `rgba(255,240,220,${spec})`; g.fill(); }
}
function contactShadow(g, x, y, rx, a = 0.35) {
  const gr = g.createRadialGradient(x, y, 0, x, y, rx);
  gr.addColorStop(0, `rgba(30,12,8,${a})`); gr.addColorStop(1, 'rgba(30,12,8,0)');
  g.save(); g.translate(x, y); g.scale(1, 0.22); g.translate(-x, -y);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, Math.PI * 2); g.fill(); g.restore();
}

// ---------- A FORMIGA (vista de lado, virada pra direita; origem = chão, ~52 de comprimento) ----------
// P: {x,y,s,dir,phase,mark 0..1,sniff 0..1,carry,alpha,flip(-1..1, para a virada),dim}
function ant(g, P) {
  const s = P.s ?? 1, flip = P.flip ?? P.dir ?? 1;
  if ((P.alpha ?? 1) <= 0.01) return;
  g.save(); g.globalAlpha = P.alpha ?? 1;
  contactShadow(g, P.x, P.y + 1, 34 * s, 0.4 * (P.alpha ?? 1));
  g.translate(P.x, P.y); g.scale(s * flip, s * (1 + 0.12 * (1 - Math.abs(flip))));
  const ph = P.phase || 0, bob = -0.8 * Math.abs(Math.sin(ph));
  const dim = P.dim || 0;
  const base = dim ? '#7f3a2b' : PAL.ant0, dark = dim ? '#4a1d17' : PAL.ant1, rim = dim ? '#c99a7e' : PAL.antRim;
  const LEG = '#3a150f';
  // pernas: tripé alternado. [x do encaixe, x do pé, joelho dx]
  const legs = [[-1, -14, -9], [4, 4, 1], [9, 20, 9]];
  const drawLegs = (side) => {   // side 0 = lado de lá (escuro, atrás), 1 = lado de cá
    legs.forEach(([ax, fx, kx], j) => {
      const grp = (j + side) % 2, w = Math.sin(ph + grp * Math.PI);
      const fxx = fx + 5.5 * w + (side ? 0 : 3), lift = 3.2 * Math.max(0, Math.cos(ph + grp * Math.PI));
      const ay = -11 + bob, ky = -20 + bob - lift * 0.3;
      g.strokeStyle = side ? LEG : '#2a0f0a'; g.globalAlpha = (P.alpha ?? 1) * (side ? 1 : 0.75);
      g.lineWidth = side ? 3 : 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + kx * 0.6 + 3 * w * 0.4, ky); g.lineTo(fxx, -1 - lift); g.stroke();
      g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(fxx, -1 - lift, side ? 1.8 : 1.5, 0, 6.283); g.fill();
    });
    g.globalAlpha = P.alpha ?? 1;
  };
  const antenna = (far) => {
    const sn = P.sniff || 0, wig = Math.sin((P.t || 0) * 9 + (P.seed || 0) + (far ? 1.3 : 0)) * 1.5;
    const bx = 22 + (far ? 2 : 0), by = -27 + bob;
    const ex = lerp(27, 30, sn) + (far ? 2 : 0), ey = lerp(-38, -33, sn) + bob;
    const tx = lerp(40, 41, sn) + (far ? 2.5 : 0) + wig * (1 - sn), ty = lerp(-34, -3, sn) + wig * sn * 0.5;
    g.strokeStyle = far ? '#2a0f0a' : LEG; g.lineWidth = far ? 2 : 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.quadraticCurveTo(ex + 6, ey + (ty - ey) * 0.2, tx, ty); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(tx, ty, far ? 2 : 2.5, 0, 6.283); g.fill();
    return [tx, ty];
  };
  antenna(true);
  drawLegs(0);
  // abdome (gáster): desce e toca o chão quando marca a trilha
  const mk = P.mark || 0, gr = 0.12 + 0.42 * mk;
  g.save(); g.translate(-4, -12 + bob); g.rotate(gr);
  solid(g, -13, 0, 14.5, 10.5, 0.1, base, dark, rim, 0.32);
  // faixinhas do gáster
  g.strokeStyle = 'rgba(60,15,10,0.35)'; g.lineWidth = 1.2;
  for (const xx of [-8, -15]) { g.beginPath(); g.ellipse(xx, 1, 3, 9, 0, -1.2, 1.2); g.stroke(); }
  g.restore();
  // pecíolo + tórax
  solid(g, -2, -11 + bob, 3.6, 3.4, 0, base, dark, rim, 0);
  solid(g, 6, -13 + bob, 10, 6.6, -0.18, base, dark, rim, 0.3);
  drawLegs(1);
  // cabeça grande (fofura), olho grande com brilho, bochecha
  const hx = 21, hy = -19 + bob + (P.sniff || 0) * 2;
  solid(g, hx, hy, 10.5, 10, 0, base, dark, rim, 0.35);
  ellPath(g, hx + 3, hy - 1.5, 4.6, 5.0); g.fillStyle = '#fffaf0'; g.fill();
  ellPath(g, hx + 4.4, hy - 1.0, 3.1, 3.6); g.fillStyle = '#1a0b08'; g.fill();
  ellPath(g, hx + 3.3, hy - 2.6, 1.3, 1.3); g.fillStyle = '#ffffff'; g.fill();
  ellPath(g, hx + 0.5, hy + 5, 2.8, 1.8); g.fillStyle = 'rgba(255,150,140,0.55)'; g.fill();
  // mandíbula
  g.strokeStyle = LEG; g.lineWidth = 2; g.beginPath(); g.moveTo(hx + 7, hy + 6); g.quadraticCurveTo(hx + 12, hy + 7, hx + 11, hy + 3); g.stroke();
  if (P.carry) { // migalha nas mandíbulas
    g.save(); g.translate(hx + 13, hy + 6); g.rotate(0.2);
    g.fillStyle = '#ffe3b0'; g.beginPath(); g.roundRect(-5, -5, 10, 9, 2.5); g.fill();
    g.fillStyle = '#d99a55'; g.beginPath(); g.roundRect(-4.2, -3.6, 9.4, 7.8, 2.2); g.fill();
    g.fillStyle = '#7a4524'; g.beginPath(); g.arc(1.5, 0.5, 1.4, 0, 6.283); g.fill();
    g.restore();
  }
  const tip = antenna(false);
  g.restore();
  return tip;
}

// ---------- fila: ida (pista de trás) e volta (pista da frente, com migalha) ----------
const LANE_BACK = -11, LANE_FRONT = -1;
const FX0 = NEST_X + 22, FX1 = FOOD_X - 72, FV = 62, DWELL = 0.5;
const LEN = FX1 - FX0, PER = 2 * LEN / FV + 2 * DWELL, NANT = 8;
function filaAnt(i, t) {
  const u = ((t + i * PER / NANT + 3.1) % PER + PER) % PER;
  const out = LEN / FV;
  if (u < out) return { x: FX0 + FV * u, lane: 0, dir: 1, dist: FV * u };
  if (u < out + DWELL) return { x: FX1, lane: 0, dir: 1, dist: LEN, hide: true };
  if (u < 2 * out + DWELL) { const v = u - out - DWELL; return { x: FX1 - FV * v, lane: 1, dir: -1, dist: LEN + FV * v, carry: true }; }
  return { x: FX0, lane: 1, dir: -1, hide: true, dist: 0 };
}
function filaAll(t) { const a = []; for (let i = 0; i < NANT; i++) { const f = filaAnt(i, t); f.i = i; a.push(f); } return a; }

// ---------- intensidade do feromônio ----------
const baseGlow = t => 0.32 + 0.5 * smooth(F(2) - 0.2, FE(2), t);
function heroFresh(x, t) {
  if (t < tWalk || x > HERO_X0 + 4) return 0;
  const hx = heroX(t); if (x < hx + 8) return 0;
  return Math.exp(-(t - heroT(x)) / 3.2);
}
function glowAt(x, t, fila) {
  if (x < NEST_X + 10 || x > FX1 + 30) return 0;
  let v = baseGlow(t);
  for (const a of fila) { if (a.hide) continue; const d = (x - a.x) * -a.dir; if (d > 0 && d < 90) v += 0.35 * Math.exp(-d / 30) * smooth(F(2) - 0.4, F(2) + 0.6, t) + 0.12 * Math.exp(-d / 30); }
  v += 1.3 * heroFresh(x, t);
  return v;
}

// ---------- cenário por camada ----------
// 1) céu (fixo) — meia resolução
function drawSky(g, t) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, PAL.sky0); gr.addColorStop(0.32, PAL.sky1); gr.addColorStop(0.5, PAL.sky2); gr.addColorStop(0.6, PAL.sky3); gr.addColorStop(1, PAL.sky3);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // sol baixo
  const sx = 770, sy = 905;
  const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 520);
  sg.addColorStop(0, 'rgba(255,240,200,0.95)'); sg.addColorStop(0.12, 'rgba(255,226,170,0.85)'); sg.addColorStop(0.13, 'rgba(255,214,160,0.45)'); sg.addColorStop(0.45, 'rgba(255,190,140,0.18)'); sg.addColorStop(1, 'rgba(255,180,130,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  // nuvens: cápsulas suaves com borda iluminada por baixo
  for (let k = 0; k < 5; k++) {
    const y = 330 + k * 105 + hash(k) * 40, w = 220 + hash(k + 9) * 260;
    const x = ((hash(k + 3) * 1600 + t * (8 + k * 3)) % 1700) - 300;
    g.globalAlpha = 0.22 + 0.12 * hash(k + 5);
    g.fillStyle = k < 2 ? '#6d8db0' : '#f2b892';
    g.beginPath(); g.roundRect(x, y, w, 34 + hash(k + 1) * 20, 30); g.fill();
    g.beginPath(); g.roundRect(x + w * 0.2, y - 22, w * 0.45, 40, 30); g.fill();
  }
  g.globalAlpha = 1;
}
// 2) morros + casa ao longe (d=6000)
function drawFar(g) {
  const hill = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-1400, 900); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(1400, 900); g.closePath(); g.fill(); };
  hill([[-1400, -150], [-900, -230], [-400, -170], [100, -260], [600, -180], [1000, -240], [1400, -170]], '#a7a5a0');
  hill([[-1400, -90], [-800, -140], [-200, -100], [300, -150], [900, -95], [1400, -130]], PAL.sage0);
  // casa (silhueta com janela acesa)
  g.fillStyle = '#5f7774';
  g.beginPath(); g.moveTo(-560, -110); g.lineTo(-560, -260); g.lineTo(-470, -330); g.lineTo(-380, -260); g.lineTo(-380, -110); g.fill();
  g.fillStyle = 'rgba(255,214,150,0.9)'; g.beginPath(); g.roundRect(-500, -235, 34, 40, 4); g.fill();
  blob(g, warmSprite, -483, -215, 60, 0.5);
  // árvore redonda
  g.fillStyle = '#5a7a6f'; g.beginPath(); g.arc(-200, -250, 85, 0, 6.283); g.arc(-130, -215, 65, 0, 6.283); g.fill();
  g.fillRect(-195, -200, 14, 100);
  g.fillStyle = PAL.sage1; g.fillRect(-1400, -80, 2800, 1000);
}
// 3) cerca + arbustos + gramado (d=2200)
function drawMid(g, t) {
  // gramado (desce bastante: fica sempre coberto pelo corte de terra)
  const gr = g.createLinearGradient(0, -120, 0, 120);
  gr.addColorStop(0, '#6f9a6a'); gr.addColorStop(1, '#3f6b52');
  g.fillStyle = gr; g.fillRect(-1600, -60, 3200, 2000);
  // cerca de madeira
  for (let x = -1500; x < 1500; x += 92) {
    g.fillStyle = '#9a7a62'; g.beginPath(); g.roundRect(x, -250, 46, 200, [18, 18, 3, 3]); g.fill();
    g.fillStyle = 'rgba(255,214,170,0.55)'; g.fillRect(x + 4, -244, 5, 186);
  }
  g.fillStyle = '#86685a'; g.fillRect(-1600, -205, 3200, 16); g.fillRect(-1600, -120, 3200, 16);
  // arbustos (bolhas com rim light vindo do sol, à direita)
  const bush = (x, y, r, c0, c1) => {
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(x + r * 0.06, y - r * 0.04, r, 0, 6.283); g.fill();
    const bg = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    bg.addColorStop(0, c0); bg.addColorStop(1, c1);
    g.fillStyle = bg; g.beginPath(); g.arc(x - r * 0.03, y + r * 0.02, r * 0.98, 0, 6.283); g.fill();
  };
  const B = [[-760, -90, 120], [-640, -60, 90], [-330, -80, 110], [80, -70, 95], [190, -95, 125], [560, -70, 100], [700, -60, 80], [980, -85, 120]];
  B.forEach(([x, y, r], k) => bush(x, y + Math.sin(t * 0.8 + k) * 1.5, r, k % 2 ? '#5f8f5e' : '#6c9a5c', '#2f553f'));
  // flores
  for (let k = 0; k < 14; k++) {
    const x = -900 + k * 140 + hash(k) * 60, y = -40 - hash(k + 7) * 50;
    g.strokeStyle = '#3f6b52'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 40); g.lineTo(x, y); g.stroke();
    g.fillStyle = k % 3 ? '#f3c35b' : '#f28b6b'; g.beginPath(); g.arc(x, y, 11, 0, 6.283); g.fill();
    g.fillStyle = '#fff1d0'; g.beginPath(); g.arc(x - 3, y - 3, 3.5, 0, 6.283); g.fill();
  }
  g.fillStyle = 'rgba(247,211,155,0.12)'; g.fillRect(-1600, -400, 3200, 2400);  // névoa atmosférica
}
// 4) chão: face de cima + corte de terra com ninho; trilha, fila, heroína, biscoito
function drawGround(g, t, c) {
  // corte de terra
  const sg = g.createLinearGradient(0, 0, 0, 900);
  sg.addColorStop(0, PAL.soil1); sg.addColorStop(0.35, '#4a2c22'); sg.addColorStop(1, PAL.soil2);
  g.fillStyle = sg; g.fillRect(-2200, 0, 4400, 2600);
  // estratos e pedrinhas
  for (let k = 0; k < 70; k++) {
    const x = -1100 + hash(k) * 2200, y = 30 + hash(k + 50) * 700, r = 5 + hash(k + 90) * 16;
    g.fillStyle = k % 3 ? 'rgba(150,100,70,0.35)' : 'rgba(30,15,12,0.35)';
    g.beginPath(); g.ellipse(x, y, r * 1.4, r, hash(k + 3), 0, 6.283); g.fill();
    if (k % 3) { g.fillStyle = 'rgba(255,200,150,0.18)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.4, r * 0.5, r * 0.25, 0, 0, 6.283); g.fill(); }
  }
  // raiz
  g.strokeStyle = 'rgba(170,120,80,0.5)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(120, 0); g.bezierCurveTo(140, 80, 60, 140, 90, 240); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(110, 120); g.quadraticCurveTo(170, 150, 190, 210); g.stroke();
  // ninho: túnel e câmaras com ovos
  g.strokeStyle = '#3a2219'; g.lineWidth = 17; g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(NEST_X + 8, -6); g.bezierCurveTo(NEST_X - 10, 60, NEST_X + 40, 110, NEST_X + 10, 170); g.lineTo(NEST_X - 60, 230); g.moveTo(NEST_X + 10, 170); g.lineTo(NEST_X + 80, 250); g.stroke();
  for (const [x, y, rx] of [[NEST_X - 80, 240, 55], [NEST_X + 100, 262, 60]]) {
    g.fillStyle = '#3a2219'; g.beginPath(); g.ellipse(x, y, rx, 22, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,190,140,0.12)'; g.beginPath(); g.ellipse(x, y + 8, rx * 0.8, 10, 0, 0, 6.283); g.fill();
    for (let e = 0; e < 4; e++) { g.fillStyle = '#f4ead8'; g.beginPath(); g.ellipse(x - 28 + e * 15, y + 10 - (e % 2) * 4, 5, 7, 0.4, 0, 6.283); g.fill(); }
  }
  // face de cima do chão (o "plano" que dá a profundidade)
  const tg = g.createLinearGradient(0, -22, 0, 0);
  tg.addColorStop(0, '#c98e5c'); tg.addColorStop(1, PAL.soil0);
  g.fillStyle = tg; g.fillRect(-2200, -20, 4400, 20);
  g.fillStyle = 'rgba(255,210,160,0.65)'; g.fillRect(-2200, -21, 4400, 2.5);     // borda de trás iluminada
  g.fillStyle = 'rgba(40,20,14,0.45)'; g.fillRect(-2200, 0, 4400, 3);            // quina da frente
  // capim baixo na borda de trás
  for (let k = 0; k < 120; k++) {
    const x = -1200 + k * 20 + hash(k) * 14; if (x > NEST_X - 110 && x < NEST_X + 70) continue;
    const h = 8 + hash(k + 33) * 14, sw = Math.sin(t * 1.5 + k) * 1.5;
    g.fillStyle = k % 2 ? '#4f7a4e' : '#6a9a5c';
    g.beginPath(); g.moveTo(x - 2.5, -19); g.lineTo(x + sw, -19 - h); g.lineTo(x + 2.5, -19); g.fill();
  }
  // formigueiro (monte com boca virada pra trilha)
  const mg = g.createLinearGradient(NEST_X, -80, NEST_X, 0);
  mg.addColorStop(0, '#d39a66'); mg.addColorStop(1, '#8d5a3a');
  g.fillStyle = '#ffd1a0'; g.beginPath(); g.moveTo(NEST_X - 120, 0); g.bezierCurveTo(NEST_X - 80, -70, NEST_X - 20, -84, NEST_X + 30, -30); g.lineTo(NEST_X + 60, 0); g.fill();
  g.fillStyle = mg; g.beginPath(); g.moveTo(NEST_X - 118, 1); g.bezierCurveTo(NEST_X - 78, -66, NEST_X - 18, -80, NEST_X + 32, -27); g.lineTo(NEST_X + 62, 1); g.fill();
  for (let k = 0; k < 16; k++) { g.fillStyle = 'rgba(90,50,30,0.5)'; g.beginPath(); g.arc(NEST_X - 90 + hash(k) * 130, -8 - hash(k + 4) * 50, 2 + hash(k + 8) * 2.5, 0, 6.283); g.fill(); }
  const hg = g.createRadialGradient(NEST_X + 14, -12, 0, NEST_X + 14, -12, 18);
  hg.addColorStop(0, '#0d0605'); hg.addColorStop(1, '#3a2016');
  g.fillStyle = hg; g.beginPath(); g.ellipse(NEST_X + 14, -12, 13, 15, 0.25, 0, 6.283); g.fill();

  const fila = filaAll(t);
  // trilha de feromônio (aditivo)
  g.globalCompositeOperation = 'lighter';
  for (let x = NEST_X + 18; x < FX1 + 26; x += 6) {
    const v = glowAt(x, t, fila);
    blob(g, glowSprite, x, -6, 13 + 7 * Math.min(1.4, v), 0.38 * v);
  }
  // fiapos de cheiro subindo
  for (let k = 0; k < 90; k++) {
    const x0 = NEST_X + 25 + hash(k) * (FX1 - NEST_X), per = 1.8 + hash(k + 20) * 1.4;
    const u = ((t + hash(k + 40) * per) % per) / per;
    const v = glowAt(x0, t, fila); if (v < 0.15) continue;
    const y = -8 - u * (28 + hash(k + 60) * 30), x = x0 + Math.sin(u * 5 + k) * 6;
    blob(g, glowSprite, x, y, 3 + 3 * hash(k + 70), v * 0.55 * Math.sin(Math.PI * u));
  }
  g.globalCompositeOperation = 'source-over';
  // biscoito (disco deitado: face de cima + lateral) — fica atrás da pista da frente
  const cx = FOOD_X, cy = -9;
  contactShadow(g, cx, 1, 110, 0.45);
  g.fillStyle = '#a8662f'; g.beginPath(); g.ellipse(cx, cy + 10, 82, 22, 0, 0, Math.PI); g.lineTo(cx - 82, cy); g.ellipse(cx, cy, 82, 22, 0, Math.PI, 0, true); g.fill();
  g.fillStyle = '#ffd59a'; g.beginPath(); g.ellipse(cx, cy - 12, 82, 22, 0, 0, 6.283); g.fill();
  const cg = g.createLinearGradient(cx - 80, cy - 30, cx + 80, cy);
  cg.addColorStop(0, '#f0b46a'); cg.addColorStop(1, '#c98440');
  g.fillStyle = cg; g.beginPath(); g.ellipse(cx + 2, cy - 11, 79, 20, 0, 0, 6.283); g.fill();
  for (let k = 0; k < 7; k++) { g.fillStyle = '#5b3018'; g.beginPath(); g.ellipse(cx - 55 + k * 18 + hash(k) * 8, cy - 14 + (hash(k + 2) - 0.5) * 18, 6, 3.5, 0, 0, 6.283); g.fill(); }
  // pedaço mordido + migalhas
  for (let k = 0; k < 6; k++) { g.fillStyle = '#d9954f'; g.beginPath(); g.roundRect(cx - 95 + hash(k + 11) * 40, -9 + hash(k + 12) * 6, 5 + hash(k) * 4, 4 + hash(k + 1) * 3, 1.5); g.fill(); }

  // fila: pista de trás primeiro (menor, mais "longe")
  const sniffing = smooth(F(2) - 0.6, F(2) + 0.3, t);
  for (const lane of [0, 1]) for (const a of fila) {
    if (a.hide || a.lane !== lane) continue;
    const fade = clamp((a.x - (NEST_X + 18)) / 22) * clamp((FX1 + 2 - a.x) / 10 + (a.lane ? 1 : 0)) ;
    const hd = Math.abs(a.x - heroX(t)), heroOn = t > F(1) - 1 && t < tHome;
    const keep = lane ? 1 - smooth(F(1) - 1.2, F(1) - 0.7, t) * (1 - smooth(tHome - 0.2, tHome + 0.4, t)) : 1;
    const tip = ant(g, { x: a.x, y: lane ? LANE_FRONT : LANE_BACK, s: lane ? 1 : 0.84, flip: a.dir, phase: a.dist / 4.2, carry: a.carry, mark: a.lane ? 0.5 : 0, sniff: a.lane ? 0 : 0.25 + 0.75 * sniffing * (0.6 + 0.4 * Math.sin(t * 6 + a.i)), alpha: fade * keep, t, seed: a.i, dim: lane ? 0 : 1 });
  }
  // heroína (pista da frente, por cima)
  const hx = heroX(t);
  const turnK = t < tTurn0 ? 1 : 1 - 2 * spring(t - tTurn0, { stiffness: 260, damping: 15 });
  const walking = t > tWalk;
  const eat = t < tGrab ? Math.sin(t * 10) * 0.5 + 0.5 : 0;
  const ph = walking ? (HERO_X0 - hx) / 4.0 : eat * 0.6;
  const mark = smooth(tWalk, tWalk + 0.4, t);
  const homeA = 1 - smooth(tHome - 0.25, tHome + 0.1, t);
  if (homeA > 0 && t > F(1) - 0.6) { // luz de destaque (só nos planos dela)
    const sp = smooth(F(1) - 0.6, F(1), t) * (1 - smooth(FE(2), tHome, t));
    g.globalCompositeOperation = 'lighter'; blob(g, warmSprite, hx + 5 * turnK, -14, 70, 0.35 * sp * homeA); g.globalCompositeOperation = 'source-over';
  }
  for (const [tp, col] of [[tGrab, '255,226,26'], [tGrab + 0.18, '134,242,207']]) { // anel "achei!"
    const u = (t - tp) / 0.7; if (u < 0 || u > 1) continue;
    g.strokeStyle = `rgba(${col},${(1 - u) * 0.9})`; g.lineWidth = 3 * (1 - u) + 1;
    g.beginPath(); g.ellipse(HERO_X0 + 22, -20, 20 + 60 * E.out(u), 14 + 40 * E.out(u), 0, 0, 6.283); g.stroke();
  }
  if (homeA > 0) ant(g, { x: hx, y: LANE_FRONT + 1, s: 1.08, flip: turnK, phase: ph, carry: t > tGrab, mark, sniff: walking ? 0.1 : 0.55 * eat, alpha: homeA, t, seed: 99 });
  // gotinhas de marcação saindo da ponta do abdome
  if (walking && homeA > 0) {
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) { const u = ((t * 3 + k / 4) % 1); blob(g, glowSprite, hx + 30 + u * 8, -4 - u * 10, 7 * (1 - u), 0.9 * (1 - u) * mark); }
    g.globalCompositeOperation = 'source-over';
  }
}
// 5) capim de primeiro plano (d=430) — atravessado pela câmera no mergulho
function drawNear(g, t, c) {
  const blade = (x, h, lean, w, col, rim) => {
    const sw = Math.sin(t * 1.3 + x * 0.01) * 6;
    g.fillStyle = rim; g.beginPath(); g.moveTo(x - w, 700); g.lineTo(x - w, 40); g.quadraticCurveTo(x + lean * 0.4 - 2, -h * 0.5, x + lean + sw - 3, -h); g.quadraticCurveTo(x + lean * 0.4 + w * 0.3, -h * 0.5, x + w, 40); g.lineTo(x + w, 700); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w + 3, 700); g.lineTo(x - w + 3, 40); g.quadraticCurveTo(x + lean * 0.4 + 1, -h * 0.5, x + lean + sw, -h + 3); g.quadraticCurveTo(x + lean * 0.4 + w * 0.3 + 2, -h * 0.5, x + w + 1, 40); g.lineTo(x + w + 1, 700); g.fill();
  };
  const tufts = [[-430, 1], [-370, -1], [390, 1], [450, -1]];
  for (const [x0, sd] of tufts) for (let k = 0; k < 7; k++) {
    const x = x0 + (k - 3) * 22 + hash(k + x0) * 10;
    blade(x, 160 + hash(k * 3 + x0) * 200, sd * (30 + hash(k + 1) * 50), 11 + hash(k) * 6, k % 2 ? PAL.leaf1 : '#355c45', '#ffcf94');
  }
  // trevo com rim light (esquerda)
  for (const [ang, r] of [[-0.6, 40], [0.5, 40], [1.6, 38]]) {
    const x = -360 + Math.cos(ang) * r * 0.8, y = -150 + Math.sin(ang) * r * 0.5;
    g.fillStyle = '#ffcf94'; g.beginPath(); g.ellipse(x + 2, y - 2, r, r * 0.62, ang, 0, 6.283); g.fill();
    g.fillStyle = '#2f5a42'; g.beginPath(); g.ellipse(x + 4, y + 1, r * 0.97, r * 0.58, ang, 0, 6.283); g.fill();
  }
  g.strokeStyle = PAL.leaf1; g.lineWidth = 7; g.beginPath(); g.moveTo(-360, -150); g.quadraticCurveTo(-370, -60, -350, 40); g.stroke();
}
// 6) poeira/bokeh na luz (d=260)
function drawDust(g, t) {
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 18; k++) {
    const x = -700 + hash(k) * 1400 + Math.sin(t * 0.4 + k) * 30, y = -900 + hash(k + 30) * 1300 + Math.cos(t * 0.3 + k * 2) * 20;
    blob(g, warmSprite, x, y, 14 + hash(k + 60) * 30, 0.16 + 0.1 * hash(k + 90));
  }
  g.globalCompositeOperation = 'source-over';
}

// ---------- títulos, legenda karaokê, selo, cartão ----------
function title(g, t) {
  const tOut = F(1) - 0.2;
  if (t > tOut + 0.8) return;
  const lines = [['FORMIGA SEGUE', PAL.cream, 104], ['UM CHEIRO', PAL.yellow, 150]];
  const out = E.inOut(clamp((t - tOut) / 0.5));
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([txt, col, size], j) => {
    const k = spring(t - 0.12 - j * 0.16, { stiffness: 190, damping: 13 });
    if (k <= 0) return;
    const y = 520 + j * 150;
    g.save(); g.translate(540, y - out * (j ? -40 : 90)); const sc = (0.6 + 0.4 * k) * (1 + out * 1.8); g.scale(sc, sc);
    g.globalAlpha = clamp(k * 1.5) * Math.pow(1 - out, 2);
    g.font = `${size}px CapFont`;
    g.fillStyle = 'rgba(16,24,44,0.35)'; g.fillText(txt, 0, 10);
    g.lineWidth = size * 0.16; g.lineJoin = 'round'; g.strokeStyle = '#1b2236'; g.strokeText(txt, 0, 0);
    g.fillStyle = col; g.fillText(txt, 0, 0);
    g.restore();
  });
  g.restore();
}
function blocks() {
  const out = []; const byF = {};
  WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PRA', 'EM', 'À', 'NÃO']);
  for (const fi of Object.keys(byF)) {
    const ws = byF[fi].map(w => ({ ...w, w: w.w.toUpperCase() }));
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w)) { clauses.push(c); c = []; } });
    if (c.length) clauses.push(c);
    for (const cl of clauses) {
      const n = cl.length; const best = Array(n + 1).fill(null); best[0] = { cost: 0, cuts: [] };
      for (let i = 1; i <= n; i++) for (let k = 1; k <= Math.min(4, i); k++) {
        const prev = best[i - k]; if (!prev) continue;
        const blk = cl.slice(i - k, i); const len = blk.reduce((a, x) => a + x.w.length, 0) + k - 1;
        let cost = Math.pow(len - 13, 2) * 0.15 + (len > 20 ? 400 : 0);
        if (i < n && FUNC.has(blk[k - 1].w)) cost += 60;
        if (k === 1 && n > 1) cost += 60;
        cost += 5;
        if (!best[i] || prev.cost + cost < best[i].cost) best[i] = { cost: prev.cost + cost, cuts: [...prev.cuts, i] };
      }
      let a = 0; for (const b of best[n].cuts) { out.push(cl.slice(a, b)); a = b; }
    }
  }
  return out.map((ws, i, arr) => {
    const t0 = ws[0].t0 - 0.06, endSpeech = ws[ws.length - 1].t1;
    const nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.06 : 99;
    return { t0, t1: nx - endSpeech < 0.7 ? nx : endSpeech + 0.45, words: ws };
  });
}
const KARA = blocks();
const CAP_Y = 1430;
function karaoke(g, t) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = 104, age = t - b.t0, left = b.t1 - t;
  g.save(); g.font = `${size}px CapFont`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const sp = g.measureText(' ').width;
  // quebra em até 2 linhas se passar de 860
  let lines = [b.words];
  const wsum = l => l.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (l.length - 1);
  if (wsum(b.words) > 860 && b.words.length > 1) {
    let bestS = 1, bm = 1e9;
    for (let s = 1; s < b.words.length; s++) { const m = Math.max(wsum(b.words.slice(0, s)), wsum(b.words.slice(s))); if (m < bm) { bm = m; bestS = s; } }
    lines = [b.words.slice(0, bestS), b.words.slice(bestS)];
  }
  const fit = Math.min(1, 860 / Math.max(...lines.map(wsum)));
  const k = spring(age, { stiffness: 320, damping: 18 });
  const sc = (0.88 + 0.12 * k) * fit;
  g.globalAlpha = clamp(age / 0.1) * clamp(left / 0.12);
  g.translate(540, CAP_Y); g.scale(sc, sc);
  const lh = size * 1.08, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -wsum(ln) / 2;
    const segs = ln.map(wd => { const o = { ...wd, x }; x += g.measureText(wd.w).width + sp; return o; });
    for (const sg of segs) { g.fillStyle = 'rgba(10,5,4,0.4)'; g.strokeStyle = 'rgba(10,5,4,0.4)'; g.lineWidth = size * 0.2; g.strokeText(sg.w, sg.x, y + 9); g.fillText(sg.w, sg.x, y + 9); }
    for (const sg of segs) { g.strokeStyle = '#170d0b'; g.lineWidth = size * 0.2; g.strokeText(sg.w, sg.x, y); }
    for (const sg of segs) {
      const on = clamp((t - sg.t0) / 0.07), past = clamp((t - sg.t1) / 0.12), hl = on * (1 - past);
      const base = on > 0 ? [255, 248, 230] : [222, 210, 190], hc = [255, 226, 26];
      const cc = base.map((v, q) => Math.round(v + (hc[q] - v) * hl));
      g.save();
      const wv = g.measureText(sg.w).width, pop = 1 + 0.08 * hl * Math.exp(-Math.max(0, t - sg.t0) * 6);
      g.translate(sg.x + wv / 2, y); g.scale(pop, pop);
      g.fillStyle = `rgb(${cc[0]},${cc[1]},${cc[2]})`; g.fillText(sg.w, -wv / 2, 0);
      g.restore();
    }
  });
  g.restore();
}
function leaf(g, x, y, s, col = '#5d8a4a') {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(s * 0.95, 0, 0, -s); g.quadraticCurveTo(-s * 0.95, 0, 0, s); g.fill();
  g.strokeStyle = '#fffdf7'; g.lineWidth = Math.max(2, s * 0.12); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, s * 0.8); g.lineTo(0, -s * 0.7); g.stroke();
  g.restore();
}
function badge(g) {
  const x = 56, y = 212, h = 62;
  g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = 'NATUREZA DO QUINTAL', w = 74 + g.measureText(t1).width + 30;
  g.fillStyle = 'rgba(10,15,30,0.28)'; g.beginPath(); g.roundRect(x + 2, y + 6, w, h, 31); g.fill();
  g.fillStyle = 'rgba(255,250,240,0.94)'; g.beginPath(); g.roundRect(x, y, w, h, 31); g.fill();
  leaf(g, x + 38, y + h / 2, 20);
  g.fillStyle = '#1f2a24'; g.fillText(t1, x + 64, y + h / 2 + 2);
  g.restore();
}
function endCard(g, t) {
  if (t < SIGN_T) return;
  const k = spring(t - SIGN_T, { stiffness: 180, damping: 14 });
  const w = 860, h = 176;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.25);
  g.translate(540, 1300 + (1 - k) * 60); g.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
  g.fillStyle = 'rgba(10,5,4,0.35)'; g.beginPath(); g.roundRect(-w / 2 + 4, 12, w, h, 30); g.fill();
  const cg = g.createLinearGradient(0, 0, 0, h); cg.addColorStop(0, '#fffaf0'); cg.addColorStop(1, '#f6e8cf');
  g.fillStyle = cg; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 30); g.fill();
  leaf(g, -w / 2 + 92, h / 2, 46);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '54px CapFont'; g.fillStyle = '#1f2a24'; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 160, 68);
  g.font = '38px CapFont'; g.fillStyle = '#4f7a4e'; g.fillText('@naturezadoquintal', -w / 2 + 162, 126);
  g.restore();
}

// ---------- grão + vinheta ----------
const grains = (() => {
  const out = [];
  for (let n = 0; n < 4; n++) {
    const c = createCanvas(540, 960), g = c.getContext('2d'), im = g.createImageData(540, 960);
    let s = 12345 + n * 777;
    for (let i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = 128 + ((s >> 8) % 90) - 45; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); out.push(c);
  }
  return out;
})();

// ---------- composição do quadro ----------
function makeRenderer(SC = 1) {
  const cw = Math.round(W * SC), ch = Math.round(H * SC);
  const main = createCanvas(cw, ch), m = main.getContext('2d');
  const half = createCanvas(Math.round(cw / 2), Math.round(ch / 2)), hg = half.getContext('2d');
  const qtr = createCanvas(Math.round(cw / 3), Math.round(ch / 3)), qg = qtr.getContext('2d');
  function frame(t) {
    const c = cam(t);
    m.setTransform(1, 0, 0, 1, 0, 0); m.imageSmoothingEnabled = true; m.imageSmoothingQuality = 'high';
    // céu + morros em 1/3 de resolução (fica macio = profundidade de campo)
    qg.setTransform(SC / 3, 0, 0, SC / 3, 0, 0); drawSky(qg, t);
    layer(qg, c, 6000, SC / 3); drawFar(qg);
    m.drawImage(qtr, 0, 0, cw, ch);
    // meio: meia resolução, borra mais quanto mais perto a câmera chega do chão
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, half.width, half.height);
    layer(hg, c, 2200, SC / 2); drawMid(hg, t);
    const blurMid = clamp((c.s - 1.3) / 2.5) * 6 * SC;
    if (blurMid > 0.3) { m.filter = `blur(${blurMid.toFixed(1)}px)`; }
    m.drawImage(half, 0, 0, cw, ch); m.filter = 'none';
    // chão (resolução cheia)
    layer(m, c, D_GROUND, SC); drawGround(m, t, c);
    m.setTransform(1, 0, 0, 1, 0, 0);
    // perto: capim (some quando a câmera atravessa)
    const dn = 430, near = dn - c.Z;
    if (near > 40) {
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, half.width, half.height);
      layer(hg, c, dn, SC / 2); drawNear(hg, t, c);
      // capim atravessando a câmera: apaga a faixa da legenda pra ele não passar por cima dela
      const pass = clamp((dn / near - 1.5) / 0.6);
      if (pass > 0) {
        hg.setTransform(SC / 2, 0, 0, SC / 2, 0, 0); hg.globalCompositeOperation = 'destination-out';
        const mg = hg.createLinearGradient(0, 1160, 0, 1300); mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(1, `rgba(0,0,0,${pass})`);
        hg.fillStyle = mg; hg.fillRect(0, 1160, W, 760); hg.globalCompositeOperation = 'source-over';
      }
      m.globalAlpha = clamp((near - 40) / 70); m.filter = `blur(${(2 + 10 * clamp(1 - near / 500)) * SC}px)`;
      m.drawImage(half, 0, 0, cw, ch); m.filter = 'none'; m.globalAlpha = 1;
    }
    const dd = 260, nearD = dd - c.Z;
    if (nearD > 30) { layer(m, c, dd, SC); m.globalAlpha = clamp((nearD - 30) / 120); drawDust(m, t); m.globalAlpha = 1; m.setTransform(1, 0, 0, 1, 0, 0); }
    // luz do sol vazando + vinheta
    m.setTransform(SC, 0, 0, SC, 0, 0);
    m.globalCompositeOperation = 'screen';
    const lg = m.createRadialGradient(820, 760, 0, 820, 760, 900); lg.addColorStop(0, 'rgba(255,200,140,0.22)'); lg.addColorStop(1, 'rgba(255,200,140,0)');
    m.fillStyle = lg; m.fillRect(0, 0, W, H);
    m.globalCompositeOperation = 'source-over';
    const vg = m.createRadialGradient(540, 960, 520, 540, 960, 1250); vg.addColorStop(0, 'rgba(10,6,12,0)'); vg.addColorStop(1, 'rgba(10,6,12,0.5)');
    m.fillStyle = vg; m.fillRect(0, 0, W, H);
    // tipografia
    title(m, t); karaoke(m, t); badge(m); endCard(m, t);
    // grão (contra banding)
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'overlay'; m.globalAlpha = 0.09;
    m.drawImage(grains[Math.floor(t * FPS) % 4], 0, 0, cw, ch);
    m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1;
    return main;
  }
  return { frame, W: cw, H: ch };
}

// efeitos sonoros (tempos para o mix)
const SFX = { pega: tGrab + 0.02, vira: tTurn0 + 0.05, mergulho: tDive0 + 0.2, marca: tWalk + 0.2, reforco: F(2) + 0.4, recua: tOut0 + 0.3, cartao: SIGN_T };
module.exports = { makeRenderer, DUR, FPS, W, H, SFX, FR, cam, SIGN_T };
