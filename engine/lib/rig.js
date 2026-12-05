// Boneco de palito com cabeça de cartum, configurável por "look":
//   hair: 'percy'|'spiky'|'slick'|'bun'|'curly'|'side'|null   hat: 'bowler'|'top'|'cap'|null
//   glasses: 'round'|'rect'|null   stache: 'walrus'|'small'|null   beard: bool
//   outfit: 'lab'|'suit'|'dress'|'sweater'|'apron'|'vest'|null   color: cor da roupa
// Coordenadas locais: quadril (0,0), pés ~y168, pescoço (0,-B). Ângulo de membro: 0 = pra baixo, +π/2 = direita.
const { C, stroke, shape, ell, rrect, quad, through, dot, fillPoly } = require('./ink');

const RIG = { B: 150, R: 78, thigh: 84, shin: 84, upper: 70, fore: 66 };
const HIP_TO_GROUND = RIG.thigh + RIG.shin;

const FACES = {
  neutral: { eyes: 'open', mouth: 'smile0', brow: 0, browY: 0 },
  smile: { eyes: 'open', mouth: 'smile', brow: 0.1, browY: 0.2 },
  shock: { eyes: 'shock', mouth: 'O', brow: 0.7, browY: 1.3 },
  happy: { eyes: 'happy', mouth: 'grin', brow: 0.2, browY: 0.7 },
  love: { eyes: 'happy', mouth: 'smile', brow: 0.4, browY: 0.8 },
  wink: { eyes: 'wink', mouth: 'smirk', brow: -0.1, browY: 0.4 },
  angry: { eyes: 'open', mouth: 'teeth', brow: -1, browY: -0.3 },
  mad: { eyes: 'open', mouth: 'frown', brow: -1, browY: -0.3 },
  sus: { eyes: 'squint', mouth: 'flat', brow: -0.5, browY: 0, browR: 1.0 },
  puzzled: { eyes: 'open', mouth: 'wavy', brow: 0.6, browY: 0.5, browR: 1.2 },
  sad: { eyes: 'open', mouth: 'frown', brow: 1, browY: 0.4 },
  strain: { eyes: 'tight', mouth: 'teeth', brow: -0.9, browY: -0.2 },
  whistle: { eyes: 'open', mouth: 'o', brow: 0.3, browY: 0.3 },
  gasp: { eyes: 'shock', mouth: 'Obig', brow: 0.8, browY: 1.5 },
  suck: { eyes: 'tight', mouth: 'o', brow: -0.4, browY: 0 },
  cough: { eyes: 'tight', mouth: 'Obig', brow: 0.5, browY: 0.3 },
  laugh: { eyes: 'happy', mouth: 'grin', brow: 0.5, browY: 0.9 },
  smug: { eyes: 'squint', mouth: 'smirk', brow: -0.2, browY: 0.2 },
  determined: { eyes: 'open', mouth: 'flat', brow: -0.8, browY: -0.1 },
};

const DEF = {
  x: 0, y: 0, s: 1, lw: 1, lean: 0, bend: 0, headTilt: 0, headSq: 1, sq: 1,
  armL: [-0.25, 0.1], armR: [0.25, -0.1], legL: [-0.12, 0.04], legR: [0.12, -0.04],
  face: 'neutral', faceO: null, look: [0, 0], blink: 0, eyeS: 1,
  hair: null, hat: null, glasses: null, stache: null, beard: false, outfit: null, color: '#3d4a5c',
  choc: null, sweat: 0, blush: 0, goo: 0, dust: 0, hatY: 0, hatRot: 0, cheeks: 0,
  propL: null, propR: null, prop: null, jump: 0,
};

