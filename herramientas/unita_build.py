"""Extrae el logo de UNITA de la pág. 2 del UNITA Graphic Standards Manual.

Uso: python herramientas/unita_build.py logos/svg unita_graphics_standars_manual.pdf
PDF: https://www.univ-smb.fr/wp-content/uploads/2021/10/unita_graphics_standars_manual.pdf
"""
import sys,pymupdf
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pdfvec import *
S=sys.argv[1]  # carpeta de salida
d=pymupdf.open(sys.argv[2]); p=d[1]
R=pymupdf.Rect(60,170,270,345)
dr=[x for x in p.get_drawings(extended=True) if x['type'] in ('f','fs','s') and x['rect'].intersects(R) and x['rect'].width<R.width+5]
from collections import Counter
print(len(dr), Counter((x['type'],hexc(x['fill']) if x.get('fill') else None, x.get('even_odd')) for x in dr))
box=pymupdf.Rect(dr[0]['rect'])
for x in dr: box|=x['rect']
pad=0.5; ox,oy=box.x0-pad,box.y0-pad; W,H=box.width+2*pad,box.height+2*pad
s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(W)} {fmt(H)}" width="{fmt(W)}" height="{fmt(H)}"><title>UNITA Universitas Montium</title>']
# group consecutive same-colour fills into one path
cur=None; buf=[]
def flush():
  if buf: s.append(f'<path fill="{cur[0]}"{" fill-rule=\"evenodd\"" if cur[1] else ""} d="{"".join(buf)}"/>')
for x in dr:
  if x['type']=='s': continue
  key=(hexc(x['fill']), bool(x.get('even_odd')))
  if key!=cur: flush(); cur=key; buf=[]
  buf.append(path_d(x['items'],True,ox,oy))
flush(); s.append('</svg>')
open(S+'/unita.svg','w',encoding='utf8').write(''.join(s)); print(W,H)
