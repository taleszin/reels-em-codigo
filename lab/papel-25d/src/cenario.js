// Diorama do quintal: planos estáticos de papel, cada um num z (profundidade). Unidades de mundo:
// com a câmera padrão (z=-1000) o plano z=0 enche a tela 1080x1920 em escala 1.
const { blob, smooth, rect, piece, hash, lerp } = require('./paper');

const WALL_TOP = 560, FLOOR_Y = 1480;
// cada plano: { name, z, ox, oy, w, h, res, draw(g) }  (res = px de textura por unidade)
const SET = [];

// 1) céu de fim de tarde com sol de papel (z alto, desenhado grande)
SET.push({ name: 'ceu', z: 1500, ox: -2400, oy: -3200, w: 5900, h: 6600, res: 0.32, noShadow: true, draw(g) {
  const gr = g.createLinearGradient(0, -2600, 0, 1400);
  gr.addColorStop(0, '#f3a873'); gr.addColorStop(0.45, '#f7c98d'); gr.addColorStop(1, '#fbe6bb');
  g.fillStyle = gr; g.fillRect(this.ox, this.oy, this.w, this.h);
  // sol à esquerda (a luz vem dele): anéis de papel
  piece(g, blob(-260, 120, 330, 330, { n: 40, seed: 2 }), '#fbd98f', { border: 10, sd: 3, sa: 0.18 });
  piece(g, blob(-260, 120, 230, 230, { n: 36, seed: 3 }), '#fde7a6', { border: 8, sd: 3, sa: 0.18 });
  // nuvens em tiras
  const cloud = (x, y, k, seed) => piece(g, smooth([[x - 260 * k, y + 40 * k], [x - 200 * k, y - 30 * k], [x - 80 * k, y - 70 * k], [x + 60 * k, y - 60 * k], [x + 180 * k, y - 20 * k], [x + 280 * k, y + 40 * k]], 6, 6, seed), '#fdf1dc', { border: 9, sd: 3, sa: 0.16 });
  cloud(900, -380, 1.6, 4); cloud(1700, 260, 1.2, 5); cloud(-1100, -900, 1.4, 6); cloud(300, 600, 1.0, 7);
} });
// 2) casas e morro ao longe
SET.push({ name: 'longe', z: 950, ox: -1700, oy: -800, w: 4500, h: 4400, res: 0.42, draw(g) {
  piece(g, smooth([[-1700, 520], [-1100, 300], [-400, 380], [300, 250], [900, 360], [1600, 230], [2800, 420], [2800, 3600], [-1700, 3600]], 5, 0, 8), '#c9a77a', { border: 9, sd: 3 });
  const roofs = [[-900, 420, 380], [-420, 470, 300], [80, 430, 360], [560, 480, 280], [980, 420, 400], [1500, 470, 330]];
  roofs.forEach(([x, y, w], i) => {
    piece(g, rect(x - w / 2, y, w, 900), ['#e7c79a', '#e2b88d', '#ead2a8'][i % 3], { border: 7, sd: 2.4 });
    piece(g, [[x - w / 2 - 30, y + 6], [x, y - w * 0.34], [x + w / 2 + 30, y + 6]], ['#c46a45', '#b9603f', '#cf7a4f'][i % 3], { border: 7, sd: 2.4 });
    piece(g, rect(x - 40, y + 90, 70, 80), '#9db7b8', { border: 5, sd: 1.5 });
  });
} });
// 3) árvores (mangueira à direita, bananeira à esquerda)
SET.push({ name: 'arvores', z: 560, ox: -1300, oy: -900, w: 3700, h: 3600, res: 0.55, draw(g) {
  // tronco
  piece(g, smooth([[1250, 1400], [1270, 700], [1230, 300], [1310, 300], [1360, 700], [1360, 1400]], 4), '#8a5a36', { border: 7, sd: 2.2 });
  const crown = [[1120, 200, 300, '#6f9850'], [1450, 120, 330, '#5f8a45'], [1280, -80, 300, '#7aa35a'], [950, 40, 220, '#86ad62'], [1600, 330, 240, '#6a9449']];
  crown.forEach(([x, y, r, c], i) => piece(g, blob(x, y, r, r * 0.82, { n: 34, j: 0.08, seed: 40 + i }), c, { border: 8, sd: 2.6 }));
  // mangas
  for (const [x, y] of [[1040, 310], [1180, 360], [1420, 330]]) piece(g, blob(x, y, 26, 34, { n: 16, seed: x }), '#e9b443', { border: 4, sd: 1 });
  // bananeira
  piece(g, smooth([[-330, 1400], [-320, 600], [-290, 600], [-270, 1400]], 3), '#8aa55c', { border: 6, sd: 2 });
  const leafB = (a, L, c, seed) => { g.save(); g.translate(-305, 620); g.rotate(a); piece(g, smooth([[0, -10], [L * 0.3, -70], [L * 0.75, -64], [L, -6], [L * 0.75, 40], [L * 0.3, 46], [0, 10]], 5, 6, seed), c, { border: 7, sd: 2.2, inner: gg => { gg.strokeStyle = 'rgba(255,250,220,0.6)'; gg.lineWidth = 5; gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(L, -6); gg.stroke(); } }); g.restore(); };
  leafB(-2.5, 520, '#7fae5a', 1); leafB(-1.25, 560, '#6d9c4c', 2); leafB(-0.35, 500, '#8bb965', 3); leafB(-1.9, 480, '#93be6d', 4);
} });
// 4) muro chapiscado amarelo com reboco descascado mostrando tijolo, cano e rachadura
SET.push({ name: 'muro', z: 230, ox: -1100, oy: 420, w: 3300, h: 1600, res: 1.0, draw(g) {
  piece(g, rect(-1100, WALL_TOP, 3300, 1500), '#ecc983', { border: 0, shadow: false, inner: gg => {
    for (let i = 0; i < 1400; i++) { const x = -1100 + hash(i) * 3300, y = WALL_TOP + hash(i + 7e3) * 1000; gg.fillStyle = hash(i + 3) < 0.5 ? 'rgba(160,110,50,0.18)' : 'rgba(255,245,210,0.35)'; gg.beginPath(); gg.arc(x, y, 2 + hash(i + 9) * 3, 0, 6.283); gg.fill(); }
  } });
  // reboco descascado: tijolos
  const brick = (cx, cy, seed) => {
    const hole = blob(cx, cy, 150, 90, { n: 22, j: 0.22, seed });
    piece(g, hole, '#b8643f', { border: 0, sd: 0.6, inner: gg => { gg.strokeStyle = 'rgba(240,215,170,0.85)'; gg.lineWidth = 6; for (let y = cy - 120; y < cy + 120; y += 42) { gg.beginPath(); gg.moveTo(cx - 200, y); gg.lineTo(cx + 200, y); gg.stroke(); const off = ((y - cy) / 42) % 2 ? 0 : 45; for (let x = cx - 200 + off; x < cx + 200; x += 90) { gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x, y + 42); gg.stroke(); } } } });
    piece(g, blob(cx + 6, cy - 4, 150, 90, { n: 22, j: 0.22, seed }).map(([x, y]) => [x, y]), 'rgba(0,0,0,0)', { border: 6, edge: '#f7e6c0', shadow: false, tex: false, shade: false });
  };
  brick(-60, 760, 3); brick(940, 1160, 7);
  // capa do muro (cimento)
  piece(g, rect(-1100, WALL_TOP - 34, 3300, 56), '#b9b2a3', { border: 6, sd: 1.6 });
  // cano vertical
  piece(g, rect(870, WALL_TOP + 20, 46, 900), '#9fb4ae', { border: 5, sd: 1.4, inner: gg => { gg.fillStyle = 'rgba(255,255,255,0.35)'; gg.fillRect(876, WALL_TOP, 10, 900); } });
  for (const y of [720, 1040]) piece(g, rect(860, y, 66, 22), '#8a9e98', { border: 4, sd: 1 });
  // rachadura
  g.strokeStyle = 'rgba(110,70,30,0.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(180, WALL_TOP + 30); g.lineTo(210, 650); g.lineTo(196, 700); g.lineTo(232, 780); g.stroke();
} });
// 5) chão: calçada de cimento + faixa de terra com grama na borda
SET.push({ name: 'chao', z: 150, ox: -1300, oy: FLOOR_Y - 40, w: 3800, h: 2400, res: 0.9, draw(g) {
  piece(g, rect(-1300, FLOOR_Y, 3800, 2300), '#cbbfa8', { border: 6, sd: 1.6, inner: gg => {
    gg.strokeStyle = 'rgba(120,95,60,0.28)'; gg.lineWidth = 5; for (const x of [-300, 420, 1140, 1860]) { gg.beginPath(); gg.moveTo(x, FLOOR_Y); gg.lineTo(x - 30, FLOOR_Y + 170); gg.stroke(); }
  } });
  // gramado do quintal (tiras de papel em dois verdes) e touceiras
  piece(g, smooth([[-1300, FLOOR_Y + 175], [-400, FLOOR_Y + 160], [600, FLOOR_Y + 185], [1500, FLOOR_Y + 158], [2500, FLOOR_Y + 175], [2500, FLOOR_Y + 2300], [-1300, FLOOR_Y + 2300]], 4, 0, 5), '#8fae5c', { border: 7, sd: 1.8 });
  piece(g, smooth([[-1300, FLOOR_Y + 420], [-200, FLOOR_Y + 390], [800, FLOOR_Y + 430], [1700, FLOOR_Y + 395], [2500, FLOOR_Y + 420], [2500, FLOOR_Y + 2300], [-1300, FLOOR_Y + 2300]], 4, 0, 6), '#7a9d4d', { border: 7, sd: 1.8 });
  for (let i = 0; i < 26; i++) {
    const x = -700 + i * 110 + hash(i) * 60, y = FLOOR_Y + 220 + hash(i + 50) * 360;
    for (let k = -1; k <= 1; k++) { g.save(); g.translate(x + k * 14, y); g.rotate(k * 0.35 + (hash(i * 3 + k) - 0.5) * 0.3); piece(g, [[-8, 0], [0, -46 - hash(i + k) * 30], [8, 0]], ['#6f9446', '#9cbb68', '#86a956'][(i + k + 3) % 3], { border: 3, sd: 0.6 }); g.restore(); }
  }
  for (let i = 0; i < 9; i++) piece(g, blob(-500 + i * 330 + hash(i + 9) * 120, FLOOR_Y + 300 + hash(i + 19) * 300, 12, 12, { n: 12, seed: i }), ['#fff3c8', '#f7c8d6', '#fde27a'][i % 3], { border: 3, sd: 0.6 });
} });
// 6) plantas da frente: vaso com espada-de-são-jorge à esquerda, capim à direita
SET.push({ name: 'frente', near: true, z: -260, ox: -900, oy: 600, w: 2900, h: 2300, res: 0.8, draw(g) {
  const vx = 40, vy = 1760;
  const blade = (x, y, a, L, w, c, seed) => { g.save(); g.translate(x, y); g.rotate(a); piece(g, smooth([[-w, 0], [-w * 0.8, -L * 0.6], [0, -L], [w * 0.8, -L * 0.6], [w, 0]], 5, 0, seed), c, { border: 6, sd: 1.8, inner: gg => { gg.fillStyle = 'rgba(230,220,120,0.5)'; gg.fillRect(-w - 2, -L, 7, L); gg.fillRect(w - 5, -L, 7, L); } }); g.restore(); };
  blade(vx - 50, vy - 120, -0.22, 520, 34, '#4f7d4a', 1); blade(vx + 10, vy - 120, 0.05, 640, 38, '#5d8c52', 2); blade(vx + 70, vy - 120, 0.28, 480, 32, '#477243', 3); blade(vx + 120, vy - 120, 0.5, 380, 28, '#5a8a50', 4);
  piece(g, smooth([[vx - 190, vy - 150], [vx + 190, vy - 150], [vx + 150, vy + 200], [vx - 150, vy + 200]], 2), '#c0643c', { border: 7, sd: 2 });
  piece(g, rect(vx - 210, vy - 175, 420, 60), '#d07448', { border: 6, sd: 1.6 });
  const grass = (x, y, n, seed) => { for (let i = 0; i < n; i++) { const a = -0.6 + (i / (n - 1)) * 1.2 + (hash(seed + i) - 0.5) * 0.2; blade(x + i * 14, y, a, 170 + hash(seed + i * 3) * 120, 14, ['#6a9a4e', '#7aa95a', '#5b8a46'][i % 3], seed + i); } };
  grass(1000, 1800, 9, 50); grass(1180, 1830, 7, 70);
} });
// 7) folhas bem perto da lente (moldura desfocada)
SET.push({ name: 'perto', near: true, z: -560, ox: -900, oy: -700, w: 2900, h: 3400, res: 0.5, draw(g) {
  const leaf = (x, y, a, L, c, seed) => { g.save(); g.translate(x, y); g.rotate(a); piece(g, smooth([[0, 0], [L * 0.3, -L * 0.22], [L * 0.75, -L * 0.17], [L, 0], [L * 0.75, L * 0.17], [L * 0.3, L * 0.22]], 5, 0, seed), c, { border: 10, sd: 3, inner: gg => { gg.strokeStyle = 'rgba(240,250,200,0.5)'; gg.lineWidth = 8; gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(L, 0); gg.stroke(); } }); g.restore(); };
  leaf(960, 640, 2.75, 300, '#4c7a3f', 1); leaf(980, 720, 3.1, 240, '#5e8d4a', 2); leaf(940, 560, 2.4, 230, '#6b9a52', 3);
  leaf(250, 1500, -0.5, 300, '#4f7f42', 4); leaf(240, 1440, -0.05, 230, '#628f4b', 5);
} });

module.exports = { SET, WALL_TOP, FLOOR_Y };