function dirv(a) { return [Math.sin(a), Math.cos(a)]; }
function limb(origin, ang, L1, L2) {
  const d1 = dirv(ang[0]); const m = [origin[0] + d1[0] * L1, origin[1] + d1[1] * L1];
  const d2 = dirv(ang[0] + ang[1]); const e = [m[0] + d2[0] * L2, m[1] + d2[1] * L2];
  return [m, e];
}
function shade(hex, k) { // escurece/clareia
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(Math.min(255, Math.max(0, r * k))); g = Math.round(Math.min(255, Math.max(0, g * k))); b = Math.round(Math.min(255, Math.max(0, b * k)));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function drawStick(ctx, P0) {
  const P = { ...DEF, ...P0 };
  const { B, R } = RIG;
  const lw = 7.5 * P.lw;
  ctx.save();
  ctx.translate(P.x, P.y); ctx.scale(P.s, P.s);
  const gy = HIP_TO_GROUND;
  if (P.ground !== false) {
    const fy = lg => RIG.thigh * Math.cos(lg[0]) + RIG.shin * Math.cos(lg[0] + lg[1]);
    ctx.translate(0, gy - Math.max(fy(P.legL), fy(P.legR)));
  }
  if (P.shadow !== false) fillPoly(ctx, ell(0, gy + 6, 78 * (1 - Math.min(0.5, P.jump / 400)), 13), 'rgba(60,40,20,0.13)');
  ctx.translate(0, -P.jump);
  ctx.translate(0, gy); ctx.scale(1 / Math.sqrt(P.sq), P.sq); ctx.translate(0, -gy);

  // pernas
  [[P.legL, -1], [P.legR, 1]].forEach(([lg, side]) => {
    const [k, f] = limb([side * 6, 0], lg, RIG.thigh, RIG.shin);
    stroke(ctx, through([side * 6, 0], k, f), { w: lw });
    const fd = P.footDir ? P.footDir : side;
    stroke(ctx, [f, [f[0] + fd * 22, f[1] + 1]], { w: lw, taper: false });
  });

  ctx.save();
  ctx.rotate(P.lean);
  drawOutfit(ctx, P, lw);
  // braços
  const wide = P.outfit && P.outfit !== 'dress' && P.outfit !== 'apron';
  const shL = wide ? [-24, -B + 14] : [0, -B + 16], shR = wide ? [24, -B + 14] : [0, -B + 16];
  const hands = {};
  [[P.armL, shL, 'L'], [P.armR, shR, 'R']].forEach(([a, sh, k]) => {
    const [m, e] = limb(sh, a, RIG.upper, RIG.fore);
    const sleeve = P.outfit === 'suit' || P.outfit === 'sweater';
    stroke(ctx, through(sh, m, e), { w: lw * (sleeve ? 1.0 : 1) });
    dot(ctx, e[0], e[1], lw * 1.25);
    hands[k] = { p: e, a: a[0] + a[1] };
  });
  // cabeça
  ctx.save();
  ctx.translate(0, -B - R * 0.9);
  ctx.rotate(P.headTilt);
  ctx.scale(1 / Math.sqrt(P.headSq), P.headSq);
  drawHead(ctx, P, lw);
  ctx.restore();
  if (P.propL) { ctx.save(); P.propL(ctx, hands.L.p, hands.L.a); ctx.restore(); }
  if (P.propR) { ctx.save(); P.propR(ctx, hands.R.p, hands.R.a); ctx.restore(); }
  if (P.prop) { ctx.save(); P.prop(ctx, hands); ctx.restore(); }
  ctx.restore();
  ctx.restore();
}

function drawOutfit(ctx, P, lw) {
  const B = RIG.B;
  const o = P.outfit;
  if (!o) { stroke(ctx, quad([0, 0], [P.bend * 40, -B / 2], [0, -B]), { w: lw }); return; }
  if (o === 'lab' || o === 'suit') {
    const fill = o === 'lab' ? C.white : P.color;
    const pts = through([-52, 44], [0, 52], [52, 44], 10).concat(quad([52, 44], [38, -B + 60], [28, -B + 6], 10)).concat(quad([-28, -B + 6], [-38, -B + 60], [-52, 44], 10));
    if (o === 'suit') { // calça escura curta + paletó mais curto
      const pts2 = through([-46, 20], [0, 26], [46, 20], 10).concat(quad([46, 20], [36, -B + 60], [28, -B + 6], 10)).concat(quad([-28, -B + 6], [-36, -B + 60], [-46, 20], 10));
      shape(ctx, pts2, fill, { w: lw * 0.85 });
      fillPoly(ctx, [[-13, -B + 8], [13, -B + 8], [0, -B + 62]], '#ffffff');
      shape(ctx, [[-5, -B + 12], [5, -B + 12], [7, -B + 46], [0, -B + 56], [-7, -B + 46]], C.red, { w: lw * 0.4 });
      stroke(ctx, [[-14, -B + 6], [-2, -B + 62]], { w: lw * 0.55 }); stroke(ctx, [[14, -B + 6], [2, -B + 62]], { w: lw * 0.55 });
      dot(ctx, -8, -B + 86, 3.4, C.ink); dot(ctx, -8, -B + 108, 3.4, C.ink);
      return;
    }
    shape(ctx, pts, fill, { w: lw * 0.85 });
    stroke(ctx, [[-14, -B + 6], [-2, -B + 58], [-2, 46]], { w: lw * 0.6 });
    stroke(ctx, [[14, -B + 6], [2, -B + 58]], { w: lw * 0.6 });
    dot(ctx, -9, -B + 74, 3.4); dot(ctx, -9, -B + 102, 3.4);
    shape(ctx, rrect(8, -B + 56, 38, 40, 4), C.white, { w: lw * 0.6 });
    return;
  }
  if (o === 'sweater' || o === 'vest') {
    const pts = through([-40, 6], [0, 12], [40, 6], 10).concat(quad([40, 6], [36, -B + 50], [26, -B + 6], 10)).concat(quad([-26, -B + 6], [-36, -B + 50], [-40, 6], 10));
    shape(ctx, pts, P.color, { w: lw * 0.85 });
    if (o === 'sweater') { stroke(ctx, quad([-16, -B + 6], [0, -B + 22], [16, -B + 6], 8), { w: lw * 0.55 }); for (const y of [-B + 60, -B + 80]) stroke(ctx, [[-30, y], [30, y]], { w: lw * 0.3, alpha: 0.4 }); }
    else { fillPoly(ctx, [[-12, -B + 8], [12, -B + 8], [0, -B + 50]], '#ffffff'); stroke(ctx, [[-12, -B + 8], [0, -B + 50], [12, -B + 8]], { w: lw * 0.5 }); dot(ctx, 0, -B + 70, 3.4); dot(ctx, 0, -B + 95, 3.4); }
    return;
  }
  if (o === 'tunic') { // túnica curta com cinto (romanos e gauleses)
    const pts = through([-50, 40], [0, 46], [50, 40], 10).concat(quad([50, 40], [36, -B + 56], [26, -B + 6], 10)).concat(quad([-26, -B + 6], [-36, -B + 56], [-50, 40], 10));
    shape(ctx, pts, P.color, { w: lw * 0.85 });
    shape(ctx, rrect(-40, -B + 92, 80, 14, 4), P.beltColor || '#6b4a2e', { w: lw * 0.45 });
    if (P.armor) for (const y of [-B + 34, -B + 56, -B + 78]) stroke(ctx, [[-30, y], [30, y]], { w: lw * 0.4, color: '#7a6a50' });
    if (P.check) for (const x of [-24, 0, 24]) stroke(ctx, [[x, -B + 12], [x * 1.3, 38]], { w: lw * 0.3, alpha: 0.35 });
    return;
  }
  if (o === 'dress' || o === 'apron') {
    stroke(ctx, [[0, -B], [0, -B + 30]], { w: lw });
    const pts = through([-62, 62], [0, 70], [62, 62], 10).concat(quad([62, 62], [28, -B + 70], [20, -B + 10], 10)).concat(quad([-20, -B + 10], [-28, -B + 70], [-62, 62], 10));
    shape(ctx, pts, P.color, { w: lw * 0.85 });
    stroke(ctx, [[-30, -B + 72], [30, -B + 72]], { w: lw * 0.5 });
    if (o === 'apron') {
      const ap = through([-36, 56], [0, 62], [36, 56], 8).concat([[24, -B + 74], [-24, -B + 74]]);
      shape(ctx, ap, C.white, { w: lw * 0.6 });
      shape(ctx, rrect(-16, -B + 40, 32, 34, 4), C.white, { w: lw * 0.5 });
    }
  }
}

function drawHair(ctx, P, lw, layer) {
  const R = RIG.R, h = P.hair;
  if (layer === 'back') {
    if (h === 'spiky') {
      const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.02 + 0.96 * i / 14); const rr = i % 2 ? R + 30 : R + 4; pts.push([Math.cos(a) * rr, Math.sin(a) * rr - 4]); }
      shape(ctx, pts.concat([[R * 0.7, -10], [-R * 0.7, -10]]), C.ink, { w: lw * 0.6 });
    }
    if (h === 'bun') {
      shape(ctx, ell(0, -R - 18, 30, 26, 24), P.hairColor || '#7a4a2a', { w: lw * 0.7 });
      shape(ctx, ell(0, -6, R + 6, R + 4, 40, 0, Math.PI * 0.95, Math.PI * 2.05), P.hairColor || '#7a4a2a', { w: lw * 0.7 });
    }
    if (h === 'curly') {
      for (let i = 0; i < 11; i++) { const a = Math.PI * (1.0 + i / 10); shape(ctx, ell(Math.cos(a) * (R + 2), Math.sin(a) * (R + 2) - 2, 24, 22, 16), P.hairColor || C.ink, { w: lw * 0.5 }); }
    }
    return;
  }
  if (h === 'percy') {
    [-1, 1].forEach(side => { for (let k = 0; k < 3; k++) { const y0 = -26 + k * 13; stroke(ctx, quad([side * (R - 4), y0], [side * (R + 14), y0 - 4], [side * (R + 9), y0 + 9], 8), { w: lw * 0.55 }); } });
    stroke(ctx, quad([-2, -R + 2], [10, -R - 22], [16, -R - 6], 10), { w: lw * 0.55 });
  } else if (h === 'slick') {
    const pts = ell(0, 0, R + 2, R + 2, 40, 0, Math.PI * 1.08, Math.PI * 1.92).concat(quad([R * 0.6, -R * 0.62], [10, -R * 0.42], [-R * 0.9, -R * 0.25], 10));
    shape(ctx, pts, P.hairColor || C.ink, { w: lw * 0.6 });
    stroke(ctx, quad([-10, -R + 4], [6, -R * 0.75], [R * 0.5, -R * 0.62], 8), { w: lw * 0.35, color: '#ffffff', alpha: 0.5 });
  } else if (h === 'side') {
    const pts = ell(0, 0, R + 3, R + 3, 40, 0, Math.PI * 1.0, Math.PI * 2.0).concat(quad([R, -6], [R * 0.4, -R * 0.55], [-R * 0.2, -R * 0.5], 10)).concat(quad([-R * 0.2, -R * 0.5], [-R * 0.7, -R * 0.4], [-R, -6], 8));
    shape(ctx, pts, P.hairColor || '#5b3a24', { w: lw * 0.6 });
  } else if (h === 'bun') {
    stroke(ctx, quad([-R * 0.8, -R * 0.4], [-R * 0.2, -R * 0.75], [R * 0.3, -R * 0.62], 10), { w: lw * 0.4 });
  }
}

