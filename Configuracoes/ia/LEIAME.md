# Geração do README das tarefas com IA

O workflow **Criar pasta de tarefa** (`.github/workflows/createUCdirectory.yml`) cria `UCxx/Tarefa-xx/` com `Materiais/`, `Entregas/` e um `README.md` baseado em `Configuracoes/Modelo-Tarefa/MODELO-README.md`. Quando o campo **Tema** é preenchido, uma IA completa o modelo com a atividade descrita.

## Como usar

**Actions → Criar pasta de tarefa → Run workflow** e preencha:

| Campo | Exemplo |
| --- | --- |
| UC / Número | `UC05` / `03` |
| Tema | `Montagem de rede local com switch e IPv4 estático` |
| Instruções | `Três PCs por bancada, switch não gerenciável, cabos T568B feitos pelos alunos, IPs 192.168.10.x, validar com ping. Entrega por Pull Request com prints.` |
| Referências | `https://link-1 https://link-2` (opcional, até 3) |
| Preencher com IA | marcado |

Quanto mais concretas as instruções (ambiente, ferramentas, versões, caminhos de rede, forma de entrega), melhor o roteiro. A IA foi orientada a **não inventar** IPs, caminhos, arquivos ou links que você não informou.

Sem Tema, ou com a opção de IA desmarcada, a pasta é criada só com o modelo (UC, número, nome e carga horária já preenchidos), como na primeira versão do workflow.

## O que é preenchido por quem

| Parte do README | Origem |
| --- | --- |
| Título `TAREFA xx - UCxx`, nome e carga horária da UC | Código, a partir de `Configuracoes/ementa.json` |
| Texto dos indicadores | IA escolhe **quais**; o código substitui pelo **texto oficial** da ementa |
| Título, objetivo, etapas, entrega e matriz | IA, a partir do tema, das instruções, das referências e das orientações metodológicas da UC |

Depois de gerar, o código confere a resposta: seções do modelo presentes, nenhum `[colchete]` sobrando, nenhum indicador fora da UC e matriz coerente com os indicadores listados. Se algo falhar, pede uma nova versão à IA. Se ainda restar pendência, o README é publicado com um comentário oculto `<!-- Revisar antes de publicar: ... -->` no topo e a lista aparece no resumo da execução.

## Provedores de IA (modular)

Os provedores ficam em `provedores.json`. Todos usam o formato Chat Completions (padrão OpenAI), então trocar de serviço é questão de configuração:

| Provedor | Credencial | Observação |
| --- | --- | --- |
| `github` (padrão) | `GITHUB_TOKEN` automático do workflow | GitHub Models. Gratuito com limites diários por modelo e 8.000 tokens de entrada por pedido. |
| `gemini` | secret `GEMINI_API_KEY` | Chave do Google AI Studio. Usado automaticamente se o GitHub falhar e a chave existir. |
| `openai` | secret `OPENAI_API_KEY` | Uso pago. Só entra se incluído em `IA_PROVEDORES`. |

Ajustes em **Settings → Secrets and variables → Actions → Variables** (nenhum é obrigatório):

- `IA_PROVEDORES`: ordem de tentativa. Padrão `github,gemini`. Ex.: `gemini,github`.
- `IA_MODELO_GITHUB`, `IA_MODELO_GEMINI`, `IA_MODELO_OPENAI`: um ou mais modelos separados por vírgula, testados em ordem. Se um modelo não existir mais, o log da execução lista os modelos disponíveis no catálogo do GitHub.

Para adicionar outro serviço compatível (ex.: OpenRouter, Groq), basta uma nova entrada em `provedores.json` com `url`, `chave_env` e `modelos`, o secret correspondente e a linha `NOME_DA_CHAVE: ${{ secrets.NOME_DA_CHAVE }}` no `env` do workflow.

## Arquivos

| Arquivo | Para que serve | Quando editar |
| --- | --- | --- |
| `Configuracoes/Modelo-Tarefa/MODELO-README.md` | Estrutura do README | Para mudar seções ou textos fixos. O código lê os títulos daqui, não é preciso mexer no Python. |
| `Configuracoes/ementa.json` | Nome, horas, indicadores e orientações das 16 UCs, extraídos do Plano de Curso | Quando o Plano de Curso mudar |
| `Configuracoes/ia/instrucoes-ia.md` | Regras de redação dadas à IA | Para ajustar estilo, nível de detalhe ou regras pedagógicas |
| `Configuracoes/ia/provedores.json` | Endereços e modelos de cada provedor | Para trocar ou acrescentar serviços |
| `Configuracoes/ia/gerar_tarefa.py` | Orquestra tudo (só biblioteca padrão do Python) | Raramente |

## Limites conhecidos

- O GitHub Models não pesquisa na internet. O conteúdo técnico vem do conhecimento do modelo, das suas instruções e dos links que você informar (o workflow baixa o texto das páginas e repassa à IA).
- O plano gratuito do GitHub Models tem cota diária por modelo; ao estourar, o workflow tenta o próximo modelo e, depois, o Gemini.
- O README gerado é um rascunho de qualidade: revise antes de divulgar para a turma.
