"""Helpers: turn PyMuPDF drawings into SVG path data."""
def fmt(v): return ('%.2f' % v).rstrip('0').rstrip('.')
def path_d(items, close=False, ox=0, oy=0):
    out=[]; last=None
    def P(p): return f"{fmt(p.x-ox)} {fmt(p.y-oy)}"
    for it in items:
        k=it[0]
        if k=='re':
            r=it[1]; out.append(f"M{fmt(r.x0-ox)} {fmt(r.y0-oy)}H{fmt(r.x1-ox)}V{fmt(r.y1-oy)}H{fmt(r.x0-ox)}Z"); last=None; continue
        if k=='qu':
            q=it[1]; out.append(f"M{P(q.ul)}L{P(q.ur)}L{P(q.lr)}L{P(q.ll)}Z"); last=None; continue
        start=it[1]
        if last is None or abs(start.x-last.x)>1e-3 or abs(start.y-last.y)>1e-3:
            if out and close: out.append('Z')
            out.append('M'+P(start))
        if k=='l': out.append('L'+P(it[2])); last=it[2]
        elif k=='c': out.append(f"C{P(it[2])} {P(it[3])} {P(it[4])}"); last=it[4]
    if close and out and not out[-1].endswith('Z'): out.append('Z')
    return ''.join(out)
def hexc(c): return '#%02x%02x%02x' % tuple(round(v*255) for v in c[:3])