function drawHat(ctx, P, lw) {
  if (!P.hat) return;
  const R = RIG.R;
  ctx.save(); ctx.translate(0, -P.hatY); ctx.rotate(P.hatRot);
  if (P.hat === 'bowler') {
    const hy = -R * 0.62;
    shape(ctx, ell(0, hy - 30, 48, 40, 30, 0, Math.PI, Math.PI * 2).concat([[48, hy - 30]]), C.ink, { w: lw * 0.6 });
    stroke(ctx, [[-70, hy - 26], [70, hy - 26]], { w: lw * 1.2, taper: false });
    fillPoly(ctx, [[-46, hy - 40], [46, hy - 40], [47, hy - 31], [-47, hy - 31]], C.red);
  } else if (P.hat === 'top') {
    const hy = -R * 0.7;
    shape(ctx, [[-40, hy - 18], [40, hy - 18], [36, hy - 112], [-36, hy - 112]], C.ink, { w: lw * 0.6 });
    fillPoly(ctx, [[-40, hy - 34], [40, hy - 34], [39, hy - 50], [-39, hy - 50]], C.red);
    stroke(ctx, [[-72, hy - 16], [72, hy - 16]], { w: lw * 1.3, taper: false });
  } else if (P.hat === 'fedora') {
    const hy = -R * 0.6, hc = P.hatColor || '#5a4a3a';
    shape(ctx, [[-46, hy - 14], [46, hy - 14], [40, hy - 78], [16, hy - 90], [0, hy - 80], [-16, hy - 90], [-40, hy - 78]], hc, { w: lw * 0.6 });
    fillPoly(ctx, [[-46, hy - 16], [46, hy - 16], [44, hy - 34], [-44, hy - 34]], '#2a2228');
    shape(ctx, ell(0, hy - 12, 96, 16, 30), hc, { w: lw * 0.6 });
  } else if (P.hat === 'palheta') { // chapéu de palha (palheta), comum nas cidades nos anos 40
    const hy = -R * 0.62, hc = P.hatColor || '#e8cf8a';
    shape(ctx, rrect(-44, hy - 62, 88, 50, 6), hc, { w: lw * 0.6 });
    fillPoly(ctx, [[-44, hy - 30], [44, hy - 30], [44, hy - 16], [-44, hy - 16]], P.bandColor || '#3a2c24');
    shape(ctx, ell(0, hy - 12, 92, 13, 30), hc, { w: lw * 0.6 });
  } else if (P.hat === 'kepi') {
    const hy = -R * 0.58, hc = P.hatColor || '#5c6b3a';
    shape(ctx, [[-50, hy - 6], [50, hy - 6], [56, hy - 62], [-56, hy - 62]], hc, { w: lw * 0.6 });
    stroke(ctx, [[-52, hy - 22], [52, hy - 22]], { w: lw * 0.5, color: '#2a2a1a' });
    shape(ctx, quad([-10, hy - 6], [50, hy + 18], [88, hy - 2], 8).concat([[50, hy - 6]]), '#22201c', { w: lw * 0.5 });
    shape(ctx, ell(0, hy - 40, 11, 11, 14), '#f2c14e', { w: lw * 0.35 });
  } else if (P.hat === 'couro') {
    const hy = -R * 0.6, hc = P.hatColor || '#9a6236';
    shape(ctx, ell(0, hy - 10, 54, 44, 30, 0, Math.PI, Math.PI * 2).concat([[54, hy - 10]]), hc, { w: lw * 0.6 });
    shape(ctx, quad([-100, hy - 6], [0, hy + 22], [100, hy - 6], 16).concat(quad([100, hy - 6], [0, hy - 2], [-100, hy - 6], 16)), hc, { w: lw * 0.6 });
    // aba da frente levantada em meia-lua
    shape(ctx, quad([-62, hy - 14], [0, hy - 92], [62, hy - 14], 18).concat(quad([62, hy - 14], [0, hy - 56], [-62, hy - 14], 18)), '#b87a45', { w: lw * 0.6 });
    for (const a of [-0.5, 0, 0.5]) dot(ctx, a * 60, hy - 50 + Math.abs(a) * 26, 4, '#f2d08a');
  } else if (P.hat === 'galea') { // elmo romano com crista
    const hy = -R * 0.45, hc = P.hatColor || '#c9a24a';
    shape(ctx, quad([-R * 0.7, hy - 52], [0, hy - 150], [R * 0.7, hy - 52], 16).concat(quad([R * 0.5, hy - 60], [0, hy - 118], [-R * 0.5, hy - 60], 16)), P.crestColor || '#c8402e', { w: lw * 0.5 });
    shape(ctx, ell(0, hy - 6, R + 8, 66, 30, 0, Math.PI, Math.PI * 2).concat([[R + 8, hy - 6]]), hc, { w: lw * 0.6 });
    stroke(ctx, [[-R - 12, hy - 4], [R + 12, hy - 4]], { w: lw * 1.1, taper: false });
    for (const sx of [-1, 1]) shape(ctx, rrect(sx * (R - 4) - 13, hy - 2, 26, 52, 8), hc, { w: lw * 0.5 });
  } else if (P.hat === 'cap') {
    const hy = -R * 0.55;
    shape(ctx, ell(0, hy - 8, R + 4, 44, 30, 0, Math.PI, Math.PI * 2).concat(quad([R + 4, hy - 8], [R + 40, hy + 2], [R + 50, hy - 4], 6)), P.capColor || '#8a6a4a', { w: lw * 0.6 });
    stroke(ctx, quad([-R * 0.6, hy - 30], [0, hy - 50], [R * 0.6, hy - 30], 8), { w: lw * 0.35, alpha: 0.6 });
  }
  ctx.restore();
}

