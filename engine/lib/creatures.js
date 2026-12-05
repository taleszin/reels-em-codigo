// Bichos de cartum em perfil (olhando pra direita; flip:-1 vira). (x,y) = chão no centro do corpo.
const { C, stroke, shape, ell, rrect, quad, through, dot, fillPoly } = require('./ink');

function eye(ctx, x, y, r, mode, look = [0, 0], lw = 5) {
  if (mode === 'happy') { stroke(ctx, quad([x - r, y + 3], [x, y - r * 1.2], [x + r, y + 3], 8), { w: lw }); return; }
  if (mode === 'closed') { stroke(ctx, quad([x - r, y], [x, y + r * 0.5], [x + r, y], 8), { w: lw }); return; }
  if (mode === 'squint') { shape(ctx, ell(x, y + 2, r, r * 0.55, 20), '#ffffff', { w: lw * 0.8 }); dot(ctx, x + look[0] * r * 0.3, y + 2, r * 0.38); stroke(ctx, [[x - r - 2, y - r * 0.4], [x + r + 2, y - r * 0.4]], { w: lw }); return; }
  const big = mode === 'shock';
  const rr = big ? r * 1.3 : r;
  shape(ctx, ell(x, y, rr, rr * 1.15, 20), '#ffffff', { w: lw * 0.8, jit: 0.4 });
  const pr = big ? r * 0.3 : r * 0.55;
  dot(ctx, x + look[0] * (rr - pr) * 0.6, y + look[1] * (rr - pr) * 0.6, pr);
  dot(ctx, x + look[0] * (rr - pr) * 0.6 + pr * 0.35, y + look[1] * (rr - pr) * 0.6 - pr * 0.4, pr * 0.32, '#fff');
}

// GATO. P: {x,y,s,flip,eyes,look,mouth:'cat'|'O'|'smile',tail(0..1 balanço),walk(fase|null),sit(bool),paws(cor),body,blink,squash,headTilt}
function cat(ctx, P) {
  const s = P.s ?? 1, f = P.flip ?? 1, lw = 6;
  const col = P.body ?? '#f4a259', dark = '#c97a35';
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s * (P.squash ?? 1));
  fillPoly(ctx, ell(0, 4, 90, 12), 'rgba(60,40,20,0.13)');
  const sit = !!P.sit;
  const ph = P.walk ?? 0, walking = P.walk != null;
  // cauda
  const tw = Math.sin((P.tail ?? 0) * 6.283) * 30;
  if (sit) stroke(ctx, quad([-50, -20], [-110, -10 + tw * 0.3], [-90 + tw, -70], 16), { w: 13, color: C.ink }), stroke(ctx, quad([-50, -20], [-110, -10 + tw * 0.3], [-90 + tw, -70], 16), { w: 7, color: col, jit: 0.3 });
  else { stroke(ctx, quad([-70, -70], [-120, -110 + tw * 0.4], [-100 + tw, -170], 16), { w: 13, color: C.ink }); stroke(ctx, quad([-70, -70], [-120, -110 + tw * 0.4], [-100 + tw, -170], 16), { w: 7, color: col, jit: 0.3 }); }
  // patas
  const paw = P.paws ?? col;
  const legs = sit ? [[20, -10, 0], [44, -10, 0]] : [[-48, -60, 0], [-28, -60, Math.PI], [38, -60, Math.PI / 2], [56, -60, Math.PI * 1.5]];
  legs.forEach(([lx, ly, o]) => {
    const sw = walking ? Math.sin(ph + o) * 14 : 0;
    const fx = lx + sw, fy = 0 - (walking ? Math.max(0, Math.sin(ph + o)) * 8 : 0);
    if (!sit) stroke(ctx, [[lx, ly], [fx, fy - 6]], { w: lw * 1.6 });
    shape(ctx, ell(fx + 4, fy - 6, 13, 8, 14), paw, { w: lw * 0.6 });
  });
  // corpo
  if (sit) shape(ctx, ell(0, -60, 58, 66, 40), col, { w: lw });
  else shape(ctx, ell(0, -78, 82, 40, 40), col, { w: lw });
  // listras
  const st = sit ? [[-30, -90], [-38, -60], [-34, -30]] : [[-20, -112], [0, -116], [20, -112]];
  st.forEach(([x, y]) => stroke(ctx, sit ? [[x, y], [x + 22, y + 4]] : [[x, y], [x + 4, y + 22]], { w: 5, color: dark }));
  // cabeça
  const hx = sit ? 22 : 72, hy = sit ? -146 : -128;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(P.headTilt ?? 0); if (f < 0) ctx.scale(-1, 1);
  const ears = [[-34, -26], [26, -30]];
  ears.forEach(([ex, ey]) => { shape(ctx, [[ex - 16, ey + 10], [ex - 2, ey - 34], [ex + 16, ey + 6]], col, { w: lw * 0.8 }); fillPoly(ctx, [[ex - 7, ey + 4], [ex - 2, ey - 18], [ex + 7, ey + 2]], C.pink, 0.8); });
  shape(ctx, ell(0, 0, 56, 48, 40), col, { w: lw });
  const em = P.blink > 0.5 && (P.eyes ?? 'open') === 'open' ? 'closed' : (P.eyes ?? 'open');
  if (em === 'wink') { eye(ctx, -18, -6, 11, 'open', P.look, 4.5); eye(ctx, 18, -6, 11, 'happy', P.look, 4.5); }
  else { eye(ctx, -18, -6, 11, em, P.look ?? [0, 0], 4.5); eye(ctx, 18, -6, 11, em, P.look ?? [0, 0], 4.5); }
  fillPoly(ctx, [[-6, 12], [6, 12], [0, 19]], C.pink);
  const m = P.mouth ?? 'cat';
  if (m === 'cat') { stroke(ctx, quad([0, 19], [-6, 28], [-13, 24], 6), { w: 3.5 }); stroke(ctx, quad([0, 19], [6, 28], [13, 24], 6), { w: 3.5 }); }
  else if (m === 'O') shape(ctx, ell(0, 30, 8, 11, 14), '#4a1520', { w: 3.5 });
  else if (m === 'smile') stroke(ctx, quad([-14, 22], [0, 36], [14, 22], 8), { w: 4 });
  for (const sgn of [-1, 1]) for (const dy of [-3, 6]) stroke(ctx, [[sgn * 26, 18 + dy * 0.5], [sgn * 66, 12 + dy * 1.6]], { w: 2.4, taper: true });
  ctx.restore();
  ctx.restore();
}

