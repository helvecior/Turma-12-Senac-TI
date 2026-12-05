var WORDS = { saida: 'SAÍDA', entrada: 'ENTRADA' };
var DEFAULTS = { which:'both', w:70, h:70, mt:10, side:3, gap:2.5, font:'bigsolid', auto:true, letterH:10, tracking:60,
  headW:12, headH:10, shaftW:6.5, arrowPct:100, dots:true, cut:'full', style:'gray', scale:true };
function n2(v){ return String(Math.round(v*100)/100); }
function fitMold(p, G){
  var F=G[p.font], gl=F.glyphs, tr=p.tracking;
  function wordInfo(wd){
    var x=0,pos=[],i;
    for(i=0;i<wd.length;i++){ pos.push(x); x+=gl[wd[i]].adv+tr; }
    var left=gl[wd[0]].b[0], right=pos[wd.length-1]+gl[wd[wd.length-1]].b[2];
    return {pos:pos,left:left,inkW:right-left};
  }
  var wi={saida:wordInfo(WORDS.saida),entrada:wordInfo(WORDS.entrada)};
  var accTop=gl['Í'].b[3], capH=F.capH;
  var hw=Math.min(p.headW,p.w), wA=p.w-2*p.side-2*hw-2*p.gap;
  var sH=Math.min((p.h-2*p.mt)/accTop, (p.h/2-p.mt)/(accTop-capH/2));
  sH=Math.max(sH,0.01);
  var sMax=Math.min(sH,Math.max(wA,1)/Math.max(wi.saida.inkW,wi.entrada.inkW));
  var sc=sMax*(p.textPct||100)/100;
  var S={saida:sc,entrada:sc},LH={saida:capH*sc,entrada:capH*sc};
  var topClear=p.h/2-(accTop-capH/2)*sc;
  return {topClear:topClear,overflow:Math.max(wi.saida.inkW,wi.entrada.inkW)*sc-wA,s:S,capH:capH,wi:wi,letterH:LH,maxLetterH:capH*sMax,limitedBy:'largura',wordW:{saida:wi.saida.inkW*sc,entrada:wi.entrada.inkW*sc},wA:wA};
}
function arrowPoly(cx,top,aH,hw,hh,sw,down){
  sw=Math.min(sw,hw); hh=Math.min(hh,aH*0.8);
  var pts;
  if(down){ var y1=top+aH-hh;
    pts=[[cx-sw/2,top],[cx+sw/2,top],[cx+sw/2,y1],[cx+hw/2,y1],[cx,top+aH],[cx-hw/2,y1],[cx-sw/2,y1]];
  } else { var y2=top+hh;
    pts=[[cx,top],[cx+hw/2,y2],[cx+sw/2,y2],[cx+sw/2,top+aH],[cx-sw/2,top+aH],[cx-sw/2,y2],[cx-hw/2,y2]];
  }
  return pts.map(function(q){return n2(q[0])+','+n2(q[1]);}).join(' ');
}
function moldSvg(kind,p,G,fit){
  var gl=G[p.font].glyphs,wd=WORDS[kind],wi=fit.wi[kind],s=fit.s[kind],solid=p.style==='solid',dots=p.dots!==false;
  function R(v){return Math.round(v*100)/100;}
  function attr(u){
    var dd=dots?' stroke-dasharray="'+R(1.2*u)+' '+R(1.0*u)+'"':'';
    if(p.style==='outline') return 'fill="none" stroke="#000" stroke-width="'+R(0.35*u)+'" stroke-linejoin="round"'+dd;
    if(p.style==='gray') return 'fill="#d9d9d9" stroke="#000" stroke-width="'+R(0.35*u)+'" stroke-linejoin="round"'+dd;
    return 'fill="#000"'+(dots?' stroke="#fff" stroke-width="'+R(0.3*u)+'" stroke-linejoin="round"'+dd:'');
  }
  var out='',availH=p.h-2*p.mt,aH=availH*p.arrowPct/100,top=p.h/2-aH/2,hw=Math.min(p.headW,p.w),down=(kind==='saida');
  [p.side+hw/2,p.w-p.side-hw/2].forEach(function(cx){out+='<polygon points="'+arrowPoly(cx,top,aH,hw,p.headH,p.shaftW,down)+'" '+attr(1)+'/>';});
  var base=p.h/2+fit.capH*s/2,x0=p.w/2-wi.inkW*s/2-wi.left*s,i,sr=Math.round(s*100000)/100000;
  for(i=0;i<wd.length;i++){var X=x0+wi.pos[i]*s;
    out+='<path transform="translate('+n2(X)+' '+n2(base)+') scale('+sr+' '+(-sr)+')" d="'+gl[wd[i]].d+'" '+attr(1/s)+'/>';}
  var dash='stroke="#000" stroke-width="0.35" stroke-dasharray="1.6 1.2" fill="none"';
  if(p.cut==='full'){out+='<rect x="0" y="0" width="'+p.w+'" height="'+p.h+'" '+dash+'/>';}
  else if(p.cut==='corners'){var L=Math.min(12,p.w/3,p.h/3),w=p.w,h=p.h;
    [[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]].forEach(function(c){
      out+='<polyline points="'+n2(c[0]+c[2]*L)+','+c[1]+' '+c[0]+','+c[1]+' '+c[0]+','+n2(c[1]+c[3]*L)+'" '+dash+'/>';});}
  return out;
}
function placeMolds(p){
  var kinds=p.which==='both'?['saida','entrada']:[p.which];
  var PW=210,PH=297,gapM=20,pm=15, items=[], i;
  if(kinds.length===1){ items.push({kind:kinds[0],x:(PW-p.w)/2,y:30}); }
  else if(2*p.w+gapM<=PW-2*pm){ var x0=(PW-(2*p.w+gapM))/2;
    items.push({kind:'saida',x:x0,y:30},{kind:'entrada',x:x0+p.w+gapM,y:30}); }
  else { var x1=(PW-p.w)/2;
    items.push({kind:'saida',x:x1,y:20},{kind:'entrada',x:x1,y:20+p.h+gapM}); }
  return items;
}
function pageFits(p){
  var items=placeMolds(p), ok=true;
  items.forEach(function(it){ if(it.x<5||it.y<5||it.x+p.w>205||it.y+p.h>262) ok=false; });
  return ok;
}
function buildPage(p,G){
  var fit=fitMold(p,G), items=placeMolds(p);
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297"><rect width="210" height="297" fill="#fff"/>';
  items.forEach(function(it){ svg+='<g transform="translate('+n2(it.x)+' '+n2(it.y)+')">'+moldSvg(it.kind,p,G,fit)+'</g>'; });
  if(p.scale){
    svg+='<g stroke="#000" stroke-width="0.35"><line x1="80" y1="276" x2="130" y2="276"/><line x1="80" y1="274" x2="80" y2="278"/><line x1="130" y1="274" x2="130" y2="278"/></g>'
      +'<text x="105" y="283" font-family="DejaVu Sans, Arial, sans-serif" font-size="3.6" text-anchor="middle" fill="#000">Esta linha deve medir 5 cm. Imprima em 100% (tamanho real), sem ajustar à página.</text>';
  }
  return svg+'</svg>';
}
function buildPreview(p,G){
  var fit=fitMold(p,G), items=placeMolds(p), pad=6, i;
  var minX=1e9,minY=1e9,maxX=0,maxY=0;
  items.forEach(function(it){ minX=Math.min(minX,it.x); minY=Math.min(minY,it.y); maxX=Math.max(maxX,it.x+p.w); maxY=Math.max(maxY,it.y+p.h); });
  var vb=[minX-pad,minY-pad,maxX-minX+2*pad,maxY-minY+2*pad];
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb.map(n2).join(' ')+'" style="width:100%;display:block;background:#fff" role="img" aria-label="Prévia dos moldes"><rect x="'+vb[0]+'" y="'+vb[1]+'" width="'+vb[2]+'" height="'+vb[3]+'" fill="#fff"/>';
  items.forEach(function(it){ svg+='<g transform="translate('+n2(it.x)+' '+n2(it.y)+')">'+moldSvg(it.kind,p,G,fit)+'</g>'; });
  return {svg:svg+'</svg>',fit:fit};
}
if(typeof module!=='undefined') module.exports={WORDS:WORDS,DEFAULTS:DEFAULTS,fitMold:fitMold,buildPage:buildPage,buildPreview:buildPreview,pageFits:pageFits,placeMolds:placeMolds};