function drawHead(ctx, P, lw) {
  const R = RIG.R;
  const f = { ...(FACES[P.face] || FACES.neutral), ...(P.faceO || {}) };
  const lk = P.look;
  drawHair(ctx, P, lw, 'back');
  const sk = P.skin || C.white;
  // bochechas infladas/chupadas
  const cw = 1 + 0.1 * P.cheeks;
  shape(ctx, ell(0, 0, R * cw, R, 64), sk, { w: lw });
  if (P.dust > 0) { // fuligem/poeira no rosto
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 18 + (i * 37 % 50); fillPoly(ctx, ell(Math.cos(a) * r, Math.sin(a) * r + 6, 14, 10, 12), 'rgba(110,95,80,1)', 0.35 * P.dust); }
  }
  if (P.goo > 0) {
    const g = P.goo; const pts = [];
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; const r = (44 + 12 * Math.sin(a * 5 + 1)) * g; pts.push([-8 + Math.cos(a) * r * 1.35, -2 + Math.sin(a) * r]); }
    shape(ctx, pts, '#fffaf0', { w: lw * 0.5 });
  }
  if (P.beard) {
    const bc = P.hairColor || '#6b4a2e';
    const pts = ell(0, 6, R * 0.98, R * 0.98, 40, 0, Math.PI * 0.05, Math.PI * 0.95).concat(quad([-R * 0.6, 22], [0, 60], [R * 0.6, 22], 10).reverse());
    shape(ctx, pts, bc, { w: lw * 0.6 });
  }
  const ex = 27, ey = -4;
  [-1, 1].forEach(side => {
    const cx = side * ex + lk[0] * 5, cy = ey + lk[1] * 4;
    let type = f.eyes;
    if (type === 'wink') type = side === 1 ? 'happy' : 'open';
    if (P.blink > 0.5 && (type === 'open' || type === 'shock' || type === 'squint')) type = 'closed';
    const es = P.eyeS;
    if (type === 'open' || type === 'shock' || type === 'squint') {
      const big = type === 'shock';
      const rx = (big ? 19 : 14) * es, ry = (big ? 25 : type === 'squint' ? 10 : 18) * es;
      shape(ctx, ell(cx, cy, rx, ry, 30), '#ffffff', { w: lw * 0.6, jit: 0.6 });
      const pr = (big ? 4.6 : 7.5) * es;
      const ppx = cx + lk[0] * (rx - pr - 2) * 0.7, ppy = cy + lk[1] * (ry - pr - 2) * 0.7;
      dot(ctx, ppx, ppy, pr);
      dot(ctx, ppx + pr * 0.35, ppy - pr * 0.4, pr * 0.32, '#ffffff');
      if (type === 'squint') stroke(ctx, [[cx - rx - 3, cy - ry + 3], [cx + rx + 3, cy - ry + 3]], { w: lw * 0.75 });
    } else if (type === 'happy') {
      stroke(ctx, quad([cx - 13, cy + 6], [cx, cy - 16], [cx + 13, cy + 6], 12), { w: lw * 0.75 });
    } else if (type === 'closed') {
      stroke(ctx, quad([cx - 13, cy + 1], [cx, cy + 7], [cx + 13, cy + 1], 10), { w: lw * 0.7 });
    } else if (type === 'tight') {
      const s = side; stroke(ctx, [[cx - s * 11, cy - 9], [cx + s * 9, cy], [cx - s * 11, cy + 9]], { w: lw * 0.7 });
    }
  });
  [-1, 1].forEach(side => {
    const by = -36 - (side === 1 && f.browR != null ? f.browR : f.browY) * 10;
    const br = side === 1 && f.browR != null ? 0.4 : f.brow;
    const inner = [side * 11, by - br * 8], outer = [side * 41, by + br * 3];
    stroke(ctx, quad(inner, [(inner[0] + outer[0]) / 2, Math.min(inner[1], outer[1]) - 5], outer, 10), { w: lw * 0.85, color: P.browColor || C.ink });
  });
  // bigode
  if (P.stache === 'walrus') {
    const sc = P.hairColor || '#4a3020';
    shape(ctx, quad([-46, 30], [-24, 2], [0, 14], 10).concat(quad([0, 14], [24, 2], [46, 30], 10)).concat(quad([46, 30], [22, 22], [0, 24], 8)).concat(quad([0, 24], [-22, 22], [-46, 30], 8)), sc, { w: lw * 0.55 });
  } else if (P.stache === 'small') {
    shape(ctx, rrect(-18, 12, 36, 10, 4), P.hairColor || '#4a3020', { w: lw * 0.4 });
  }
  // boca
  ctx.save(); ctx.translate(lk[0] * 6, 31 + lk[1] * 2 + (P.stache === 'walrus' ? 8 : 0));
  const mw = lw * 0.75;
  switch (f.mouth) {
    case 'smile0': stroke(ctx, quad([-13, 0], [0, 8], [13, 0], 10), { w: mw }); break;
    case 'smile': stroke(ctx, quad([-21, -2], [0, 17], [21, -2], 12), { w: mw }); break;
    case 'flat': stroke(ctx, [[-13, 3], [13, 3]], { w: mw }); break;
    case 'frown': stroke(ctx, quad([-18, 9], [0, -6], [18, 9], 10), { w: mw }); break;
    case 'smirk': stroke(ctx, quad([-15, 3], [6, 12], [20, -5], 12), { w: mw }); break;
    case 'wavy': stroke(ctx, Array.from({ length: 13 }, (_, i) => [-18 + i * 3, 4 + Math.sin(i * 1.3) * 3]), { w: mw }); break;
    case 'o': shape(ctx, ell(4, 4, 6, 7, 16), '#4a1520', { w: mw * 0.8 }); break;
    case 'O': shape(ctx, ell(0, 8, 13, 17, 24), '#4a1520', { w: mw }); break;
    case 'Obig': { shape(ctx, ell(0, 14, 17, 27, 26), '#4a1520', { w: mw }); fillPoly(ctx, ell(0, 30, 10, 6, 14), C.pink); break; }
    case 'grin': {
      const pts = [[-27, -4], [27, -4]].concat(quad([27, -4], [0, 48], [-27, -4], 14));
      fillPoly(ctx, pts, '#4a1520'); fillPoly(ctx, ell(0, 15, 11, 6, 14), C.pink);
      fillPoly(ctx, [[-24, -3], [24, -3], [21, 4], [-21, 4]], '#ffffff');
      stroke(ctx, pts, { w: mw, closed: true }); break;
    }
    case 'teeth': {
      shape(ctx, rrect(-24, -6, 48, 18, 7), '#ffffff', { w: mw });
      stroke(ctx, [[-24, 3], [24, 3]], { w: mw * 0.5 });
      for (const x of [-12, 0, 12]) stroke(ctx, [[x, -6], [x, 12]], { w: mw * 0.45, taper: false });
      break;
    }
  }
  ctx.restore();
  if (P.blush > 0) [-1, 1].forEach(s => fillPoly(ctx, ell(s * 46, 18, 13, 7, 16), C.pink, 0.45 * P.blush));
  drawHair(ctx, P, lw, 'front');
  if (P.glasses) {
    [-1, 1].forEach(side => {
      if (P.glasses === 'shades') { shape(ctx, rrect(side * 27 - 24, -20, 48, 30, 10), '#1f1c24', { w: lw * 0.5, jit: 0.4 }); fillPoly(ctx, [[side * 27 - 14, -14], [side * 27 - 4, -14], [side * 27 - 12, -2]], '#ffffff', 0.5); }
      else if (P.glasses === 'round') stroke(ctx, ell(side * 27, -4, 22, 21, 30), { w: lw * 0.5, closed: true, jit: 0.5 });
      else stroke(ctx, rrect(side * 27 - 23, -20, 46, 32, 8), { w: lw * 0.55, closed: true, jit: 0.5 });
      stroke(ctx, [[side * 49, -8], [side * (R - 2), -14]], { w: lw * 0.45 });
    });
    stroke(ctx, quad([-6, -6], [0, -11], [6, -6], 6), { w: lw * 0.45 });
  }
  if (P.goo > 0) {
    const g = P.goo; shape(ctx, ell(-12, -4, 19 * g, 17 * g, 24), '#ffc21a', { w: lw * 0.5 });
  }
  drawHat(ctx, P, lw);
  if (P.sweat > 0) {
    const s = P.sweat; ctx.save(); ctx.translate(R * 0.88, -R * 0.42 + (1 - s) * 6);
    const pts = quad([0, -16 * s], [14 * s, 6 * s], [0, 12 * s], 8).concat(quad([0, 12 * s], [-14 * s, 6 * s], [0, -16 * s], 8));
    shape(ctx, pts, '#9fdcf0', { w: lw * 0.45 }); ctx.restore();
  }
}

