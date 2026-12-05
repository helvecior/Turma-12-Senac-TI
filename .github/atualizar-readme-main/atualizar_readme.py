#!/usr/bin/env python3
"""Atualiza, no README principal, os dados que dependem das pastas de UC.

Executado pelo workflow "Atualizar README principal" (.github/workflows/atualizar-readme-main.yml).
Usa apenas a biblioteca padrão do Python 3.

O que o script faz:
  1. Procura as pastas UC01 a UC16 na raiz do repositório.
  2. Conta as atividades de cada UC (cada subpasta, como Tarefa-01, Avaliacao-02 ou Atividade-01).
  3. Lê o nome de cada UC na ementa usada pelo workflow "Criar tarefa" (.github/criar-tarefa/ementa.json).
  4. Reescreve só os trechos do README.md que ficam entre os marcadores abaixo, sem tocar no resto:

       <!-- atualizar-readme:materiais:inicio -->  ...  <!-- atualizar-readme:materiais:fim -->
       <!-- atualizar-readme:unidades:inicio -->   ...  <!-- atualizar-readme:unidades:fim -->

Uso:
  python3 .github/atualizar-readme-main/atualizar_readme.py              # atualiza o README.md
  python3 .github/atualizar-readme-main/atualizar_readme.py --verificar  # só confere; sai com erro se estiver desatualizado
"""
import json
import os
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent           # .github/atualizar-readme-main
RAIZ = PASTA.parents[1]                            # raiz do repositório
README = RAIZ / "README.md"
EMENTA = RAIZ / ".github" / "criar-tarefa" / "ementa.json"

UCS = [f"UC{n:02d}" for n in range(1, 17)]         # o curso tem 16 unidades curriculares

# Tipo de atividade, pelo começo do nome da pasta, com o singular e o plural usados no README.
# Uma pasta com outro nome entra na contagem total e aparece como "outra(s)" no detalhamento.
TIPOS = [
    ("Tarefa", "tarefa", "tarefas"),
    ("Atividade", "atividade", "atividades"),
    ("Avaliacao", "avaliação", "avaliações"),
    ("Revisao", "revisão", "revisões"),
]


# ---------------------------------------------------------------- leitura das pastas

def plural(qtd, singular, plural_):
    return f"{qtd} {singular if qtd == 1 else plural_}"


def atividades_da_uc(pasta_uc):
    """Devolve a lista com o nome de cada subpasta da UC (pastas ocultas, como .git, ficam de fora)."""
    return sorted(p.name for p in pasta_uc.iterdir() if p.is_dir() and not p.name.startswith("."))


def detalhar(atividades):
    """Ex.: ['Tarefa-01', 'Tarefa-02', 'Avaliacao-01'] -> '2 tarefas · 1 avaliação'."""
    partes, contadas = [], 0
    for prefixo, singular, plural_ in TIPOS:
        qtd = sum(1 for a in atividades if a.lower().startswith(prefixo.lower()))
        if qtd:
            partes.append(plural(qtd, singular, plural_))
            contadas += qtd
    if len(atividades) > contadas:
        partes.append(plural(len(atividades) - contadas, "outra", "outras"))
    return " · ".join(partes)


def carregar_nomes():
    dados = json.loads(EMENTA.read_text(encoding="utf-8-sig"))
    return {codigo: uc["nome"] for codigo, uc in dados.get("unidades", {}).items()}


def coletar():
    """Uma entrada por UC: código, nome, se a pasta existe, link e lista de atividades."""
    nomes = carregar_nomes()
    unidades = []
    for codigo in UCS:
        pasta = RAIZ / codigo
        existe = pasta.is_dir()
        # O link aponta para o índice da UC quando ele existe; senão, para a própria pasta.
        link = (f"./{codigo}/README.md" if (pasta / "README.md").is_file() else f"./{codigo}/") if existe else None
        unidades.append({
            "codigo": codigo,
            "nome": nomes.get(codigo, "(nome não encontrado na ementa)"),
            "existe": existe,
            "link": link,
            "atividades": atividades_da_uc(pasta) if existe else [],
        })
    return unidades


# ---------------------------------------------------------------- trechos gerados

def bloco_materiais(unidades):
    """Linha "Materiais da turma" com um link por UC publicada e o total de atividades."""
    itens = [f"[{u['codigo']} — {plural(len(u['atividades']), 'atividade', 'atividades')}]({u['link']})"
             for u in unidades if u["existe"]]
    return "**Materiais da turma** · " + (" · ".join(itens) if itens else "nenhuma UC publicada ainda")


def bloco_unidades(unidades):
    """Tabela das 16 UCs: link só nas que têm pasta, e o detalhamento das atividades."""
    linhas = ["| Pasta | Título da unidade curricular | Atividades |",
              "| --- | --- | --- |"]
    for u in unidades:
        if u["existe"]:
            pasta = f"[{u['codigo']}]({u['link']})"
            atividades = detalhar(u["atividades"]) or "0 atividades"
        else:
            pasta, atividades = u["codigo"], "—"
        linhas.append(f"| {pasta} | {u['nome']} | {atividades} |")
    return "\n".join(linhas)


def substituir(texto, nome, conteudo):
    """Troca o que está entre os marcadores <!-- atualizar-readme:NOME:inicio/fim --> por `conteudo`."""
    inicio = f"<!-- atualizar-readme:{nome}:inicio -->"
    fim = f"<!-- atualizar-readme:{nome}:fim -->"
    padrao = re.compile(re.escape(inicio) + r".*?" + re.escape(fim), re.S)
    if len(padrao.findall(texto)) != 1:
        sys.exit(f"README.md precisa ter exatamente um par de marcadores {inicio} … {fim}.")
    return padrao.sub(lambda _: f"{inicio}\n{conteudo}\n{fim}", texto)


# ---------------------------------------------------------------- programa principal

def resumo(texto):
    """Escreve no resumo da execução, na página do workflow no GitHub (ignorado fora do Actions)."""
    caminho = os.environ.get("GITHUB_STEP_SUMMARY")
    if caminho:
        with open(caminho, "a", encoding="utf-8") as arq:
            arq.write(texto + "\n")


def main():
    verificar = "--verificar" in sys.argv[1:]
    unidades = coletar()

    atual = README.read_text(encoding="utf-8")
    novo = substituir(atual, "materiais", bloco_materiais(unidades))
    novo = substituir(novo, "unidades", bloco_unidades(unidades))

    publicadas = [u for u in unidades if u["existe"]]
    for u in publicadas:
        print(f"{u['codigo']}: {len(u['atividades'])} ({detalhar(u['atividades']) or 'nenhuma'})")
    linhas = "\n".join(f"| {u['codigo']} | {len(u['atividades'])} | {detalhar(u['atividades']) or '—'} |"
                       for u in publicadas)

    if novo == atual:
        print("O README.md já está atualizado.")
        resumo(f"### README principal já estava atualizado\n\n| UC | Total | Detalhes |\n| --- | --- | --- |\n{linhas}")
        return
    if verificar:
        sys.exit("O README.md está desatualizado: rode o script sem --verificar.")
    README.write_text(novo, encoding="utf-8")
    print("README.md atualizado.")
    resumo(f"### README principal atualizado\n\n| UC | Total | Detalhes |\n| --- | --- | --- |\n{linhas}")


if __name__ == "__main__":
    main()
