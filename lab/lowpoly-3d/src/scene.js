// NATUREZA DO QUINTAL (lab) — diorama low-poly 3D: o sapo afunda os olhos pra empurrar a comida.
// Tudo é função de t (segundos). Nada de requestAnimationFrame nem relógio: o render.mjs chama window.frame(t).
import * as THREE from 'three';

const FRJ = await (await fetch('/src/frases.json')).json();
const WORDS = await (await fetch('/src/words.json')).json();
const F = i => FRJ.frases[i].t0, FE = i => FRJ.frases[i].t1;
const wt = (fi, pre) => { const w = WORDS.find(w => w.f === fi && w.w.toLowerCase().startsWith(pre)); if (!w) throw new Error(pre); return w.t0; };
const DUR = FE(4) + 2.3;
// fronteiras dos planos
const B = [0, F(1) - 0.25, F(2) - 0.3, F(3) - 0.3, F(4) - 0.3, DUR];
// momentos-chave
const T_PEGA = wt(1, 'pega') + 0.05;
const T_AFUNDA = wt(1, 'afundam');
const T_EMPURRA = wt(2, 'empurram');
const T_CARA = wt(4, 'cara') - 0.15;
const GOLES = (() => { const a = wt(3, 'precisa'), b = FE(3) + 0.15; return [0, 1, 2, 3].map(k => a + (b - a) * k / 3.2); })();
const SIGN_T = FE(4) + 0.55;

// ---------- utilitários ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const EIO = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const EOUT = x => 1 - Math.pow(1 - x, 3);
const BACK = x => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const seg = (t, a, b, e = EIO) => e(clamp((t - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;
function K(keys, t) { // keys: [[t, {..}], ...] com ease in-out entre chaves
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
    if (t < tb) { const k = EIO((t - ta) / (tb - ta)); const o = {}; for (const n in va) o[n] = lerp(va[n], vb[n] ?? va[n], k); return o; }
  }
  return { ...keys[keys.length - 1][1] };
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(42);
const pulse = (t, at, d) => { const x = (t - at) / d; return x < 0 || x > 1 ? 0 : Math.sin(Math.PI * x); };

// ---------- materiais ----------
const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.92, metalness: 0, ...o });
const smooth = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: false, roughness: 0.5, metalness: 0, ...o });
function mesh(geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r);
  m.castShadow = shadow; m.receiveShadow = true; return m;
}
function jitter(geo, amt, seed, keepY = false) { // desloca vértices (mesma posição -> mesmo deslocamento, sem rachar costura)
  const r = rng(seed); const pos = geo.attributes.position; const map = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(3)).join(',');
    if (!map.has(k)) map.set(k, [(r() - 0.5) * amt, keepY ? 0 : (r() - 0.5) * amt, (r() - 0.5) * amt]);
    const d = map.get(k); pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2]);
  }
  geo.computeVertexNormals(); return geo;
}

