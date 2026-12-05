# Licenças das fontes

O arquivo `dados/glifos.js` guarda os **contornos das letras** (caminhos SVG) extraídos das fontes abaixo pelo script `scripts/extrair_glifos.py`. Ele não é um arquivo de fonte e não é instalado no computador; serve só para desenhar o molde igual na tela e no PDF.

Todas as fontes usam a **SIL Open Font License 1.1** (OFL-1.1), que permite usar, estudar, modificar e redistribuir, inclusive em material escolar e comercial, desde que a licença acompanhe os arquivos. O texto completo de cada licença, copiado do pacote npm de origem, está nesta pasta.

Conferido em 5 de dezembro de 2026, nos pacotes `@fontsource/*` versão 5.3.0 (campo `license` do `package.json`, arquivo `LICENSE` e `metadata.json` de cada pacote).

| Nome na ferramenta | Fonte original e estilo | Pacote npm | Titular dos direitos (como consta no pacote) | Licença |
| --- | --- | --- | --- | --- |
| Big Shoulders Display (estreita, letra maior) | Big Shoulders Display, peso 900 | `@fontsource/big-shoulders-display` | Google Inc. | [OFL-1.1](OFL-big-shoulders-display.txt) |
| Oswald (estreita) | Oswald, peso 700 | `@fontsource/oswald` | The Oswald Project Authors (github.com/googlefonts/OswaldFont) | [OFL-1.1](OFL-oswald.txt) |
| Bebas Neue (estreita) | Bebas Neue, peso 400 | `@fontsource/bebas-neue` | The Bebas Neue Project Authors (github.com/dharmatype/Bebas-Neue) | [OFL-1.1](OFL-bebas-neue.txt) |
| Big Shoulders Stencil (estêncil) | Big Shoulders Stencil Display, peso 900 | `@fontsource/big-shoulders-stencil-display` | Google Inc. | [OFL-1.1](OFL-big-shoulders-stencil-display.txt) |
| Estêncil clássica (derivada da Allerta Stencil) | Allerta Stencil, peso 400 | `@fontsource/allerta-stencil` | Matt McInerney, 2009, com o nome reservado “Allerta” | [OFL-1.1](OFL-allerta-stencil.txt) |
| Saira Stencil One (estêncil) | Saira Stencil One, peso 400 | `@fontsource/saira-stencil-one` | The Saira Stencil Project Authors (github.com/Omnibus-Type/Saira) | [OFL-1.1](OFL-saira-stencil-one.txt) |
| Black Ops One (estêncil) | Black Ops One, peso 400 | `@fontsource/black-ops-one` | Conforme o arquivo LICENSE do pacote: “The PinyonScript Project Authors” (github.com/SorkinType/Black-Ops) | [OFL-1.1](OFL-black-ops-one.txt) |

## Observações

- **Nome reservado.** A Allerta Stencil tem o nome reservado “Allerta”. A OFL proíbe que uma versão modificada use esse nome como nome principal. Como os contornos extraídos são um recorte da fonte, a ferramenta a chama de “Estêncil clássica” e cita a origem apenas como crédito.
- **Titulares.** Os pacotes da Big Shoulders trazem só “Google Inc.” como titular, e o da Black Ops One cita “PinyonScript Project Authors” com o endereço do projeto Black Ops. Os nomes foram mantidos como estão nos pacotes; se for preciso citar a autoria com precisão, confira no repositório de cada projeto.
- **Caracteres que faltam.** A Allerta Stencil não tem `#`, `°`, `º`, `ª` e `_`. A ferramenta avisa e ignora esses caracteres quando essa fonte é escolhida.
