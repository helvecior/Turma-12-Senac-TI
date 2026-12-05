/* Interface do gerador de moldes. O desenho fica em js/layout.js (MOLDE) e as letras em dados/glifos.js (GLIFOS). */
(function () {
  'use strict';
  var M = window.MOLDE, G = window.GLIFOS;
  var CHAVE = 'molde-placas:padrao';
  var estado = M.normalizar(M.ORIGINAIS, G);
  var ultimo = null;

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var tbody = $('#tabela tbody');

  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function mm(v) { return String(Math.round(v * 1000) / 1000).replace('.', ','); }
  function avisar(msg) { $('#status').textContent = msg; }

  /* ---------- armazenamento (pode não existir, por exemplo em janela anônima ou arquivo local bloqueado) ---------- */
  function lerPadrao() {
    try { var t = window.localStorage.getItem(CHAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }
  function gravarPadrao(cfg) {
    try { window.localStorage.setItem(CHAVE, JSON.stringify(cfg)); return true; } catch (e) { return false; }
  }

  /* ---------- listas de opções ---------- */
  function opcoes(sel, lista, valor) {
    sel.innerHTML = lista.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === valor ? ' selected' : '') + '>' + M.escXml(o[1]) + '</option>';
    }).join('');
  }
  function opcoesFonte(sel, valor, comGlobal) {
    var grupos = { inteira: [], estencil: [] };
    Object.keys(G).forEach(function (k) { (grupos[G[k].tipo] || grupos.inteira).push(k); });
    var h = comGlobal ? '<option value="">(a de todos)</option>' : '';
    [['inteira', 'Letra inteira'], ['estencil', 'Estêncil (com pontes)']].forEach(function (gr) {
      h += '<optgroup label="' + gr[1] + '">' + grupos[gr[0]].map(function (k) {
        return '<option value="' + k + '"' + (k === valor ? ' selected' : '') + '>' + M.escXml(G[k].name) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = h;
  }

  /* ---------- campos globais ---------- */
  function preencherGlobais() {
    var g = estado.global;
    $$('[data-g]').forEach(function (el) {
      var k = el.dataset.g, v = g[k];
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.hasAttribute('data-cm')) el.value = Math.round(v / 10 * 1000) / 1000;
      else el.value = v;
    });
  }
  function lerGlobal(el) {
    var k = el.dataset.g, v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.tagName === 'SELECT') v = el.value;
    else {
      v = parseFloat(String(el.value).replace(',', '.'));
      if (!isFinite(v)) return false;
      if (el.hasAttribute('data-cm')) v = Math.round(v * 10 * 1000) / 1000;
    }
    estado.global[k] = v;
    if (k === 'textPct') $$('[data-g="textPct"]').forEach(function (o) { if (o !== el) o.value = v; });
    return true;
  }

  /* ---------- tabela de modelos ---------- */
  function linhaHtml(m, i) {
    var n = '<input type="number" data-m="%k" value="%v" step="%s" aria-label="%a do modelo ' + (i + 1) + '">';
    function campo(k, s, a, extra) {
      return n.replace('%k', k).replace('%v', m[k]).replace('%s', s).replace('%a', a).replace('>', (extra || '') + '>');
    }
    return '<tr data-i="' + i + '">' +
      '<td>' + (i + 1) + '</td>' +
      '<td><span class="mini" data-mini></span></td>' +
      '<td><input type="text" data-m="texto" maxlength="60" value="' + M.escXml(m.texto) + '" aria-label="Texto do modelo ' + (i + 1) + '"></td>' +
      '<td><select data-m="simbolo" aria-label="Símbolo do modelo ' + (i + 1) + '"></select></td>' +
      '<td><select data-m="posicao" aria-label="Posição do símbolo do modelo ' + (i + 1) + '"></select></td>' +
      '<td><select data-m="direcao" aria-label="Direção do símbolo do modelo ' + (i + 1) + '"></select></td>' +
      '<td>' + campo('giro', 1, 'Giro em graus', ' list="angulos"') + '</td>' +
      '<td><select data-m="espelhar" aria-label="Espelhar o símbolo do modelo ' + (i + 1) + '"></select></td>' +
      '<td>' + campo('simPct', 5, 'Tamanho do símbolo em porcentagem') + '</td>' +
      '<td>' + campo('dx', 0.5, 'Deslocamento horizontal em mm') + '</td>' +
      '<td>' + campo('dy', 0.5, 'Deslocamento vertical em mm') + '</td>' +
      '<td><select data-m="fonte" aria-label="Fonte do modelo ' + (i + 1) + '"></select></td>' +
      '<td>' + campo('copias', 1, 'Cópias', ' min="1" max="50"') + '</td>' +
      '<td class="letra" data-letra></td>' +
      '<td><div class="acoes">' +
      '<button type="button" data-acao="subir" title="Subir" aria-label="Subir o modelo ' + (i + 1) + '">↑</button>' +
      '<button type="button" data-acao="descer" title="Descer" aria-label="Descer o modelo ' + (i + 1) + '">↓</button>' +
      '<button type="button" data-acao="duplicar" title="Duplicar" aria-label="Duplicar o modelo ' + (i + 1) + '">⧉</button>' +
      '<button type="button" data-acao="remover" title="Remover" aria-label="Remover o modelo ' + (i + 1) + '">✕</button>' +
      '</div></td></tr>';
  }
  function montarTabela() {
    tbody.innerHTML = estado.modelos.map(linhaHtml).join('');
    $$('tr', tbody).forEach(function (tr, i) {
      var m = estado.modelos[i];
      opcoes($('[data-m=simbolo]', tr), M.SIMBOLOS, m.simbolo);
      opcoes($('[data-m=posicao]', tr), M.POSICOES, m.posicao);
      opcoes($('[data-m=direcao]', tr), M.DIRECOES, m.direcao);
      opcoes($('[data-m=espelhar]', tr), M.ESPELHOS, m.espelhar);
      opcoesFonte($('[data-m=fonte]', tr), m.fonte, true);
    });
    $('#qtd').value = estado.modelos.length;
    $$('[data-acao=remover]', tbody).forEach(function (b) { b.disabled = estado.modelos.length < 2; });
  }
  function novoModelo() {
    var base = estado.modelos[estado.modelos.length - 1] || M.MODELO_PADRAO, m = copia(base);
    m.texto = 'MODELO ' + (estado.modelos.length + 1);
    m.copias = 1;
    return m;
  }
  function definirQuantidade(n) {
    n = Math.max(1, Math.min(M.MAX_MODELOS, Math.round(n) || 1));
    if (n === estado.modelos.length) { $('#qtd').value = n; return; }
    while (estado.modelos.length < n) estado.modelos.push(novoModelo());
    estado.modelos.length = n;
    montarTabela();
    atualizar();
  }

  /* ---------- prévia ---------- */
  function atualizar() {
    var res = M.montarTudo(estado, G);
    ultimo = res;
    var g = res.cfg.global, minimo = g.distancia / 10;

    $$('tr', tbody).forEach(function (tr, i) {
      var mo = res.moldes[i];
      if (!mo) return;
      $('[data-mini]', tr).innerHTML = M.moldeAvulsoSvg(res, i);
      var td = $('[data-letra]', tr);
      td.textContent = mo.texto ? mm(Math.round(mo.letra * 10) / 10) + ' mm' : '—';
      td.classList.toggle('ruim', !!mo.texto && mo.letra < minimo);
      td.title = mo.texto ? 'Altura das maiúsculas. Máximo que cabe neste modelo: ' + mm(Math.round(mo.letraMax * 10) / 10) + ' mm (limitado pela ' + mo.limitadoPor + ').' : '';
      tr.classList.toggle('limitante', res.limitante === i && res.cfg.modelos.length > 1);
    });

    var total = res.paginas.reduce(function (s, p) { return s + p.length; }, 0);
    var partes = [total + (total === 1 ? ' molde' : ' moldes'), res.grade.porFolha + ' por folha',
      res.paginas.length + (res.paginas.length === 1 ? ' folha A4' : ' folhas A4')];
    if (res.letraComum) partes.push('letra de ' + mm(Math.round(res.letraComum * 10) / 10) + ' mm');
    $('#resumo').textContent = partes.join(' · ');

    var avisos = res.avisos.slice(), info = '';
    if (g.mesmoTamanho && res.limitante >= 0 && res.cfg.modelos.length > 1) {
      info = '<li class="info">O tamanho da letra de todos segue o modelo ' + (res.limitante + 1) + ' (“' +
        M.escXml(res.cfg.modelos[res.limitante].texto) + '”), o que tem menos espaço. Ele está marcado com uma barra azul na tabela.</li>';
    }
    res.moldes.forEach(function (mo, i) {
      mo.avisos.forEach(function (a) { avisos.push('Modelo ' + (i + 1) + ' (“' + res.cfg.modelos[i].texto + '”): ' + a); });
    });
    $('#avisos').innerHTML = avisos.map(function (a) { return '<li>' + M.escXml(a) + '</li>'; }).join('') + info;

    var notas = [];
    if (res.moldes.some(function (mo) { return mo.texto && G[mo.fonte].tipo !== 'estencil'; })) {
      notas.push('Fonte de letra inteira: ao recortar o contorno, o miolo de A, D, R, O, B e similares fica solto. Guarde as peças de dentro para riscar ou escolha uma fonte de estêncil, que tem pontes segurando o miolo.');
    }
    var comMiolo = res.cfg.modelos.filter(function (m, i) {
      return M.SIMBOLOS_COM_MIOLO[m.simbolo] && res.moldes[i].simbolos.some(function (p) { return p.length > 1; });
    }).map(function (m) { return m.simbolo; });
    if (comMiolo.length) {
      notas.push('O miolo do ' + Array.from(new Set(comMiolo)).map(function (s) {
        return { circulo: 'círculo', quadrado: 'quadrado', triangulo: 'triângulo' }[s];
      }).join(', ') + ' também fica solto quando recortado.');
    }
    $('#aviso-fonte').textContent = notas.join(' ');

    var folhas = $('#folhas'), z = $('#zoom').value + '%';
    folhas.innerHTML = res.paginas.map(function (p, i) {
      return '<figure class="folha" style="width:' + z + '">' + M.folhaSvg(res, i, { tela: true }) +
        '<figcaption>Folha ' + (i + 1) + ' de ' + res.paginas.length + '</figcaption></figure>';
    }).join('');
  }
  var pendente = false;
  function agendar() {
    if (pendente) return;
    pendente = true;
    window.requestAnimationFrame(function () { pendente = false; atualizar(); });
  }

  /* ---------- aplicar uma configuração inteira ---------- */
  function aplicar(cfg, msg) {
    estado = M.normalizar(cfg, G);
    preencherGlobais();
    montarTabela();
    atualizar();
    if (msg) avisar(msg);
  }

  /* ---------- impressão ---------- */
  function prepararImpressao() {
    var res = ultimo || M.montarTudo(estado, G);
    $('#impressao').innerHTML = res.paginas.map(function (p, i) {
      return '<div class="pagina">' + M.folhaSvg(res, i) + '</div>';
    }).join('');
  }

  /* ---------- eventos ---------- */
  function ligar() {
    opcoesFonte($('#fonte-global'), estado.global.font, false);
    opcoes($('#estilo'), M.ESTILOS, estado.global.style);
    opcoes($('#corte'), M.CORTES, estado.global.cut);
    $('#predef').innerHTML = M.PREDEFINICOES.map(function (p) {
      return '<option value="' + p.id + '">' + M.escXml(p.nome) + '</option>';
    }).join('');

    $$('[data-g]').forEach(function (el) {
      el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', function () {
        if (lerGlobal(el)) agendar();
      });
      el.addEventListener('change', function () {
        /* ao sair do campo, corrige valores fora dos limites */
        var antes = JSON.stringify(estado.global);
        estado = M.normalizar(estado, G);
        if (JSON.stringify(estado.global) !== antes) preencherGlobais();
      });
    });

    tbody.addEventListener('input', function (ev) {
      var el = ev.target, tr = el.closest('tr'), k = el.dataset.m;
      if (!tr || !k) return;
      var m = estado.modelos[+tr.dataset.i];
      if (el.tagName === 'SELECT' || el.type === 'text') m[k] = el.value;
      else {
        var v = parseFloat(String(el.value).replace(',', '.'));
        if (!isFinite(v)) return;
        m[k] = v;
      }
      agendar();
    });
    tbody.addEventListener('change', function (ev) {
      var el = ev.target, tr = el.closest('tr');
      if (!tr || el.type !== 'number') return;
      var i = +tr.dataset.i;
      estado = M.normalizar(estado, G);
      el.value = estado.modelos[i][el.dataset.m];
      agendar();
    });
    tbody.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-acao]');
      if (!b) return;
      var i = +b.closest('tr').dataset.i, L = estado.modelos;
      switch (b.dataset.acao) {
        case 'subir': if (i > 0) L.splice(i - 1, 0, L.splice(i, 1)[0]); break;
        case 'descer': if (i < L.length - 1) L.splice(i + 1, 0, L.splice(i, 1)[0]); break;
        case 'duplicar': if (L.length < M.MAX_MODELOS) L.splice(i + 1, 0, copia(L[i])); break;
        case 'remover': if (L.length > 1) L.splice(i, 1); break;
      }
      montarTabela();
      atualizar();
    });

    $('#qtd').addEventListener('change', function () { definirQuantidade(+this.value); });
    $('#btn-add').addEventListener('click', function () { definirQuantidade(estado.modelos.length + 1); });

    $('#btn-salvar').addEventListener('click', function () {
      avisar(gravarPadrao(M.normalizar(estado, G))
        ? 'Configuração salva como padrão neste navegador.'
        : 'Não foi possível salvar neste navegador. Use “Exportar configuração” para guardar um arquivo.');
    });
    $('#btn-padrao').addEventListener('click', function () {
      var p = lerPadrao();
      if (p) aplicar(p, 'Padrão salvo restaurado.');
      else avisar('Ainda não há padrão salvo neste navegador.');
    });
    $('#btn-originais').addEventListener('click', function () { aplicar(M.ORIGINAIS, 'Valores originais restaurados.'); });
    $('#btn-predef').addEventListener('click', function () {
      var id = $('#predef').value, p = M.PREDEFINICOES.filter(function (x) { return x.id === id; })[0];
      if (p) aplicar(p.cfg, 'Modelo pronto aplicado: ' + p.nome + '.');
    });

    $('#btn-exportar').addEventListener('click', function () {
      var dados = JSON.stringify(M.normalizar(estado, G), null, 2);
      var url = URL.createObjectURL(new Blob([dados], { type: 'application/json' }));
      var a = document.createElement('a');
      a.href = url; a.download = 'molde-placas.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      avisar('Arquivo molde-placas.json gerado. Envie para quem for usar e peça para importar.');
    });
    $('#arquivo').addEventListener('change', function () {
      var f = this.files && this.files[0], input = this;
      if (!f) return;
      var leitor = new FileReader();
      leitor.onload = function () {
        try {
          var cfg = JSON.parse(leitor.result);
          if (!cfg || typeof cfg !== 'object' || (!cfg.global && !cfg.modelos)) throw new Error('formato');
          aplicar(cfg, 'Configuração importada de ' + f.name + '.');
        } catch (e) {
          avisar('Não foi possível ler ' + f.name + ': o arquivo não é uma configuração exportada por esta ferramenta.');
        }
        input.value = '';
      };
      leitor.onerror = function () { avisar('Não foi possível abrir o arquivo.'); input.value = ''; };
      leitor.readAsText(f);
    });

    $('#zoom').addEventListener('input', function () {
      var z = this.value + '%';
      $$('.folha').forEach(function (f) { f.style.width = z; });
    });

    $('#btn-imprimir').addEventListener('click', function () { prepararImpressao(); window.print(); });
    window.addEventListener('beforeprint', prepararImpressao);
  }

  ligar();
  var salvo = lerPadrao();
  aplicar(salvo || M.ORIGINAIS, salvo ? 'Padrão salvo carregado.' : '');
})();
