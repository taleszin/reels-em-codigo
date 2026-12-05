// Vaga-lume (Photinus) de lado, olhando pra direita, desenhado pixel a pixel na escala nativa (1:1).
// Cada letra é um MATERIAL, não uma cor: o motor ilumina e quantiza na paleta. Assim a luz da própria
// lanterna e a do parceiro acendem o corpo do bicho.
//  k contorno  b corpo  B brilho do élitro  y borda amarela do élitro  p/P escudo rosa  s mancha preta do escudo
//  L/l lanterna (2 últimos segmentos)  e olho  h brilho do olho  a antena  g perna
const PERCH = [
  '..........................................a.',
  '.........................................a..',
  '........................kkkkkk..........a...',
  '...........kkkkkkkkkkkkkPPPPPPkk.......a....',
  '........kkkBBBBBBBBBBBkkpPPssPPPkk....a.....',
  '......kkbbbbBBBBbbbbbbbkpPsssspPPpk..a......',
  '.....kbbbbbbbbbbbbbbbbbkppsssspppppk.a......',
  '....kbbbbbbbbbbbbbbbbbbkpppssppppppka.......',
  '...kbbbbbbbbbbbbbbbbbbbkyppppppppppyk.......',
  '..kbyyyyyyyyyyyyyyyyyyykkyyyyyyyyyykbbk.....',
  '..kLlLLlLLlLkbbkbbbkbbbkkbbbkkkkkkbbehbk....',
  '..kLlLLlLLlLkbbkbbbkbbbbkbbbkk...kkbbbk.....',
  '...kLLLLLLLkkkkkkkkkkkkkkkkk.......kkk......',
  '....kkkkkkk....g.....g.......g..............',
  '..............g.....g.........g.............',
  '.............g.....g...........g............',
  '............gg....gg............gg..........',
];
// voando: élitros abertos pra cima, pernas recolhidas; as asas de baixo são desenhadas à parte (batem)
const FLY = [
  '...............................................',
  '..........................................a....',
  '.........................................a.....',
  '..kkkk..................................a......',
  '..kBBBkkk..............kkkkkk..........a.......',
  '...kbBBBBkkk.........kkPPPPPPkk.......a........',
  '....kbbbBBBBkkk.....kpPPssPPPPkk.....a.........',
  '.....kbbbbbBBBBkkk.kppPsssspPPpk....a..........',
  '......kybbbbbbbBBBkkppsssspppppk...a...........',
  '.......kyyybbbbbbbbkpppssppppppka..............',
  '........kkkyyyyyyyykyppppppppppyk..............',
  '..kkkkkkkkkkkkkkkkkkyyyyyyyyyyyykbbk...........',
  '..kLlLLlLLlLkbbkbbbkbbbkbbbkkkkkbbehbk.........',
  '..kLlLLlLLlLkbbkbbbkbbbbkbbbkk.kkbbbk..........',
  '...kLLLLLLLkkkkkkkkkkkkkkkkkg....kkk...........',
  '....kkkkkkk.....g....g.....g...................',
  '................g....g.....g...................',
];
const MAT = {
  k: ['BODY', 0.0, 0.35], b: ['BODY', 0.2, 1], B: ['BODY', 0.45, 1], y: ['AMBER', 0.6, 0.8],
  p: ['PINK', 0.5, 0.9], P: ['PINK', 0.72, 0.9], s: ['BODY', 0.05, 0.4], a: ['BODY', 0.42, 1], g: ['BODY', 0.36, 1],
};
// Ampliação 1,5x sem misturar tamanho de pixel: Scale3x (EPX 3x, regra clássica de pixel art) no mapa de
// materiais e depois amostragem a cada 2 pixels. Bordas diagonais ficam suaves; o pixel continua 1:1 na grade.
function scale3x(src) {
  const h = src.length, w = src[0].length, at = (x, y) => src[Math.max(0, Math.min(h - 1, y))][Math.max(0, Math.min(w - 1, x))];
  const out = Array.from({ length: h * 3 }, () => new Array(w * 3));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), H = at(x, y + 1), I = at(x + 1, y + 1);
    let e = [E, E, E, E, E, E, E, E, E];
    if (B !== H && D !== F) {
      e = [D === B ? D : E, (D === B && E !== C) || (B === F && E !== A) ? B : E, B === F ? F : E,
        (D === B && E !== G) || (D === H && E !== A) ? D : E, E, (B === F && E !== I) || (H === F && E !== C) ? F : E,
        D === H ? D : E, (D === H && E !== I) || (H === F && E !== G) ? H : E, H === F ? F : E];
    }
    for (let k = 0; k < 9; k++) out[y * 3 + (k / 3 | 0)][x * 3 + (k % 3)] = e[k];
  }
  return out;
}
const x15 = src => { const b = scale3x(src); const o = []; for (let y = 0; y < b.length; y += 2) { let r = ''; for (let x = 0; x < b[0].length; x += 2) r += b[y][x]; o.push(r); } return o; };
const SPR = { perch: x15(PERCH), fly: x15(FLY) };
const lantern = s => { const pts = []; s.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'L' || c === 'l') pts.push([x, y]); })); return pts; };
const cen = s => { const pts = lantern(s); return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]; };
const CPERCH = cen(SPR.perch), CFLY = cen(SPR.fly);

