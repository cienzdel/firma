# Genera tu firma de correo

Generador de firmas de correo del Consejo de Estudiantes de la Facultad de Ciencias (Universidad de Zaragoza).
Está servido con GitHub Pages en https://cienzdel.github.io/firma/ y se incrusta con un iframe en
cienzdel.unizar.es. Parte del [generador del personal](https://gic.unizar.es/genera-tu-firma) del Gabinete de Imagen
y Comunicación y añade lo siguiente:

- Se elige la composición (horizontal, vertical o compacta), el ancho visible y la resolución del PNG (1×, 2× o 3×).
- La firma sale en PNG, en HTML para pegar o como código, en un `.html` para Thunderbird y en texto plano.
- La firma HTML enlaza los logos alojados aquí. Gmail no acepta imágenes en base64, que es lo que usa el generador del GIC.
- Hay cargos predefinidos del Reglamento en femenino, masculino o forma neutra, logos propios, enlaces y aviso de confidencialidad.
- No hay servidor: todo se hace en el navegador y los datos solo se guardan en `localStorage`.

## Archivos

- `index.html`, `estilo.css` y `firma.js` forman la página. `firma.js` arma una sola maqueta que sirve para el
  `<canvas>` del PNG y para la tabla HTML.
- `logos/svg/` guarda los originales vectoriales, recortados al contenido y con `width` y `height` (Firefox los necesita
  para dibujarlos en un canvas).
- `logos/png/*_v2.png` son los PNG alojados a los que apuntan las firmas HTML nuevas. Cada logo va sobre una placa
  blanca con margen y esquinas redondeadas, y fuera de las esquinas el fondo es transparente. Así, cuando el modo oscuro
  de Gmail oscurece la firma, el blanco se ve como algo buscado. El margen es el 14 % del alto del logo (`MARGEN` en
  `rasterizar.py` y `MARGEN_PLACA` en `firma.js`). Los `*_v1.png` no llevan placa y siguen ahí para las firmas
  antiguas. Se generan con `python herramientas/rasterizar.py --version v2`, que necesita Inkscape y Pillow.
- `herramientas/unita_build.py` y `herramientas/hr_build.py` (con `pdfvec.py`) sacan los trazados de UNITA y HR de sus
  manuales en PDF. Después se pasan por Inkscape con `--export-area-drawing --export-plain-svg`, igual que el resto
  de SVG.
- `fuentes/` contiene Lato (SIL Open Font License, en `OFL.txt`), solo el subconjunto latino.
- `drupal/firma.html` es el cuerpo de la página de Drupal con el iframe.

## Los PNG alojados no se tocan

Cada firma pegada en Gmail o en Thunderbird apunta para siempre a `logos/png/<nombre>_vN.png`. Si cambia un logo:

1. Se actualiza el SVG en `logos/svg/`.
2. Se ejecuta `python herramientas/rasterizar.py --version v3` (la siguiente que toque).
3. Se cambia `VERSION_LOGOS` en `firma.js` a esa versión.
4. Las versiones anteriores se quedan donde están para que no se rompan las firmas antiguas.

## De dónde salen los logos

| Archivo | Origen |
|---|---|
| `uz.svg` | `logo_uz.zip` del GIC, `RGB/VECTORIAL/RGB_logo_uz.svg` |
| `unizar_es.svg` | GIC, «Otros recursos de identidad visual», `unizar__es.svg` |
| `facultad_ciencias.svg` | GIC, «Facultades y escuelas», `facultad_ciencias-01.eps`, pasado a PDF con `epstopdf` y a SVG con Inkscape |
| `iberus.svg` | `www.unizar.es/sites/www/files/archivos/home/logos-sup/CampusIberus.svg` |
| `unita.svg` | Trazados vectoriales de la pág. 2 del *UNITA Graphic Standards Manual* (publicado por la Université Savoie Mont Blanc) |
| `hr.svg`, `hr_simbolo.svg` | Redibujados a partir de la pág. 5 de las *Brand Guidelines* de HRS4R (Academia Eslovaca de Ciencias). El PDF trae el degradado como imagen y aquí es un `linearGradient` |
| `consejo.svg` | `Cienzdel/06_Identidad/Logo/fuente/logo_consejo.svg` (logo «G», noviembre de 2026) |

## Qué dice el manual de identidad

Se ha revisado el [Manual de identidad corporativa](https://gic.unizar.es/sites/gic/files/identidadCorporativa/manual-completo-1474.pdf)
en su versión de septiembre de 2026:

- Pág. 90: el ejemplo de firma de correo lleva el logotipo de la Universidad, los datos y «unizar.es».
- Pág. 57-59: «unizar.es» siempre va con el logotipo de la Universidad, abajo a la derecha.
- Pág. 98: los centros con logotipo propio lo conservan añadiendo la leyenda «Universidad Zaragoza».
- Pág. 48: la tipografía es Myriad Pro. Aquí se usa Lato, como el generador del GIC, porque Myriad no se puede servir en una web sin licencia.

El manual no menciona Campus Iberus, UNITA ni HR. Los pone el generador del GIC. La guía de HR pide quitar la leyenda
cuando el logo mide menos de 38 mm de ancho, y por eso la firma usa solo el símbolo.
