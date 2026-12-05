# Brief para o Claude Code: gerador de moldes de placas (SAÍDA / ENTRADA)

Converse com o professor em português. Ele é professor da Turma 12 do Técnico em Informática no Senac e quer publicar esta ferramenta no repositório da turma, para os alunos usarem.

## Objetivo

Transformar o protótipo desta pasta em uma **ferramenta web estática** (HTML + JavaScript, sem servidor), publicada com **GitHub Pages**. Quem usar abre um link, ajusta o molde, vê a prévia e imprime em A4 a 100%, sem instalar nada.

Formato já decidido com o professor: página única estática. Alternativas descartadas por ora: programa Python/Node de linha de comando, arquivo HTML avulso para baixar.

## O que é o molde

Um molde de papel, impresso em A4 e recortado, usado para riscar placas em papelão. O modelo original tem dois moldes:

- **SAÍDA**: seta para baixo à esquerda e à direita, a palavra no meio.
- **ENTRADA**: seta para cima à esquerda e à direita, a palavra no meio.

Medida padrão: 7 × 7 cm. Letras visíveis a 75 cm. Distância mínima de 1 cm do topo e do rodapé. Setas grandes e grossas. Linha pontilhada de corte ao redor do molde.

## Estado atual do protótipo

O protótipo existiu como um menu interativo dentro do chat do Claude (que não está nesta pasta) e como scripts. O código de desenho é a fonte de verdade:

| Arquivo | O que faz |
| --- | --- |
| `src/layout.js` | Funções puras, em mm: `fitMold`, `moldSvg`, `placeMolds`, `pageFits`, `buildPage` (SVG da folha A4) e `buildPreview` (SVG da prévia). Funciona no navegador e no Node (`module.exports` condicional). |
| `src/build.js` | Node: recebe parâmetros em JSON (medidas em cm) e grava o SVG A4. O PDF saía de `rsvg-convert -f pdf`. |
| `src/extract.py` | Python com fontTools: lê fontes `.woff` dos pacotes npm `@fontsource/*` e grava os contornos das letras em `data/glyphs.json`. Os caminhos de fontes e de saída estão fixos no script e precisam ser ajustados. |
| `data/glyphs.json` | Contornos de S, A, Í, D, E, N, T, R, em 1000 unidades por em, com y para cima. Cada letra tem `adv` (avanço), `d` (caminho SVG) e `b` (caixa `[xmin, ymin, xmax, ymax]`). Fontes: `bigsolid`, `oswald`, `bebas` (letra inteira) e `big` (estêncil). |
| `samples/*.pdf` | Dois PDFs gerados, para comparação visual. |

Os contornos estão embutidos como dados porque o PDF precisa ser idêntico à prévia e porque assim não depende de carregar fontes no navegador.

### Parâmetros de `layout.js` (todos em mm, exceto onde indicado)

`which` (`both`, `saida`, `entrada`), `w`, `h`, `mt` (distância mínima do topo e do rodapé), `side` (margem lateral), `gap` (espaço entre seta e palavra), `font`, `textPct` (% do tamanho máximo que cabe, de 50 a 200), `tracking` (espaço entre letras, em 1/1000 de em), `headW`, `headH`, `shaftW` (ponta e haste da seta), `arrowPct` (altura da seta, % da altura útil), `dots` (pontilhado nas formas), `cut` (`full`, `corners`, `none`), `style` (`gray`, `solid`, `outline`), `scale` (régua de 5 cm no rodapé).

Última configuração usada pelo professor (em cm): `w` 9, `h` 7,1, `mt` 0,7, `headW` 1,3, `headH` 1, `shaftW` 0,3, `arrowPct` 80, `side` 0,4, `gap` 0,1, `tracking` 80, `textPct` 100, `style` gray, `dots` true, `cut` full, `scale` true, fonte `bigsolid`. A haste de 3 mm ficou fina; o pedido original era "setas grossas".

## Decisões já tomadas (não desfaça sem conversar)

- **Mesmo tamanho de letra nas duas palavras.** O tamanho é calculado pela palavra mais larga (ENTRADA) e aplicado nas duas. As setas são idênticas nos dois moldes. Para N modelos, ofereça a opção "mesmo tamanho em todos" ligada por padrão.
- **Margem de 1 cm** significa distância mínima do topo e do rodapé. As setas ocupam a altura útil e as palavras ficam centralizadas na vertical, pela altura das maiúsculas. O acento não pode passar da margem de topo.
- **Leitura a distância:** a altura da letra em mm deve ser pelo menos a distância em cm dividida por 10 (7,5 mm a 75 cm). É uma regra de bolso; mostre aviso na tela quando a letra ficar menor.
- **Fonte de letra inteira**, sem as pontes do estêncil, por pedido do professor. Deixe avisado na tela que o miolo de A, D, R, O, B e similares fica solto quando se recorta o contorno. Mantenha as fontes de estêncil como alternativa selecionável.
- **Pontilhado de corte:** contorno pontilhado (1,2 mm de traço e 1,0 mm de vão, 0,35 mm de espessura) nas setas e nas palavras, com preenchimento cinza `#d9d9d9`. Traço branco sobre preenchimento preto foi testado e estraga as bordas e o acento; não use. A linha de corte do molde usa 1,6 mm de traço e 1,2 mm de vão.
- **Folha A4** (210 × 297 mm): dois moldes ficam lado a lado se 2w + 20 mm couber em 180 mm; senão ficam empilhados. Régua de 5 cm no rodapé com o texto pedindo para imprimir em 100%, sem ajustar à página.
- **Salvar padrão:** o botão grava a configuração no `localStorage` (com `try/catch`, porque o armazenamento pode não estar disponível) e há botões para voltar ao padrão salvo e aos valores originais.

