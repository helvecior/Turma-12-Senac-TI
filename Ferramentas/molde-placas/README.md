# Gerador de moldes de placas

Ferramenta para montar moldes de papel de placas como **SAÍDA** e **ENTRADA**, imprimir em folha A4 no tamanho real e recortar para riscar a placa no papelão. Funciona no navegador, sem instalar nada.

**Abrir a ferramenta:** <https://helvecior.github.io/Turma-12-Senac-TI/molde-placas/>
(o endereço funciona depois que o professor ativar o GitHub Pages; veja [Publicação](#publicação-para-o-professor)).

Também dá para usar sem internet: baixe esta pasta e abra o arquivo `index.html` no navegador.

## Como usar

1. **Modelos.** Cada linha da tabela é um molde. Escreva o texto, escolha o símbolo (seta, chevron, X, check, círculo, quadrado, triângulo, estrela, ponto de exclamação ou nenhum), a posição (dos dois lados, à esquerda, à direita, acima, abaixo ou no centro) e a direção (cima, baixo, esquerda, direita).
   - **Giro** gira o símbolo em graus (0, 90, 180, 270 ou qualquer ângulo).
   - **Espelhar** vira o símbolo. “Lados opostos” espelha só o símbolo da direita, por exemplo para setas que apontam para fora.
   - **Símbolo (%)** aumenta ou diminui o símbolo só daquele modelo.
   - **Desl. H** e **Desl. V** empurram o símbolo em milímetros.
   - **Fonte** troca a letra só daquele modelo. “(a de todos)” usa a fonte escolhida em *Texto*.
   - **Cópias** repete o molde. Se não couber numa folha, a ferramenta cria mais folhas.
   - A coluna **Letra** mostra a altura das maiúsculas em milímetros.
2. **Molde.** Largura, altura, distância mínima do topo e do rodapé, margem lateral e espaço entre o símbolo e o texto.
3. **Texto.** Fonte, tamanho da palavra, espaço entre as letras e distância de leitura. Com **Mesmo tamanho de letra em todos os modelos** ligado, a palavra mais comprida define o tamanho das outras.
4. **Símbolo.** Largura, comprimento, espessura e altura da ponta da seta, iguais em todos os modelos.
5. **Acabamento e folha.** Estilo das formas, pontilhado, linha de corte, régua de 5 cm e espaço entre os moldes na folha.
6. Confira a prévia à direita e os avisos em amarelo.

### Avisos que podem aparecer

- **Letra pequena para a distância.** Regra de bolso: a altura da letra, em mm, deve ser pelo menos a distância de leitura em cm dividida por 10. A 75 cm, use letra de 7,5 mm ou mais. Diminua o texto, o símbolo ou as margens, ou aumente o molde.
- **Miolo solto.** Nas fontes de letra inteira, a parte de dentro de A, D, R, O, B e similares se solta quando você recorta o contorno. Guarde essas peças para riscar o miolo, ou escolha uma fonte de **estêncil**, que tem pontes segurando o miolo. O mesmo vale para círculo, quadrado e triângulo vazados.
- **Caractere que a fonte não tem.** É ignorado. Troque de fonte se precisar dele.

## Imprimir

1. Clique em **Imprimir ou salvar PDF**.
2. Na janela de impressão, escolha **papel A4**, **escala 100%** (ou “tamanho real”) e **margens: nenhuma** ou “padrão”. **Não** marque “ajustar à página”.
3. Para guardar o arquivo, escolha **Salvar como PDF** no lugar da impressora.
4. Depois de imprimir, meça a **régua do rodapé com uma régua de verdade**: ela deve ter 5 cm. Se não tiver, a impressão foi reduzida; volte e ajuste a escala para 100%.

## Recortar e riscar

1. Recorte o molde pela **linha tracejada externa**.
2. Recorte as setas, os símbolos e as letras pelo **contorno pontilhado** (estilete e base de corte).
3. Apoie o molde no papelão e risque por dentro dos recortes com lápis.
4. Nas letras com miolo solto, posicione o miolo no lugar e risque em volta dele.

## Salvar e compartilhar a configuração

- **Salvar como padrão** guarda a configuração neste navegador. Ela volta sozinha quando você abrir a ferramenta de novo. **Voltar ao padrão salvo** recupera a configuração guardada, e **Valores originais** volta para a configuração inicial (placa de 9 × 7,1 cm). Em janela anônima, ou se o navegador bloquear o armazenamento, use a exportação.
- **Exportar configuração (JSON)** baixa o arquivo `molde-placas.json`. Envie o arquivo para um colega, que usa **Importar configuração (JSON)** para abrir os mesmos moldes.
- **Modelo pronto** aplica configurações prontas, como o molde de 7 × 7 cm com margem de 1 cm.

## Para quem for mexer no código

| Arquivo | O que faz |
| --- | --- |
| `index.html`, `estilo.css` | Página e aparência. As regras `@page` e `@media print` deixam cada folha com 210 × 297 mm na impressão. |
| `js/layout.js` | Desenho, com funções puras em mm: símbolos, ajuste do texto, paginação e SVG das folhas. Funciona no navegador e no Node. |
| `js/app.js` | Formulário, tabela de modelos, prévia, armazenamento, exportação e importação. |
| `dados/glifos.js` | Contornos das letras (gerado; não edite à mão). |
| `scripts/extrair_glifos.py`, `scripts/fontes.json` | Geram `dados/glifos.js` a partir das fontes `@fontsource`. O conjunto de caracteres e a lista de fontes ficam no JSON. |
| `scripts/gerar-svg.js` | Gera as folhas em SVG pela linha de comando. |
| `testes/layout.test.js` | Testes em Node: medidas do molde, margens, texto que não invade os símbolos e folha A4. |
| `fontes/` | Licenças das fontes. |

Rodar os testes (Node 18 ou mais novo):

```bash
cd Ferramentas/molde-placas
```

```bash
npm test
```

Gerar as folhas em SVG com uma configuração exportada:

```bash
node scripts/gerar-svg.js molde-placas.json saida/
```

Acrescentar caracteres ou fontes: edite `scripts/fontes.json` e rode, dentro de `Ferramentas/molde-placas`:

```bash
npm install --no-save @fontsource/big-shoulders-display @fontsource/oswald @fontsource/bebas-neue @fontsource/big-shoulders-stencil-display @fontsource/allerta-stencil @fontsource/saira-stencil-one @fontsource/black-ops-one
```

```bash
pip install fonttools brotli
```

```bash
python scripts/extrair_glifos.py
```

Não há kerning: o espaço entre letras é o avanço de cada letra mais o valor de “espaço entre letras”. Os pedidos que deram origem à ferramenta estão em [`Materiais/prompts-usados/prompt-ferramenta-molde-placas.md`](../../Materiais/prompts-usados/prompt-ferramenta-molde-placas.md). O protótipo original, o briefing (`HANDOFF.md`) e os PDFs de exemplo ficaram no histórico do Git: [pasta `molde-placas-handoff` no commit `633fdab`](https://github.com/helvecior/Turma-12-Senac-TI/tree/633fdab/Ferramentas/molde-placas-handoff).

## Publicação (para o professor)

O workflow `.github/workflows/publicar-ferramentas.yml` roda os testes e publica esta pasta no GitHub Pages sempre que algo nela muda na branch `main`. Para ativar, uma única vez:

1. No GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, escolha **GitHub Actions**.
3. Faça o merge desta pasta na `main`, ou rode o workflow à mão em **Actions → Publicar ferramentas → Run workflow**.

O endereço fica `https://helvecior.github.io/Turma-12-Senac-TI/molde-placas/`.
