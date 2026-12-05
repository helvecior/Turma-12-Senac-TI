import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

base='/home/claude/fonts/node_modules/@fontsource/'
fonts={
 'bigsolid':('Estreita (letra maior)','big-shoulders-display/files/big-shoulders-display-latin-900-normal.woff'),
 'oswald':('Oswald (estreita)','oswald/files/oswald-latin-700-normal.woff'),
 'bebas':('Bebas Neue (estreita)','bebas-neue/files/bebas-neue-latin-400-normal.woff'),
 'big':('Estêncil','big-shoulders-stencil-display/files/big-shoulders-stencil-display-latin-900-normal.woff'),
}
chars='SAÍDENTR'
out={}
for k,(name,path) in fonts.items():
    f=TTFont(base+path); cmap=f.getBestCmap(); gs=f.getGlyphSet(); upm=f['head'].unitsPerEm
    missing=[c for c in chars if ord(c) not in cmap]
    print(k,name,'upm',upm,'missing',missing)
    if missing:
        # try latin-ext
        ext=path.replace('-latin-','-latin-ext-')
        try:
            f2=TTFont(base+ext); print('  ext has',[c for c in missing if ord(c) in f2.getBestCmap()])
        except Exception as e: print('  no ext',e)
        continue
    sc=1000/upm
    glyphs={}
    for c in chars:
        g=gs[cmap[ord(c)]]
        p=SVGPathPen(gs, ntos=lambda v:str(int(round(v))))
        g.draw(TransformPen(p,(sc,0,0,sc,0,0)))
        b=BoundsPen(gs); g.draw(TransformPen(b,(sc,0,0,sc,0,0)))
        glyphs[c]={'adv':round(g.width*sc),'d':p.getCommands(),'b':[round(v) for v in b.bounds]}
    capH=glyphs['E']['b'][3]
    out[k]={'name':name,'capH':capH,'glyphs':glyphs}
    print('  capH',capH,'sizes',{c:len(v['d']) for c,v in glyphs.items()})
json.dump(out,open('/home/claude/stencil/glyphs.json','w'),separators=(',',':'),ensure_ascii=False)
import os; print(os.path.getsize('/home/claude/stencil/glyphs.json'))
