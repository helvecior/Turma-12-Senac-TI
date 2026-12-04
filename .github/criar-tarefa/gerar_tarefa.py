#!/usr/bin/env python3
"""Cria a pasta de uma tarefa e pede ao GitHub Copilot CLI que preencha o README a partir do modelo.

Executado pelo workflow "Criar tarefa" (.github/workflows/createUCdirectory.yml). Usa apenas a biblioteca
padrão do Python 3; o Copilot CLI (comando `copilot`) é instalado pelo próprio workflow.
Variáveis de ambiente:

  UC, NUMERO                 obrigatórias (ex.: UC05 e 03)
  TEMA, INSTRUCOES           descrição da tarefa; sem TEMA o README sai só com o modelo
  REFERENCIAS                links de apoio separados por espaço (opcional, até 3)
  USAR_COPILOT               "true" ou "false" (padrão: true)
  COPILOT_CONTA              nome da pessoa dona do token escolhida no formulário (ex.: Helvecio)
  COPILOT_GITHUB_TOKEN       token dessa pessoa (PAT fine-grained com a permissão "Copilot Requests"),
                             que o workflow lê do secret COPILOT_TOKEN_<NOME>
  COPILOT_MODELOS            modelos a tentar, separados por vírgula (vazio: modelo padrão do Copilot CLI)
  COPILOT_TENTATIVAS         quantas vezes pedir correções ao Copilot por modelo (padrão: 2)
  COPILOT_TIMEOUT            tempo máximo de cada execução do Copilot, em segundos (padrão: 600)
  COPILOT_FERRAMENTAS        ferramentas que o Copilot enxerga, separadas por vírgula (padrão: FERRAMENTAS
                             abaixo); "*" desliga a restrição e mostra todas as ferramentas da CLI
  COPILOT_BIN                caminho do executável (padrão: copilot)

Se o Copilot não puder ser usado, a pasta é criada mesmo assim com o modelo pré-preenchido
(UC, número, nome e carga horária), como na primeira versão do workflow.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlparse

PASTA = Path(__file__).resolve().parent          # .github/criar-tarefa
RAIZ = PASTA.parents[1]                           # raiz do repositório
MODELO_README = PASTA / "MODELO-README.md"
EMENTA = PASTA / "ementa.json"
INSTRUCOES_COPILOT = PASTA / "instrucoes-copilot.md"

MAX_REFERENCIAS = 3
ARQUIVOS_DA_TAREFA = {"README.md", "Materiais/.gitkeep", "Entregas/.gitkeep"}

# Cada pessoa que oferece o token do Copilot tem um secret COPILOT_TOKEN_<NOME>. A lista de nomes fica só
# no formulário do workflow; o script não precisa ser alterado para acrescentar alguém.
PREFIXO_SECRET = "COPILOT_TOKEN_"

# Únicas ferramentas que o Copilot precisa para ler, escrever o README e abrir as referências.
# Esconder as demais (terminal, busca, subagentes, tarefas, memória...) reduz o texto reenviado ao
# modelo a cada chamada e, com isso, o consumo de créditos. Nomes conferidos no Copilot CLI 1.0.120:
# "edit" edita trechos; "apply_patch" edita ou reescreve o arquivo inteiro (formato usado por vários modelos).
FERRAMENTAS = ["view", "create", "edit", "apply_patch", "web_fetch"]


# ---------------------------------------------------------------- mensagens no log

def aviso(msg):
    print(f"::warning::{msg}", flush=True)


def info(msg):
    print(msg, flush=True)


def grupo(titulo=None):
    print(f"::group::{titulo}" if titulo else "::endgroup::", flush=True)


def resumo(texto):
    caminho = os.environ.get("GITHUB_STEP_SUMMARY")
    if caminho:
        with open(caminho, "a", encoding="utf-8") as arq:
            arq.write(texto + "\n")


def saida(nome, valor):
    caminho = os.environ.get("GITHUB_OUTPUT")
    if caminho:
        with open(caminho, "a", encoding="utf-8") as arq:
            arq.write(f"{nome}={valor}\n")


# ---------------------------------------------------------------- ementa e modelo

def carregar_uc(codigo):
    if not EMENTA.is_file():
        aviso(f"{EMENTA.relative_to(RAIZ)} não encontrado: nome, carga horária e indicadores ficarão em branco.")
        return None
    uc = json.loads(EMENTA.read_text(encoding="utf-8-sig")).get("unidades", {}).get(codigo)
    if not uc:
        aviso(f"A ementa não contém {codigo}.")
    return uc


def pre_preencher(modelo, codigo, numero, uc):
    valores = {"UC": codigo, "NUMERO": numero,
               "NOME_UC": "[Nome Completo da Unidade Curricular]", "CARGA_HORARIA": "[Carga Horária]"}
    if uc:
        valores.update(NOME_UC=uc["nome"], CARGA_HORARIA=str(uc["horas"]))
    return re.sub(r"{{\s*([A-Z_]+)\s*}}", lambda m: valores.get(m[1], m[0]), modelo)


def criar_pasta(destino, readme):
    """Cria UCxx/Tarefa-xx com Materiais/, Entregas/ (com .gitkeep) e o README.

    Monta tudo numa pasta temporária e só depois a renomeia, para nunca deixar uma tarefa pela metade.
    """
    destino.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destino.parent) as temporaria:
        nova = Path(temporaria) / "tarefa"
        for nome in ("Materiais", "Entregas"):
            (nova / nome).mkdir(parents=True)
            (nova / nome / ".gitkeep").touch()
        (nova / "README.md").write_text(readme, encoding="utf-8")
        nova.rename(destino)


# ---------------------------------------------------------------- pedido ao Copilot

def urls_referencias(texto):
    urls = re.findall(r"https?://[^\s<>\"']+", texto or "")
    return list(dict.fromkeys(u.rstrip(".,;)") for u in urls))[:MAX_REFERENCIAS]


def montar_pedido(readme_rel, codigo, uc, tema, instrucoes, urls, problemas=()):
    partes = [INSTRUCOES_COPILOT.read_text(encoding="utf-8").strip(),
              "# Pedido",
              f"## Arquivo a editar\n`{readme_rel}` (já contém o modelo com a UC, o número, o nome e a carga horária).",
              f"## Unidade Curricular\n{codigo} – {uc['nome']} ({uc['horas']}h)",
              "## Indicadores oficiais da UC (use somente estes, com estes números)\n"
              + "\n".join(f"- Indicador {n}: {t}" for n, t in uc["indicadores"].items())]
    if uc.get("orientacoes"):
        partes.append("## Orientações metodológicas do Plano de Curso\n" + uc["orientacoes"])
    partes.append(f"## Tema da tarefa\n{tema}")
    partes.append("## Instruções do professor\n" + (instrucoes or "(não informadas: deduza a partir do tema)"))
    if urls:
        partes.append("## Referências fornecidas pelo professor (pode abri-las)\n" + "\n".join(f"- {u}" for u in urls))
    if problemas:
        partes.append("## Correções obrigatórias\nO README já foi preenchido em uma tentativa anterior, mas a "
                      "conferência automática encontrou os problemas abaixo. Edite o mesmo arquivo e corrija-os "
                      "sem desfazer o que já está certo:\n" + "\n".join(f"- {p}" for p in problemas))
    return "\n\n".join(partes) + "\n"


def executar_copilot(pedido, readme, urls, modelo, token):
    """Roda o Copilot CLI em modo não interativo. Devolve o código de saída (124 = tempo esgotado)."""
    comando = [os.environ.get("COPILOT_BIN") or "copilot", "-p", pedido,
               "--no-color", "--no-ask-user", "--no-auto-update",
               "--disable-builtin-mcps",                       # sem o servidor MCP do GitHub: só edita o arquivo
               f"--allow-tool=write({readme})",                 # única escrita permitida
               "--deny-tool=shell", "--deny-tool=memory",       # nenhum comando de terminal
               "--secret-env-vars=COPILOT_GITHUB_TOKEN"]
    ferramentas = [f.strip() for f in (os.environ.get("COPILOT_FERRAMENTAS") or ",".join(FERRAMENTAS)).split(",")
                   if f.strip()]
    if "*" not in ferramentas:
        comando += ["--available-tools", *ferramentas]
    hosts = sorted({urlparse(u).hostname for u in urls if urlparse(u).hostname})
    if hosts:
        comando += [f"--allow-url={h}" for h in hosts]
    if modelo:
        comando += ["--model", modelo]
    # O Copilot recebe só o token da pessoa escolhida, como COPILOT_GITHUB_TOKEN. O GITHUB_TOKEN do
    # workflow, que não serve para o Copilot, fica de fora para não ser usado por engano.
    ambiente = {k: v for k, v in os.environ.items() if k not in ("GITHUB_TOKEN", "GH_TOKEN")}
    ambiente["COPILOT_GITHUB_TOKEN"] = token
    try:
        return subprocess.run(comando, cwd=RAIZ, env=ambiente, stdin=subprocess.DEVNULL,
                              timeout=int(os.environ.get("COPILOT_TIMEOUT") or 600)).returncode
    except subprocess.TimeoutExpired:
        return 124
    except FileNotFoundError:
        aviso("Comando 'copilot' não encontrado: confira a etapa de instalação do Copilot CLI no workflow.")
        return 127


def remover_extras(destino):
    """Apaga qualquer arquivo que o Copilot tenha criado na pasta da tarefa além do README e dos .gitkeep."""
    for arq in sorted(destino.rglob("*"), reverse=True):
        rel = arq.relative_to(destino).as_posix()
        if arq.is_file() and rel not in ARQUIVOS_DA_TAREFA:
            aviso(f"Arquivo inesperado removido: {rel}")
            arq.unlink()
        elif arq.is_dir() and rel not in ("Materiais", "Entregas") and not any(arq.iterdir()):
            arq.rmdir()


# ---------------------------------------------------------------- validação e ajustes

def placeholders_do_modelo(modelo_pre):
    return set(re.findall(r"\[([^\]\n]+)\]", modelo_pre))


def titulos_obrigatorios(modelo_pre):
    """Títulos fixos do modelo; títulos com [ ] valem pelo prefixo; títulos 100% entre [ ] são opcionais."""
    exigidos = []
    for linha in modelo_pre.splitlines():
        if not re.match(r"^#{1,6}\s", linha):
            continue
        prefixo = linha.split("[", 1)[0].rstrip() if "[" in linha else linha.strip()
        if re.sub(r"[#*\s]", "", prefixo):
            exigidos.append(" ".join(prefixo.split()))
    return exigidos


def limpar(texto):
    texto = texto.replace("\r\n", "\n").strip()
    cerca = re.match(r"^```[a-zA-Z]*\n(.*)\n```$", texto, re.S)
    return (cerca[1] if cerca else texto).strip() + "\n"


def ajustar(texto, modelo_pre, codigo, indicadores):
    """Correções determinísticas: cabeçalho, linha da UC e texto oficial dos indicadores."""
    linhas_modelo = modelo_pre.splitlines()
    linhas = texto.splitlines()
    if linhas and linhas[0].startswith("# "):
        linhas[0] = linhas_modelo[0]
    else:
        linhas.insert(0, linhas_modelo[0])
    linha_uc = next((l for l in linhas_modelo if re.match(rf"^\s*\*\s+{codigo} – ", l)), None)
    if linha_uc:
        linhas = [linha_uc if re.match(rf"^\s*\*\s+(UC\s*)?{codigo}\s*[–-]", l) else l for l in linhas]
    texto = "\n".join(linhas) + "\n"

    def oficial(m):
        return f"{m[1]}**Indicador {m[2]}:** {indicadores[m[2]]}" if m[2] in indicadores else m[0]

    return re.sub(r"^(\s*\*\s+)\*\*Indicador\s+(\d+):\*\*.*$", oficial, texto, flags=re.M)


def validar(texto, modelo_pre, indicadores):
    problemas = []
    if "{{" in texto or "}}" in texto:
        problemas.append("restaram campos {{ }} do modelo")
    do_modelo = placeholders_do_modelo(modelo_pre)
    sobras = sorted({p for p in re.findall(r"\[([^\]\n]+)\](?!\()", texto) if p in do_modelo or len(p) > 25})
    if sobras:
        problemas.append("textos entre colchetes não substituídos: " + "; ".join(f"[{s}]" for s in sobras[:5]))
    normal = "\n".join(" ".join(l.split()) for l in texto.splitlines())
    for titulo in titulos_obrigatorios(modelo_pre):
        if not re.search(rf"^{re.escape(titulo)}", normal, re.M):
            problemas.append(f"seção ausente ou alterada: {titulo}")
    for linha in modelo_pre.splitlines():
        if linha.startswith("|") and "[" not in linha and " ".join(linha.split()) not in normal:
            problemas.append(f"cabeçalho da matriz alterado: {linha.strip()}")
    listados = set(re.findall(r"\*\*Indicador\s+(\d+):\*\*", texto))
    if not listados:
        problemas.append("nenhum indicador listado em 'Indicadores Mobilizados'")
    invalidos = set(re.findall(r"Indicador\s+(\d+)", texto)) - set(indicadores)
    if invalidos:
        problemas.append("indicadores que não existem nesta UC: " + ", ".join(sorted(invalidos, key=int)))
    fora = set(re.findall(r"Indicador\s+(\d+)", texto.split("Matriz de Avaliação", 1)[-1])) - listados
    if listados and fora:
        problemas.append("a matriz cita indicadores não listados em 'Indicadores Mobilizados': "
                         + ", ".join(sorted(fora, key=int)))
    return problemas


# ---------------------------------------------------------------- orquestração do Copilot

def preencher_com_copilot(destino, modelo_pre, codigo, uc, tema, instrucoes, urls, conta, token):
    """Devolve (texto, origem, pendencias). texto=None quando o Copilot não produziu resultado."""
    readme = destino / "README.md"
    readme_rel = readme.relative_to(RAIZ).as_posix()
    modelos = [m.strip() for m in (os.environ.get("COPILOT_MODELOS") or "").split(",") if m.strip()] or [""]
    tentativas = max(1, int(os.environ.get("COPILOT_TENTATIVAS") or 2))
    melhor = None  # (qtd_problemas, texto, origem, problemas)

    for modelo in modelos:
        origem = f"Copilot CLI · {modelo or 'modelo padrão'} · token de {conta}"
        readme.write_text(modelo_pre, encoding="utf-8")
        problemas = []
        for tentativa in range(1, tentativas + 1):
            antes = readme.read_text(encoding="utf-8")
            pedido = montar_pedido(readme_rel, codigo, uc, tema, instrucoes, urls, problemas)
            grupo(f"[{origem}] tentativa {tentativa}")
            codigo_saida = executar_copilot(pedido, readme, urls, modelo, token)
            grupo()
            remover_extras(destino)
            if codigo_saida != 0:
                aviso(f"[{origem}] o Copilot CLI terminou com código {codigo_saida}"
                      + (" (tempo esgotado)" if codigo_saida == 124 else "")
                      + ". Confira o token, a cota do Copilot e o nome do modelo.")
                break
            texto = readme.read_text(encoding="utf-8") if readme.is_file() else ""
            if texto.strip() == antes.strip():
                problemas = ["o README não foi alterado: edite o arquivo indicado, substituindo o modelo pelo roteiro"]
                info(f"[{origem}] o Copilot não alterou o README.")
                continue
            texto = ajustar(limpar(texto), modelo_pre, codigo, uc["indicadores"])
            readme.write_text(texto, encoding="utf-8")
            problemas = validar(texto, modelo_pre, uc["indicadores"])
            if not problemas:
                return texto, origem, []
            info(f"[{origem}] README com pendências: " + " | ".join(problemas))
            if melhor is None or len(problemas) < melhor[0]:
                melhor = (len(problemas), texto, origem, problemas)
        if melhor:
            break  # já há um rascunho: não gasta mais requisições com outros modelos

    if melhor:
        readme.write_text(melhor[1], encoding="utf-8")
        return melhor[1], melhor[2], melhor[3]
    readme.write_text(modelo_pre, encoding="utf-8")
    return None, None, []


# ---------------------------------------------------------------- programa principal

def main():
    codigo = os.environ.get("UC", "").strip()
    numero = os.environ.get("NUMERO", "").strip()
    if not re.fullmatch(r"UC(0[1-9]|1[0-6])", codigo):
        sys.exit("Selecione uma UC de UC01 a UC16.")
    if not re.fullmatch(r"[0-9]{2}", numero) or numero == "00":
        sys.exit("Informe um número de 01 a 99, usando dois dígitos.")
    destino = RAIZ / codigo / f"Tarefa-{numero}"
    if destino.exists():
        sys.exit(f"A pasta {codigo}/Tarefa-{numero} já existe.")

    tema = " ".join(os.environ.get("TEMA", "").split())
    instrucoes = os.environ.get("INSTRUCOES", "").strip()
    usar_copilot = os.environ.get("USAR_COPILOT", "true").strip().lower() != "false"
    conta = (os.environ.get("COPILOT_CONTA") or "").strip()
    if conta and not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", conta):
        sys.exit(f"Nome inválido na lista de tokens do Copilot: '{conta}'. Use só letras sem acento, "
                 "números e _, sem espaços (ex.: Maria_Silva).")
    secret = PREFIXO_SECRET + (conta.upper() or "<NOME>")
    token = os.environ.get("COPILOT_GITHUB_TOKEN", "").strip()

    uc = carregar_uc(codigo)
    modelo_pre = pre_preencher(MODELO_README.read_text(encoding="utf-8").replace("\r\n", "\n"),
                               codigo, numero, uc)
    criar_pasta(destino, modelo_pre)
    origem, pendencias, motivo = None, [], ""

    if not usar_copilot:
        motivo = "opção do Copilot desmarcada no formulário"
    elif not tema:
        motivo = "campo Tema não preenchido"
    elif not uc or not uc.get("indicadores"):
        motivo = f"{codigo} sem indicadores em .github/criar-tarefa/ementa.json"
    elif not token:
        motivo = (f"token de {conta or '(ninguém)'} escolhido, mas o secret {secret} não está configurado "
                  "(veja .github/criar-tarefa/LEIAME.md)")
    else:
        urls = urls_referencias(os.environ.get("REFERENCIAS", ""))
        texto, origem, pendencias = preencher_com_copilot(destino, modelo_pre, codigo, uc, tema, instrucoes, urls,
                                                       conta, token)
        if not texto:
            motivo = "o Copilot CLI não preencheu o README (veja os avisos no log)"

    if pendencias:
        readme = destino / "README.md"
        readme.write_text("<!-- Revisar antes de publicar: " + "; ".join(pendencias).replace("--", "—")
                          + " -->\n\n" + readme.read_text(encoding="utf-8"), encoding="utf-8")

    relativo = f"{codigo}/Tarefa-{numero}"
    if origem:
        situacao = f"README preenchido pelo {origem}" + (" — com pendências para revisar" if pendencias else "")
    else:
        situacao = f"README criado a partir do modelo, sem Copilot: {motivo}"
        aviso(situacao)
    info(f"Tarefa preparada em {relativo}. {situacao}.")
    resumo(f"### {relativo}\n\n{situacao}.\n" + "".join(f"\n- {p}" for p in pendencias))
    saida("destino", relativo)
    saida("mensagem", f"Criada a tarefa {numero} na {codigo}" + (f" (README pelo {origem})" if origem else ""))


if __name__ == "__main__":
    main()
