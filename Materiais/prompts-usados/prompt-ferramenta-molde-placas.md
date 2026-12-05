# Prompts usados: gerador de moldes de placas (SAÍDA e ENTRADA)

Pedidos que deram origem à ferramenta `Ferramentas/molde-placas/`, em ordem. A conversa teve duas etapas:

1. **Chat no Claude (claude.ai)**, no projeto da Turma 12, intitulado “Molde físico SAÍDA e ENTRADA.”. Nele foi feito o protótipo (menu interativo no chat e scripts) e o briefing `HANDOFF.md`.
2. **Claude Code**, na branch `add/ferramenta-molde`, onde o protótipo virou uma página web publicada no GitHub Pages.

Abaixo de cada pedido há um resumo do que foi feito.

## Parte 1: chat no Claude (claude.ai)

Os pedidos 1 a 8 não estão copiados palavra por palavra: o resumo vem da seção “Histórico resumido dos pedidos” do `HANDOFF.md`, escrito no fim desse chat. O briefing completo está no commit `633fdab`, em `Ferramentas/molde-placas-handoff/HANDOFF.md` (a pasta foi apagada depois; veja o pedido 12).

### 1. Moldes de SAÍDA e ENTRADA

Dois moldes de 7 × 7 cm, legíveis a 75 cm, com setas grossas, margem de 1 cm e pontilhado, mais um menu no chat para ajustar.

> **Resultado:** molde de **SAÍDA** com setas para baixo dos dois lados da palavra e molde de **ENTRADA** com setas para cima, desenhados em SVG com medidas em mm. Regra de leitura adotada: a altura da letra em mm deve ser pelo menos a distância em cm dividida por 10 (7,5 mm a 75 cm).

### 2. Mesmo tamanho nos dois moldes

Mesmo tamanho de letra e de setas nos dois moldes.

> **Resultado:** o tamanho da letra passou a ser calculado pela palavra mais larga (ENTRADA) e aplicado nas duas; as setas ficaram idênticas.

### 3. Letra sem separação

Fonte sem separação nas partes das letras.

> **Resultado:** a fonte de estêncil foi trocada por uma de letra inteira (Big Shoulders Display). Ficou registrado o aviso de que o miolo de A, D, R, O, B e similares fica solto ao recortar. As fontes de estêncil continuaram como opção.

### 4. Salvar padrão e palavras maiores

Botão de salvar padrão e aumento do tamanho das palavras.

> **Resultado:** botão que grava a configuração no navegador, botões para voltar ao padrão salvo e aos valores originais, e campo de tamanho da palavra em porcentagem do máximo que cabe (50% a 200%).

### 5. Gerar o PDF

Geração do PDF com a configuração escolhida no menu (molde de 9 × 7,1 cm).

> **Resultado:** PDF A4 com os dois moldes e uma régua de 5 cm no rodapé, pedindo para imprimir em 100%. Configuração usada: 9 × 7,1 cm, distância mínima de 0,7 cm do topo e do rodapé, seta de 1,3 cm de largura e haste de 0,3 cm.

### 6. Pontilhado nas formas

Pontilhado nas setas e nas palavras.

> **Resultado:** contorno pontilhado (traço de 1,2 mm e vão de 1,0 mm) nas setas e nas letras, com preenchimento cinza. O traço branco sobre preenchimento preto foi testado e descartado, porque estragava as bordas e o acento.

### 7. Existe algum serviço gratuito parecido?

Pergunta sobre serviços gratuitos que façam a mesma coisa.

> **Resposta:** não existe um que faça tudo. Existem geradores de letras de estêncil, e o Inkscape permite fazer do zero.

### 8. Continuar no Claude Code e publicar

Continuar no Claude Code, publicar para outras pessoas e acrescentar novas funções: mais símbolos no lugar das setas; posição, orientação e direção do símbolo; quantidade de modelos com várias folhas; texto, símbolo e fonte próprios em cada modelo; exportar e importar a configuração.

> **Resultado:** o `HANDOFF.md`, com objetivo, decisões já tomadas, pedidos novos e instruções de entrega, junto com o protótipo (`src/`), os contornos das letras (`data/glyphs.json`) e dois PDFs de exemplo (`samples/`). Tudo isso foi enviado para a pasta `Ferramentas/molde-placas-handoff/`.

## Parte 2: Claude Code (branch `add/ferramenta-molde`)

### 9. Construir a ferramenta

