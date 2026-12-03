# Preenchimento do README das tarefas com o GitHub Copilot CLI

O workflow **Criar tarefa** (`.github/workflows/createUCdirectory.yml`) cria `UCxx/Tarefa-xx/` com `Materiais/`, `Entregas/` e um `README.md` baseado em [`MODELO-README.md`](./MODELO-README.md). Todos os arquivos que ele usa ficam nesta pasta, `.github/criar-tarefa/`. Quando o campo **Tema** é preenchido, o workflow instala o **GitHub Copilot CLI** no runner e pede a ele que edite o README da nova tarefa, preenchendo o modelo com a atividade descrita.

Esta versão substitui a anterior, que chamava APIs de IA (GitHub Models, Gemini, OpenAI) com chaves próprias. Agora não há chave de API de nenhum serviço: o Copilot usa a **assinatura do Copilot da sua conta do GitHub**.

> O passo a passo de tudo o que acontece em uma execução está em [PROCESSOS-WORKFLOW.md](./PROCESSOS-WORKFLOW.md).

## Configuração (uma vez só)

### 1. Pré-requisitos

- Uma conta do GitHub com um plano do **GitHub Copilot** que inclua o Copilot CLI. Se a conta pertencer a uma organização, o administrador não pode ter desativado o Copilot CLI nas políticas.
- Cada execução com Tema consome **requisições premium (ou créditos de IA)** da cota mensal dessa conta: uma por pedido ao Copilot, e o workflow faz no máximo `COPILOT_TENTATIVAS` pedidos por tarefa (padrão: 2).

### 2. Criar o token de acesso ao Copilot

O `GITHUB_TOKEN` automático do GitHub Actions **não** dá acesso ao Copilot. É preciso um token pessoal *fine-grained* da conta que tem o Copilot. Tokens clássicos (`ghp_...`) não são aceitos pelo Copilot CLI.

1. Abra **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** (ou o link direto `https://github.com/settings/personal-access-tokens/new`).
2. Dê um nome (ex.: `copilot-workflow-turma12`) e uma validade.
3. Em **Resource owner**, deixe a sua conta pessoal. Em **Repository access**, escolha **Public repositories** (o Copilot não precisa de acesso a nenhum repositório: a pasta já foi baixada pelo workflow).
4. Em **Permissions → Account permissions**, defina **Copilot Requests** como **Read-only**. Não marque mais nada.
5. Gere o token e copie o valor (`github_pat_...`).

### 3. Guardar o token no repositório

1. No repositório da turma, abra **Settings → Secrets and variables → Actions → Secrets**.
2. Clique em **New repository secret**, use o nome **`COPILOT_GITHUB_TOKEN`** e cole o valor.

Sem esse secret o workflow continua funcionando: a pasta é criada só com o modelo e o resumo da execução avisa que o Copilot não foi usado.

### 4. Variáveis opcionais

Em **Settings → Secrets and variables → Actions → Variables** (nenhuma é obrigatória):

| Variável | Para que serve | Exemplo |
| --- | --- | --- |
| `COPILOT_MODELOS` | Modelo(s) do Copilot, separados por vírgula, tentados em ordem quando o anterior falha. Vazio: modelo padrão do Copilot CLI. | `claude-sonnet-4.5,gpt-5` |
| `COPILOT_TENTATIVAS` | Quantos pedidos de correção o workflow pode fazer por modelo se o README sair com pendências. | `2` |
| `COPILOT_CLI_VERSAO` | Versão do pacote `@github/copilot` instalado no runner. Vazio: a mais recente. Fixe uma versão se uma atualização da CLI quebrar algo. | `1.0.120` |

Os nomes de modelo aceitos mudam com o tempo e dependem do seu plano. Para consultá-los, rode `copilot` no seu computador e use o comando `/model`.

## Como usar

**Actions → Criar tarefa → Run workflow** e preencha:

| Campo | Exemplo |
| --- | --- |
| UC / Número | `UC05` / `03` |
| Tema | `Montagem de rede local com switch e IPv4 estático` |
| Instruções | `Três PCs por bancada, switch não gerenciável, cabos T568B feitos pelos alunos, IPs 192.168.10.x, validar com ping. Entrega por Pull Request com prints.` |
| Referências | `https://link-1 https://link-2` (opcional, até 3) |
| Preencher o README com o GitHub Copilot CLI | marcado |

Quanto mais concretas as instruções (ambiente, ferramentas, versões, caminhos de rede, forma de entrega), melhor o roteiro. O Copilot foi orientado a **não inventar** IPs, caminhos, arquivos ou links que você não informou.

Sem Tema, ou com a opção do Copilot desmarcada, a pasta é criada só com o modelo (UC, número, nome e carga horária já preenchidos), como na primeira versão do workflow. Nesse caso o Copilot CLI nem é instalado.

## O que é preenchido por quem

| Parte do README | Origem |
| --- | --- |
| Título `TAREFA xx - UCxx`, nome e carga horária da UC | Script, a partir de `ementa.json` |
| Texto dos indicadores | Copilot escolhe **quais**; o script substitui pelo **texto oficial** da ementa |
| Título, objetivo, etapas, entrega e matriz | Copilot, a partir do tema, das instruções, das referências e das orientações metodológicas da UC |

