// Caminho das fontes tipográficas usadas pelos reels.
// Nenhuma fonte é distribuída neste repositório: os padrões apontam para as fontes que vêm com o macOS.
// Em outro sistema (ou para trocar o visual), defina a variável de ambiente correspondente com o caminho de um .ttf/.otf:
//
//   REELS_FONTE_CAP             legenda, selos e títulos        (padrão: Arial Rounded MT Bold)
//   REELS_FONTE_JORNAL          manchetes recriadas              (padrão: Times New Roman Bold)
//   REELS_FONTE_JORNAL_ITALICO  subtítulos de jornal             (padrão: Georgia Italic)
//   REELS_FONTE_MARKER          letra de mão (labs papel e 3D)   (padrão: Marker Felt)
//
// Se o arquivo não existir, o @napi-rs/canvas cai na fonte padrão do sistema e o render continua (com outro visual).
const fs = require('fs');

const PADRAO = {
  cap: '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf',
  jornal: '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf',
  'jornal-italico': '/System/Library/Fonts/Supplemental/Georgia Italic.ttf',
  marker: '/System/Library/Fonts/MarkerFelt.ttc',
};

const avisadas = new Set();

function fonte(nome) {
  const env = process.env['REELS_FONTE_' + nome.toUpperCase().replace(/-/g, '_')];
  const p = env || PADRAO[nome];
  if (!p || !fs.existsSync(p)) {
    if (!avisadas.has(nome)) {
      avisadas.add(nome);
      console.warn(`[fontes] '${nome}' não encontrada (${p || 'sem caminho'}); usando a fonte padrão. Veja engine/fontes.js.`);
    }
    return p || '';
  }
  return p;
}

module.exports = { fonte, PADRAO };
