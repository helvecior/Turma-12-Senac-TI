// uso: node src/build.js '<json em cm>' saida.svg  (o PDF vem de: rsvg-convert -f pdf -o saida.pdf saida.svg)
const fs=require('fs'); const L=require('./layout.js');
const G=JSON.parse(fs.readFileSync(require('path').join(__dirname,'..','data','glyphs.json'),'utf8'));
const u=JSON.parse(process.argv[2]||'{}');
const p=Object.assign({},L.DEFAULTS);
const mm=['w','h','mt','side','gap','letterH','headW','headH','shaftW'];
for(const k in u){ p[k]= mm.includes(k)? u[k]*10 : u[k]; }
if(!L.pageFits(p)) console.error('AVISO: o molde não cabe na folha A4 com estes tamanhos');
fs.writeFileSync(process.argv[3],L.buildPage(p,G));
const f=L.fitMold(p,G);
console.log(JSON.stringify({letterH_mm:{saida:+f.letterH.saida.toFixed(1),entrada:+f.letterH.entrada.toFixed(1)}}));