// CACHORRO
function dog(ctx, P) {
  const s = P.s ?? 1, f = P.flip ?? 1, lw = 6;
  const col = P.body ?? '#e8c39e', spot = '#a8774f';
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s * (P.squash ?? 1));
  fillPoly(ctx, ell(0, 4, 110, 13), 'rgba(60,40,20,0.13)');
  const ph = P.walk ?? 0, walking = P.walk != null, lie = !!P.lie;
  const tw = Math.sin((P.tail ?? 0) * 6.283 * 2) * 22;
  stroke(ctx, quad([-86, -96], [-120, -120 + tw], [-128 + tw * 0.4, -150], 12), { w: 11 });
  stroke(ctx, quad([-86, -96], [-120, -120 + tw], [-128 + tw * 0.4, -150], 12), { w: 5, color: col, jit: 0.3 });
  if (!lie) [[-64, 0], [-40, Math.PI], [48, Math.PI / 2], [70, Math.PI * 1.5]].forEach(([lx, o]) => {
    const sw = walking ? Math.sin(ph + o) * 16 : 0;
    stroke(ctx, [[lx, -70], [lx + sw, -6]], { w: lw * 1.8 });
    shape(ctx, ell(lx + sw + 6, -6, 14, 8, 12), col, { w: lw * 0.6 });
  });
  const by = lie ? -40 : -94;
  shape(ctx, ell(0, by, 100, lie ? 36 : 42, 40), col, { w: lw });
  shape(ctx, ell(-20, by - 12, 26, 18, 20), spot, { w: 0 });
  const hx = lie ? 96 : 92, hy = lie ? -70 : -150;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(P.headTilt ?? 0);
  shape(ctx, ell(0, 0, 52, 46, 36), col, { w: lw });
  shape(ctx, ell(40, 18, 34, 24, 24), col, { w: lw * 0.9 });
  shape(ctx, ell(70, 10, 11, 9, 14), C.ink, { w: 0 });
  shape(ctx, ell(-26, 10, 18, 40, 24, 0.35), spot, { w: lw * 0.8 }); // orelha
  const em = P.blink > 0.5 && (P.eyes ?? 'open') === 'open' ? 'closed' : (P.eyes ?? 'open');
  eye(ctx, 12, -14, 11, em, P.look ?? [0.5, 0], 4.5);
  const m = P.mouth ?? 'smile';
  if (m === 'smile') stroke(ctx, quad([28, 32], [44, 44], [62, 30], 8), { w: 4 });
  if (m === 'tongue') { stroke(ctx, quad([28, 32], [44, 44], [62, 30], 8), { w: 4 }); shape(ctx, ell(46, 48, 9, 13, 12), C.pink, { w: 3.5 }); }
  if (m === 'O') shape(ctx, ell(46, 38, 8, 10, 12), '#4a1520', { w: 3.5 });
  if (m === 'sniff') for (let i = 0; i < 3; i++) stroke(ctx, quad([86 + i * 10, -4], [92 + i * 10, 10], [86 + i * 10, 24], 6), { w: 3, alpha: 0.7 });
  ctx.restore();
  ctx.restore();
}