Depois que o Copilot edita o arquivo, o script confere o resultado: seções do modelo presentes, nenhum `[colchete]` sobrando, nenhum indicador fora da UC e matriz coerente com os indicadores listados. Se algo falhar, pede ao Copilot que corrija o mesmo arquivo. Se ainda restar pendência, o README é publicado com um comentário oculto `<!-- Revisar antes de publicar: ... -->` no topo e a lista aparece no resumo da execução.

## Segurança: o que o Copilot pode fazer no runner

O Copilot CLI roda em modo não interativo (`copilot -p`) com permissões mínimas:

| Permissão | Situação |
| --- | --- |
| Escrever arquivos | Só o `README.md` da nova tarefa (`--allow-tool=write(.../README.md)`) |
| Comandos de terminal | Bloqueados (`--deny-tool=shell`) |
| Acesso à internet | Só os domínios dos links informados em **Referências** (`--allow-url`) |
| Servidor MCP do GitHub | Desligado (`--disable-builtin-mcps`): o Copilot não abre issues, PRs nem commits |
| Token | Escondido das ferramentas (`--secret-env-vars`). O commit e o push são feitos pelo próprio workflow, não pelo Copilot. |

Se o Copilot criar qualquer outro arquivo na pasta da tarefa, o script o apaga antes do commit, e só a pasta da tarefa entra no commit.

## Copilot CLI × aba Agents

A aba **Agents** do repositório (sessões do *Copilot coding agent*) é outro recurso: lá você descreve uma tarefa e o Copilot trabalha numa branch própria e abre um pull request para revisão. O workflow desta pasta não usa essa aba: ele roda o **Copilot CLI** dentro da execução do GitHub Actions, a partir do formulário **Run workflow**, e publica a tarefa direto na branch escolhida. Os dois usam a mesma assinatura do Copilot. Se preferir revisar cada README num pull request, a aba Agents pode ser usada manualmente com um pedido como "preencha o README de UC05/Tarefa-03 seguindo .github/criar-tarefa/instrucoes-copilot.md".

## Arquivos

Fora o arquivo do workflow, que o GitHub exige em `.github/workflows/`, tudo fica em `.github/criar-tarefa/`:

| Arquivo | Para que serve | Quando editar |
| --- | --- | --- |
| `.github/workflows/createUCdirectory.yml` | Formulário, instalação do Copilot CLI, execução do script e publicação | Para mudar campos do formulário ou etapas |
| `MODELO-README.md` | Estrutura do README de cada tarefa | Para mudar seções ou textos fixos. O script lê os títulos daqui, não é preciso mexer no Python. |
| `ementa.json` | Nome, horas, indicadores e orientações das 16 UCs, extraídos do Plano de Curso (`Materiais/Arquivos do Curso/`) | Quando o Plano de Curso mudar |
| `instrucoes-copilot.md` | Regras de operação e de redação dadas ao Copilot | Para ajustar estilo, nível de detalhe ou regras pedagógicas |
| `gerar_tarefa.py` | Cria a pasta, monta o pedido, chama o Copilot CLI e confere o resultado (só biblioteca padrão do Python) | Raramente |
| `LEIAME.md` | Este guia de configuração | Quando a configuração mudar |
| `PROCESSOS-WORKFLOW.md` | Explicação do passo a passo do workflow | Quando o workflow mudar |

As pastas `Materiais/` e `Entregas/` de cada tarefa são criadas pelo script; não há uma pasta-modelo para copiar.

## Limites conhecidos

- O Copilot só acessa na internet os links informados em **Referências**. O restante do conteúdo técnico vem do conhecimento do modelo e das suas instruções.
- Ao esgotar a cota mensal do Copilot da conta do token, o Copilot CLI falha e a pasta é criada só com o modelo.
- O token *fine-grained* expira na data escolhida. Quando expirar, gere outro e atualize o secret `COPILOT_GITHUB_TOKEN`.
- O README gerado é um rascunho de qualidade: revise antes de divulgar para a turma.

## Problemas comuns

| O que aparece no log | Causa provável | O que fazer |
| --- | --- | --- |
| `secret COPILOT_GITHUB_TOKEN não configurado` | Secret ausente ou com outro nome | Siga a seção [Guardar o token](#3-guardar-o-token-no-repositório). |
| `Authentication token found but could not be validated` ou `o Copilot CLI terminou com código 1` | Token expirado, clássico, sem a permissão **Copilot Requests** ou conta sem Copilot | Gere um novo token *fine-grained* com a permissão correta. |
| Erro citando o modelo | Nome de modelo inexistente ou fora do seu plano em `COPILOT_MODELOS` | Apague a variável para usar o modelo padrão ou corrija o nome. |
| `o Copilot não alterou o README` | O modelo respondeu sem editar o arquivo | Execute de novo; se persistir, troque o modelo em `COPILOT_MODELOS`. |
| `Arquivo inesperado removido` | O Copilot tentou criar outro arquivo | Nada: o script já descartou o arquivo. |
