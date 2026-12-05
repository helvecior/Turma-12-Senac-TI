/* Testes do desenho dos moldes. Rode com: node --test testes/*.test.js  (ou npm test) */
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/layout.js');
const G = require('../dados/glifos.js');

const EPS = 0.01;
const DIRS = ['cima', 'baixo', 'esquerda', 'direita'];
const POS = ['ambos', 'esquerda', 'direita', 'acima', 'abaixo', 'centro'];
const SIMB = M.SIMBOLOS.map((s) => s[0]);
const PRESETS = M.PREDEFINICOES.map((p) => p.cfg);

function cfgCom(base, modelos, extraGlobal) {
  return { unidade: 'mm', global: Object.assign({}, base.global, extraGlobal || {}), modelos };
}
function pontos(mo) { return mo.simbolos.flat(2); }
function sobrepoe(a, b) { return a[0] < b[2] - EPS && b[0] < a[2] - EPS && a[1] < b[3] - EPS && b[1] < a[3] - EPS; }

test('dimensões do molde: a linha de corte tem a largura e a altura pedidas', () => {
  for (const base of PRESETS) {
    const res = M.montarTudo(base, G);
    const g = res.cfg.global;
    const svg = M.moldeSvg(res.moldes[0], g, G);
    assert.match(svg, new RegExp('<rect x="0" y="0" width="' + g.w + '" height="' + g.h + '"'));
  }
  const r7 = M.montarTudo(PRESETS[1], G);
  assert.equal(r7.cfg.global.w, 70);
  assert.equal(r7.cfg.global.h, 70);
});

test('configuração do professor (9 × 7,1 cm) mantém a letra de 11,6 mm do protótipo', () => {
  const res = M.montarTudo(M.ORIGINAIS, G);
  assert.equal(res.moldes.length, 2);
  for (const mo of res.moldes) assert.ok(Math.abs(mo.letra - 11.6) < 0.05, 'letra ' + mo.letra);
});

test('mesmo tamanho: SAÍDA e ENTRADA têm a mesma letra e setas idênticas', () => {
  const res = M.montarTudo(M.ORIGINAIS, G);
  const [a, b] = res.moldes;
  assert.equal(a.letra, b.letra);
  const ca = M.caixa(a.simbolos[0]), cb = M.caixa(b.simbolos[0]);
  assert.ok(Math.abs((ca[2] - ca[0]) - (cb[2] - cb[0])) < 1e-9);
  assert.ok(Math.abs((ca[3] - ca[1]) - (cb[3] - cb[1])) < 1e-9);
  /* desligado, cada palavra ocupa o máximo que cabe */
  const solto = M.montarTudo(cfgCom(M.ORIGINAIS, M.ORIGINAIS.modelos, { mesmoTamanho: false }), G);
  assert.ok(solto.moldes[0].letra >= solto.moldes[1].letra);
});

test('nenhuma forma ultrapassa as margens (todos os símbolos, posições, direções e fontes)', () => {
  const fontes = Object.keys(G);
  let casos = 0;
  for (const base of PRESETS) {
    for (const simbolo of SIMB) for (const posicao of POS) for (const direcao of DIRS) {
      for (const espelhar of ['nao', 'lados']) {
        const fonte = fontes[casos % fontes.length];
        const res = M.montarTudo(cfgCom(base, [{ texto: 'SAÍDA', simbolo, posicao, direcao, espelhar, fonte }]), G);
        const g = res.cfg.global, mo = res.moldes[0];
        for (const [x, y] of pontos(mo)) {
          assert.ok(x >= g.side - EPS && x <= g.w - g.side + EPS, `x ${x} fora (${simbolo}/${posicao}/${direcao})`);
          assert.ok(y >= g.mt - EPS && y <= g.h - g.mt + EPS, `y ${y} fora (${simbolo}/${posicao}/${direcao})`);
        }
        if (mo.texto) {
          const c = mo.texto.caixa;
          assert.ok(c[0] >= g.side - EPS && c[2] <= g.w - g.side + EPS, `texto fora na horizontal (${simbolo}/${posicao}/${direcao})`);
          assert.ok(c[1] >= g.mt - EPS && c[3] <= g.h - g.mt + EPS, `texto fora na vertical (${simbolo}/${posicao}/${direcao})`);
        }
        casos++;
      }
    }
  }
  assert.ok(casos > 400);
});

