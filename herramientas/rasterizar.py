"""Genera los PNG alojados que usa la firma HTML a partir de logos/svg.

Uso:  python herramientas/rasterizar.py [--version v1]

Los PNG salen con fondo blanco (se ven igual en modo oscuro) y con el sufijo de
versión en el nombre. Las firmas ya pegadas apuntan a esas URL, así que un PNG
publicado no se sobrescribe nunca: si cambia un logo, se sube con _v2 y se
actualiza VERSION_LOGOS en firma.js.

Necesita Inkscape (ruta en INKSCAPE o en el PATH) y Pillow.
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SVG = RAIZ / "logos" / "svg"
PNG = RAIZ / "logos" / "png"

# Alto en píxeles de cada PNG. Como mucho se muestran a ~110 px de alto en una
# firma de 800 px, así que 360 cubre la densidad 3x con margen.
ALTOS = {
    "uz": 360,
    "facultad_ciencias": 300,
    "consejo": 360,
    "iberus": 240,
    "unita": 300,
    "hr": 300,
    "hr_simbolo": 300,
    "unizar_es": 120,
}


def inkscape():
    ruta = os.environ.get("INKSCAPE") or shutil.which("inkscape")
    if not ruta and Path(r"C:\Program Files\Inkscape\bin\inkscape.exe").exists():
        ruta = r"C:\Program Files\Inkscape\bin\inkscape.exe"
    if not ruta:
        sys.exit("No encuentro Inkscape: pon su ruta en la variable INKSCAPE.")
    return ruta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", default="v1")
    ap.add_argument("--forzar", action="store_true", help="sobrescribe PNG ya existentes")
    args = ap.parse_args()
    PNG.mkdir(parents=True, exist_ok=True)
    ink = inkscape()
    for nombre, alto in ALTOS.items():
        destino = PNG / f"{nombre}_{args.version}.png"
        if destino.exists() and not args.forzar:
            print(f"ya existe, no lo toco: {destino.name}")
            continue
        subprocess.run(
            [ink, str(SVG / f"{nombre}.svg"), "--export-type=png",
             f"--export-height={alto}", "--export-background=white",
             "--export-background-opacity=1", f"--export-filename={destino}"],
            check=True, capture_output=True,
        )
        im = Image.open(destino).convert("RGB")
        im.save(destino, optimize=True)
        print(f"{destino.name}: {im.width}x{im.height}, {destino.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