Consulte apenas se necessário o chat dentro do projeto da Turma 12 no chat do claude entitulado "Molde físico SAÍDA e ENTRADA."

Os documentos dentro da pasta ferramentas, já devem ser capazes de contextualizar o suficiente para você fazer um bom trabalho.

Leia o HANDOFF.md presente no caminho ferramentas/molde-placas-handoff e construa a ferramenta descrita.

> **Resultado:** o chat não precisou ser consultado; o `HANDOFF.md` e o protótipo bastaram. Foi criada a pasta `Ferramentas/molde-placas/`, uma página estática (HTML e JavaScript, sem servidor):
>
> - tabela editável com quantos modelos forem necessários, cada um com texto, símbolo, posição, direção, giro, espelhamento, tamanho do símbolo, deslocamento, fonte e cópias;
> - 10 símbolos vetoriais (seta, chevron, X, check, círculo, quadrado, triângulo, estrela, ponto de exclamação e nenhum), a lista sugerida no briefing;
> - paginação automática em folhas A4 e impressão pelo navegador com a folha em milímetros;
> - contornos de A–Z, minúsculas, 0–9, acentos do português e pontuação em 7 fontes, gerados pelo `extract.py` generalizado (`scripts/extrair_glifos.py` e `scripts/fontes.json`);
> - tudo o que o protótipo tinha (mesmo tamanho de letra, aviso de leitura, aviso de miolo solto, pontilhado, salvar padrão), mais exportar e importar a configuração em JSON;
> - 17 testes em Node, README para os alunos, licenças das fontes (todas OFL-1.1) e o workflow `.github/workflows/publicar-ferramentas.yml`, que testa e publica a ferramenta no GitHub Pages.
>
> Verificação: os testes passaram; no PDF gerado pelo navegador, o molde de 7 × 7 cm mediu 70,02 mm e a régua mediu 5 cm; com a configuração de 9 × 7,1 cm, a letra ficou com os mesmos 11,6 mm do protótipo. A Allerta Stencil aparece como “Estêncil clássica”, porque “Allerta” é um nome reservado pela licença. Na `main`, commit `7dd2b48`.

### 10. Rebase da branch e para que serve o GitHub Pages

pode fazer o rebase da branch, você já testou tudo e deu certo né , já configurei a pages, mas não entendi para que isso é necessário...

> **Resultado:** a `main` tinha os mesmos 4 commits que a branch, com outros identificadores e conteúdo idêntico. O rebase sobre a `main` descartou esses 4 e deixou só os 2 commits da ferramenta. Depois, o Helvecio fez o merge na `main` com “rebase and merge”, e os dois commits entraram como `633fdab` e `7dd2b48`. Os arquivos da ferramenta não mudaram e os testes continuaram passando. A branch foi enviada com `--force-with-lease`, que só substitui a versão remota se ninguém tiver enviado nada novo nela.
>
> **Resposta:** foi testado tudo o que dá para testar no ambiente do Claude. Ficaram faltando a impressão em papel, o Firefox e o Safari, e a primeira execução do workflow, que só acontece depois do merge na `main`. Sobre o Pages: o GitHub guarda os arquivos, mas não abre o `index.html` como site. O GitHub Pages transforma os arquivos em um site com endereço próprio, e assim os alunos só abrem o link. A opção **Source: GitHub Actions** faz o Pages aceitar o que o workflow publica. O workflow roda os testes e publica só a pasta da ferramenta.

### 11. A pasta do handoff ainda é necessária? Registrar os prompts

a pasta modelo-handoffs ainda é necessária ?

Atualize a pasta prompts-usados como os chats usados para a criação dessa feature.

> **Resposta:** a ferramenta não depende de `Ferramentas/molde-placas-handoff/`. Nenhum arquivo é lido de lá. O protótipo virou `js/layout.js` e os scripts, e os contornos das letras foram substituídos por `dados/glifos.js`, com resultado conferido como idêntico nas 8 letras antigas. O que a pasta ainda guarda é o histórico: o briefing e os PDFs de exemplo. Ela pode ser apagada sem perda, porque continua no histórico do Git (commit `633fdab`).
>
> **Resultado:** este arquivo.

### 12. Apagar a pasta do handoff

pode apagar a pasta do handoff e ajustar o README

> **Resultado:** a pasta `Ferramentas/molde-placas-handoff/` foi apagada. O README da ferramenta passou a apontar para este arquivo e para a pasta no histórico do Git (commit `633fdab`), onde continuam o briefing, o protótipo e os PDFs de exemplo.
