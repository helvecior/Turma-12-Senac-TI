# Atualizar README principal

O workflow **Atualizar README principal** (`.github/workflows/atualizar-readme-main.yml`) mantém em dia, no [README da turma](../../README.md), os dados que mudam sempre que uma pasta de UC ou de atividade é criada ou apagada:

- quais UCs têm pasta publicada (UC01 a UC16) e o link para cada uma;
- quantas atividades cada UC tem, na linha **Materiais da turma** (ex.: `UC01 — 23 atividades`);
- o detalhamento por tipo, na coluna **Atividades** da tabela de unidades (ex.: `20 tarefas · 2 avaliações · 1 revisão`).

Quem faz o trabalho é o script [`atualizar_readme.py`](./atualizar_readme.py), que usa só a biblioteca padrão do Python 3. O arquivo [`scripts-separados`](./scripts-separados) é o rascunho em Bash que deu origem à ideia e fica como registro.

## Quando ele roda

| Gatilho | Quando acontece |
| --- | --- |
| `push` | Um push na `main` muda alguma pasta `UC*/`, a ementa (`.github/criar-tarefa/ementa.json`), o script ou o próprio workflow. |
| `workflow_run` | O workflow **Criar tarefa** termina com sucesso na `main`. É necessário porque um push feito por um workflow com o `GITHUB_TOKEN` não dispara outros workflows, então o gatilho `push` não veria a tarefa nova. |
| `workflow_dispatch` | Manualmente, em **Actions → Atualizar README principal → Run workflow**. |

Se nada mudou (por exemplo, um push que mexe numa UC sem adicionar nem remover arquivos de atividades), o workflow termina **com sucesso** e sem commit, deixando o aviso de validação "Nenhuma modificação: não foram adicionados ou removidos arquivos de atividades..." no resumo da execução. Esse aviso usa o comando `::notice::` do GitHub Actions, que mostra uma mensagem informativa sem marcar a execução como erro. Quando muda, o commit sai em nome de `github-actions[bot]` com a mensagem `docs: atualiza a lista de UCs e a contagem de atividades no README principal`. Esse commit não dispara o workflow de novo, pelo mesmo motivo do `GITHUB_TOKEN` citado acima.

## Como o script decide o que escrever

1. Para cada código de `UC01` a `UC16`, verifica se a pasta existe na raiz do repositório.
2. Conta as subpastas da UC. Cada subpasta é uma atividade, e o tipo vem do começo do nome: `Tarefa-`, `Atividade-`, `Avaliacao-` ou `Revisao-`. Uma pasta com outro nome entra no total como "outra".
3. O nome de cada UC vem da ementa, a mesma usada pelo workflow **Criar tarefa**. Para corrigir um nome, edite `ementa.json`.
4. O link vai para o `README.md` da UC quando ele existe, ou para a pasta quando não existe.

## Marcadores no README

O script só reescreve o que estiver entre estes comentários, que não aparecem no README renderizado no GitHub:

```markdown
<!-- atualizar-readme:materiais:inicio -->
...linha "Materiais da turma"...
<!-- atualizar-readme:materiais:fim -->

<!-- atualizar-readme:unidades:inicio -->
...tabela das unidades curriculares...
<!-- atualizar-readme:unidades:fim -->
```

Qualquer texto fora dos marcadores pode ser editado à vontade. Uma edição manual dentro deles é desfeita na próxima execução. Se um marcador for apagado, o workflow falha com uma mensagem dizendo qual está faltando.

## Rodar no próprio computador

Na raiz do repositório:

```bash
python3 .github/atualizar-readme-main/atualizar_readme.py              # atualiza o README.md
python3 .github/atualizar-readme-main/atualizar_readme.py --verificar  # só confere, sem alterar
```

Com `--verificar`, o script termina com erro quando o README está desatualizado, o que serve para conferir antes de abrir um pull request.
