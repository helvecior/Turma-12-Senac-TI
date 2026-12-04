# Prompts usados: workflow "Criar tarefa" com o GitHub Copilot CLI

Sequência de pedidos feitos ao Claude (Claude Code) na branch `v3/workflow-versao-claude`, em ordem. Abaixo de cada pedido há um resumo do que foi feito.

## 1. Trocar as APIs de IA pelo Copilot CLI

Quero testar uma ideia nova para o modelo de workflow.

Vamos usar o copilot CLI para poder fazer as modificações do arquivo. Ele substituirá a parte da IA e não usará chaves API do jeito que estamos usando.

Em anexo está uma imagem que mostra o local que tem a funcionalidade que estou falando (aba **Agents** do repositório no GitHub), pelo jeito ela é capaz de fazer o que estamos pedindo.

Alterações que vamos fazer:

* adequar o workflow para ativar o copilot cli para que ele faça as modificações que as IA's que usavam API realizavam
* adequar as pastas envolvidas no assunto para que elas reflitam as modificações feitas nessa seção

Faça as alterações pedidas nos documentos que estão envolvidos no funcionamento do workflow, atualizando as informações de configuração e coloque um arquivo que explique os processos do workflow.

> **Resultado:** o workflow passou a instalar o Copilot CLI e a usar o secret `COPILOT_GITHUB_TOKEN` (token *fine-grained* com a permissão "Copilot Requests"; o `GITHUB_TOKEN` do Actions não dá acesso ao Copilot). Saíram os provedores de API (GitHub Models, Gemini, OpenAI). O script passou a pedir ao Copilot que edite o README da tarefa com permissões mínimas e a conferir o resultado. Foram criados o guia de configuração (`LEIAME.md`) e o passo a passo do workflow (`PROCESSOS-WORKFLOW.md`). A aba **Agents** (Copilot coding agent) foi documentada como um recurso diferente do Copilot CLI.

## 2. Esconder as configurações e usar uma branch só para o workflow?

acho que é desnecessário que a pasta configurações fique à mostra para todos, a pasta do workflow também

Será que não seria melhor que houve uma branch que só tivesse os arquivos necessários para desenvolver o workflow ?

O script que é executado em python usa a pasta modelo-tarefa que está dentro de configurações para fazer as novas tarefas ? O scritp também usa o arquivo MODELO-README para modificar o modelo e fazer o readme desejado. Estou perguntando pois preciso saber se esses arquivos precisam continuar existindo..

> **Resposta:** o script usa `MODELO-README.md`, `ementa.json`, as instruções do Copilot e o próprio script. Em repositório público uma branch não esconde arquivos, e o arquivo do workflow precisa ficar em `.github/workflows/` na `main` para o botão **Run workflow** aparecer. Foram oferecidas duas opções: uma branch só para o workflow ou mover a configuração para dentro de `.github/`.

## 3. As subpastas da Modelo-Tarefa são necessárias?

"Os .gitkeep dentro de Modelo-Tarefa também não são necessários, porque o script cria Materiais/ e Entregas/ por conta própria." Se o script cria as pastas neles mesmo, então não é necessário existir a pasta modelo-tarefa que tenhas as pastas prontas, elas estão criadas à toa então ?

> **Resposta:** sim, as subpastas eram redundantes para o script; só o `MODELO-README.md` é indispensável.

## 4. Resumo das duas modificações

Estamos trabalhando com duas modificações diferentes.

Me explique brevemente cada uma.

> **Resposta:** (1) branch separada só com os arquivos do workflow; (2) simplificar o modelo, eliminando a pasta `Modelo-Tarefa` e deixando só o `MODELO-README.md`.

## 5. Reorganizar a configuração dentro de `.github/`

OK, não farei a de criar uma branch para o workflow apenas.

Sobre a segunda modificação: você ofereceu isso aqui, há alguns chats atrás:

"Mover Configuracoes/ para dentro de .github/ (por exemplo .github/tarefas/). Tudo continua numa branch só e com o mínimo de mudança. A pasta some da lista principal, onde .github aparece discreta no topo, como em quase todo repositório."

Vamos organizar a segunda modificação, misturando algumas soluções que você ofereceu e gostei:

* Acabar com a pasta: o MODELO-README.md fica solto junto da ementa.json. O script passa a criar a pasta da tarefa do zero, e isso exige uma pequena mudança nele.
* mover configurações para .github, coloque o nome que você achar apropriado (eu acredito que configuracoes-create-tarefa é razoável), se achar um nome melhor, aplique.
* vamos encontrar um nome melhor para esse workflow, qual você sugere ?