test('o acento não passa da margem de topo', () => {
  for (const base of PRESETS) for (const fonte of Object.keys(G)) {
    const res = M.montarTudo(cfgCom(base, [{ texto: 'ÍÉÁÓÚ', simbolo: 'nenhum', fonte }]), G);
    const g = res.cfg.global, mo = res.moldes[0];
    assert.ok(mo.texto.caixa[1] >= g.mt - EPS, fonte);
    assert.ok(mo.texto.caixa[3] <= g.h - g.mt + EPS, fonte);
  }
});

test('palavras de largura máxima não invadem os símbolos', () => {
  const textos = ['ENTRADA', 'SAÍDA DE EMERGÊNCIA', 'WWWWWWWWWWWW', 'ENTRADA PRINCIPAL DO PRÉDIO', 'Área restrita: 2º andar'];
  for (const base of PRESETS) for (const fonte of Object.keys(G)) for (const texto of textos) {
    for (const posicao of ['ambos', 'esquerda', 'direita', 'acima', 'abaixo']) for (const simbolo of ['seta', 'x', 'estrela', 'chevron']) {
      const res = M.montarTudo(cfgCom(base, [{ texto, simbolo, posicao, fonte }], { maiusculas: false }), G);
      const g = res.cfg.global, mo = res.moldes[0];
      assert.ok(mo.texto, `sem texto: ${texto}`);
      const t = mo.texto.caixa;
      for (const polys of mo.simbolos) {
        const s = M.caixa(polys);
        const comFolga = [s[0] - g.gap, s[1] - g.gap, s[2] + g.gap, s[3] + g.gap];
        assert.ok(!sobrepoe(t, comFolga), `“${texto}” invade o símbolo (${fonte}/${posicao}/${simbolo})`);
      }
      const r = mo.regiao;
      assert.ok(t[0] >= r.x0 - EPS && t[2] <= r.x1 + EPS && t[1] >= r.y0 - EPS && t[3] <= r.y1 + EPS);
      assert.equal(mo.avisos.filter((a) => /passa/.test(a)).length, 0);
    }
  }
});

test('palavras longas encolhem a letra e geram o aviso de leitura', () => {
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, [{ texto: 'ENTRADA PRINCIPAL DO PRÉDIO', simbolo: 'seta' }]), G);
  const mo = res.moldes[0];
  assert.ok(mo.letra < 7.5);
  assert.ok(mo.avisos.some((a) => /para ler a 75 cm/.test(a)));
  const ok = M.montarTudo(M.ORIGINAIS, G);
  assert.equal(ok.moldes[0].avisos.length, 0);
});

test('o SVG da folha cabe em A4 e os moldes ficam dentro da área útil', () => {
  for (const base of PRESETS) for (const n of [1, 2, 3, 7, 13]) {
    const modelos = Array.from({ length: n }, (_, i) => ({ texto: 'M' + i, simbolo: SIMB[i % SIMB.length] }));
    const res = M.montarTudo(cfgCom(base, modelos), G);
    const g = res.cfg.global;
    assert.ok(M.cabeNaFolha(res.cfg));
    assert.equal(res.paginas.flat().length, n);
    assert.equal(res.paginas.length, Math.ceil(n / res.grade.porFolha));
    res.paginas.forEach((pg, i) => {
      const svg = M.folhaSvg(res, i);
      assert.match(svg, /^<svg[^>]* width="210mm" height="297mm" viewBox="0 0 210 297"/);
      for (const m of svg.matchAll(/<g transform="translate\(([\d.]+) ([\d.]+)\)">/g)) {
        const x = +m[1], y = +m[2];
        assert.ok(x >= 5 && x + g.w <= 205 && y >= 5 && y + g.h <= 262, `molde fora da folha em ${x},${y}`);
      }
    });
  }
});

test('folha: dois moldes lado a lado só se 2w + 20 mm couber em 180 mm', () => {
  const lado = M.paginar(M.normalizar(cfgCom(PRESETS[1], M.ORIGINAIS.modelos), G)).paginas[0];
  assert.equal(lado[0].y, lado[1].y);
  assert.ok(lado[1].x > lado[0].x);
  const pilha = M.paginar(M.normalizar(M.ORIGINAIS, G)).paginas[0];
  assert.equal(pilha[0].x, pilha[1].x);
  assert.ok(pilha[1].y > pilha[0].y);
});

test('molde grande demais é avisado', () => {
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, M.ORIGINAIS.modelos, { w: 200, h: 250 }), G);
  assert.ok(res.avisos.some((a) => /não cabe/.test(a)));
});