## Pedidos novos (a construir)

1. Mais opções de símbolo no lugar das setas. Sugestão de partida: seta, chevron, X, check, círculo, quadrado, triângulo, estrela, ponto de exclamação e nenhum. Confirme a lista com o professor.
2. Campos para mudar a **posição** do símbolo (esquerda, direita, ambos os lados, acima, abaixo, centro, com deslocamento), a **orientação** (rotação em 0, 90, 180, 270 graus ou ângulo livre) e a **direção** (cima, baixo, esquerda, direita, espelhar).
3. Campo para a **quantidade de modelos**. Gere N moldes e pagine em várias folhas A4 automaticamente.
4. Campo para o **texto de cada modelo**. Cada modelo deve poder ter texto, símbolo e direção próprios, por exemplo numa tabela editável.
5. Campo para **escolher a fonte** (global e, se for simples, por modelo).
6. Mantenha tudo que já existe: tamanho do molde, margens, tamanho da palavra, régua de leitura, pontilhado, salvar padrão. Acrescente exportar e importar a configuração em JSON, para compartilhar entre alunos.

### O que isso exige

- `glyphs.json` hoje só tem 8 letras. Para aceitar texto livre, gere contornos de A–Z, 0–9, acentos do português (ÁÀÂÃÇÉÊÍÓÔÕÚ) e pontuação básica, e de preferência as minúsculas. Generalize `extract.py` (conjunto de caracteres e lista de fontes por configuração, caminhos relativos).
- Não há kerning; o espaçamento usa o avanço da letra mais o `tracking`.
- Palavras longas encolhem a letra para caber entre os símbolos. Mostre o tamanho resultante em mm e o aviso de leitura para cada modelo.
- Os símbolos precisam ser formas vetoriais parametrizadas (largura, altura, espessura), com a mesma lógica de pontilhado e de caixa de ocupação que as setas têm hoje.

## Impressão e PDF

Prefira gerar o PDF no navegador (por exemplo jsPDF com svg2pdf.js) ou usar `window.print()` com `@page { size: A4; margin: 0 }` e o SVG em milímetros. Teste que o molde de 7 × 7 cm sai com 70 mm exatos e que a régua de 5 cm mede 5 cm, imprimindo em 100%.

## Entrega no repositório

- Pergunte ao professor em que pasta do repositório colocar a ferramenta (o repositório é organizado por unidade curricular e tarefas) e se o repositório é público. O GitHub Pages no plano gratuito costuma exigir repositório público; confirme antes de configurar.
- Inclua um `README` para alunos (como abrir, ajustar, imprimir e recortar) e, na pasta da ferramenta, a licença de cada fonte usada. As fontes vieram dos pacotes npm `@fontsource/big-shoulders-display`, `@fontsource/bebas-neue`, `@fontsource/oswald`, `@fontsource/big-shoulders-stencil-display`, `@fontsource/allerta-stencil`, `@fontsource/saira-stencil-one` e `@fontsource/black-ops-one`. A licença de cada uma não foi verificada; confira antes de publicar.
- Inclua testes em Node que validem: dimensões do molde, que nenhuma forma ultrapassa as margens, que palavras de largura máxima não invadem os símbolos e que o SVG da folha cabe em A4.
- Não mexa em outros arquivos ou fluxos do repositório sem avisar.

## Histórico resumido dos pedidos

1. Dois moldes de 7 × 7 cm, legíveis a 75 cm, com setas grossas, margem de 1 cm e pontilhado, mais um menu no chat.
2. Mesmo tamanho de letra e de setas nos dois moldes.
3. Fonte sem separação nas partes das letras.
4. Botão de salvar padrão e aumento do tamanho das palavras.
5. Geração do PDF com a configuração escolhida no menu (molde de 9 × 7,1 cm).
6. Pontilhado nas setas e nas palavras.
7. Pergunta sobre serviços gratuitos parecidos (não existe um que faça tudo; existem geradores de letras de estêncil e o Inkscape para fazer do zero).
8. Este pedido: continuar no Claude Code, publicar para outras pessoas e acrescentar as funções acima.
