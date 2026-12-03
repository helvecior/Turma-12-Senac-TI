# Processos do workflow "Criar tarefa"

Este documento explica, etapa por etapa, o que acontece quando alguém executa o workflow **Criar tarefa** (`.github/workflows/createUCdirectory.yml`). Os arquivos que ele usa ficam todos nesta pasta, `.github/criar-tarefa/`. Para configurar o token e as variáveis, veja o [LEIAME.md](./LEIAME.md).

## Visão geral

```mermaid
flowchart TD
    A[Professor preenche o formulário<br/>Actions → Run workflow] --> B[1. Baixar o repositório]
    B --> C{Copilot marcado<br/>e Tema preenchido?}
    C -- sim --> D[2. Preparar o Node.js<br/>3. Instalar o Copilot CLI]
    C -- não --> E
    D --> E[4. gerar_tarefa.py:<br/>valida UC e número]
    E --> F[Cria UCxx/Tarefa-xx com<br/>Materiais, Entregas e README do modelo]
    F --> G{Tema, indicadores na ementa<br/>e secret COPILOT_GITHUB_TOKEN?}
    G -- não --> L[README fica só com o modelo<br/>pré-preenchido]
    G -- sim --> H[Copilot CLI edita o README]
    H --> I{Conferência automática<br/>passou?}
    I -- sim --> K[README pronto]
    I -- não, restam tentativas --> J[Pede ao Copilot que<br/>corrija as pendências]
    J --> H
    I -- não, acabaram as tentativas --> M[README com comentário<br/>'Revisar antes de publicar']
    K --> N[5. Commit e push da pasta da tarefa]
    L --> N
    M --> N
```

## Antes de executar: o formulário

O workflow só roda manualmente (`workflow_dispatch`). Na aba **Actions → Criar tarefa → Run workflow**, o formulário pede:

| Campo | Obrigatório | Uso |
| --- | --- | --- |
| Branch | sim | Branch onde a tarefa será publicada (normalmente `main`). |
| UC | sim | Unidade curricular, de `UC01` a `UC16`. |
| Número da tarefa | sim | Dois dígitos, de `01` a `99`. |
| Tema | não | Assunto da atividade. Sem ele, o Copilot não é usado. |
| Instruções | não | Ambiente, ferramentas, etapas, regras e forma de entrega. |
| Referências | não | Até 3 links. São os únicos endereços que o Copilot pode abrir. |
| Preencher o README com o GitHub Copilot CLI | não (marcado) | Desmarque para criar só o modelo. |
| De quem é o token do Copilot a usar | não (`Helvecio`) | Nome da pessoa dona do token (ex.: `Helvecio`, `Antonio`). Define de qual conta saem os créditos gastos. |

Execuções na mesma branch entram numa fila (`concurrency`), para que duas tarefas criadas ao mesmo tempo não disputem o push.

## Etapa 1 — Baixar o repositório

`actions/checkout` baixa a branch escolhida para o runner (uma máquina Ubuntu temporária do GitHub). Tudo o que vem depois acontece nessa cópia.

## Etapas 2 e 3 — Preparar o Node.js e instalar o Copilot CLI

Só rodam quando a opção do Copilot está marcada **e** o Tema foi preenchido.

- `actions/setup-node` disponibiliza o Node.js 22.
- `npm install --global @github/copilot` instala o comando `copilot`. A versão vem da variável `COPILOT_CLI_VERSAO` (padrão: a mais recente) e é mostrada no log com `copilot --version`.

## Etapa 4 — Criar a pasta e preencher o README (`gerar_tarefa.py`)

O script `.github/criar-tarefa/gerar_tarefa.py` faz todo o trabalho desta etapa.

### 4.1 Validar o formulário

- A UC precisa estar entre `UC01` e `UC16` e o número precisa ter dois dígitos (`01` a `99`).
- Se `UCxx/Tarefa-xx` já existir, a execução para com erro, sem alterar nada.

### 4.2 Criar a pasta com o README do modelo

1. Lê `ementa.json` e busca a UC escolhida (nome, carga horária, indicadores e orientações metodológicas).
2. Lê `MODELO-README.md` e troca os campos `{{ UC }}`, `{{ NUMERO }}`, `{{ NOME_UC }}` e `{{ CARGA_HORARIA }}`.
3. Cria `UCxx/Tarefa-xx/` do zero, com `Materiais/.gitkeep`, `Entregas/.gitkeep` e o `README.md` pré-preenchido. Os arquivos `.gitkeep` existem só para o Git registrar as pastas vazias. A pasta da UC é criada se ainda não existir. A tarefa é montada numa pasta temporária e só aparece com o nome final quando está completa.

A partir daqui a pasta já existe com o modelo. Se o Copilot não puder ser usado, é esse README que será publicado.

### 4.3 Decidir se o Copilot entra

O Copilot só é chamado quando **todas** as condições abaixo são verdadeiras. Caso contrário, o motivo aparece no resumo da execução:

| Condição | Motivo exibido quando falta |
| --- | --- |
| Opção do Copilot marcada | `opção do Copilot desmarcada no formulário` |
| Tema preenchido | `campo Tema não preenchido` |
| UC com indicadores em `ementa.json` | `UCxx sem indicadores em .github/criar-tarefa/ementa.json` |
| Secret `COPILOT_TOKEN_<NOME>` da pessoa escolhida configurado (ex.: `COPILOT_TOKEN_ANTONIO`) | `token de ... escolhido, mas o secret ... não está configurado` |

