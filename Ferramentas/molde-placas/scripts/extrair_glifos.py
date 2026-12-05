"""Extrai os contornos das letras das fontes @fontsource e grava dados/glifos.js.

Uso (a partir da pasta molde-placas):
    npm install --no-save @fontsource/big-shoulders-display @fontsource/oswald \
        @fontsource/bebas-neue @fontsource/big-shoulders-stencil-display \
        @fontsource/allerta-stencil @fontsource/saira-stencil-one @fontsource/black-ops-one
    pip install fonttools brotli
    python scripts/extrair_glifos.py

Opções:
    --config  arquivo com o conjunto de caracteres e a lista de fontes (padrão: scripts/fontes.json)
    --fontes  pasta com os pacotes @fontsource (padrão: node_modules/@fontsource)
    --saida   arquivo gerado (padrão: dados/glifos.js)

Os contornos ficam em 1000 unidades por em, com y para cima. Cada letra tem
adv (avanço), d (caminho SVG) e b (caixa [xmin, ymin, xmax, ymax]; null no espaço).
"""
import argparse
import json
import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def abrir(pasta, pacote, arquivo):
    caminhos = [os.path.join(pasta, pacote, arquivo)]
    if '-latin-' in arquivo:
        caminhos.append(os.path.join(pasta, pacote, arquivo.replace('-latin-', '-latin-ext-')))
    fontes = []
    for c in caminhos:
        if os.path.exists(c):
            fontes.append(TTFont(c))
    if not fontes:
        sys.exit('Fonte não encontrada: ' + caminhos[0])
    return fontes


def extrair(fontes, caracteres):
    principal = fontes[0]
    upm = principal['head'].unitsPerEm
    sc = 1000 / upm
    glifos, faltando = {}, []
    for ch in caracteres:
        fonte = next((f for f in fontes if ord(ch) in f.getBestCmap()), None)
        if fonte is None:
            faltando.append(ch)
            continue
        gs = fonte.getGlyphSet()
        g = gs[fonte.getBestCmap()[ord(ch)]]
        esc = 1000 / fonte['head'].unitsPerEm
        caneta = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
        g.draw(TransformPen(caneta, (esc, 0, 0, esc, 0, 0)))
        caixa = BoundsPen(gs)
        g.draw(TransformPen(caixa, (esc, 0, 0, esc, 0, 0)))
        glifos[ch] = {
            'adv': round(g.width * esc),
            'd': caneta.getCommands(),
            'b': [round(v) for v in caixa.bounds] if caixa.bounds else None,
        }
    return glifos, faltando, sc


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--config', default=os.path.join(RAIZ, 'scripts', 'fontes.json'))
    ap.add_argument('--fontes', default=os.path.join(RAIZ, 'node_modules', '@fontsource'))
    ap.add_argument('--saida', default=os.path.join(RAIZ, 'dados', 'glifos.js'))
    a = ap.parse_args()

    with open(a.config, encoding='utf-8') as f:
        cfg = json.load(f)
    caracteres = ''.join(dict.fromkeys(cfg['caracteres']))

    saida = {}
    for item in cfg['fontes']:
        fontes = abrir(a.fontes, item['pacote'], item['arquivo'])
        glifos, faltando, _ = extrair(fontes, caracteres)
        ref = glifos.get('H') or glifos.get('E')
        saida[item['chave']] = {
            'name': item['nome'],
            'tipo': item.get('tipo', 'inteira'),
            'capH': ref['b'][3],
            'glyphs': glifos,
        }
        print('%-9s %3d letras, capH %d, faltando: %s' % (item['chave'], len(glifos), ref['b'][3], ''.join(faltando) or '-'))

    texto = json.dumps(saida, separators=(',', ':'), ensure_ascii=False)
    with open(a.saida, 'w', encoding='utf-8') as f:
        f.write('/* Gerado por scripts/extrair_glifos.py. Não edite à mão. */\n')
        f.write('var GLIFOS=' + texto + ';\n')
        f.write("if(typeof module!=='undefined')module.exports=GLIFOS;\n")
    print('gravado', a.saida, os.path.getsize(a.saida), 'bytes')


if __name__ == '__main__':
    main()