// (x,y) = centro do corpo na tela; dir 1 = olha pra direita; on 0..1 = lanterna (sempre em rampa suave)
function drawFirefly(f, x, y, { dir = 1, on = 0, fly = false, t = 0, lightR = 90 } = {}) {
  const S = fly ? SPR.fly : SPR.perch, h = S.length, w = S[0].length, x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
  const X = cx => dir > 0 ? x0 + cx : x0 + (w - 1 - cx);
  f.anchor(-x0, -y0);                       // pontilhado preso no bicho
  if (fly) {
    // asas: leque fixo de 3 posições em xadrez escuro (o "borrão" da batida) + a posição atual um tico mais clara.
    // Pouco contraste entre quadros: nada de estrobo.
    const bx = 27, by = 9, len = 38, wid = 8, cur = Math.floor(t * 24) % 3;
    [-0.95, -0.6, -0.25].forEach((ang, a) => {
      const ca = Math.cos(Math.PI + ang), sa = Math.sin(Math.PI + ang);
      for (let j = -wid; j <= wid; j++) for (let i = 0; i <= len; i++) {
        const u = i / len, half = wid * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.3 * u);
        if (Math.abs(j) > half) continue;
        const px = X(Math.round(bx + i * ca - j * sa)), py = y0 + Math.round(by + i * sa + j * ca);
        if ((px - x0 + py - y0) % 2 === 0) f.px(px, py, 'WING', a === cur ? 0.5 : 0.4, 0.5);
      }
    });
  }
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const ch = S[r][c]; if (ch === '.') continue;
    const px = X(c), py = y0 + r;
    if (ch === 'L' || ch === 'l') f.px(px, py, 'GLOW', (ch === 'L' ? 0.42 : 0.32) + 0.66 * on, 0.25);
    else if (ch === 'e') f.fx(px, py, 0);
    else if (ch === 'h') f.fx(px, py, 6);
    else { const m = MAT[ch]; f.px(px, py, m[0], m[1], m[2]); }
  }
  f.anchor(0, 0);
  const C = fly ? CFLY : CPERCH, lx = X(Math.round(C[0])), ly = y0 + C[1];
  f.addLight(lx, ly + 1, lightR * (0.3 + 0.7 * on), 0.05 + 0.95 * on, 8 + 18 * on, 0.15 + 1.3 * on);
  return { lx, ly };
}
const LOFF = [CFLY[0] - SPR.fly[0].length / 2, CFLY[1] - SPR.fly.length / 2];
module.exports = { drawFirefly, SPR, LOFF };