### 4.4 Montar o pedido ao Copilot

O pedido é um texto único que junta:

1. As regras de `instrucoes-copilot.md` (o que pode fazer, estrutura e conteúdo do roteiro).
2. O caminho do README a editar.
3. A UC, com **todos** os indicadores oficiais numerados e as orientações metodológicas do Plano de Curso.
4. O tema, as instruções do professor e os links de referência.
5. Nas tentativas seguintes, a lista de **correções obrigatórias** apontadas pela conferência.

### 4.5 Executar o Copilot CLI

O script roda, na raiz do repositório:

```bash
copilot -p "<pedido>" \
  --no-color --no-ask-user --no-auto-update \
  --disable-builtin-mcps \
  --allow-tool="write(<caminho>/UCxx/Tarefa-xx/README.md)" \
  --deny-tool=shell --deny-tool=memory \
  --secret-env-vars=COPILOT_GITHUB_TOKEN \
  --available-tools view create edit apply_patch web_fetch \
  --allow-url=<domínio de cada referência> \
  --model <modelo>          # só se COPILOT_MODELOS estiver definida
```

- `-p` executa o pedido em modo não interativo e encerra ao terminar.
- O Copilot se autentica com o token da pessoa escolhida no formulário. O workflow lê só o secret dessa pessoa (`COPILOT_TOKEN_<NOME>`) e o entrega como `COPILOT_GITHUB_TOKEN`; os tokens das outras pessoas nem chegam à execução. O `GITHUB_TOKEN` do workflow é retirado do ambiente do Copilot para não ser usado por engano. O nome da pessoa aparece no log, no resumo e na mensagem do commit (ex.: `· token de Antonio`).
- Ele lê o README, escreve o roteiro **no próprio arquivo** e não pode rodar comandos, gravar outros arquivos nem usar a API do GitHub.
- `--available-tools` deixa o modelo enxergar só as ferramentas de ler, criar/editar arquivo e abrir link. Como a descrição das ferramentas é reenviada a cada chamada ao modelo, esconder as que não são usadas reduz o consumo de créditos. A lista pode ser trocada pela variável `COPILOT_FERRAMENTAS`.
- A saída do Copilot (incluindo o consumo de requisições) aparece no log, dentro de um grupo recolhível `[Copilot CLI · modelo] tentativa N`.
- Cada execução tem limite de 10 minutos.

Depois de cada execução, qualquer arquivo que não seja `README.md`, `Materiais/.gitkeep` ou `Entregas/.gitkeep` é apagado da pasta da tarefa.

### 4.6 Ajustar e conferir o resultado

Correções automáticas, sempre aplicadas:

- A primeira linha volta a ser `# **TAREFA xx - UCxx**` e a linha da UC volta ao texto oficial.
- O texto de cada indicador citado é trocado pelo texto oficial da ementa (o Copilot só escolhe **quais** indicadores usar).

Conferência:

- Todas as seções do modelo estão presentes e o cabeçalho da matriz está intacto.
- Não sobrou nenhum `[texto entre colchetes]` do modelo nem campo `{{ }}`.
- Há pelo menos um indicador listado, todos existem na UC e a matriz só cita indicadores listados.

### 4.7 Novas tentativas e plano B

| Situação | O que o script faz |
| --- | --- |
| Conferência aprovada | Encerra com o README pronto. |
| Conferência com pendências | Pede ao Copilot que corrija o mesmo arquivo, até `COPILOT_TENTATIVAS` pedidos (padrão: 2). Fica com a versão que teve menos pendências. |
| Copilot não alterou o arquivo | Conta como tentativa e pede de novo, avisando que o arquivo deve ser editado. |
| Copilot terminou com erro (token, cota, modelo, tempo) | Passa para o próximo modelo de `COPILOT_MODELOS`, se houver, começando do modelo limpo. |
| Nenhum resultado aproveitável | Restaura o README do modelo pré-preenchido. |
| Resultado com pendências que sobraram | Publica com `<!-- Revisar antes de publicar: ... -->` no topo e lista as pendências no resumo. |

Quando um modelo já produziu um rascunho, o script não tenta os modelos seguintes, para economizar a cota do Copilot.

### 4.8 Informar o resultado

- **Resumo da execução** (página da execução no Actions): pasta criada, quem preencheu o README e pendências.
- **Saídas da etapa** para a publicação: `destino` (`UCxx/Tarefa-xx`) e `mensagem` do commit, por exemplo `Criada a tarefa 03 na UC05 (README pelo Copilot CLI · modelo padrão · token de Helvecio)`.

## Etapa 5 — Publicar a tarefa

O próprio workflow, não o Copilot, publica o resultado como `github-actions[bot]`:

1. `git add -- UCxx/Tarefa-xx` (só a pasta da tarefa entra no commit).
2. `git commit` com a mensagem gerada na etapa 4.
3. `git pull --rebase` para incorporar commits que chegaram durante a execução.
4. `git push` para a branch escolhida no formulário.

A permissão `contents: write` do workflow é o que autoriza esse push.

## Depois da execução

1. Abra a execução no Actions e confira a marca verde e o resumo.
2. Na aba **Code**, abra `UCxx/Tarefa-xx/README.md` e revise o roteiro. Se houver o comentário `Revisar antes de publicar`, corrija os itens e apague o comentário.
3. Coloque enunciados e arquivos de apoio em `Materiais/`.
4. Atualize o índice da UC (`UCxx/README.md`) e, se for a primeira tarefa da unidade, o índice do README principal.
