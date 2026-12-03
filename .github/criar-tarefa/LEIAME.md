# Preenchimento do README das tarefas com o GitHub Copilot CLI

O workflow **Criar tarefa** (`.github/workflows/createUCdirectory.yml`) cria `UCxx/Tarefa-xx/` com `Materiais/`, `Entregas/` e um `README.md` baseado em [`MODELO-README.md`](./MODELO-README.md). Todos os arquivos que ele usa ficam nesta pasta, `.github/criar-tarefa/`. Quando o campo **Tema** é preenchido, o workflow instala o **GitHub Copilot CLI** no runner e pede a ele que edite o README da nova tarefa, preenchendo o modelo com a atividade descrita.

Esta versão substitui a anterior, que chamava APIs de IA (GitHub Models, Gemini, OpenAI) com chaves próprias. Agora não há chave de API de nenhum serviço: o Copilot usa a **assinatura do Copilot da sua conta do GitHub**.

> O passo a passo de tudo o que acontece em uma execução está em [PROCESSOS-WORKFLOW.md](./PROCESSOS-WORKFLOW.md).

## Configuração (uma vez só)

### 1. Pré-requisitos

- Uma conta do GitHub com um plano do **GitHub Copilot** que inclua o Copilot CLI. Se a conta pertencer a uma organização, o administrador não pode ter desativado o Copilot CLI nas políticas.
- Cada execução com Tema consome **requisições premium (ou créditos de IA)** da cota mensal da conta dona do token escolhido no formulário: uma por pedido ao Copilot, e o workflow faz no máximo `COPILOT_TENTATIVAS` pedidos por tarefa (padrão: 2).

### 2. Criar o token de acesso ao Copilot

O workflow aceita tokens de várias pessoas, e quem executa escolhe no formulário de quem é o token usado. Cada pessoa tem um nome na lista do formulário e um secret com o token dela:

| Nome no formulário | Secret com o token | Quem é |
| --- | --- | --- |
| `Helvecio` (padrão) | `COPILOT_TOKEN_HELVECIO` | Dono do repositório |
| `Antonio` | `COPILOT_TOKEN_ANTONIO` | Professor |