test('cópias repetem o molde e paginam em várias folhas', () => {
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, [{ texto: 'SAÍDA', copias: 5 }]), G);
  assert.equal(res.paginas.flat().length, 5);
  assert.equal(res.paginas.length, 3);
});

test('direção, giro e espelhamento mudam a orientação da seta', () => {
  const ponta = (direcao, giro, espelhar) => {
    const p = M.transformar(M.formaBase('seta', 10, 40, 8, 3), ({ cima: 0, direita: 90, baixo: 180, esquerda: 270 })[direcao] + (giro || 0),
      espelhar === 'h', espelhar === 'v')[0][0];
    return p.map((v) => Math.round(v * 1000) / 1000 + 0);
  };
  assert.deepEqual(ponta('cima'), [0, -20]);
  assert.deepEqual(ponta('baixo'), [0, 20]);
  assert.deepEqual(ponta('direita'), [20, 0]);
  assert.deepEqual(ponta('esquerda'), [-20, 0]);
  assert.deepEqual(ponta('cima', 90), [20, 0]);
  assert.deepEqual(ponta('direita', 0, 'h'), [-20, 0]);
  /* lados opostos: o símbolo da direita é o espelho do da esquerda */
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, [{ texto: 'SAÍDA', direcao: 'esquerda', espelhar: 'lados', simPct: 30 }]), G);
  const [esq, dir] = res.moldes[0].simbolos.map((p) => p[0][0][0]);
  const [ce, cd] = res.moldes[0].simbolos.map((p) => M.caixa(p));
  assert.ok(Math.abs(esq - ce[0]) < 1e-6, 'a seta da esquerda aponta para a esquerda');
  assert.ok(Math.abs(dir - cd[2]) < 1e-6, 'a seta da direita aponta para a direita');
});

test('símbolos com espessura grande viram forma cheia, sem miolo invertido', () => {
  for (const s of ['circulo', 'quadrado', 'triangulo']) {
    assert.equal(M.formaBase(s, 20, 20, 0, 3).length, 2, s + ' fino tem miolo');
    assert.equal(M.formaBase(s, 20, 20, 0, 15).length, 1, s + ' grosso é cheio');
  }
});

test('todas as fontes têm A–Z, 0–9 e os acentos do português', () => {
  const obrigatorios = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÀÂÃÇÉÊÍÓÔÕÚ .,!?-';
  for (const [k, F] of Object.entries(G)) {
    for (const ch of obrigatorios) assert.ok(F.glyphs[ch], `${k} sem “${ch}”`);
    assert.ok(F.capH > 0);
    assert.ok(['inteira', 'estencil'].includes(F.tipo));
  }
});

test('caractere que a fonte não tem é ignorado com aviso', () => {
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, [{ texto: 'SAÍDA ☺', fonte: 'bigsolid' }]), G);
  assert.ok(res.moldes[0].avisos.some((a) => a.includes('☺')));
  assert.equal(res.moldes[0].chars.join(''), 'SAÍDA');
});

test('normalizar: limites, valores inválidos, nomes antigos e centímetros', () => {
  const n = M.normalizar({ global: { w: 99999, h: 'abc', style: 'neon', font: 'nao-existe' }, modelos: [{ simbolo: 'foguete', copias: 0 }] }, G);
  assert.equal(n.global.w, 200);
  assert.equal(n.global.h, M.ORIGINAIS.global.h);
  assert.equal(n.global.style, 'gray');
  assert.equal(n.global.font, 'bigsolid');
  assert.equal(n.modelos[0].simbolo, 'seta');
  assert.equal(n.modelos[0].copias, 1);
  const antigo = M.normalizar({ unidade: 'cm', global: { w: 9, h: 7.1, headW: 1.3, shaftW: 0.3, arrowPct: 80 } }, G);
  assert.equal(antigo.global.w, 90);
  assert.equal(antigo.global.symW, 13);
  assert.equal(antigo.global.symThick, 3);
  assert.equal(antigo.global.symPct, 80);
  /* exportar e importar devolve a mesma configuração */
  const ida = M.normalizar(M.ORIGINAIS, G);
  assert.deepEqual(M.normalizar(JSON.parse(JSON.stringify(ida)), G), ida);
});

test('texto com caracteres especiais não quebra o SVG', () => {
  const res = M.montarTudo(cfgCom(M.ORIGINAIS, [{ texto: '<b>&"\'' }]), G);
  const svg = M.folhaSvg(res, 0) + M.moldeAvulsoSvg(res, 0);
  assert.ok(!svg.includes('<b>'));
});
