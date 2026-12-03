#!/usr/bin/env python3
"""Cria a pasta de uma tarefa a partir do modelo e, quando possível, preenche o README com IA.

Executado pelo workflow .github/workflows/createUCdirectory.yml. Usa apenas a biblioteca
padrão do Python 3. Variáveis de ambiente:

  UC, NUMERO                 obrigatórias (ex.: UC05 e 03)
  TEMA, INSTRUCOES           descrição da tarefa; sem TEMA o README sai só com o modelo
  REFERENCIAS                links de apoio separados por espaço (opcional, até 3)
  USAR_IA                    "true" ou "false" (padrão: true)
  IA_PROVEDORES              ordem de tentativa dos provedores (padrão: github,gemini)
  IA_MODELO_<PROVEDOR>       substitui a lista de modelos de um provedor (ex.: IA_MODELO_GITHUB)

Se nenhuma IA responder, a pasta é criada mesmo assim com o modelo pré-preenchido
(UC, número, nome e carga horária), como na primeira versão do workflow.
"""
import html.parser
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

RAIZ = Path(__file__).resolve().parents[2]
CONFIG = RAIZ / "Configuracoes"
MODELO = CONFIG / "Modelo-Tarefa"
EMENTA = CONFIG / "ementa.json"
PASTA_IA = CONFIG / "ia"
PROVEDORES = Path(os.environ.get("IA_PROVEDORES_ARQUIVO") or PASTA_IA / "provedores.json")
INSTRUCOES_IA = PASTA_IA / "instrucoes-ia.md"

MAX_REFERENCIAS = 3
CHARS_POR_TOKEN = 3.0  # estimativa conservadora para português com Markdown


# ---------------------------------------------------------------- mensagens no log

def aviso(msg):
    print(f"::warning::{msg}", flush=True)


def info(msg):
    print(msg, flush=True)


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


# ---------------------------------------------------------------- referências do professor

class _TextoHTML(html.parser.HTMLParser):
    IGNORAR = {"script", "style", "noscript", "nav", "footer", "header", "svg", "form", "aside"}

    def __init__(self):
        super().__init__()
        self.partes, self.titulo, self._ignorando, self._no_titulo = [], "", 0, False

    def handle_starttag(self, tag, attrs):
        if tag in self.IGNORAR:
            self._ignorando += 1
        self._no_titulo = self._no_titulo or tag == "title"

    def handle_endtag(self, tag):
        if tag in self.IGNORAR and self._ignorando:
            self._ignorando -= 1
        if tag == "title":
            self._no_titulo = False

    def handle_data(self, data):
        if self._no_titulo:
            self.titulo += data
        elif not self._ignorando:
            self.partes.append(data)