// ---------- cena ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(14, 9 / 16, 1, 400);
const hemi = new THREE.HemisphereLight('#fff3df', '#c9967a', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe3bf', 2.6);
sun.position.set(-6, 11, 5); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#d8e4ff', 0.45); fill.position.set(6, 3, 4); scene.add(fill);

const world = new THREE.Group(); scene.add(world);

// bloco de terra (octógono em camadas — corte lateral visível)
function layer(rTop, rBot, h, y, color, seed, jit = 0.07) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, 8, 1); jitter(g, jit, seed, true);
  const m = mesh(g.toNonIndexed(), flat(color), [0, y - h / 2, 0]); m.geometry.computeVertexNormals(); world.add(m); return m;
}
layer(3.08, 3.1, 0.24, 0, '#a5d17a', 1, 0.05);   // grama (sobra um pouco pra fora)
layer(2.98, 2.95, 0.72, -0.24, '#8c5d46', 2);     // terra escura
layer(2.95, 2.78, 0.62, -0.96, '#c08260', 3);     // barro
layer(2.78, 1.85, 0.95, -1.58, '#a7969c', 4, 0.12); // pedra da base
// pedrinhas e um minhoca no corte
for (let i = 0; i < 26; i++) {
  const a = (i / 26) * Math.PI * 2 + R() * 0.2, y = -0.35 - R() * 1.7;
  const rr = y > -0.96 ? 2.96 : 2.9 - (y + 0.96) * -0.25;
  const s = 0.06 + R() * 0.08;
  world.add(mesh(new THREE.IcosahedronGeometry(1, 0), flat(R() < 0.5 ? '#efe2cf' : '#d9c3b4'), [Math.sin(a) * rr, y, Math.cos(a) * rr], [s, s * 0.7, s], [R(), R(), R()], false));
}
{
  const worm = new THREE.Group();
  const wm = flat('#f0a0a6');
  for (let k = 0; k < 6; k++) worm.add(mesh(new THREE.IcosahedronGeometry(0.075, 0), wm, [k * 0.1 - 0.25, Math.sin(k * 1.1) * 0.05, 0], [1, 1, 1], [0, 0, 0], false));
  const a = Math.PI / 4 + 0.35; worm.position.set(Math.sin(a) * 2.93, -0.62, Math.cos(a) * 2.93); worm.rotation.y = a + Math.PI / 2; world.add(worm);
}
// manchas na grama
for (let i = 0; i < 9; i++) {
  const a = R() * 6.28, d = 0.6 + R() * 2.0;
  world.add(mesh(new THREE.CircleGeometry(0.3 + R() * 0.35, 6), flat(R() < 0.5 ? '#b7dc8c' : '#93c46a'), [Math.sin(a) * d, 0.004 + i * 0.0005, Math.cos(a) * d], [1, 1, 1], [-Math.PI / 2, 0, R() * 3], false));
}
// poça com vitória-régia
const PUDDLE = new THREE.Vector3(-1.15, 0, -0.55);
{
  const g = jitter(new THREE.CircleGeometry(0.95, 10), 0.16, 7, false);
  const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, 0);
  world.add(mesh(g, flat('#8fd3dc', { roughness: 0.25, emissive: '#5ab4c4', emissiveIntensity: 0.18 }), [PUDDLE.x, 0.012, PUDDLE.z], [1.25, 1, 1], [-Math.PI / 2, 0, 0.3], false));
  world.add(mesh(new THREE.CircleGeometry(0.26, 7, 0.4, 5.6), flat('#78b65a'), [PUDDLE.x - 0.3, 0.02, PUDDLE.z - 0.15], [1, 1, 1], [-Math.PI / 2, 0, 1.2], false));
  world.add(mesh(new THREE.CircleGeometry(0.17, 6, 0.4, 5.6), flat('#8cc46a'), [PUDDLE.x + 0.35, 0.02, PUDDLE.z + 0.25], [1, 1, 1], [-Math.PI / 2, 0, 2.6], false));
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + R() * 0.3; const s = 0.07 + R() * 0.08; world.add(mesh(new THREE.DodecahedronGeometry(1, 0), flat('#cfc4c9'), [PUDDLE.x + Math.sin(a) * 1.2 * (1 + R() * 0.08), s * 0.4, PUDDLE.z + Math.cos(a) * 0.98], [s * 1.3, s * 0.8, s], [R(), R(), R()])); }
}
// pedras, vaso tombado, cogumelos, flores, planta
world.add(mesh(new THREE.DodecahedronGeometry(1, 0), flat('#bdb2bb'), [1.75, 0.2, -1.15], [0.55, 0.42, 0.45], [0.3, 0.6, 0.1]));
world.add(mesh(new THREE.DodecahedronGeometry(1, 0), flat('#cbc1c6'), [2.05, 0.1, -0.55], [0.22, 0.2, 0.2], [0.8, 0.2, 0.4]));
world.add(mesh(new THREE.DodecahedronGeometry(1, 0), flat('#c4b9c0'), [-2.15, 0.12, 1.0], [0.3, 0.22, 0.26], [0.2, 1.2, 0.3]));
{
  const pot = new THREE.Group();
  const outer = mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.75, 9, 1, true), flat('#e0906a', { side: THREE.DoubleSide }));
  const rim = mesh(new THREE.TorusGeometry(0.43, 0.06, 5, 9), flat('#e89c76'), [0, 0.37, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const bottom = mesh(new THREE.CircleGeometry(0.3, 9), flat('#c97a58', { side: THREE.DoubleSide }), [0, -0.37, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const dirt = mesh(new THREE.CircleGeometry(0.36, 9), flat('#7c513c', { side: THREE.DoubleSide }), [0, 0.2, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  pot.add(outer, rim, bottom, dirt);
  pot.position.set(0.55, 0.38, -2.05); pot.rotation.set(0, 0.5, Math.PI / 2 - 0.08); world.add(pot);
  // terrinha derramada
  world.add(mesh(new THREE.CircleGeometry(0.45, 7), flat('#8c5d46'), [0.05, 0.01, -1.75], [1.2, 1, 0.8], [-Math.PI / 2, 0, 0.4], false));
}
function mushroom(x, z, s, cap) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), flat('#f6ecda'), [0, 0.11, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.15, 7, 4, 0, 6.28, 0, Math.PI / 2), flat(cap), [0, 0.2, 0], [1, 0.8, 1]));
  for (let k = 0; k < 3; k++) g.add(mesh(new THREE.IcosahedronGeometry(0.025, 0), flat('#fff8ee'), [Math.sin(k * 2.1) * 0.08, 0.3 - k * 0.01, Math.cos(k * 2.1) * 0.08], [1, 0.5, 1], [0, 0, 0], false));
  g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 3; world.add(g);
}
mushroom(1.25, -1.7, 1.1, '#e9876f'); mushroom(1.45, -1.95, 0.75, '#f0a48a'); mushroom(-0.45, -2.3, 0.9, '#e9876f');
function daisy(x, z, h, col = '#ffffff') {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.015, 0.02, h, 4), flat('#6fa552'), [0, h / 2, 0], [1, 1, 1], [0, 0, 0], false));
  const head = new THREE.Group(); head.position.y = h;
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; head.add(mesh(new THREE.SphereGeometry(0.06, 5, 3), flat(col), [Math.sin(a) * 0.085, 0, Math.cos(a) * 0.085], [0.6, 0.25, 1.1], [0, a, 0], false)); }
  head.add(mesh(new THREE.IcosahedronGeometry(0.05, 0), flat('#ffc94a'), [0, 0.02, 0], [1, 0.6, 1], [0, 0, 0], false));
  head.rotation.set(0.35, x, 0);
  g.add(head); g.position.set(x, 0, z); world.add(g); return head;
}
const DAISIES = [daisy(2.2, 0.5, 0.42), daisy(2.45, 0.95, 0.32, '#fbd3e0'), daisy(-1.95, 1.65, 0.38), daisy(-2.45, 0.35, 0.3, '#fbd3e0'), daisy(1.0, 2.3, 0.3), daisy(-0.9, 2.45, 0.36)];
{ // planta folhosa ao fundo
  const g = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * 6.28 + 0.3, tilt = 0.6 + (k % 3) * 0.15, len = 0.9 + (k % 2) * 0.25;
    const leaf = new THREE.Group();
    leaf.add(mesh(new THREE.OctahedronGeometry(1, 0), flat(k % 2 ? '#6fb15c' : '#82c06a'), [0, len * 0.5, 0], [0.18, len * 0.5, 0.04]));
    leaf.rotation.set(tilt, a, 0, 'YXZ'); g.add(leaf);
  }
  g.position.set(-1.9, 0, -1.75); world.add(g);
}
const TUFTS = [];
for (let i = 0; i < 46; i++) {
  const a = R() * 6.28, d = Math.sqrt(R()) * 2.85;
  const x = Math.sin(a) * d, z = Math.cos(a) * d;
  if (Math.hypot(x - 0.25, z - 0.55) < 1.0) continue;
  if (Math.hypot((x - PUDDLE.x) / 1.25, z - PUDDLE.z) < 1.15) continue;
  if (Math.hypot(x - 0.6, z + 1.9) < 0.7) continue;
  const g = new THREE.Group(); const n = 3 + Math.floor(R() * 3);
  for (let k = 0; k < n; k++) {
    const h = 0.16 + R() * 0.2;
    g.add(mesh(new THREE.ConeGeometry(0.045, h, 4), flat(R() < 0.5 ? '#7fbf5e' : '#98cf6f'), [(R() - 0.5) * 0.12, h / 2, (R() - 0.5) * 0.12], [1, 1, 1], [(R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5], false));
  }
  g.position.set(x, 0, z); world.add(g); TUFTS.push(g);
}
// apanhador de sombra abaixo da maquete (sensação de flutuar)
{
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: '#5a3a2a', opacity: 0.16 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -3.6; sh.receiveShadow = true; scene.add(sh);
}

// ---------- o sapo ----------
const SKIN = '#8fc96a', SKIN2 = '#79b358', BELLY = '#f4ecc4';
const skinMats = [];
const sm = (c, o) => { const m = flat(c, o); skinMats.push(m); return m; };
const frog = new THREE.Group();
const FROG_POS = new THREE.Vector3(0.25, 0, 0.55), FROG_YAW = 0.42, FROG_S = 1.2;
frog.position.copy(FROG_POS); frog.rotation.y = FROG_YAW; frog.scale.setScalar(FROG_S); world.add(frog);
const body = new THREE.Group(); frog.add(body); // tudo que respira/engole
const mSkin = sm(SKIN), mSkin2 = sm(SKIN2), mBelly = sm(BELLY), mCheek = sm('#f5a3a0');
body.add(mesh(new THREE.IcosahedronGeometry(0.62, 1), mSkin, [0, 0.47, -0.02], [1.0, 0.68, 1.08], [-0.22, 0, 0]));
body.add(mesh(new THREE.IcosahedronGeometry(0.5, 1), mBelly, [0, 0.33, 0.14], [0.92, 0.55, 0.9], [-0.15, 0, 0]));
for (const [x, z, s] of [[0.22, -0.25, 0.11], [-0.18, -0.12, 0.08], [0.02, -0.42, 0.09], [-0.3, -0.4, 0.07]])
  body.add(mesh(new THREE.CircleGeometry(s, 6), mSkin2, [x, 0.85 + z * 0.35, z], [1, 1, 1], [-Math.PI / 2 - 0.5, 0, 0], false));
// boca (sorriso largo)
const mouth = mesh(new THREE.TorusGeometry(0.5, 0.032, 5, 18, Math.PI * 0.86), flat('#3a2229'), [0, 0.44, 0.08], [1, 1, 1.22], [Math.PI / 2 + 0.12, 0, Math.PI * 0.07], false);
body.add(mouth);
// bochechas e narinas
for (const s of [-1, 1]) {
  body.add(mesh(new THREE.IcosahedronGeometry(0.07, 1), mCheek, [s * 0.36, 0.55, 0.42], [1, 0.6, 0.5], [0, s * 0.6, 0], false));
  body.add(mesh(new THREE.IcosahedronGeometry(0.018, 0), flat('#3c2a2e'), [s * 0.07, 0.66, 0.6], [1, 1, 1], [0, 0, 0], false));
}
// papo (engole/respira)
const throat = mesh(new THREE.IcosahedronGeometry(0.24, 1), mBelly, [0, 0.27, 0.42], [1.1, 0.7, 0.8]);
body.add(throat);
// pernas
for (const s of [-1, 1]) {
  body.add(mesh(new THREE.CapsuleGeometry(0.15, 0.36, 3, 6), mSkin, [s * 0.5, 0.2, -0.18], [1, 1, 1], [Math.PI / 2 - 0.25, s * 0.35, 0]));
  body.add(mesh(new THREE.CapsuleGeometry(0.08, 0.3, 3, 6), mSkin2, [s * 0.58, 0.07, 0.12], [1, 1, 1], [Math.PI / 2 + 0.1, s * -0.2, 0]));
  const foot = new THREE.Group(); foot.position.set(s * 0.6, 0.02, 0.32); foot.rotation.y = s * 0.3;
  for (const a of [-0.45, 0, 0.45]) foot.add(mesh(new THREE.CapsuleGeometry(0.03, 0.14, 2, 5), mSkin2, [Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08], [1, 0.7, 1], [Math.PI / 2, a, 0]));
  body.add(foot);
  body.add(mesh(new THREE.CapsuleGeometry(0.06, 0.26, 3, 6), mSkin, [s * 0.3, 0.16, 0.42], [1, 1, 1], [0.35, 0, s * 0.25]));
  const hand = new THREE.Group(); hand.position.set(s * 0.33, 0.02, 0.52);
  for (const a of [-0.5, 0, 0.5]) hand.add(mesh(new THREE.CapsuleGeometry(0.025, 0.08, 2, 5), mSkin2, [Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06], [1, 0.7, 1], [Math.PI / 2, a, 0]));
  body.add(hand);
}
// olhos: morro (pálpebra fixa) + globo + pupila + brilho + pálpebra móvel
const EYES = [];
for (const s of [-1, 1]) {
  const base = new THREE.Group(); base.position.set(s * 0.27, 0.8, 0.2); body.add(base);
  const mound = mesh(new THREE.IcosahedronGeometry(0.19, 1), mSkin, [0, -0.06, 0], [1.05, 0.8, 1]);
  base.add(mound);
  const ball = new THREE.Group(); base.add(ball); // desce quando afunda
  const ballUp = new THREE.Group(); ballUp.position.y = 0.07; ball.add(ballUp);
  const look = new THREE.Group(); ballUp.add(look);
  look.add(mesh(new THREE.SphereGeometry(0.175, 24, 16), smooth('#fffdf6', { roughness: 0.35 }), [0, 0, 0], [1, 1, 1], [0, 0, 0], true));
  look.add(mesh(new THREE.SphereGeometry(0.115, 20, 12), smooth('#2a2130', { roughness: 0.2 }), [0, 0, 0.105], [1, 1, 0.55], [0, 0, 0], false));
  const hl1 = mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [0.04, 0.045, 0.165], [1, 1, 0.5], [0, 0, 0], false);
  const hl2 = mesh(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [-0.035, -0.04, 0.168], [1, 1, 0.5], [0, 0, 0], false);
  look.add(hl1, hl2);
  const lidPivot = new THREE.Group(); ballUp.add(lidPivot);
  const lid = mesh(new THREE.SphereGeometry(0.19, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), sm('#84bd60', { side: THREE.DoubleSide }), [0, 0, 0], [1, 1, 1], [0, 0, 0]);
  lidPivot.add(lid);
  const lash = mesh(new THREE.TorusGeometry(0.2, 0.03, 5, 28, Math.PI), flat('#3a2229'), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI], false);
  lidPivot.add(lash);
  EYES.push({ s, base, mound, ball, look, lidPivot, lash, hls: [hl1, hl2] });
}
// por dentro (raio-x): céu da boca, esôfago
const inner = new THREE.Group(); body.add(inner);
const CAV = flat('#a8435a', { side: THREE.DoubleSide });
inner.add(mesh(new THREE.SphereGeometry(0.4, 14, 8), CAV, [0, 0.43, 0.1], [0.6, 0.24, 0.72], [-0.1, 0, 0], false));
inner.add(mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.42, 8), CAV, [0, 0.34, -0.3], [1, 1, 1], [Math.PI / 2 - 0.35, 0, 0], false));
// corte lateral (cutaway): plano no meio do sapo; o lado da câmera some e o miolo aparece rosado
const CUT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99);
body.traverse(o => {
  if (!o.isMesh || o.parent === inner) return;
  const m = o.material; m.clippingPlanes = [CUT]; m.side = THREE.DoubleSide; m.clipShadows = true;
  if (!m.userData.cut) {
    m.userData.cut = true;
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor = vec4(0.97, 0.70, 0.68, 1.0);'); };
  }
});
CAV.clippingPlanes = [CUT];
CAV.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor = vec4(0.62, 0.20, 0.30, 1.0);'); };
// língua
const tongue = new THREE.Group(); frog.add(tongue);
const tongueRod = mesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 7).translate(0, 0.5, 0), smooth('#f08aa0'), [0, 0, 0], [1, 1, 1], [0, 0, 0], false);
const tongueTip = mesh(new THREE.SphereGeometry(0.075, 10, 8), smooth('#f08aa0'), [0, 1, 0], [1, 0.8, 1], [0, 0, 0], false);
tongue.add(tongueRod, tongueTip);