Adeque os documentos necessários para que eles reflitam as modificações que serão feitas agora.

Primeiramente, vamos fazer essa mudança para a branch v3/worflow-versao-claude.

> **Resultado:** `Configuracoes/` foi substituída por `.github/criar-tarefa/` (modelo, ementa, script, instruções do Copilot e documentação). A pasta `Modelo-Tarefa` foi removida e o script cria a tarefa do zero. O workflow passou a se chamar **Criar tarefa**; o arquivo `createUCdirectory.yml` foi mantido para que a branch possa ser testada antes de ir para a `main` (sugestão: renomeá-lo para `criar-tarefa.yml` na hora do merge). LEIAME, PROCESSOS-WORKFLOW, README principal e índice da UC05 foram atualizados.

## 6. Registrar os prompts

Atualize também o arquivo de prompts que você tinha gerado por conta desse nosso chat

> **Resultado:** este arquivo.

## 7. Levar o tutorial de criação de tarefa para o LEIAME

Tire a seção que ensina a como criar uma tarefa que está no arquivo README principal e adicione caso necessário na seção Como usar do arquivo LEIAME da pasta .github/criar tarefa.

> **Resultado:** a seção "Como criar uma tarefa" saiu do README principal (e do menu do topo). O passo a passo (abrir o formulário, preencher os campos, conferir a execução) passou para a seção **Como usar** do `.github/criar-tarefa/LEIAME.md`, e a tabela "Se algo der errado" foi unida à tabela **Problemas comuns**. O README principal e o índice da UC05 agora apontam para o guia no LEIAME.

## 8. O Copilot apaga e recria o README: isso gasta mais?

Fiz um teste e deu certo. No entanto lendo os processos descritos no workflow vi uma coisa: [log da execução mostrando o Copilot lendo o README, apagando, criando de novo e lendo outra vez]

Ele esta lendo (ok), apagando e depois criando o arquivo. Isso não consome mais recursos do que editar o arquivo pronto ?

Ou o script já possui o modelo do arquivo dentro dele ?

> **Resposta:** apagar e recriar sai mais barato que editar trecho por trecho quando quase todas as linhas mudam (cada edição precisaria repetir o texto antigo e o novo, e cada chamada reenvia o contexto). O script não manda o modelo no pedido: grava o README pré-preenchido e o Copilot o lê. A maior parte do custo vem das instruções internas e da descrição das ferramentas do Copilot CLI, reenviadas a cada chamada.

## 9. Economia estimada de esconder as ferramentas não usadas

Antes de fazer o ajuste, qual a economia estimada de apenas o primeiro ajuste ?

> **Resposta:** estimativa de 10% a 20% por execução (cerca de 0,05 a 0,10 crédito em 0,51), vinda da descrição das ferramentas que deixa de ser reenviada. A saída (o README) não muda. A medição real é comparar a linha "Tokens" e os "AI Credits" do log antes e depois.

## 10. Aplicar o ajuste

Quero que você faça a mudança sim

> **Resultado:** o script passa `--available-tools view create edit str_replace apply_patch web_fetch` ao Copilot CLI (nomes conferidos no código da versão 1.0.120). A lista pode ser trocada pela variável `COPILOT_FERRAMENTAS`; o valor `*` desliga a restrição. LEIAME e PROCESSOS-WORKFLOW atualizados.

## 11. Por que desta vez o Copilot editou em vez de apagar e recriar?

[log da execução: "Disabled tools: ..." com 17 ferramentas, aviso "Unknown tool name in the tool allowlist: str_replace", edição do README com +29 −32, AI Credits 0.44, Tokens ↑ 35.5k (22.8k cached, 12.7k written) • ↓ 5.3k (3.0k reasoning)]

Dessa vez o cli não apagou e criou o arquivo, porquê ?

> **Resposta:** quem escolhe entre reescrever o arquivo ou editar só os trechos é o modelo, a cada execução; nas duas vezes ele usou a mesma ferramenta (`apply_patch`), em formatos diferentes, e para este modelo de README os dois custam parecido. Resultado medido do ajuste anterior: entrada de 89,0 mil para 35,5 mil tokens (−60%) e créditos de 0,51 para 0,44 (−14%); parte do ganho foi consumida por uma saída maior (mais raciocínio), que varia entre execuções. O nome `str_replace` não existe nesta versão da CLI e foi ignorado.