// CAVALO (perfil). P: {x,y,s,flip,walk,rear(0..1),eyes,mouth,mane,neigh}
function horse(ctx, P) {
  const s = P.s ?? 1, f = P.flip ?? 1, lw = 6.5;
  const col = P.body ?? '#c98f5a', mane = '#5b3a24';
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * f, s);
  fillPoly(ctx, ell(0, 4, 150, 16), 'rgba(60,40,20,0.13)');
  const rear = P.rear ?? 0;
  const ph = P.walk ?? 0, walking = P.walk != null;
  ctx.save(); ctx.translate(-70, -150); ctx.rotate(-rear * 0.55); ctx.translate(70, 150);
  // cauda
  stroke(ctx, quad([-118, -200], [-160, -170], [-150, -100 + Math.sin(ph) * 10], 14), { w: 16, color: mane });
  // pernas
  [[-90, 0], [-64, Math.PI], [70, Math.PI / 2], [96, Math.PI * 1.5]].forEach(([lx, o], i) => {
    const front = i >= 2;
    let sw = walking ? Math.sin(ph + o) * 20 : 0, lift = walking ? Math.max(0, Math.sin(ph + o)) * 14 : 0;
    if (front && rear > 0) { sw = 30 * rear + Math.sin(ph * 3 + o) * 18 * rear; lift = 60 * rear; }
    const knee = [lx + sw * 0.4, -90 - lift * 0.4];
    stroke(ctx, through([lx, -170], knee, [lx + sw, -10 - lift]), { w: lw * 2 });
    shape(ctx, rrect(lx + sw - 12, -16 - lift, 26, 16, 4), C.ink, { w: 0 });
  });
  shape(ctx, ell(0, -200, 140, 62, 44), col, { w: lw });
  // pescoço + cabeça
  const neck = [[96, -230], [150, -330], [190, -320], [140, -190]];
  shape(ctx, neck, col, { w: lw });
  ctx.save(); ctx.translate(180, -330); ctx.rotate(0.55 - rear * 0.3 + (P.headTilt ?? 0));
  shape(ctx, rrect(-36, -30, 130, 64, 30), col, { w: lw });
  shape(ctx, [[-20, -26], [-10, -70], [8, -28]], col, { w: lw * 0.8 }); // orelha
  dot(ctx, 82, 6, 6);
  const em = P.eyes ?? 'open';
  eye(ctx, 12, -6, 12, em, P.look ?? [0.6, 0], 4.5);
  const m = P.mouth ?? 'smile';
  if (m === 'O') shape(ctx, ell(80, 30, 14, 10, 14), '#4a1520', { w: 4 });
  else if (m === 'teeth') { shape(ctx, rrect(52, 22, 44, 16, 5), '#ffffff', { w: 4 }); for (const x of [63, 74, 85]) stroke(ctx, [[x, 22], [x, 38]], { w: 2.5, taper: false }); }
  else stroke(ctx, quad([52, 26], [72, 34], [90, 24], 6), { w: 4 });
  ctx.restore();
  // crina
  for (let i = 0; i < 6; i++) stroke(ctx, quad([110 + i * 13, -220 - i * 20], [90 + i * 13, -230 - i * 20], [96 + i * 11, -250 - i * 18], 6), { w: 11, color: mane });
  // arreio
  stroke(ctx, [[-60, -250], [-50, -150]], { w: 6, color: C.red });
  ctx.restore();
  ctx.restore();
}

module.exports = { cat, dog, horse, eye };