// ---------- a mosca ----------
function makeFly() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.IcosahedronGeometry(0.075, 1), flat('#4c4764'), [0, 0, -0.03], [0.9, 0.85, 1.3]));
  g.add(mesh(new THREE.IcosahedronGeometry(0.055, 1), flat('#5a5476'), [0, 0.01, 0.08]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), smooth('#d0505a', { roughness: 0.3 }), [s * 0.04, 0.03, 0.11], [1, 1, 1], [0, 0, 0], false));
  const wings = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.03, 0.06, -0.01);
    p.add(mesh(new THREE.SphereGeometry(0.09, 10, 6), new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.7, roughness: 0.2, flatShading: true }), [s * 0.08, 0, -0.04], [1, 0.12, 0.55], [0, s * 0.5, 0], false));
    g.add(p); wings.push({ p, s });
  }
  g.userData.wings = wings; return g;
}
const fly = makeFly(); fly.scale.setScalar(1.7); world.add(fly);
const food = makeFly(); food.scale.setScalar(0.8); food.userData.wings.forEach(w => w.p.visible = false); body.add(food);

// ---------- câmera (keyframes absolutos) ----------
const FROG_HEAD = new THREE.Vector3(0, 0.6, 0.25);
const fw = v => frog.localToWorld(v.clone());
const yawDeg = FROG_YAW * 180 / Math.PI;
const CAM = [
  [0, { az: 52, el: 30, zoom: 1.1, fx: 0, fy: 0, fz: 0, ty: -0.2, oy: 0.05 }],
  [B[1] - 0.1, { az: 44, el: 29, zoom: 1.22, fx: 0.25, fy: 0.25, fz: 0.2, ty: -0.2, oy: 0.05 }],
  [T_PEGA - 0.15, { az: 40, el: 26, zoom: 1.55, fx: 0.7, fy: 0.6, fz: 0.6, ty: 0, oy: 0.0 }],
  [T_AFUNDA - 0.05, { az: 36, el: 22, zoom: 2.2, fx: 1, fy: 1, fz: 1, ty: 0.05, oy: -0.01 }],
  [B[2] - 0.15, { az: 33, el: 20, zoom: 2.6, fx: 1, fy: 1, fz: 1, ty: 0.05, oy: -0.01 }],
  [B[2] + 0.75, { az: yawDeg + 86, el: 7, zoom: 3.4, fx: 1, fy: 1, fz: 1, ty: -0.12, oy: 0.0 }],
  [B[3] - 0.15, { az: yawDeg + 82, el: 8, zoom: 3.5, fx: 1, fy: 1, fz: 1, ty: -0.12, oy: 0.0 }],
  [B[3] + 0.65, { az: 30, el: 18, zoom: 2.25, fx: 1, fy: 1, fz: 1, ty: -0.05, oy: 0.03 }],
  [B[4] - 0.1, { az: 34, el: 20, zoom: 2.35, fx: 1, fy: 1, fz: 1, ty: -0.05, oy: 0.03 }],
  [T_CARA + 0.4, { az: 30, el: 21, zoom: 2.5, fx: 1, fy: 1, fz: 1, ty: 0.0, oy: 0.04 }],
  [SIGN_T - 0.2, { az: 32, el: 22, zoom: 2.4, fx: 1, fy: 1, fz: 1, ty: 0.0, oy: 0.04 }],
  [DUR, { az: 46, el: 28, zoom: 1.15, fx: 0.2, fy: 0.2, fz: 0.2, ty: -0.25, oy: -0.02 }],
];
const BASE_DIST = 66;
function placeCamera(t, W, H) {
  const c = K(CAM, t);
  const head = fw(FROG_HEAD);
  const tgt = new THREE.Vector3(head.x * c.fx, head.y * c.fy + c.ty, head.z * c.fz);
  const az = c.az * Math.PI / 180, el = c.el * Math.PI / 180, d = BASE_DIST / c.zoom;
  camera.position.set(tgt.x + d * Math.cos(el) * Math.sin(az), tgt.y + d * Math.sin(el), tgt.z + d * Math.cos(el) * Math.cos(az));
  camera.lookAt(tgt);
  camera.setViewOffset(W, H, 0, -c.oy * H, W, H);
  camera.updateProjectionMatrix();
}