Para acrescentar mais pessoas, veja [Acrescentar outra pessoa](#5-acrescentar-outra-pessoa). Cada dono de token cria o seu, com os passos abaixo, na própria conta.

O `GITHUB_TOKEN` automático do GitHub Actions **não** dá acesso ao Copilot. É preciso um token pessoal *fine-grained* da conta que tem o Copilot. Tokens clássicos (`ghp_...`) não são aceitos pelo Copilot CLI.

1. Abra **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** (ou o link direto `https://github.com/settings/personal-access-tokens/new`).
2. Dê um nome (ex.: `copilot-workflow-turma12`) e uma validade.
3. Em **Resource owner**, deixe a sua conta pessoal. Em **Repository access**, escolha **Public repositories** (o Copilot não precisa de acesso a nenhum repositório: a pasta já foi baixada pelo workflow).
4. Em **Permissions → Account permissions**, defina **Copilot Requests** como **Read-only**. Não marque mais nada.
5. Gere o token e copie o valor (`github_pat_...`).

### 3. Guardar o token no repositório

1. No repositório da turma, abra **Settings → Secrets and variables → Actions → Secrets**.
2. Clique em **New repository secret**, use o nome **`COPILOT_TOKEN_`** seguido do nome da pessoa em maiúsculas (ex.: **`COPILOT_TOKEN_HELVECIO`**, **`COPILOT_TOKEN_ANTONIO`**) e cole o valor do token dela.

Num repositório pessoal, só o dono do repositório consegue criar secrets. Quem não é o dono gera o token na própria conta e o entrega ao dono para cadastrar. Depois de salvo, o valor de um secret não pode mais ser visto por ninguém, nem pelo dono: só substituído ou apagado.

Se o secret da pessoa escolhida não existir, o workflow continua funcionando: a pasta é criada só com o modelo e o resumo da execução avisa qual secret está faltando.

> **Atenção:** qualquer pessoa com permissão de escrita no repositório consegue executar o workflow e escolher o token de qualquer pessoa da lista. Os créditos gastos saem da conta dona do token escolhido.

### 4. Variáveis opcionais

Em **Settings → Secrets and variables → Actions → Variables** (nenhuma é obrigatória):

| Variável | Para que serve | Exemplo |
| --- | --- | --- |
| `COPILOT_MODELOS` | Modelo(s) do Copilot, separados por vírgula, tentados em ordem quando o anterior falha. Vazio: modelo padrão do Copilot CLI. | `claude-sonnet-4.5,gpt-5` |
| `COPILOT_TENTATIVAS` | Quantos pedidos de correção o workflow pode fazer por modelo se o README sair com pendências. | `2` |
| `COPILOT_FERRAMENTAS` | Ferramentas que o Copilot enxerga, separadas por vírgula. Vazio: só as de ler e escrever arquivos e abrir links (`view,create,edit,apply_patch,web_fetch`). Use `*` para liberar todas, se uma versão nova da CLI renomear alguma delas. | `*` |
| `COPILOT_CLI_VERSAO` | Versão do pacote `@github/copilot` instalado no runner. Vazio: a mais recente. Fixe uma versão se uma atualização da CLI quebrar algo. | `1.0.120` |

Os nomes de modelo aceitos mudam com o tempo e dependem do seu plano. Para consultá-los, rode `copilot` no seu computador e use o comando `/model`.

### 5. Acrescentar outra pessoa

São duas mudanças, e nenhuma delas mexe no script:

1. **O nome, no formulário.** Em `.github/workflows/createUCdirectory.yml`, no campo `Conta_Copilot`, acrescente o nome na lista `options`. Use só letras sem acento, números e `_`, sem espaços (ex.: `Maria`, `Maria_Silva`). Para mudar quem vem marcado por padrão, troque o `default`.

   ```yaml
         Conta_Copilot:
           ...
           default: Helvecio
           options:
             - Helvecio
             - Antonio
             - Maria
   ```

2. **O token, num secret.** Crie o secret `COPILOT_TOKEN_` + o nome em maiúsculas (no exemplo, `COPILOT_TOKEN_MARIA`) com o token da pessoa, como na seção [Guardar o token](#3-guardar-o-token-no-repositório).

O valor do token **nunca** vai no arquivo do workflow: o arquivo é público e só guarda o nome da pessoa. O workflow encontra o secret pelo nome escolhido no formulário (`secrets[format('COPILOT_TOKEN_{0}', inputs.Conta_Copilot)]`).

Para tirar uma pessoa, apague o nome da lista e o secret dela.

> O formulário do botão **Run workflow** mostra os campos do arquivo do workflow da branch escolhida em **Use workflow from**. Um nome acrescentado só nesta branch aparece na lista quando ela é selecionada.

## Como usar

Use o workflow **Criar tarefa** sempre que a turma precisar de uma nova tarefa. A primeira tarefa de uma UC também cria a pasta da unidade. Para executar o workflow, entre no GitHub com uma conta que tenha permissão de escrita no repositório.

### 1. Abrir o formulário

1. Abra a aba **Actions** no topo do repositório.
2. Na barra lateral esquerda, selecione **Criar tarefa**. Você também pode [abrir o workflow diretamente](https://github.com/helvecior/Turma-12-Senac-TI/actions/workflows/createUCdirectory.yml).
3. Acima da lista de execuções, clique em **Run workflow** (Executar fluxo de trabalho). Esse primeiro clique abre o formulário.

### 2. Preencher o formulário

| Campo | O que selecionar ou digitar | Exemplo |
| --- | --- | --- |
| **Branch** | Escolha `main` para publicar a tarefa na branch principal da turma. | `main` |
| **Em qual UC deseja criar a tarefa?** | Selecione a unidade, de `UC01` a `UC16`. Pode ser uma UC cuja pasta ainda será criada. | `UC05` |
| **Número da tarefa** | Número da atividade com dois dígitos, de `01` a `99`. | `03` |
| **Tema da tarefa** | Opcional. Assunto da atividade. Deixe vazio para criar só o modelo do README. | `Montagem de rede local com switch e IPv4 estático` |
| **O que os alunos devem fazer** | Opcional. Ambiente, ferramentas, etapas, regras e forma de entrega. | `Três PCs por bancada, switch não gerenciável, cabos T568B feitos pelos alunos, IPs 192.168.10.x, validar com ping. Entrega por Pull Request com prints.` |
| **Links de fontes/documentos de apoio** | Opcional. Até 3 links separados por espaço. São os únicos endereços que o Copilot pode abrir. | `https://link-1 https://link-2` |
| **Preencher o README com o GitHub Copilot CLI** | Deixe marcado para o Copilot escrever o roteiro. Desmarque para criar só o modelo. | marcado |
| **De quem é o token do Copilot a usar** | Nome da pessoa dona do token. O workflow usa o secret `COPILOT_TOKEN_<NOME>` dela, e os créditos saem da cota dessa pessoa. | `Helvecio` |

Quanto mais concretas as instruções (ambiente, ferramentas, versões, caminhos de rede, forma de entrega), melhor o roteiro. O Copilot foi orientado a **não inventar** IPs, caminhos, arquivos ou links que você não informou.

Confira os campos e clique no botão **Run workflow** dentro do formulário. Com os valores do exemplo, o GitHub cria `UC05/Tarefa-03/` com `Materiais/`, `Entregas/` e o `README.md`. Se a pasta `UC05/` já existir, a nova tarefa entra ao lado das anteriores. O próprio workflow faz o commit e o push.

Sem Tema, ou com a opção do Copilot desmarcada, o README sai só com o modelo (UC, número, nome e carga horária já preenchidos) para completar à mão. Nesse caso o Copilot CLI nem é instalado.

### 3. Conferir a execução e usar a pasta

1. Na página do workflow, abra a execução que acabou de iniciar e aguarde a marca verde de sucesso. O resumo da execução diz quem preencheu o README e se ficaram pendências.
2. Volte à aba **Code**, selecione a mesma branch e abra a UC e a tarefa. No exemplo, o caminho é **UC05 → Tarefa-03**.
3. Revise o `README.md` gerado. Se houver um comentário `Revisar antes de publicar` no topo, corrija os itens apontados e apague o comentário.
4. Coloque enunciados e arquivos de apoio em **Materiais** e os trabalhos dos alunos em **Entregas**. O arquivo oculto `.gitkeep` permite que o Git registre cada subpasta antes da chegada dos primeiros documentos.
5. Atualize o índice da UC (`UCxx/README.md`) com o nome e o link da tarefa. Se for a primeira atividade da unidade, crie o `README.md` da UC e vincule a nova unidade na tabela do README principal. Os índices são mantidos pela turma.

Se algo não sair como esperado, veja [Problemas comuns](#problemas-comuns).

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
| Ferramentas visíveis | Só ler arquivo, criar/editar arquivo e abrir link (`--available-tools`). As demais nem são apresentadas ao modelo, o que também reduz o consumo de créditos. |
| Token | O Copilot recebe só o token da conta escolhida; o da outra conta e o `GITHUB_TOKEN` do workflow ficam fora do ambiente dele. O token também fica escondido das ferramentas (`--secret-env-vars`). O commit e o push são feitos pelo próprio workflow, não pelo Copilot. |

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
- Ao esgotar a cota mensal do Copilot da conta do token escolhido, o Copilot CLI falha e a pasta é criada só com o modelo. O workflow não troca sozinho para o outro token: execute de novo escolhendo a outra conta (apague antes a pasta criada ou use outro número).
- O token *fine-grained* expira na data escolhida. Quando expirar, gere outro e atualize o secret `COPILOT_GITHUB_TOKEN`.
- O README gerado é um rascunho de qualidade: revise antes de divulgar para a turma.

## Problemas comuns

| O que você vê | Causa provável | O que fazer |
| --- | --- | --- |
| O botão **Run workflow** não aparece | Outro workflow aberto ou conta sem acesso de escrita | Abra **Criar tarefa** na lateral de **Actions** e confira suas permissões no repositório. |
| A execução mostra um **× vermelho** | Alguma etapa falhou | Abra a execução, clique em **criar-tarefa** e expanda a etapa marcada em vermelho para ler a mensagem. |
| `A pasta UCxx/Tarefa-xx já existe` | Número já usado nessa UC | Abra a pasta pela aba **Code** para acrescentar o material, ou execute de novo com outro número. |
| `Informe um número de 01 a 99, usando dois dígitos` | Número com um dígito ou fora do intervalo | Abra o formulário de novo e use, por exemplo, `03`. |
| README saiu só com o modelo, sem roteiro | Ver o motivo no resumo da execução | Confira as linhas abaixo. |
| `token de ... escolhido, mas o secret ... não está configurado` | O secret da pessoa escolhida no formulário está ausente ou com outro nome | Crie o secret com o nome exato indicado na mensagem ([Guardar o token](#3-guardar-o-token-no-repositório)) ou execute de novo escolhendo outra pessoa. |
| `Nome inválido na lista de tokens do Copilot` | Nome com acento ou espaço na lista `options` do workflow | Corrija o nome (ex.: `Antonio`, `Maria_Silva`). |
| `Authentication token found but could not be validated` ou `o Copilot CLI terminou com código 1` | Token expirado, clássico, sem a permissão **Copilot Requests** ou conta sem Copilot | Gere um novo token *fine-grained* com a permissão correta. |
| Erro citando o modelo | Nome de modelo inexistente ou fora do seu plano em `COPILOT_MODELOS` | Apague a variável para usar o modelo padrão ou corrija o nome. |
| `o Copilot não alterou o README` | O modelo respondeu sem editar o arquivo, ou uma versão nova da CLI renomeou a ferramenta de edição | Execute de novo. Se persistir, crie a variável `COPILOT_FERRAMENTAS` com o valor `*` ou troque o modelo em `COPILOT_MODELOS`. |
| `Arquivo inesperado removido` | O Copilot tentou criar outro arquivo | Nada: o script já descartou o arquivo. |
