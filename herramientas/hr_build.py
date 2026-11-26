"""Redibuja el logo HR Excellence in Research (con y sin leyenda) a partir de la pág. 5 de las Brand Guidelines de HRS4R.

Uso: python herramientas/hr_build.py logos/svg Brand-Guidelines.pdf
PDF: https://hrs4r.sav.sk/wp-content/uploads/Brand-Guidelines.pdf
"""
import sys,pymupdf
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pdfvec import *
S=sys.argv[1]  # carpeta de salida
d=pymupdf.open(sys.argv[2]); p=d[4]
R=pymupdf.Rect(80,150,420,400)
dr=[x for x in p.get_drawings(extended=True) if (x.get('rect') or x.get('scissor')).intersects(R)]
fills=[x for x in dr if x['type']=='f']
clips=[x for x in dr if x['type']=='clip' and x['scissor'].width<100]
circle=[x for x in fills if x['fill'][0]>0.9][0]
tag=[x for x in fills if x is not circle]
STOPS=[(0,'#283583'),(0.45,'#283583'),(0.6,'#284190'),(0.7,'#2256a2'),(0.8,'#176cb5'),(0.9,'#1583c6'),(1,'#1e94d2')]
def stops_for(bar):
  return STOPS
for c in clips: print(stops_for(c['scissor']))
sym=pymupdf.Rect(circle['rect'])
for c in clips: sym|=c['scissor']
tagr=pymupdf.Rect(tag[0]['rect'])
for t in tag: tagr|=t['rect']
def build(fn, with_tag):
  box=(sym|tagr) if with_tag else pymupdf.Rect(sym)
  pad=0.5; ox,oy=box.x0-pad,box.y0-pad; W,H=box.width+2*pad,box.height+2*pad
  grads=''.join(f'<linearGradient id="g{i}" x1="0" y1="0" x2="0" y2="1">'+''.join(f'<stop offset="{f}" stop-color="{c}"/>' for f,c in stops_for(cl['scissor']))+'</linearGradient>' for i,cl in enumerate(clips))
  s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(W)} {fmt(H)}" width="{fmt(W)}" height="{fmt(H)}">',
     f'<title>HR Excellence in Research</title><defs>{grads}</defs>',
     *[f'<path fill="url(#g{i})" d="{path_d(c["items"],True,ox,oy)}"/>' for i,c in enumerate(clips)],
     f'<path fill="{hexc(circle["fill"])}" d="{path_d(circle["items"],True,ox,oy)}"/>']
  if with_tag:
    s.append(f'<path fill="{hexc(tag[0]["fill"])}" d="{"".join(path_d(t["items"],True,ox,oy) for t in tag)}"/>')
  s.append('</svg>'); open(fn,'w',encoding='utf8').write('\n'.join(s)); print(fn,round(W,1),round(H,1))
build(S+'/hr.svg',True); build(S+'/hr_simbolo.svg',False)