// ---------- animação do sapo e da mosca ----------
const tmp = new THREE.Vector3();
function eyeSink(t) { // 0 = olho saltado, 1 = afundado
  let s = 0;
  s = Math.max(s, seg(t, T_AFUNDA, T_AFUNDA + 0.28, EOUT) * (1 - seg(t, B[2] + 0.1, B[2] + 0.6)));
  s = Math.max(s, seg(t, T_EMPURRA, T_EMPURRA + 0.35, EOUT) * (1 - seg(t, FE(2) + 0.05, FE(2) + 0.45)));
  s = Math.max(s, seg(t, T_CARA, T_CARA + 0.3, EOUT));
  return s;
}
function xray(t) { return seg(t, B[2] + 0.15, B[2] + 0.6) * (1 - seg(t, B[3] - 0.1, B[3] + 0.3)); }
const BLINKS = [1.2, 3.9, 9.3, 11.4];
function animate(t) {
  // respiração + goles
  const breathe = Math.sin(t * 2 * Math.PI * 0.55);
  let gulp = 0; for (const g of GOLES) gulp = Math.max(gulp, pulse(t, g, 0.42));
  const pushGulp = pulse(t, T_EMPURRA + 0.15, 0.5) + pulse(t, T_AFUNDA + 0.1, 0.45);
  const gg = Math.max(gulp, pushGulp * 0.8);
  throat.scale.set(1.1 + 0.06 * breathe + 0.32 * gg, 0.7 + 0.04 * breathe + 0.26 * gg, 0.8 + 0.18 * gg);
  body.position.y = -0.03 * gg; body.scale.set(1 + 0.012 * breathe, 1 - 0.012 * breathe - 0.03 * gg, 1);
  body.rotation.x = 0.06 * gg;
  // pulinho no bote
  const bote = pulse(t, T_PEGA - 0.04, 0.3);
  frog.position.set(FROG_POS.x, 0.05 * bote, FROG_POS.z); frog.rotation.x = -0.08 * bote;

  // mosca: voa na frente do sapo até o bote
  const caught = t >= T_PEGA + 0.08;
  const hover = new THREE.Vector3(0.45 + 0.18 * Math.sin(t * 1.9), 1.0 + 0.12 * Math.sin(t * 2.7 + 1), 1.7 + 0.14 * Math.cos(t * 1.4));
  // tempo antes do bote: a mosca vem chegando mais perto
  hover.lerp(new THREE.Vector3(0.1, 0.72, 1.55), seg(t, T_PEGA - 1.1, T_PEGA - 0.1));
  let flyLocal = hover.clone();
  const mouthL = new THREE.Vector3(0, 0.5, 0.55);
  // língua: sai em 0,08 s, volta em 0,14 s
  const out = seg(t, T_PEGA, T_PEGA + 0.08, EOUT), back = seg(t, T_PEGA + 0.1, T_PEGA + 0.24, EIO);
  const ext = out * (1 - back);
  const hit = new THREE.Vector3(0.1, 0.72, 1.55);
  if (ext > 0.001) {
    tongue.visible = true; tongue.position.copy(mouthL);
    const dir = hit.clone().sub(mouthL); const L = dir.length() * ext;
    tongue.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    tongueRod.scale.set(1, L, 1); tongueTip.position.set(0, L, 0);
    if (caught) flyLocal = mouthL.clone().add(dir.clone().multiplyScalar(L + 0.05));
  } else tongue.visible = false;
  fly.visible = !caught || ext > 0.05;
  fly.position.copy(frog.localToWorld(flyLocal.clone()));
  fly.lookAt(frog.localToWorld(caught ? mouthL.clone() : new THREE.Vector3(0.0, 0.9, 0.3)));
  for (const w of fly.userData.wings) w.p.rotation.z = w.s * (0.25 + 0.55 * Math.sin(t * 2 * Math.PI * 9 + w.s));

  // olhos
  const sink = eyeSink(t);
  let blink = 0; for (const b of BLINKS) blink = Math.max(blink, pulse(t, b, 0.22));
  const flyW = fly.position.clone();
  for (const e of EYES) {
    e.ball.position.set(0, -0.11 * sink, -0.02 * sink);
    e.mound.scale.set(1.05, 0.8 - 0.3 * sink, 1);
    e.mound.position.y = -0.06 - 0.05 * sink;
    // pálpebra: aberta (dobrada pra trás) -> semi-fechada quando afunda (cara de "esforço")
    const close = Math.max(blink, 0.9 * sink);
    e.lidPivot.rotation.x = lerp(-1.75, 0.15, close);
    e.lash.visible = close > 0.35; e.hls.forEach(h => h.visible = close < 0.5);
    // pra onde olha: mosca antes do bote, câmera depois
    const target = fly.visible && !caught ? flyW : camera.position;
    e.look.quaternion.identity();
    const wp = new THREE.Vector3(); e.look.getWorldPosition(wp);
    const ballQ = e.look.parent;
    const m = new THREE.Matrix4().lookAt(target, wp, new THREE.Vector3(0, 1, 0));
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    const parentQ = new THREE.Quaternion(); ballQ.getWorldQuaternion(parentQ);
    e.look.quaternion.copy(parentQ.invert().multiply(q));
    // limita a rotação (olho de cartum não gira 180°)
    const eul = new THREE.Euler().setFromQuaternion(e.look.quaternion, 'YXZ');
    eul.x = clamp(eul.x, -0.5, 0.5); eul.y = clamp(eul.y, -0.6 + 0.25 * e.s, 0.6 + 0.25 * e.s); eul.z = 0;
    e.look.quaternion.setFromEuler(eul);
  }

  // raio-x
  const xr = xray(t);
  {
    const n = new THREE.Vector3(-1, 0, 0).applyQuaternion(frog.quaternion).normalize();
    const pt = frog.localToWorld(new THREE.Vector3(lerp(1.4, 0.0, xr), 0, 0));
    CUT.setFromNormalAndCoplanarPoint(n, pt);
  }
  inner.visible = xr > 0.02;
  // comida: do céu da boca pra garganta, empurrada pelos olhos
  food.visible = xr > 0.6;
  const p = seg(t, T_EMPURRA + 0.05, T_EMPURRA + 0.75);
  const A = new THREE.Vector3(0, 0.43, 0.22), Bm = new THREE.Vector3(0, 0.38, -0.08), C = new THREE.Vector3(0, 0.3, -0.42);
  const fp = p < 0.5 ? A.clone().lerp(Bm, p * 2) : Bm.clone().lerp(C, (p - 0.5) * 2);
  food.position.copy(fp); food.rotation.set(0.3 * p, Math.PI + 0.4, 0.2);
  food.scale.setScalar(0.85 * (1 - seg(t, T_EMPURRA + 0.75, T_EMPURRA + 1.0)) + 0.0001);

  // vento leve nas flores e capins
  DAISIES.forEach((d, i) => d.rotation.z = 0.08 * Math.sin(t * 1.6 + i));
  TUFTS.forEach((g, i) => g.rotation.z = 0.04 * Math.sin(t * 1.3 + i * 0.7));
}

