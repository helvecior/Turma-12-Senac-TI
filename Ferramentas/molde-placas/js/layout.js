/*
 * Gerador de moldes de placas: funções puras de desenho (todas as medidas em mm).
 * Funciona no navegador (variável global MOLDE) e no Node (module.exports).
 *
 * Fluxo: normalizar(cfg) -> montarTudo(cfg, GLIFOS) -> folhaSvg(resultado, i)
 * Os contornos das letras vêm de dados/glifos.js (1000 unidades por em, y para cima).
 */
(function (raiz) {
  'use strict';

  /* ---------- Constantes ---------- */

  var FOLHA = { w: 210, h: 297, x0: 15, x1: 195, y0: 20, y1: 262, limite: 5, reguaY: 276 };

  var SIMBOLOS = [
    ['seta', 'Seta'], ['chevron', 'Chevron (setas em V)'], ['x', 'X'], ['check', 'Check (✓)'],
    ['circulo', 'Círculo'], ['quadrado', 'Quadrado'], ['triangulo', 'Triângulo'], ['estrela', 'Estrela'],
    ['exclamacao', 'Ponto de exclamação'], ['nenhum', 'Nenhum']
  ];
  var POSICOES = [
    ['ambos', 'Ambos os lados'], ['esquerda', 'Esquerda'], ['direita', 'Direita'],
    ['acima', 'Acima do texto'], ['abaixo', 'Abaixo do texto'], ['centro', 'Centro (sem texto)']
  ];
  var DIRECOES = [['cima', 'Cima', 0], ['baixo', 'Baixo', 180], ['esquerda', 'Esquerda', 270], ['direita', 'Direita', 90]];
  var ESPELHOS = [
    ['nao', 'Não'], ['h', 'Horizontal'], ['v', 'Vertical'], ['lados', 'Lados opostos']
  ];
  var ESTILOS = [['gray', 'Cinza com contorno'], ['outline', 'Só contorno'], ['solid', 'Preenchimento preto']];
  var CORTES = [['full', 'Contorno completo'], ['corners', 'Só os cantos'], ['none', 'Sem linha de corte']];

  /* Símbolos que deixam um miolo solto quando recortados. */
  var SIMBOLOS_COM_MIOLO = { circulo: 1, quadrado: 1, triangulo: 1 };
  /* Letras com miolo fechado (o recorte do contorno deixa a parte de dentro solta). */
  var LETRAS_COM_MIOLO = 'ABDOPQRabdegopq04689@&%ÁÀÂÃÄÓÒÔÕÖÉÈÊËÑáàâãäóòôõöéèêëº°ª#';

  var GLOBAL_ORIGINAL = {
    w: 90, h: 71, mt: 7, side: 4, gap: 1,
    font: 'bigsolid', textPct: 100, tracking: 80, mesmoTamanho: true, maiusculas: true, distancia: 75,
    symW: 13, symHead: 10, symThick: 3, symPct: 80,
    dots: true, cut: 'full', style: 'gray', scale: true, folhaGap: 20, numerar: true
  };
  var MODELO_PADRAO = {
    texto: 'TEXTO', simbolo: 'seta', posicao: 'ambos', direcao: 'cima', giro: 0, espelhar: 'nao',
    dx: 0, dy: 0, simPct: 100, fonte: '', copias: 1
  };
  /* Última configuração usada pelo professor (molde de 9 × 7,1 cm). */
  var ORIGINAIS = {
    versao: 1, unidade: 'mm',
    global: GLOBAL_ORIGINAL,
    modelos: [
      ext(MODELO_PADRAO, { texto: 'SAÍDA', direcao: 'baixo' }),
      ext(MODELO_PADRAO, { texto: 'ENTRADA', direcao: 'cima' })
    ]
  };
  var PREDEFINICOES = [
    { id: 'professor', nome: 'Placa 9 × 7,1 cm (última configuração do professor)', cfg: ORIGINAIS },
    { id: '7x7', nome: 'Molde 7 × 7 cm (pedido inicial: margem de 1 cm, setas grossas)', cfg: {
      versao: 1, unidade: 'mm',
      global: ext(GLOBAL_ORIGINAL, { w: 70, h: 70, mt: 10, side: 3, gap: 2.5, tracking: 60,
        symW: 12, symHead: 10, symThick: 6.5, symPct: 100 }),
      modelos: ORIGINAIS.modelos
    } }
  ];

  /* Limites dos campos numéricos (mm, %, graus). */
  var LIMITES = {
    w: [20, 200], h: [20, 250], mt: [0, 50], side: [0, 50], gap: [0, 50],
    textPct: [50, 200], tracking: [-200, 500], distancia: [10, 2000],
    symW: [1, 200], symHead: [0, 200], symThick: [0.5, 100], symPct: [5, 100], folhaGap: [0, 60]
  };
  var LIMITES_MODELO = { giro: [-360, 360], dx: [-200, 200], dy: [-200, 200], simPct: [10, 300], copias: [1, 50] };
  var MAX_MODELOS = 100;

  /* ---------- Utilidades ---------- */

  function ext(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function n2(v) { return String(Math.round(v * 100) / 100); }
  function ids(lista) { return lista.map(function (x) { return x[0]; }); }
  function num(v, lim, padrao) {
    var x = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v);
    if (!isFinite(x)) return padrao;
    return Math.min(lim[1], Math.max(lim[0], x));
  }
  function escolha(v, lista, padrao) { return ids(lista).indexOf(v) >= 0 ? v : padrao; }
  function escXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- Normalização da configuração (valores importados ou digitados) ---------- */

  /* Aceita os nomes antigos do protótipo (headW, headH, shaftW, arrowPct). */
  var NOMES_ANTIGOS = { headW: 'symW', headH: 'symHead', shaftW: 'symThick', arrowPct: 'symPct' };

  function normalizar(cfg, G) {
    cfg = cfg && typeof cfg === 'object' ? cfg : {};
    var gIn = cfg.global && typeof cfg.global === 'object' ? ext({}, cfg.global) : {};
    var k;
    for (k in NOMES_ANTIGOS) if (gIn[k] !== undefined && gIn[NOMES_ANTIGOS[k]] === undefined) gIn[NOMES_ANTIGOS[k]] = gIn[k];
    if (cfg.unidade === 'cm') {
      ['w', 'h', 'mt', 'side', 'gap', 'symW', 'symHead', 'symThick', 'folhaGap'].forEach(function (c) {
        if (gIn[c] !== undefined) gIn[c] = Number(gIn[c]) * 10;
      });
    }
    var D = GLOBAL_ORIGINAL, g = {};
    for (k in LIMITES) g[k] = num(gIn[k], LIMITES[k], D[k]);
    ['mesmoTamanho', 'maiusculas', 'dots', 'scale', 'numerar'].forEach(function (c) {
      g[c] = typeof gIn[c] === 'boolean' ? gIn[c] : D[c];
    });
    g.style = escolha(gIn.style, ESTILOS, D.style);
    g.cut = escolha(gIn.cut, CORTES, D.cut);
    g.font = G && G[gIn.font] ? gIn.font : (G ? (G[D.font] ? D.font : Object.keys(G)[0]) : (gIn.font || D.font));

    var lista = Array.isArray(cfg.modelos) ? cfg.modelos.slice(0, MAX_MODELOS) : ORIGINAIS.modelos;
    if (!lista.length) lista = [MODELO_PADRAO];
    var modelos = lista.map(function (mIn) {
      mIn = mIn && typeof mIn === 'object' ? mIn : {};
      var m = {}, c;
      m.texto = typeof mIn.texto === 'string' ? mIn.texto.replace(/[\r\n\t]+/g, ' ').slice(0, 60) : MODELO_PADRAO.texto;
      m.simbolo = escolha(mIn.simbolo, SIMBOLOS, MODELO_PADRAO.simbolo);
      m.posicao = escolha(mIn.posicao, POSICOES, MODELO_PADRAO.posicao);
      m.direcao = escolha(mIn.direcao, DIRECOES, MODELO_PADRAO.direcao);
      m.espelhar = escolha(mIn.espelhar, ESPELHOS, MODELO_PADRAO.espelhar);
      for (c in LIMITES_MODELO) m[c] = num(mIn[c], LIMITES_MODELO[c], MODELO_PADRAO[c]);
      m.copias = Math.round(m.copias);
      m.fonte = typeof mIn.fonte === 'string' && (!G || G[mIn.fonte]) ? mIn.fonte : '';
      return m;
    });
    return { versao: 1, unidade: 'mm', global: g, modelos: modelos };
  }

  /* ---------- Geometria dos símbolos (polígonos em mm, centrados em 0,0, y para baixo) ---------- */

  function caixa(polys) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    polys.forEach(function (p) {
      p.forEach(function (q) {
        if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1];
        if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1];
      });
    });
    return b;
  }
  function mapear(polys, f) { return polys.map(function (p) { return p.map(f); }); }
  function ajustar(polys, bw, bh) {
    var b = caixa(polys), w = b[2] - b[0], h = b[3] - b[1];
    var s = Math.min(bw / w, bh / h), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    return mapear(polys, function (q) { return [(q[0] - cx) * s, (q[1] - cy) * s]; });
  }
  function area(p) {
    var a = 0, i, j;
    for (i = 0; i < p.length; i++) { j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; }
    return a / 2;
  }
  function cruzar(p, d, q, e) {
    var den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-9) return null;
    var s = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
    return [p[0] + d[0] * s, p[1] + d[1] * s];
  }
  /* Polígono de uma linha grossa (espessura t) que passa pelos pontos, com cantos em quina. */
  function linhaGrossa(pts, t) {
    var h = t / 2, segs = [], i, E = [], D = [];
    for (i = 0; i < pts.length - 1; i++) {
      var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy);
      segs.push({ d: [dx / l, dy / l], n: [-dy / l, dx / l] });
    }
    [h, -h].forEach(function (o, lado) {
      var out = lado ? D : E;
      for (i = 0; i < pts.length; i++) {
        var a = segs[Math.max(0, i - 1)], b = segs[Math.min(segs.length - 1, i)], p = pts[i], r = null;
        if (i > 0 && i < pts.length - 1) {
          r = cruzar([p[0] + a.n[0] * o, p[1] + a.n[1] * o], a.d, [p[0] + b.n[0] * o, p[1] + b.n[1] * o], b.d);
        }
        out.push(r || [p[0] + b.n[0] * o, p[1] + b.n[1] * o]);
      }
    });
    return E.concat(D.reverse());
  }
  /* Recuo de um polígono convexo para dentro (espessura t). Devolve null se não sobrar miolo. */
  function recuar(p, t) {
    var c = [0, 0], i, linhas = [], out = [];
    p.forEach(function (q) { c[0] += q[0] / p.length; c[1] += q[1] / p.length; });
    for (i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      var n = [-dy / l, dx / l];
      if ((c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
      linhas.push({ p: [a[0] + n[0] * t, a[1] + n[1] * t], d: [dx / l, dy / l], n: n });
    }
    for (i = 0; i < linhas.length; i++) {
      var A = linhas[(i + linhas.length - 1) % linhas.length], B = linhas[i];
      var r = cruzar(A.p, A.d, B.p, B.d);
      if (!r) return null;
      out.push(r);
    }
    var a0 = area(p), a1 = area(out);
    if (a0 * a1 <= 0 || Math.abs(a1) < Math.abs(a0) * 0.01) return null;
    /* confere se o miolo ficou dentro do contorno */
    for (i = 0; i < out.length; i++) {
      var q = out[i], dentro = true, j;
      for (j = 0; j < linhas.length; j++) {
        var L = linhas[j];
        if ((q[0] - L.p[0]) * L.n[0] + (q[1] - L.p[1]) * L.n[1] < -1e-6) dentro = false;
      }
      if (!dentro) return null;
    }
    return out.reverse();
  }
  function anel(ext0, t) { var int0 = recuar(ext0, t); return int0 ? [ext0, int0] : [ext0]; }
  function regular(n, r, rot) {
    var p = [], i;
    for (i = 0; i < n; i++) { var a = rot + i * 2 * Math.PI / n; p.push([r * Math.sin(a), -r * Math.cos(a)]); }
    return p;
  }

  /* Forma "apontando para cima", em uma caixa de largura W e comprimento L. */
  function formaBase(tipo, W, L, ponta, t) {
    var S = Math.min(W, L), h2 = L / 2, polys, i;
    t = Math.max(0.1, t);
    switch (tipo) {
      case 'seta': {
        var sw = Math.min(t, W), hh = Math.min(ponta, L * 0.8), y1 = -h2 + hh;
        polys = [[[0, -h2], [W / 2, y1], [sw / 2, y1], [sw / 2, h2], [-sw / 2, h2], [-sw / 2, y1], [-W / 2, y1]]];
        break;
      }
      case 'chevron': {
        var tv = Math.min(t * Math.SQRT2, W), ch = W / 2 + tv, n = Math.max(1, Math.floor((L + t) / (ch + t)));
        var total = n * ch + (n - 1) * t, y0 = -total / 2;
        polys = [];
        for (i = 0; i < n; i++) {
          var y = y0 + i * (ch + t);
          polys.push([[0, y], [W / 2, y + W / 2], [W / 2, y + W / 2 + tv], [0, y + tv], [-W / 2, y + W / 2 + tv], [-W / 2, y + W / 2]]);
        }
        break;
      }
      case 'x': {
        var a = Math.min(t / 2, S * 0.2), Lq = Math.hypot(S, S), u = Math.min(a * Lq / S, S * 0.45), m = S / 2;
        polys = [[[0, -u], [m - u, -m], [m, -m], [m, -m + u], [u, 0], [m, m - u], [m, m], [m - u, m],
          [0, u], [-m + u, m], [-m, m], [-m, m - u], [-u, 0], [-m, -m + u], [-m, -m], [-m + u, -m]]];
        break;
      }
      case 'check': {
        var c = linhaGrossa([[-0.5, 0.02], [-0.16, 0.36], [0.5, -0.36]].map(function (q) { return [q[0] * S, q[1] * S]; }), Math.min(t, S * 0.35));
        polys = ajustar([c], S, S);
        break;
      }
      case 'circulo': polys = anel(regular(96, S / 2, 0), t); break;
      case 'quadrado': polys = anel([[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2]], t); break;
      case 'triangulo': {
        var ht = Math.min(S, W * Math.sqrt(3) / 2), bt = ht * 2 / Math.sqrt(3);
        polys = anel([[0, -ht / 2], [bt / 2, ht / 2], [-bt / 2, ht / 2]], t);
        break;
      }
      case 'estrela': {
        var est = [];
        for (i = 0; i < 10; i++) {
          var r = i % 2 ? 0.5 : 1, ang = i * Math.PI / 5;
          est.push([r * Math.sin(ang), -r * Math.cos(ang)]);
        }
        polys = ajustar([est], S, S);
        break;
      }
      case 'exclamacao': {
        var bw = Math.min(t, W), dot = Math.min(W, t * 1.15), gp = t * 0.7, barH = Math.max(L - dot - gp, L * 0.3);
        var top = -h2, ponto = regular(48, dot / 2, 0).map(function (q) { return [q[0], q[1] + h2 - dot / 2]; });
        polys = [[[-bw / 2, top], [bw / 2, top], [bw / 2, top + barH], [-bw / 2, top + barH]], ponto];
        break;
      }
      default: polys = [];
    }
    return polys;
  }

  /* Gira (graus, sentido horário na folha) e espelha. */
  function transformar(polys, graus, espH, espV) {
    var a = graus * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return mapear(polys, function (q) {
      var x = q[0] * c - q[1] * s, y = q[0] * s + q[1] * c;
      return [espH ? -x : x, espV ? -y : y];
    });
  }
  function angulo(direcao) {
    for (var i = 0; i < DIRECOES.length; i++) if (DIRECOES[i][0] === direcao) return DIRECOES[i][2];
    return 0;
  }

  /* ---------- Texto ---------- */

  function prepararTexto(texto, F, maiusculas) {
    var t = maiusculas ? texto.toLocaleUpperCase('pt-BR') : texto, chars = [], faltando = [];
    Array.from(t).forEach(function (ch) {
      if (F.glyphs[ch]) chars.push(ch);
      else if (faltando.indexOf(ch) < 0) faltando.push(ch);
    });
    /* remove espaços nas pontas, que não têm tinta */
    while (chars.length && chars[0] === ' ') chars.shift();
    while (chars.length && chars[chars.length - 1] === ' ') chars.pop();
    return { chars: chars, faltando: faltando };
  }
  function medirTexto(chars, F, tracking) {
    var x = 0, pos = [], esq = Infinity, dir = -Infinity, yMax = -Infinity, yMin = Infinity;
    chars.forEach(function (ch, i) {
      var g = F.glyphs[ch];
      pos.push(x);
      if (g.b) {
        esq = Math.min(esq, x + g.b[0]); dir = Math.max(dir, x + g.b[2]);
        yMin = Math.min(yMin, g.b[1]); yMax = Math.max(yMax, g.b[3]);
      }
      x += g.adv + (i < chars.length - 1 ? tracking : 0);
    });
    if (!isFinite(esq)) return null;
    return { pos: pos, left: esq, inkW: dir - esq, yMax: yMax, yMin: yMin };
  }

  /* ---------- Montagem de um molde ---------- */

  function fonteDe(m, g, G) { return m.fonte && G[m.fonte] ? m.fonte : g.font; }

  /* Calcula símbolos, região do texto e tamanho máximo de letra de um modelo. */
  function medirModelo(m, g, G) {
    var fk = fonteDe(m, g, G), F = G[fk], avisos = [];
    var uH = g.h - 2 * g.mt, k = m.simPct / 100, temSimbolo = m.simbolo !== 'nenhum';
    var vertical = m.posicao === 'acima' || m.posicao === 'abaixo';
    var L = (vertical ? uH / 2 : uH) * g.symPct / 100 * k;
    var base = temSimbolo ? formaBase(m.simbolo, g.symW * k, L, g.symHead * k, g.symThick * k) : [];
    var esp = m.espelhar;
    var forma = transformar(base, angulo(m.direcao) + m.giro, esp === 'h', esp === 'v');
    var bb = forma.length ? caixa(forma) : [0, 0, 0, 0], bw = bb[2] - bb[0], bh = bb[3] - bb[1];
    function colocar(polys, cx, cy) {
      var ox = cx - (bb[0] + bb[2]) / 2, oy = cy - (bb[1] + bb[3]) / 2;
      return mapear(polys, function (q) { return [q[0] + ox, q[1] + oy]; });
    }
    var espelhado = esp === 'lados' ? transformar(forma, 0, true, false) : forma;
    var simbolos = [], rx0 = g.side, rx1 = g.w - g.side, ry0 = g.mt, ry1 = g.h - g.mt, temTexto = true;
    var cy = g.h / 2 + m.dy, cx = g.w / 2 + m.dx;
    if (temSimbolo) {
      switch (m.posicao) {
        case 'ambos':
          simbolos.push(colocar(forma, g.side + bw / 2 + m.dx, cy), colocar(espelhado, g.w - g.side - bw / 2 - m.dx, cy));
          rx0 = g.side + bw + m.dx + g.gap; rx1 = g.w - g.side - bw - m.dx - g.gap;
          break;
        case 'esquerda':
          simbolos.push(colocar(forma, g.side + bw / 2 + m.dx, cy));
          rx0 = g.side + bw + m.dx + g.gap;
          break;
        case 'direita':
          simbolos.push(colocar(forma, g.w - g.side - bw / 2 + m.dx, cy));
          rx1 = g.w - g.side - bw + m.dx - g.gap;
          break;
        case 'acima':
          simbolos.push(colocar(forma, cx, g.mt + bh / 2 + m.dy));
          ry0 = g.mt + bh + m.dy + g.gap;
          break;
        case 'abaixo':
          simbolos.push(colocar(forma, cx, g.h - g.mt - bh / 2 + m.dy));
          ry1 = g.h - g.mt - bh + m.dy - g.gap;
          break;
        case 'centro':
          simbolos.push(colocar(forma, cx, cy));
          temTexto = false;
          break;
      }
    }
    var txt = prepararTexto(m.texto, F, g.maiusculas), med = null;
    if (txt.faltando.length) {
      avisos.push('A fonte não tem: ' + txt.faltando.map(function (c) { return c === ' ' ? 'espaço' : '“' + c + '”'; }).join(' ') + ' (ignorado).');
    }
    if (temTexto) med = medirTexto(txt.chars, F, g.tracking);
    else if (txt.chars.length) avisos.push('Na posição “centro” o texto não é desenhado.');
    var reg = { x0: rx0, x1: rx1, y0: ry0, y1: ry1 }, hMax = 0, limitadoPor = '';
    if (med) {
      var rw = rx1 - rx0, rh = ry1 - ry0, capH = F.capH;
      var sV = Math.min(
        med.yMax > capH / 2 ? (rh / 2) / (med.yMax - capH / 2) : Infinity,
        med.yMin < capH / 2 ? (rh / 2) / (capH / 2 - med.yMin) : Infinity);
      var sH = rw / med.inkW;
      var s = Math.max(0, Math.min(sV, sH));
      limitadoPor = sH <= sV ? 'largura' : 'altura';
      hMax = s * capH;
      if (rw <= 0 || rh <= 0) avisos.push('Não sobra espaço para o texto: diminua o símbolo, as margens ou o espaço entre símbolo e texto.');
    }
    return { fk: fk, F: F, chars: txt.chars, med: med, reg: reg, hMax: hMax, limitadoPor: limitadoPor,
      simbolos: simbolos, avisos: avisos };
  }

  /* Completa o molde com o tamanho final da letra (em mm de altura das maiúsculas). */
  function finalizarModelo(M, m, g, alturaBase) {
    var F = M.F, med = M.med, avisos = M.avisos.slice(), r = M.reg, eps = 0.01;
    var out = { fonte: M.fk, chars: M.chars, simbolos: M.simbolos, regiao: r, avisos: avisos,
      letraMax: M.hMax, limitadoPor: M.limitadoPor, letra: 0, s: 0, texto: null, miolo: false };
    if (med && alturaBase > 0) {
      var letra = alturaBase * g.textPct / 100, s = letra / F.capH;
      var cxr = (r.x0 + r.x1) / 2, cyr = (r.y0 + r.y1) / 2, base = cyr + F.capH * s / 2;
      var x0 = cxr - med.inkW * s / 2 - med.left * s;
      out.letra = letra; out.s = s;
      out.texto = { x0: x0, base: base, pos: med.pos,
        caixa: [cxr - med.inkW * s / 2, base - med.yMax * s, cxr + med.inkW * s / 2, base - med.yMin * s] };
      var cx = out.texto.caixa;
      if (cx[0] < r.x0 - eps || cx[2] > r.x1 + eps) avisos.push('O texto passa do espaço livre e encosta no símbolo ou na margem lateral.');
      if (cx[1] < r.y0 - eps || cx[3] > r.y1 + eps) avisos.push('O texto passa da margem de topo ou de rodapé.');
      var minimo = g.distancia / 10;
      if (letra < minimo - 1e-9) {
        avisos.push('Letra de ' + letra.toFixed(1).replace('.', ',') + ' mm: para ler a ' + n2(g.distancia).replace('.', ',') +
          ' cm, use pelo menos ' + minimo.toFixed(1).replace('.', ',') + ' mm.');
      }
      if (F.tipo !== 'estencil' && M.chars.some(function (c) { return LETRAS_COM_MIOLO.indexOf(c) >= 0; })) out.miolo = true;
    }
    var sb = M.simbolos.length ? caixa([].concat.apply([], M.simbolos)) : null;
    if (sb && (sb[0] < g.side - eps || sb[2] > g.w - g.side + eps || sb[1] < g.mt - eps || sb[3] > g.h - g.mt + eps)) {
      avisos.push('O símbolo passa das margens do molde.');
    }
    if (sb && (sb[0] < -eps || sb[2] > g.w + eps || sb[1] < -eps || sb[3] > g.h + eps)) {
      avisos.push('O símbolo sai do molde e será cortado na impressão.');
    }
    out.caixaSimbolos = sb;
    return out;
  }

  /* ---------- Folhas A4 ---------- */

  function grade(g) {
    var lw = FOLHA.x1 - FOLHA.x0, lh = FOLHA.y1 - FOLHA.y0, gp = g.folhaGap;
    var cols = Math.max(1, Math.floor((lw + gp) / (g.w + gp)));
    var rows = Math.max(1, Math.floor((lh + gp) / (g.h + gp)));
    return { cols: cols, rows: rows, porFolha: cols * rows };
  }
  function paginar(cfg) {
    var g = cfg.global, gr = grade(g), lista = [], paginas = [];
    cfg.modelos.forEach(function (m, i) { for (var c = 0; c < m.copias; c++) lista.push(i); });
    for (var p = 0; p < lista.length; p += gr.porFolha) {
      var pedaco = lista.slice(p, p + gr.porFolha), n = pedaco.length;
      var cols = Math.min(gr.cols, n), rows = Math.ceil(n / gr.cols);
      var x0 = (FOLHA.w - (cols * g.w + (cols - 1) * g.folhaGap)) / 2;
      var y0 = rows === 1 ? 30 : FOLHA.y0;
      if (rows === 1 && y0 + g.h > FOLHA.y1) y0 = FOLHA.y0;
      paginas.push(pedaco.map(function (idx, j) {
        var c = j % gr.cols, r = Math.floor(j / gr.cols);
        return { modelo: idx, x: x0 + c * (g.w + g.folhaGap), y: y0 + r * (g.h + g.folhaGap) };
      }));
    }
    return { grade: gr, paginas: paginas };
  }
  function cabeNaFolha(cfg) {
    var g = cfg.global, ok = true;
    paginar(cfg).paginas.forEach(function (pg) {
      pg.forEach(function (it) {
        if (it.x < FOLHA.limite || it.y < FOLHA.limite || it.x + g.w > FOLHA.w - FOLHA.limite || it.y + g.h > FOLHA.y1) ok = false;
      });
    });
    return ok;
  }

  /* ---------- Montagem completa ---------- */

  function montarTudo(cfgIn, G) {
    var cfg = normalizar(cfgIn, G), g = cfg.global;
    var medidas = cfg.modelos.map(function (m) { return medirModelo(m, g, G); });
    var comTexto = medidas.filter(function (M) { return M.med; });
    var comum = comTexto.length ? Math.min.apply(null, comTexto.map(function (M) { return M.hMax; })) : 0;
    var limitante = -1;
    if (g.mesmoTamanho) medidas.forEach(function (M, i) { if (M.med && M.hMax === comum && limitante < 0) limitante = i; });
    var moldes = medidas.map(function (M, i) {
      return finalizarModelo(M, cfg.modelos[i], g, g.mesmoTamanho ? comum : M.hMax);
    });
    var pag = paginar(cfg), avisos = [];
    if (!cabeNaFolha(cfg)) avisos.push('O molde não cabe na folha A4 com estes tamanhos (máximo de 200 × 242 mm).');
    return { cfg: cfg, moldes: moldes, paginas: pag.paginas, grade: pag.grade, limitante: limitante,
      letraComum: g.mesmoTamanho ? comum * g.textPct / 100 : null, avisos: avisos, G: G };
  }

  /* ---------- SVG ---------- */

  function atributos(g, u) {
    var R = function (v) { return Math.round(v * 10000) / 10000; };
    var dd = g.dots ? ' stroke-dasharray="' + R(1.2 * u) + ' ' + R(1.0 * u) + '"' : '';
    if (g.style === 'outline') return 'fill="none" stroke="#000" stroke-width="' + R(0.35 * u) + '" stroke-linejoin="round"' + dd;
    if (g.style === 'gray') return 'fill="#d9d9d9" stroke="#000" stroke-width="' + R(0.35 * u) + '" stroke-linejoin="round"' + dd;
    /* Preenchimento preto sem pontilhado: o traço branco sobre o preto estragava as bordas e o acento. */
    return 'fill="#000"';
  }
  function caminho(polys) {
    return polys.map(function (p) {
      return 'M' + p.map(function (q) { return n2(q[0]) + ' ' + n2(q[1]); }).join('L') + 'Z';
    }).join('');
  }
  function moldeSvg(mo, g, G) {
    var out = '', at = atributos(g, 1);
    mo.simbolos.forEach(function (polys) {
      out += '<path fill-rule="evenodd" d="' + caminho(polys) + '" ' + at + '/>';
    });
    if (mo.texto) {
      var gl = G[mo.fonte].glyphs, s = mo.s, sr = Math.round(s * 100000) / 100000, atT = atributos(g, 1 / s);
      mo.chars.forEach(function (ch, i) {
        if (!gl[ch].d) return;
        var X = mo.texto.x0 + mo.texto.pos[i] * s;
        out += '<path transform="translate(' + n2(X) + ' ' + n2(mo.texto.base) + ') scale(' + sr + ' ' + (-sr) + ')" d="' + gl[ch].d + '" ' + atT + '/>';
      });
    }
    var dash = 'stroke="#000" stroke-width="0.35" stroke-dasharray="1.6 1.2" fill="none"';
    if (g.cut === 'full') out += '<rect x="0" y="0" width="' + n2(g.w) + '" height="' + n2(g.h) + '" ' + dash + '/>';
    else if (g.cut === 'corners') {
      var L = Math.min(12, g.w / 3, g.h / 3), w = g.w, h = g.h;
      [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(function (c) {
        out += '<polyline points="' + n2(c[0] + c[2] * L) + ',' + n2(c[1]) + ' ' + n2(c[0]) + ',' + n2(c[1]) + ' ' +
          n2(c[0]) + ',' + n2(c[1] + c[3] * L) + '" ' + dash + '/>';
      });
    }
    return out;
  }
  /* SVG de uma folha A4 (210 × 297 mm). */
  function folhaSvg(res, i, opcoes) {
    var g = res.cfg.global, pg = res.paginas[i] || [], total = res.paginas.length;
    var tam = opcoes && opcoes.tela ? 'width="100%"' : 'width="210mm" height="297mm"';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" ' + tam + ' viewBox="0 0 210 297" role="img" aria-label="Folha ' +
      (i + 1) + ' de ' + total + '"><rect width="210" height="297" fill="#fff"/>';
    pg.forEach(function (it) {
      svg += '<g transform="translate(' + n2(it.x) + ' ' + n2(it.y) + ')">' + moldeSvg(res.moldes[it.modelo], g, res.G) + '</g>';
    });
    var y = FOLHA.reguaY;
    if (g.scale) {
      svg += '<g stroke="#000" stroke-width="0.35"><line x1="80" y1="' + y + '" x2="130" y2="' + y + '"/><line x1="80" y1="' + (y - 2) +
        '" x2="80" y2="' + (y + 2) + '"/><line x1="130" y1="' + (y - 2) + '" x2="130" y2="' + (y + 2) + '"/></g>' +
        '<text x="105" y="' + (y + 7) + '" font-family="DejaVu Sans, Arial, sans-serif" font-size="3.6" text-anchor="middle" fill="#000">' +
        'Esta linha deve medir 5 cm. Imprima em 100% (tamanho real), sem ajustar à página.</text>';
    }
    if (g.numerar && total > 1) {
      svg += '<text x="195" y="290" font-family="DejaVu Sans, Arial, sans-serif" font-size="3" text-anchor="end" fill="#000">Folha ' +
        (i + 1) + ' de ' + total + '</text>';
    }
    return svg + '</svg>';
  }
  /* SVG de um molde sozinho, para a miniatura da tabela. */
  function moldeAvulsoSvg(res, idx) {
    var g = res.cfg.global, pad = 1.5;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [-pad, -pad, g.w + 2 * pad, g.h + 2 * pad].map(n2).join(' ') +
      '" role="img" aria-label="' + escXml('Molde ' + (idx + 1)) + '"><rect x="-1.5" y="-1.5" width="' + n2(g.w + 3) + '" height="' +
      n2(g.h + 3) + '" fill="#fff"/>' + moldeSvg(res.moldes[idx], g, res.G) + '</svg>';
  }

  var API = {
    FOLHA: FOLHA, SIMBOLOS: SIMBOLOS, POSICOES: POSICOES, DIRECOES: DIRECOES, ESPELHOS: ESPELHOS,
    ESTILOS: ESTILOS, CORTES: CORTES, SIMBOLOS_COM_MIOLO: SIMBOLOS_COM_MIOLO, ORIGINAIS: ORIGINAIS,
    MODELO_PADRAO: MODELO_PADRAO, PREDEFINICOES: PREDEFINICOES, LIMITES: LIMITES, LIMITES_MODELO: LIMITES_MODELO,
    MAX_MODELOS: MAX_MODELOS,
    normalizar: normalizar, formaBase: formaBase, transformar: transformar, caixa: caixa,
    medirTexto: medirTexto, prepararTexto: prepararTexto, grade: grade, paginar: paginar, cabeNaFolha: cabeNaFolha,
    montarTudo: montarTudo, moldeSvg: moldeSvg, folhaSvg: folhaSvg, moldeAvulsoSvg: moldeAvulsoSvg, escXml: escXml
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.MOLDE = API;
})(this);
