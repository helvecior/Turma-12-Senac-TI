# Prompts usados: workflow "Atualizar README principal"

Sequência de pedidos feitos ao Claude (Claude Code) na branch `claude/project-thread-40fmpg`, em ordem. Abaixo de cada pedido há um resumo do que foi feito. O ponto de partida foi o rascunho do Helvecio em `.github/workflows/atualizar-readme-main.yml` e `.github/atualizar-readme-main/scripts-separados` (pedido 16 de [prompt-copilot-cli-workflow.md](./prompt-copilot-cli-workflow.md)).

## 1. Melhorar e terminar o workflow

Gostaria de melhorar e fazer um workflow que atualize as informações do README principal do repositorio da turma.

> **Resultado:** o rascunho virou um workflow completo, com a lógica no script `.github/atualizar-readme-main/atualizar_readme.py`. Ele roda em push na `main` que mexa em pastas de UC, quando o workflow **Criar tarefa** termina e manualmente. O script lista as UCs com pasta, põe o link de cada uma, volta a contagem de atividades na linha "Materiais da turma" (pedido 15 do workflow com Copilot CLI) e acrescenta a coluna **Atividades** na tabela de UCs. Só o trecho entre marcadores `<!-- atualizar-readme:... -->` é reescrito, e o commit só acontece quando algo muda. A explicação ficou em `.github/atualizar-readme-main/LEIAME.md`.