def ler_referencias(texto, limite_chars=6000):
    urls = list(dict.fromkeys(re.findall(r"https?://[^\s<>\"']+", texto or "")))[:MAX_REFERENCIAS]
    referencias = []
    for url in urls:
        ref = {"url": url.rstrip(".,;)"), "titulo": "", "trecho": ""}
        try:
            req = Request(ref["url"], headers={"User-Agent": "Mozilla/5.0 (Turma12-Senac; workflow de tarefas)"})
            with urlopen(req, timeout=20) as resp:
                tipo = resp.headers.get_content_type()
                bruto = resp.read(800_000).decode(resp.headers.get_content_charset() or "utf-8", "replace")
            if tipo == "text/html":
                leitor = _TextoHTML()
                leitor.feed(bruto)
                ref["titulo"] = " ".join(leitor.titulo.split())
                corpo = " ".join(leitor.partes)
            elif tipo.startswith("text/"):
                corpo = bruto
            else:
                aviso(f"Referência {url} ({tipo}) não é texto; só o link será repassado à IA.")
                corpo = ""
            ref["trecho"] = " ".join(corpo.split())[: limite_chars // max(len(urls), 1)]
        except (HTTPError, URLError, OSError, ValueError) as erro:
            aviso(f"Não foi possível ler {url}: {erro}. Só o link será repassado à IA.")
        referencias.append(ref)
    return referencias


# ---------------------------------------------------------------- montagem do pedido

def estimar_tokens(*textos):
    return int(sum(len(t) for t in textos) / CHARS_POR_TOKEN)


def montar_mensagens(modelo_pre, codigo, uc, tema, instrucoes, referencias, orcamento, aviso_extra=""):
    sistema = INSTRUCOES_IA.read_text(encoding="utf-8")
    refs = [dict(r) for r in referencias]
    com_orientacoes = bool(uc.get("orientacoes"))

    def usuario():
        partes = [f"## Unidade Curricular\n{codigo} – {uc['nome']} ({uc['horas']}h)",
                  "## Indicadores oficiais da UC (use somente estes, com estes números)\n"
                  + "\n".join(f"- Indicador {n}: {t}" for n, t in uc["indicadores"].items())]
        if com_orientacoes:
            partes.append("## Orientações metodológicas do Plano de Curso\n" + uc["orientacoes"])
        partes.append(f"## Tema da tarefa\n{tema}")
        partes.append("## Instruções do professor\n" + (instrucoes or "(não informadas: deduza a partir do tema)"))
        if refs:
            partes.append("## Referências fornecidas pelo professor\n" + "\n".join(
                f"- {r['url']}" + (f" — {r['titulo']}" if r["titulo"] else "")
                + (f"\n  Trecho: {r['trecho']}" if r["trecho"] else "") for r in refs))
        if aviso_extra:
            partes.append("## Atenção\n" + aviso_extra)
        partes.append("## Modelo a preencher\n<modelo>\n" + modelo_pre.strip() + "\n</modelo>")
        return "\n\n".join(partes)

    # Reduz o pedido até caber no limite de entrada do provedor (GitHub Models gratuito: 8000 tokens).
    while estimar_tokens(sistema, usuario()) > orcamento:
        maiores = [r for r in refs if r["trecho"]]
        if maiores:
            for r in maiores:
                r["trecho"] = r["trecho"][: len(r["trecho"]) // 2] if len(r["trecho"]) > 300 else ""
        elif com_orientacoes:
            com_orientacoes = False
        else:
            raise ValueError("o pedido não cabe no limite de entrada do provedor; reduza as instruções.")
    return [{"role": "system", "content": sistema}, {"role": "user", "content": usuario()}]


# ---------------------------------------------------------------- chamada aos provedores

class ErroIA(Exception):
    def __init__(self, msg, codigo=None):
        super().__init__(msg)
        self.codigo = codigo


def chamar(prov, modelo, mensagens):
    corpo = {"model": modelo, "messages": mensagens,
             "temperature": prov.get("temperatura", 0.3), "max_tokens": prov.get("max_tokens_saida", 4000)}
    cabecalhos = {"Content-Type": "application/json",
                  "Authorization": f"Bearer {os.environ[prov['chave_env']]}", **prov.get("cabecalhos", {})}

    def enviar(dados):
        req = Request(prov["url"], data=json.dumps(dados).encode(), headers=cabecalhos, method="POST")
        try:
            with urlopen(req, timeout=prov.get("timeout", 240)) as resp:
                return json.load(resp)
        except HTTPError as erro:
            detalhe = erro.read(3000).decode("utf-8", "replace")
            raise ErroIA(f"HTTP {erro.code}: {' '.join(detalhe.split())[:400]}", erro.code) from None
        except (URLError, TimeoutError, OSError) as erro:
            raise ErroIA(f"falha de conexão: {erro}") from None

    try:
        resposta = enviar(corpo)
    except ErroIA as erro:
        # Modelos mais novos (ex.: família o/gpt-5) recusam max_tokens e temperature.
        if erro.codigo == 400 and re.search(r"max_tokens|temperature|unsupported", str(erro)):
            corpo.pop("temperature")
            corpo["max_completion_tokens"] = corpo.pop("max_tokens")
            resposta = enviar(corpo)
        else:
            raise
    try:
        escolha = resposta["choices"][0]
        texto = escolha["message"]["content"] or ""
    except (KeyError, IndexError, TypeError):
        raise ErroIA(f"resposta inesperada: {str(resposta)[:300]}") from None
    if escolha.get("finish_reason") == "length":
        raise ErroIA("a resposta foi cortada pelo limite de tokens de saída")
    return texto


def listar_catalogo(prov):
    if not prov.get("catalogo"):
        return
    try:
        req = Request(prov["catalogo"], headers={"Authorization": f"Bearer {os.environ[prov['chave_env']]}",
                                                 **prov.get("cabecalhos", {})})
        with urlopen(req, timeout=30) as resp:
            ids = [m.get("id") for m in json.load(resp) if m.get("id")]
        info("Modelos disponíveis no catálogo: " + ", ".join(ids))
    except Exception as erro:  # apenas informativo
        info(f"(não foi possível consultar o catálogo: {erro})")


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


# ---------------------------------------------------------------- orquestração da IA

def gerar_com_ia(modelo_pre, codigo, uc, tema, instrucoes, referencias):
    """Devolve (texto, origem, pendencias). texto=None quando nenhuma IA produziu resultado."""
    config = json.loads(PROVEDORES.read_text(encoding="utf-8"))
    ordem = [p.strip() for p in (os.environ.get("IA_PROVEDORES") or "github,gemini").split(",") if p.strip()]
    melhor = None  # (qtd_problemas, texto, origem, problemas)
    for nome in ordem:
        prov = config.get(nome)
        if not isinstance(prov, dict):
            aviso(f"Provedor '{nome}' não existe em {PROVEDORES.name}.")
            continue
        if not os.environ.get(prov["chave_env"]):
            info(f"[{nome}] segredo {prov['chave_env']} não configurado; provedor ignorado.")
            continue
        sobrepor = os.environ.get(f"IA_MODELO_{nome.upper()}", "")
        modelos = [m.strip() for m in sobrepor.split(",") if m.strip()] or prov["modelos"]
        orcamento = int(prov.get("limite_entrada_tokens", 8000) * 0.85)
        modelo_inexistente = False
        for modelo in modelos:
            aviso_extra = ""
            for tentativa in (1, 2):
                origem = f"{nome} · {modelo}"
                try:
                    mensagens = montar_mensagens(modelo_pre, codigo, uc, tema, instrucoes, referencias,
                                                 orcamento, aviso_extra)
                    info(f"[{origem}] tentativa {tentativa} (~{estimar_tokens(*(m['content'] for m in mensagens))} tokens de entrada)")
                    texto = ajustar(limpar(chamar(prov, modelo, mensagens)), modelo_pre, codigo, uc["indicadores"])
                except ValueError as erro:
                    aviso(f"[{origem}] {erro}")
                    break
                except ErroIA as erro:
                    aviso(f"[{origem}] {erro}")
                    if erro.codigo in (401, 403):
                        modelos = []  # credencial recusada: pula para o próximo provedor
                    modelo_inexistente |= erro.codigo in (400, 404) and "model" in str(erro).lower()
                    break
                problemas = validar(texto, modelo_pre, uc["indicadores"])
                if not problemas:
                    return texto, origem, []
                info(f"[{origem}] resposta com pendências: " + " | ".join(problemas))
                if melhor is None or len(problemas) < melhor[0]:
                    melhor = (len(problemas), texto, origem, problemas)
                aviso_extra = ("Uma tentativa anterior foi rejeitada por estes problemas; corrija-os: "
                               + "; ".join(problemas))
            if not modelos:
                break
        if modelo_inexistente:
            listar_catalogo(prov)
    if melhor:
        return melhor[1], melhor[2], melhor[3]
    return None, None, []


# ---------------------------------------------------------------- programa principal

def criar_pasta(destino, readme):
    destino.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destino.parent) as temporaria:
        copia = Path(shutil.copytree(MODELO, Path(temporaria) / "tarefa"))
        (copia / "MODELO-README.md").unlink()
        for nome in ("Materiais", "Entregas"):
            (copia / nome).mkdir(exist_ok=True)
            (copia / nome / ".gitkeep").touch()
        (copia / "README.md").write_text(readme, encoding="utf-8")
        copia.rename(destino)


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
    usar_ia = os.environ.get("USAR_IA", "true").strip().lower() != "false"

    uc = carregar_uc(codigo)
    modelo_pre = pre_preencher((MODELO / "MODELO-README.md").read_text(encoding="utf-8").replace("\r\n", "\n"),
                               codigo, numero, uc)
    readme, origem, pendencias, motivo = modelo_pre, None, [], ""

    if not usar_ia:
        motivo = "opção de IA desmarcada no formulário"
    elif not tema:
        motivo = "campo Tema não preenchido"
    elif not uc or not uc.get("indicadores"):
        motivo = f"{codigo} sem indicadores em Configuracoes/ementa.json"
    else:
        referencias = ler_referencias(os.environ.get("REFERENCIAS", ""))
        texto, origem, pendencias = gerar_com_ia(modelo_pre, codigo, uc, tema, instrucoes, referencias)
        if texto:
            readme = texto
        else:
            motivo = "nenhum provedor de IA respondeu (veja os avisos no log)"

    if pendencias:
        readme = ("<!-- Revisar antes de publicar: " + "; ".join(pendencias).replace("--", "—") + " -->\n\n"
                  + readme)
    criar_pasta(destino, readme)

    relativo = f"{codigo}/Tarefa-{numero}"
    if origem:
        situacao = f"README preenchido por IA ({origem})" + (" — com pendências para revisar" if pendencias else "")
    else:
        situacao = f"README criado a partir do modelo, sem IA: {motivo}"
        aviso(situacao)
    info(f"Tarefa preparada em {relativo}. {situacao}.")
    resumo(f"### {relativo}\n\n{situacao}.\n" + "".join(f"\n- {p}" for p in pendencias))
    saida("destino", relativo)
    saida("mensagem", f"Criada a tarefa {numero} na {codigo}" + (f" (README por IA: {origem})" if origem else ""))


if __name__ == "__main__":
    main()