const POSE = {
  idle: { armL: [-0.25, 0.12], armR: [0.25, -0.12], legL: [-0.12, 0.04], legR: [0.12, -0.04] },
  hips: { armL: [-0.95, 1.5], armR: [0.95, -1.5] },
  cheeks: { armL: [-1.9, -1.55], armR: [1.9, 1.55] },
  ears: { armL: [-2.0, -1.75], armR: [2.0, 1.75] },
  armsUp: { armL: [-2.55, -0.35], armR: [2.55, 0.35] },
  crossed: { armL: [-0.7, 2.1], armR: [0.7, -2.1] },
  crouch: { legL: [-0.6, 0.9], legR: [0.6, -0.9] },
  // alcançar à frente (direita da tela) na altura do peito
  reachR: { armR: [1.35, 0.2] }, reachL: { armL: [-1.35, -0.2] },
};
// ciclo de caminhada simples
function walk(t, speed = 7, amp = 0.45) {
  const p = Math.sin(t * speed);
  return { legL: [-amp * p, Math.max(0, amp * p) * 0.8], legR: [amp * p, -Math.max(0, -amp * p) * 0.8], armL: [0.35 * p - 0.1, 0.1], armR: [-0.35 * p + 0.1, -0.1] };
}

module.exports = { drawStick, RIG, HIP_TO_GROUND, FACES, POSE, dirv, walk, shade };