## 12. Limpeza depois dos testes

pode tirar o str_replace da lista, tire também a UC 05 e 06, renomeie a uc13 para UC do teste. atualize o arquivos de prompts dessa conversa

> **Resultado:** `str_replace` saiu da lista de ferramentas (script, LEIAME e PROCESSOS-WORKFLOW). As pastas `UC05/` e `UC06/` (tarefas de teste com o modelo vazio e o índice da UC05) foram apagadas, e a UC05 deixou de ter link no README principal. A pasta `UC13/`, com as duas tarefas geradas nos testes do Copilot, foi renomeada para `UC-Teste/`.

## 13. Identificar quem pediu os commits e permitir o token do professor

Antes disso, gostaria que você colocasse nas descrições dos commits que você fez que fui eu que mandei fazer. Para as pessoas que virem os commits saberem quem ordenou que eles fossem executados.

Também gostaria de acrescentar a opção de meu professor acrescentar o token do copilot dele, se desse para escolher qual o token de quem seria usada para realizar o workflow seria bom , acrescente essa opção.

> **Resultado:** todos os commits feitos pelo Claude nesta branch ganharam a linha `Solicitado-por: Helvecio Resende Chaves (GitHub: helvecior)` na descrição. Para isso o histórico da branch foi reescrito e enviado com push forçado, e os identificadores (SHA) dos commits mudaram. O formulário ganhou o campo **Token de qual conta do Copilot usar** (`principal` ou `professor`), ligado aos secrets `COPILOT_GITHUB_TOKEN` e `COPILOT_GITHUB_TOKEN_PROFESSOR`. O Copilot recebe só o token escolhido, e a conta usada aparece no log, no resumo e na mensagem do commit. LEIAME e PROCESSOS-WORKFLOW atualizados.

## 14. Mais tokens, com o nome de cada dono

é possível adicionar outros token que possam ser escolhidos ? isso vai dentro da parte dos inputs ?

Como faz para adicionar mais tickets e colocar os nomes dos respectivos donos.

Coloque o meu nome no do principal e antonio no do professor.

Gostaria que fosse possivel adicionar outros tokens...

> **Resultado:** o campo do formulário passou a listar o nome do dono de cada token (`Helvecio`, padrão, e `Antonio`). Cada nome usa o secret `COPILOT_TOKEN_<NOME>` (`COPILOT_TOKEN_HELVECIO`, `COPILOT_TOKEN_ANTONIO`), encontrado pelo workflow a partir do nome escolhido. Para acrescentar alguém: o nome entra na lista `options` do input `Conta_Copilot` e o token entra num secret novo; o valor do token nunca vai no arquivo do workflow. O script não precisa mais ser alterado para isso e só recebe o token da pessoa escolhida. Os secrets antigos `COPILOT_GITHUB_TOKEN` e `COPILOT_GITHUB_TOKEN_PROFESSOR` deixaram de ser usados. LEIAME (nova seção "Acrescentar outra pessoa") e PROCESSOS-WORKFLOW atualizados.

## 15. Levar as mudanças para a main

fiz o teste com o token novo e deu certo. Agora, quero juntar as modificações feitas na main.

Não envie nenhuma UC da branch, nem a uc teste.

Envie o .github, materiais e readme.

Remova do README principal, na seção materiais da turma, a quantidade de atividades por UC, já que esse dado tem que ficar sendo atualizado constantemente manualmente (vou manter a não ser que tenha uma maneira de atualizar automaticamente).

Para você não enviar as ucs, você colocar gitignore nelas,?

como você faz para não enviar documentos ou pastas que foram modificados ?

Na main, remova as pastas das UC's 05 e 06.

> **Resultado:** em vez de fazer merge da branch inteira, foi montado um commit a partir da `main` com só `.github/`, `Materiais/` e `README.md` copiados da branch (`git checkout v3/workflow-versao-claude -- .github Materiais README.md`). A pasta antiga `Configuracoes/` saiu da `main`, porque seu conteúdo foi movido para `.github/criar-tarefa/` e `Materiais/Arquivos do Curso/`. A contagem de atividades por UC saiu de "Materiais da turma". Nenhuma pasta de UC foi enviada; a UC05 já tinha sido apagada da `main` e a UC06 nunca esteve lá. O `.gitignore` não foi usado porque ele só evita que arquivos novos sejam rastreados: não esconde arquivos já versionados nem filtra o que entra num merge.
