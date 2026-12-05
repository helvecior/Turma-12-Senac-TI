#!/usr/bin/env node
/*
 * Gera as folhas A4 em SVG pela linha de comando, com a mesma configuração da página.
 * Uso: node scripts/gerar-svg.js [config.json] [pasta-de-saida]
 * Sem config.json, usa os valores originais. Grava folha-1.svg, folha-2.svg...
 * Para PDF: rsvg-convert -f pdf -o moldes.pdf folha-*.svg
 */
const fs = require('fs');
const path = require('path');
const M = require('../js/layout.js');
const G = require('../dados/glifos.js');

const cfg = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : M.ORIGINAIS;
const pasta = process.argv[3] || '.';
fs.mkdirSync(pasta, { recursive: true });
const res = M.montarTudo(cfg, G);
res.paginas.forEach((_, i) => fs.writeFileSync(path.join(pasta, 'folha-' + (i + 1) + '.svg'), M.folhaSvg(res, i)));
res.avisos.forEach((a) => console.error('AVISO: ' + a));
res.moldes.forEach((mo, i) => {
  const m = res.cfg.modelos[i];
  console.log(JSON.stringify({ modelo: i + 1, texto: m.texto, letra_mm: +mo.letra.toFixed(1), avisos: mo.avisos }));
});
console.log(res.paginas.length + ' folha(s) gravada(s) em ' + path.resolve(pasta));