// ---------- 2D por cima ----------
const SAFE = { top: 192, bottom: 1574, left: 48, right: 929 };
const INK = '#2a1f24', CREAM = '#fffaf0', YEL = '#ffe21a', LEAFC = '#5d8a4a';
function bigText(g, txt, x, y, size, col = CREAM, rot = -0.02, font = 'CapFont') {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(txt).width; const k = Math.min(1, 900 / w); g.scale(k, k);
  g.fillStyle = 'rgba(60,30,20,0.28)'; g.strokeStyle = 'rgba(60,30,20,0.28)'; g.lineWidth = size * 0.2; g.strokeText(txt, 0, 9); g.fillText(txt, 0, 9);
  g.strokeStyle = INK; g.lineWidth = size * 0.2; g.strokeText(txt, 0, 0);
  g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
}
function popK(t, at, d = 0.35) { return t < at ? 0 : BACK(clamp((t - at) / d)); }
function leaf(g, x, y, s, col = LEAFC) {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(s * 0.95, 0, 0, -s); g.quadraticCurveTo(-s * 0.95, 0, 0, s);
  g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(0, s); g.lineTo(0, -s * 0.75); g.strokeStyle = CREAM; g.lineWidth = 3; g.stroke();
  g.restore();
}
function badge(g) {
  const x = SAFE.left + 8, y = SAFE.top + 18, h = 60;
  g.save(); g.font = '36px CapFont'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = 'NATUREZA DO QUINTAL'; const w = 70 + g.measureText(t1).width + 28;
  g.globalAlpha = 0.94;
  g.fillStyle = 'rgba(60,30,20,0.2)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 30); g.fill();
  g.fillStyle = CREAM; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  leaf(g, x + 36, y + h / 2, 20);
  g.fillStyle = INK; g.fillText(t1, x + 62, y + h / 2 + 1); g.restore();
}
function card(g, t) {
  if (t < SIGN_T) return;
  const k = EOUT(clamp((t - SIGN_T) / 0.7));
  const w = 860, h = 170, y0 = 1250;
  g.save(); g.globalAlpha = clamp((t - SIGN_T) / 0.35); g.translate(540, y0 - (1 - k) * 24);
  g.fillStyle = 'rgba(60,30,20,0.22)'; g.beginPath(); g.roundRect(-w / 2 + 8, 10, w, h, 28); g.fill();
  g.fillStyle = CREAM; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 28); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  leaf(g, -w / 2 + 90, h / 2, 46);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '54px CapFont'; g.fillStyle = INK; g.fillText('NATUREZA DO QUINTAL', -w / 2 + 160, 66);
  g.font = '40px HandFont'; g.fillStyle = '#5d7a3a'; g.fillText('@naturezadoquintal', -w / 2 + 162, 124);
  g.restore();
}
// legenda karaokê (1–4 palavras por bloco)
const KARA = (() => {
  const out = []; const byF = {}; WORDS.forEach(w => (byF[w.f] = byF[w.f] || []).push(w));
  const FUNC = new Set(['O', 'A', 'OS', 'AS', 'DE', 'DO', 'DA', 'E', 'QUE', 'NO', 'NA', 'UM', 'UMA', 'COM', 'PRA', 'É', 'EM', 'ESSE', 'ESSA', 'ELE', 'ELES', 'SEM', 'JÁ']);
  for (const fi of Object.keys(byF).map(Number).sort((a, b) => a - b)) {
    const ws = byF[fi].map(w => ({ ...w, w: w.w.toUpperCase() }));
    const clauses = []; let c = [];
    ws.forEach(w => { c.push(w); if (/[,.?!:]$/.test(w.w)) { clauses.push(c); c = []; } }); if (c.length) clauses.push(c);
    for (const cl of clauses) {
      const n = cl.length; const best = Array(n + 1).fill(null); best[0] = { cost: 0, cuts: [] };
      for (let i = 1; i <= n; i++) for (let k = 1; k <= Math.min(4, i); k++) {
        const prev = best[i - k]; if (!prev) continue;
        const blk = cl.slice(i - k, i); const len = blk.reduce((a, x) => a + x.w.length, 0) + k - 1;
        let cost = Math.pow(len - 13, 2) * 0.15 + (len > 20 ? 400 : 0);
        if (i < n && FUNC.has(blk[k - 1].w.replace(/\W/g, ''))) cost += 60;
        if (k === 1 && n > 1) cost += 60; cost += 5;
        if (!best[i] || prev.cost + cost < best[i].cost) best[i] = { cost: prev.cost + cost, cuts: [...prev.cuts, i] };
      }
      let a = 0; for (const b of best[n].cuts) { out.push(cl.slice(a, b)); a = b; }
    }
  }
  return out.map((ws, i, arr) => {
    const t0 = ws[0].t0 - 0.06, end = ws[ws.length - 1].t1, nx = arr[i + 1] ? arr[i + 1][0].t0 - 0.06 : 99;
    return { t0, t1: nx - end < 0.7 ? nx : end + 0.45, words: ws };
  });
})();
const CAP = { x: 540, y: 1430, size: 104, maxW: 860 };
function karaoke(g, t) {
  const b = KARA.find(k => t >= k.t0 && t < k.t1); if (!b) return;
  const size = CAP.size, age = t - b.t0, left = b.t1 - t;
  g.save(); g.font = `${size}px CapFont`;
  const sp = g.measureText(' ').width;
  // até 2 linhas
  let lines = [b.words];
  const wOf = l => l.reduce((a, x) => a + g.measureText(x.w).width, 0) + sp * (l.length - 1);
  if (wOf(b.words) > CAP.maxW && b.words.length > 1) { let best = null; for (let k = 1; k < b.words.length; k++) { const L = [b.words.slice(0, k), b.words.slice(k)]; const m = Math.max(...L.map(wOf)); if (!best || m < best[0]) best = [m, L]; } lines = best[1]; }
  const widths = lines.map(wOf); const fit = Math.min(1, CAP.maxW / Math.max(...widths));
  const s = (0.94 + 0.06 * EOUT(clamp(age / 0.22))) * fit;
  g.globalAlpha = EOUT(clamp(age / 0.12)) * clamp(left / 0.12);
  g.translate(CAP.x, CAP.y); g.scale(s, s); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = size * 1.06, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, j) => {
    const y = y0 + j * lh; let x = -widths[j] / 2;
    const segs = ln.map(wd => { const o = { ...wd, x }; x += g.measureText(wd.w).width + sp; return o; });
    for (const sg of segs) { g.fillStyle = g.strokeStyle = 'rgba(60,30,20,0.30)'; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y + 8); g.fillText(sg.w, sg.x, y + 8); }
    for (const sg of segs) { g.strokeStyle = INK; g.lineWidth = size * 0.19; g.strokeText(sg.w, sg.x, y); }
    for (const sg of segs) {
      const on = clamp((t - sg.t0) / 0.07), past = clamp((t - sg.t1) / 0.12), hl = on * (1 - past);
      const base = on > 0 ? [255, 248, 230] : [236, 226, 205], hc = [255, 226, 26];
      const c = base.map((v, k) => Math.round(v + (hc[k] - v) * hl));
      g.fillStyle = `rgb(${c})`; g.fillText(sg.w, sg.x, y);
    }
  });
  g.restore();
}
// etiqueta presa num ponto 3D
function tag(g, txt, world3, dx, dy, alpha, col = CREAM) {
  if (alpha <= 0) return;
  const p = world3.clone().project(camera); const x = (p.x + 1) / 2 * 1080, y = (1 - p.y) / 2 * 1920;
  g.save(); g.globalAlpha = alpha;
  g.font = '46px CapFont'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(txt).width + 44, h = 72, lx = clamp(x + dx, 70 + w / 2, 1010 - w / 2), ly = y + dy;
  g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(x, y, 9, 0, 6.28); g.fill();
  g.fillStyle = 'rgba(60,30,20,0.22)'; g.beginPath(); g.roundRect(lx - w / 2 + 3, ly - h / 2 + 6, w, h, 36); g.fill();
  g.fillStyle = col; g.beginPath(); g.roundRect(lx - w / 2, ly - h / 2, w, h, 36); g.fill(); g.lineWidth = 5; g.stroke();
  g.fillStyle = INK; g.fillText(txt, lx, ly + 2); g.restore();
}
function counter(g, t) {
  const a0 = wt(3, 'precisa') - 0.2;
  if (t < a0 - 0.1 || t > B[4] + 0.3) return;
  const al = clamp((t - a0) / 0.25) * (1 - clamp((t - B[4]) / 0.3));
  g.save(); g.globalAlpha = al;
  const rows = [['COM O EMPURRÃO', 2, 99], ['SEM', 4, 0]];
  const x0 = 120, y0 = 350, w = 840, h = 290;
  g.fillStyle = 'rgba(60,30,20,0.2)'; g.beginPath(); g.roundRect(x0 + 6, y0 + 10, w, h, 34); g.fill();
  g.fillStyle = CREAM; g.beginPath(); g.roundRect(x0, y0, w, h, 34); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  g.font = '40px CapFont'; g.fillStyle = '#8a6a5a'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText('GOLES POR INSETO', x0 + 40, y0 + 52);
  rows.forEach(([lab, n], r) => {
    const y = y0 + 132 + r * 100;
    g.font = '50px CapFont'; g.fillStyle = INK; g.fillText(lab, x0 + 40, y);
    for (let k = 0; k < n; k++) {
      const cx = x0 + 560 + k * 66;
      const on = r === 0 ? 1 : popK(t, GOLES[k], 0.3);
      g.lineWidth = 5; g.strokeStyle = INK;
      g.fillStyle = '#efe4d2'; g.beginPath(); g.arc(cx, y, 24, 0, 6.28); g.fill(); g.stroke();
      if (on > 0) { g.save(); g.translate(cx, y); g.scale(on, on); g.fillStyle = r === 0 ? '#8fc96a' : '#f2a33a'; g.beginPath(); g.arc(0, 0, 24, 0, 6.28); g.fill(); g.stroke(); g.restore(); }
    }
  });
  g.restore();
}
function overlay(g, t) {
  badge(g);
  // gancho
  if (t < B[1] + 0.15) {
    const al = 1 - clamp((t - B[1]) / 0.15);
    g.save(); g.globalAlpha = al;
    const k1 = popK(t, 0.0, 0.4), k2 = popK(t, wt(0, 'olhos') - 0.1, 0.4);
    g.save(); g.translate(540, 400); g.scale(k1, k1); bigText(g, 'O SAPO ENGOLE', 0, 0, 100); g.restore();
    if (k2 > 0) { g.save(); g.translate(540, 520); g.scale(k2, k2); bigText(g, 'COM OS OLHOS', 0, 0, 112, YEL, -0.035); g.restore(); }
    g.restore();
  }
  // raio-x: etiquetas
  const xr = xray(t);
  if (xr > 0.01) {
    const e = EYES.find(e => e.s === 1) || EYES[0];
    const ep = new THREE.Vector3(); EYES[0].ball.getWorldPosition(ep);
    const ep2 = new THREE.Vector3(); EYES[1].ball.getWorldPosition(ep2);
    const near = ep.distanceTo(camera.position) > ep2.distanceTo(camera.position) ? ep : ep2; // o olho que sobra depois do corte
    tag(g, 'OLHO', near.clone().add(new THREE.Vector3(0, 0.12, 0)), -170, -260, xr * clamp((t - B[2] - 0.5) / 0.2));
    const fpw = new THREE.Vector3(); food.getWorldPosition(fpw);
    tag(g, 'COMIDA', fpw, 170, 220, xr * clamp((t - B[2] - 0.6) / 0.2) * (1 - clamp((t - T_EMPURRA - 0.75) / 0.2)));
    const tp = fw(new THREE.Vector3(0, 0.33, -0.5));
    tag(g, 'GARGANTA', tp, 60, 250, xr * clamp((t - T_EMPURRA - 1.0) / 0.2), YEL);
    // selo "RAIO-X"
    g.save(); g.globalAlpha = xr; bigText(g, 'POR DENTRO', 540, 400, 84, CREAM, -0.02); g.restore();
  }
  counter(g, t);
  // CTA
  if (t > F(4) - 0.15) {
    const k = popK(t, F(4) - 0.15, 0.4);
    g.save(); g.translate(540, 0); g.scale(k, k); g.translate(-540, 0);
    bigText(g, 'JÁ VIU ESSA CARA?', 540, 410, 100, YEL, -0.03);
    bigText(g, 'conta aqui ↓', 540, 525, 62, CREAM, -0.02, 'HandFont');
    g.restore();
  }
  karaoke(g, t);
  card(g, t);
}

// ---------- montagem do quadro ----------
let renderer, out, ctx, W, H, SC;
window.setup = ({ scale = 1, ss = 1 } = {}) => {
  SC = scale; W = Math.round(1080 * scale); H = Math.round(1920 * scale);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(ss); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.localClippingEnabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  out = document.getElementById('out'); out.width = W; out.height = H; ctx = out.getContext('2d');
  return { W, H, dur: DUR, gl: renderer.getContext().getParameter(renderer.getContext().VERSION) };
};
function background(g, t) {
  const xr = xray(t);
  const top = new THREE.Color('#fbd9bd').lerp(new THREE.Color('#d9ebe2'), xr * 0.8);
  const bot = new THREE.Color('#f7eedb').lerp(new THREE.Color('#eef4ea'), xr * 0.8);
  const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  const rg = g.createRadialGradient(540, 980, 60, 540, 980, 820); rg.addColorStop(0, 'rgba(255,250,235,0.75)'); rg.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 1080, 1920);
}
window.frame = (t, fmt = 'png') => {
  animate(t);
  placeCamera(t, W, H);
  scene.updateMatrixWorld(true);
  animate(t); // 2ª passada: olhos usam a câmera já posicionada
  renderer.render(scene, camera);
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  background(ctx, t);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, 1080, 1920);
  // vinheta suave (antes do texto)
  const vg = ctx.createRadialGradient(540, 960, 700, 540, 960, 1250); vg.addColorStop(0, 'rgba(90,50,30,0)'); vg.addColorStop(1, 'rgba(90,50,30,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1080, 1920);
  overlay(ctx, t);
  return fmt === 'png' ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.95);
};
window.timeline = { DUR, B, SFX: { lingua: T_PEGA, afunda: T_AFUNDA, empurra: T_EMPURRA, goles: GOLES, cara: T_CARA, card: SIGN_T } };
await document.fonts.load('40px CapFont'); await document.fonts.load('40px HandFont');
window.ready = true;
