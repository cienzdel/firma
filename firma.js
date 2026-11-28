/* Generador de firmas del Consejo de Estudiantes de Ciencias.
 * Todo ocurre en el navegador: los datos solo se guardan en localStorage.
 *
 * Una misma «maqueta» (plan) alimenta dos salidas:
 *  - un PNG dibujado en <canvas> a 1x, 2x o 3x;
 *  - una firma HTML con tablas y estilos en línea, con los logos alojados
 *    en BASE_URL (Gmail no acepta imágenes en base64).
 */
"use strict";

const BASE_URL = "https://cienzdel.github.io/firma/";
// Las firmas ya pegadas apuntan a logos/png/<nombre>_<versión>.png.
// Si cambia un logo, se genera con _v2 y se cambia aquí; los _v1 no se borran.
const VERSION_LOGOS = "v2";
// Desde la v2 los PNG alojados llevan el logo sobre una placa blanca redondeada con este
// margen (en fracción del alto del logo). Igual que MARGEN en herramientas/rasterizar.py.
const MARGEN_PLACA = 0.14;
const CLAVE_GUARDADO = "firma-cienzdel-v1";
const AZUL = "#122562";
const GRIS = "#5b6274";
const FUENTE_HTML = "Lato,Arial,Helvetica,sans-serif";
const HR_MIN_PX = 144; // 38 mm a 96 ppp: por debajo, la guía de HR pide quitar la leyenda

const LOGOS = {
  uz:          { archivo: "uz",                alt: "Universidad de Zaragoza" },
  facultad:    { archivo: "facultad_ciencias", alt: "Facultad de Ciencias. Universidad de Zaragoza" },
  consejo:     { archivo: "consejo",           alt: "Consejo de Estudiantes de la Facultad de Ciencias" },
  iberus:      { archivo: "iberus",            alt: "Campus Iberus" },
  unita:       { archivo: "unita",             alt: "UNITA Universitas Montium" },
  hr:          { archivo: "hr",                alt: "HR Excellence in Research" },
  hr_simbolo:  { archivo: "hr_simbolo",        alt: "HR Excellence in Research" },
  unizar_es:   { archivo: "unizar_es",         alt: "unizar.es" },
};

/* ------------------------------------------------------------------ */
/* Cargos predefinidos                                                  */
/* ------------------------------------------------------------------ */
const CONSEJO = "del Consejo de Estudiantes de la Facultad de Ciencias";
const TITULACIONES = [
  "Grado en Biotecnología", "Grado en Física", "Grado en Geología", "Grado en Matemáticas",
  "Grado en Óptica y Optometría", "Grado en Química",
  "Programa conjunto en Física y Matemáticas",
  "Programa conjunto en Matemáticas e Ingeniería Informática",
];
const CURSOS = ["1.º", "2.º", "3.º", "4.º", "5.º", "6.º"];

// g = { f: femenino, m: masculino, n: neutro }. Los parámetros se piden en el formulario.
const CARGOS = [
  { id: "presidencia", grupo: "Comisión Permanente", nombre: "Presidencia",
    g: { f: "Presidenta", m: "Presidente", n: "Presidencia" }, texto: (c) => `${c} ${CONSEJO}` },
  { id: "vicepresidencia", grupo: "Comisión Permanente", nombre: "Vicepresidencia",
    g: { f: "Vicepresidenta", m: "Vicepresidente", n: "Vicepresidencia" }, texto: (c) => `${c} ${CONSEJO}` },
  { id: "secretaria", grupo: "Comisión Permanente", nombre: "Secretaría",
    g: { f: "Secretaria", m: "Secretario", n: "Secretaría" }, texto: (c) => `${c} ${CONSEJO}` },
  { id: "tesoreria", grupo: "Comisión Permanente", nombre: "Tesorería",
    g: { f: "Tesorera", m: "Tesorero", n: "Tesorería" }, texto: (c) => `${c} ${CONSEJO}` },
  { id: "vocalia", grupo: "Comisión Permanente", nombre: "Vocalía",
    g: { f: "Vocal", m: "Vocal", n: "Vocalía" }, params: ["vocalia"],
    texto: (c, p) => `${c}${p.vocalia ? " de " + p.vocalia : ""} ${CONSEJO}` },
  { id: "pleno", grupo: "Consejo de Estudiantes", nombre: "Miembro del Pleno",
    g: { f: "Miembro", m: "Miembro", n: "Miembro" }, texto: (c) => `${c} del Pleno ${CONSEJO}` },
  { id: "titulacion", grupo: "Consejo de Estudiantes", nombre: "Delegación de titulación",
    g: { f: "Delegada", m: "Delegado", n: "Delegación" }, params: ["titulacion"],
    texto: (c, p) => `${c} de titulación${p.titulacion ? " del " + p.titulacion : ""}` },
  { id: "grupo", grupo: "Consejo de Estudiantes", nombre: "Delegación de grupo",
    g: { f: "Delegada", m: "Delegado", n: "Delegación" }, params: ["curso", "letra", "titulacion"],
    texto: (c, p) => `${c} de ${cursoTexto(p)}${p.titulacion ? " del " + p.titulacion : ""}` },
  { id: "subgrupo", grupo: "Consejo de Estudiantes", nombre: "Subdelegación de grupo",
    g: { f: "Subdelegada", m: "Subdelegado", n: "Subdelegación" }, params: ["curso", "letra", "titulacion"],
    texto: (c, p) => `${c} de ${cursoTexto(p)}${p.titulacion ? " del " + p.titulacion : ""}` },
  { id: "cfacultad", grupo: "Representación", nombre: "Consejo de Facultad",
    g: { f: "Representante", m: "Representante", n: "Representación" },
    texto: (c) => `${c} de estudiantes en el Consejo de la Facultad de Ciencias` },
  { id: "claustro", grupo: "Representación", nombre: "Claustro Universitario",
    g: { f: "Claustral", m: "Claustral", n: "Representación de estudiantes" },
    texto: (c, p, gen) => gen === "n" ? `${c} en el Claustro de la Universidad de Zaragoza` : `${c} de la Universidad de Zaragoza` },
  { id: "departamento", grupo: "Representación", nombre: "Consejo de Departamento",
    g: { f: "Representante", m: "Representante", n: "Representación" }, params: ["departamento"],
    texto: (c, p) => `${c} de estudiantes en el Consejo del Departamento${p.departamento ? " de " + p.departamento : ""}` },
  { id: "comision", grupo: "Representación", nombre: "Comisión de la Facultad",
    g: { f: "Representante", m: "Representante", n: "Representación" }, params: ["comision"],
    texto: (c, p) => `${c} de estudiantes en ${p.comision ? "la " + p.comision : "la Comisión"} de la Facultad de Ciencias` },
  { id: "sectorial", grupo: "Representación", nombre: "Asociación sectorial",
    g: { f: "Representante", m: "Representante", n: "Representación" }, params: ["asociacion"],
    texto: (c, p) => `${c} de la Facultad de Ciencias${p.asociacion ? " en " + p.asociacion : ""}` },
];

function cursoTexto(p) {
  const curso = p.curso || "1.º";
  return p.letra ? `${curso} ${p.letra.trim().toUpperCase()}` : `${curso} curso`;
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                           */
/* ------------------------------------------------------------------ */
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (v) => Math.round(v * 10) / 10;
const ri = (v) => Math.round(v);
const correos = (st) => (st.correo || "").split(/[,;\s]+/).filter(Boolean);
const lineas = (txt) => (txt || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

function cargarImagen(src) {
  return new Promise((ok, mal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => mal(new Error("No se pudo cargar " + src));
    im.src = src;
  });
}

const imagenes = {}; // clave -> { img, ratio, url (alojada), propia }

async function prepararLogos() {
  await Promise.all(Object.entries(LOGOS).map(async ([clave, def]) => {
    const img = await cargarImagen(`logos/svg/${def.archivo}.svg`);
    imagenes[clave] = {
      img, ratio: img.naturalWidth / img.naturalHeight, alt: def.alt,
      url: `${BASE_URL}logos/png/${def.archivo}_${VERSION_LOGOS}.png`,
      local: `logos/png/${def.archivo}_${VERSION_LOGOS}.png`,
    };
  }));
}

/* ------------------------------------------------------------------ */
/* Estado del formulario                                                */
/* ------------------------------------------------------------------ */
const form = $("#formulario");

function leerEstado() {
  const v = (id) => ($("#" + id)?.value ?? "").trim();
  const c = (id) => !!$("#" + id)?.checked;
  const radio = (name) => $(`input[name="${name}"]:checked`)?.value;
  return {
    nombre: v("nombre"), pronombres: v("pronombres"), cargo: $("#cargo").value,
    direccion: $("#direccion").value, correo: v("correo"), telefono: v("telefono"),
    web: c("con-web") ? v("web") : "", instagram: c("con-instagram") ? v("instagram").replace(/^@/, "") : "",
    principal: radio("principal"), secundario: radio("secundario"),
    iberus: c("con-iberus"), unita: c("con-unita"), hr: c("con-hr"), unizarEs: c("con-unizar-es"),
    urlPrincipal: v("url-principal"), urlSecundario: v("url-secundario"),
    composicion: radio("composicion"), ancho: Number($("#ancho").value) || 600,
    densidad: Number(radio("densidad")) || 2, linea: c("con-linea"),
    aviso: c("con-aviso") ? $("#aviso").value.trim() : "",
  };
}

/* ------------------------------------------------------------------ */
/* Maqueta común                                                        */
/* ------------------------------------------------------------------ */
// Ancho de referencia de cada composición: a ese ancho, k = 1 y el nombre mide 17 px.
const ANCHO_REFERENCIA = { horizontal: 600, vertical: 340, compacta: 520 };

// Todo escala con k = ancho / referencia.
function maqueta(st) {
  const W = st.ancho;
  const k = W / (ANCHO_REFERENCIA[st.composicion] || 600);
  const f = {
    nombre: r1(17 * k), pron: r1(13 * k), cargo: r1(14.5 * k), texto: r1(13.5 * k), aviso: r1(10.5 * k),
  };
  const pad = { x: ri(12 * k), arriba: ri((st.linea ? 16 : 6) * k), abajo: ri(12 * k) };

  // Cada logo ocupa una caja w × h que incluye el margen p de la placa (0 en los logos propios).
  const logo = (clave, alto) => {
    const im = imagenes[clave];
    if (!im) return null;
    const p = im.propia ? 0 : alto * MARGEN_PLACA;
    return { clave, w: r1(alto * im.ratio + 2 * p), h: r1(alto + 2 * p), p: r1(p) };
  };
  const escalar = (l, e) => ({ ...l, w: r1(l.w * e), h: r1(l.h * e), p: r1(l.p * e) });
  const ajustarAncho = (l, max) => (l && l.w > max ? escalar(l, max / l.w) : l);

  const principal = st.principal === "propio" ? (imagenes.propioPrincipal ? "propioPrincipal" : null) : st.principal;
  const secundario = st.secundario === "propio" ? (imagenes.propioSecundario ? "propioSecundario" : null)
    : st.secundario === "ninguno" ? null : st.secundario;

  // Logos que acompañan (Iberus, UNITA, HR), todos a la misma altura.
  const acompanantes = (alto, max, hueco) => {
    let fila = [];
    if (st.iberus) fila.push(logo("iberus", alto));
    if (st.unita) fila.push(logo("unita", alto));
    if (st.hr) {
      const completo = logo("hr", alto * 1.15);
      fila.push(completo.w - 2 * completo.p >= HR_MIN_PX ? completo : logo("hr_simbolo", alto));
    }
    fila = fila.filter(Boolean);
    const total = fila.reduce((s, l) => s + l.w, 0) + hueco * Math.max(0, fila.length - 1);
    if (total > max) {
      const e = (max - hueco * (fila.length - 1)) / (total - hueco * (fila.length - 1));
      fila = fila.map((l) => escalar(l, e));
    }
    return fila;
  };

  const m = { W, k, f, pad, st, composicion: st.composicion, hueco: ri(12 * k) };
  const interior = W - 2 * pad.x;

  if (st.composicion === "vertical") {
    m.colTexto = interior;
    m.principal = principal ? ajustarAncho(logo(principal, 62 * k), Math.min(interior, 250 * k)) : null;
    m.secundario = secundario ? ajustarAncho(logo(secundario, 46 * k), interior * 0.5) : null;
    const resto = interior - (m.secundario ? m.secundario.w + m.hueco * 1.5 : 0);
    m.acompanantes = acompanantes(26 * k, resto, m.hueco);
    m.unizarEs = st.unizarEs ? logo("unizar_es", 18 * k) : null;
  } else if (st.composicion === "compacta") {
    m.colTexto = interior;
    const fila = [];
    if (principal) fila.push(logo(principal, 40 * k));
    if (secundario) fila.push(logo(secundario, 40 * k));
    m.fila = fila;
    m.acompanantes = acompanantes(24 * k, interior, m.hueco);
    // Si todo no cabe en una línea, se escala la fila entera.
    const todos = [...m.fila, ...m.acompanantes];
    const huecoFila = ri(18 * k);
    const total = todos.reduce((s, l) => s + l.w, 0) + huecoFila * Math.max(0, todos.length - 1);
    if (total > interior) {
      const e = (interior - huecoFila * (todos.length - 1)) / (total - huecoFila * (todos.length - 1));
      m.fila = m.fila.map((l) => escalar(l, e));
      m.acompanantes = m.acompanantes.map((l) => escalar(l, e));
    }
    m.huecoFila = huecoFila;
    m.unizarEs = st.unizarEs ? logo("unizar_es", 16 * k) : null;
  } else {
    m.colLogos = ri(0.38 * W);
    m.huecoCol = ri(26 * k);
    m.colTexto = interior - m.colLogos - m.huecoCol;
    m.principal = principal ? ajustarAncho(logo(principal, 80 * k), m.colLogos) : null;
    m.acompanantes = acompanantes(30 * k, m.colLogos, m.hueco);
    m.secundario = secundario ? ajustarAncho(logo(secundario, 52 * k), m.colLogos) : null;
    m.unizarEs = st.unizarEs ? logo("unizar_es", 19 * k) : null;
  }
  m.parrafos = parrafos(st);
  return m;
}

// Bloques de texto: cada uno con su estilo y separación previa.
function parrafos(st) {
  const p = [];
  if (st.nombre) p.push({ tipo: "nombre", lineas: [st.nombre], pron: st.pronombres });
  const cargo = lineas(st.cargo);
  if (cargo.length) p.push({ tipo: "cargo", lineas: cargo, antes: 5 });
  const dir = lineas(st.direccion);
  if (dir.length) p.push({ tipo: "texto", lineas: dir, antes: 7 });
  const contacto = [];
  if (st.telefono) contacto.push({ texto: "Tel. " + st.telefono });
  for (const c of correos(st)) contacto.push({ texto: c, href: "mailto:" + c });
  if (st.web) contacto.push({ texto: st.web.replace(/^https?:\/\//, "").replace(/\/$/, ""), href: /^https?:/.test(st.web) ? st.web : "https://" + st.web });
  if (st.instagram) contacto.push({ texto: "Instagram @" + st.instagram, href: "https://www.instagram.com/" + st.instagram + "/" });
  if (contacto.length) p.push({ tipo: "contacto", items: contacto, antes: dir.length ? 2 : 7 });
  return p;
}

/* ------------------------------------------------------------------ */
/* Salida PNG (canvas)                                                  */
/* ------------------------------------------------------------------ */
function fuenteCanvas(tipo, f) {
  switch (tipo) {
    case "nombre": return `900 ${f.nombre}px Lato`;
    case "pron": return `400 ${f.pron}px Lato`;
    case "cargo": return `700 ${f.cargo}px Lato`;
    case "aviso": return `400 ${f.aviso}px Lato`;
    default: return `400 ${f.texto}px Lato`;
  }
}

function partirLinea(ctx, texto, ancho) {
  const palabras = texto.split(/\s+/);
  const out = [];
  let actual = "";
  for (const p of palabras) {
    const prueba = actual ? actual + " " + p : p;
    if (actual && ctx.measureText(prueba).width > ancho) { out.push(actual); actual = p; }
    else actual = prueba;
  }
  if (actual) out.push(actual);
  return out;
}

// Coloca el texto en una columna; devuelve la altura y una lista de órdenes de dibujo.
function componerTexto(ctx, m, ancho) {
  const ord = [];
  let y = 0;
  const alto = (px) => px * 1.32;
  for (const p of m.parrafos) {
    y += (p.antes || 0) * m.k;
    if (p.tipo === "nombre") {
      ctx.font = fuenteCanvas("nombre", m.f);
      const filas = partirLinea(ctx, p.lineas[0], ancho);
      filas.forEach((t, i) => {
        ord.push({ t, x: 0, y: y + m.f.nombre, font: fuenteCanvas("nombre", m.f), color: "#000" });
        if (i === filas.length - 1 && p.pron) {
          const w = ctx.measureText(t + " ").width;
          ctx.font = fuenteCanvas("pron", m.f);
          const pron = `(${p.pron})`;
          if (w + ctx.measureText(pron).width <= ancho) {
            ord.push({ t: pron, x: w, y: y + m.f.nombre, font: fuenteCanvas("pron", m.f), color: GRIS });
          } else {
            y += alto(m.f.nombre);
            ord.push({ t: pron, x: 0, y: y + m.f.pron, font: fuenteCanvas("pron", m.f), color: GRIS });
          }
          ctx.font = fuenteCanvas("nombre", m.f);
        }
        y += alto(m.f.nombre);
      });
    } else {
      const tipo = p.tipo === "contacto" ? "texto" : p.tipo;
      const px = m.f[tipo];
      const items = p.items ? p.items.map((i) => i.texto) : p.lineas;
      ctx.font = fuenteCanvas(tipo, m.f);
      for (const linea of items) {
        for (const t of partirLinea(ctx, linea, ancho)) {
          ord.push({ t, x: 0, y: y + px, font: fuenteCanvas(tipo, m.f), color: p.tipo === "cargo" ? AZUL : "#000" });
          y += alto(px);
        }
      }
    }
  }
  return { alto: y, ord };
}

function dibujarLogo(ctx, l, x, y) {
  if (!l) return;
  // En el PNG la placa es blanco sobre blanco: solo se dibuja el logo, dentro del margen.
  ctx.drawImage(imagenes[l.clave].img, x + l.p, y + l.p, l.w - 2 * l.p, l.h - 2 * l.p);
}

function dibujarPNG(canvas, m, densidad) {
  const ctx = canvas.getContext("2d");
  const { W, pad, k } = m;
  const plan = [];   // órdenes de dibujo con coordenadas absolutas
  let H;

  if (m.composicion === "horizontal") {
    const xT = pad.x + m.colLogos + m.huecoCol;
    const txt = componerTexto(ctx, m, m.colTexto);
    let yL = pad.arriba;
    if (m.principal) { plan.push(["logo", m.principal, pad.x, yL]); yL += m.principal.h; }
    if (m.acompanantes.length) {
      yL += 14 * k;
      const hFila = Math.max(...m.acompanantes.map((l) => l.h));
      let x = pad.x;
      for (const l of m.acompanantes) { plan.push(["logo", l, x, yL + (hFila - l.h) / 2]); x += l.w + m.hueco; }
      yL += hFila;
    }
    if (m.secundario) { yL += 16 * k; plan.push(["logo", m.secundario, pad.x, yL]); yL += m.secundario.h; }
    let yT = pad.arriba + 1 * k;
    txt.ord.forEach((o) => plan.push(["texto", o, xT, yT]));
    yT += txt.alto;
    if (m.unizarEs) { yT += 12 * k; plan.push(["logo", m.unizarEs, xT, yT]); yT += m.unizarEs.h; }
    H = Math.max(yL, yT) + pad.abajo;
  } else if (m.composicion === "vertical") {
    let y = pad.arriba;
    if (m.principal) { plan.push(["logo", m.principal, pad.x, y]); y += m.principal.h + 14 * k; }
    const txt = componerTexto(ctx, m, m.colTexto);
    txt.ord.forEach((o) => plan.push(["texto", o, pad.x, y]));
    y += txt.alto;
    if (m.unizarEs) { y += 10 * k; plan.push(["logo", m.unizarEs, pad.x, y]); y += m.unizarEs.h; }
    const fila = [m.secundario, ...m.acompanantes].filter(Boolean);
    if (fila.length) {
      y += 16 * k;
      const hFila = Math.max(...fila.map((l) => l.h));
      let x = pad.x;
      fila.forEach((l, i) => { plan.push(["logo", l, x, y + (hFila - l.h) / 2]); x += l.w + (i === 0 && m.secundario ? m.hueco * 1.5 : m.hueco); });
      y += hFila;
    }
    H = y + pad.abajo;
  } else {
    let y = pad.arriba;
    const txt = componerTexto(ctx, m, m.colTexto);
    txt.ord.forEach((o) => plan.push(["texto", o, pad.x, y]));
    y += txt.alto;
    if (m.unizarEs) { y += 8 * k; plan.push(["logo", m.unizarEs, pad.x, y]); y += m.unizarEs.h; }
    const fila = [...m.fila, ...m.acompanantes];
    if (fila.length) {
      y += 14 * k;
      const hFila = Math.max(...fila.map((l) => l.h));
      let x = pad.x;
      for (const l of fila) { plan.push(["logo", l, x, y + (hFila - l.h) / 2]); x += l.w + m.huecoFila; }
      y += hFila;
    }
    H = y + pad.abajo;
  }

  // Aviso de confidencialidad a todo lo ancho.
  let avisoOrd = [];
  if (m.st.aviso) {
    ctx.font = fuenteCanvas("aviso", m.f);
    const filas = [];
    for (const l of lineas(m.st.aviso)) filas.push(...partirLinea(ctx, l, W - 2 * pad.x));
    let y = H - pad.abajo + 12 * k;
    for (const t of filas) {
      avisoOrd.push(["texto", { t, x: 0, y: m.f.aviso, font: fuenteCanvas("aviso", m.f), color: GRIS }, pad.x, y]);
      y += m.f.aviso * 1.4;
    }
    H = y + pad.abajo;
  }

  H = Math.ceil(H);
  canvas.width = Math.round(W * densidad);
  canvas.height = Math.round(H * densidad);
  canvas.style.width = W + "px";
  const c = canvas.getContext("2d");
  c.setTransform(densidad, 0, 0, densidad, 0, 0);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  if (m.st.linea) { c.fillStyle = "#000"; c.fillRect(pad.x, 0, W - 2 * pad.x, Math.max(1, densidad >= 2 ? 1 : 1)); }
  c.textBaseline = "alphabetic";
  for (const [tipo, o, x, y] of [...plan, ...avisoOrd]) {
    if (tipo === "logo") dibujarLogo(c, o, x, y);
    else { c.font = o.font; c.fillStyle = o.color; c.fillText(o.t, x + o.x, y + o.y); }
  }
  return { W, H };
}

/* ------------------------------------------------------------------ */
/* Salida HTML                                                          */
/* ------------------------------------------------------------------ */
// avisos: lista donde se apuntan los logos propios que no pueden ir en el HTML.
function htmlLogo(l, opts, avisos, estiloExtra = "") {
  if (!l) return "";
  const im = imagenes[l.clave];
  let src;
  if (im.propia) {
    src = im.urlPublica;
    if (!src) { avisos.push(im.alt); return ""; }
  } else src = opts.local ? im.local : im.url;
  return `<img src="${esc(src)}" width="${ri(l.w)}" height="${ri(l.h)}" alt="${esc(im.alt)}" style="display:block;border:0;width:${ri(l.w)}px;height:auto${estiloExtra}">`;
}

function htmlFila(logos, hueco, opts, avisos) {
  const celdas = logos.map((l, i) => {
    const img = htmlLogo(l, opts, avisos);
    return img ? `<td style="padding:0 ${i < logos.length - 1 ? ri(hueco) : 0}px 0 0;vertical-align:middle">${img}</td>` : "";
  }).join("");
  return celdas ? `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse"><tr>${celdas}</tr></table>` : "";
}

function htmlTexto(m) {
  const f = m.f;
  const lh = "line-height:1.32";
  return m.parrafos.map((p) => {
    const pt = p.antes ? `padding-top:${ri(p.antes * m.k)}px;` : "";
    if (p.tipo === "nombre") {
      const pron = p.pron ? ` <span style="font-weight:400;font-size:${f.pron}px;color:${GRIS}">(${esc(p.pron)})</span>` : "";
      return `<div style="${pt}font-size:${f.nombre}px;font-weight:900;color:#000000;${lh}">${esc(p.lineas[0])}${pron}</div>`;
    }
    if (p.tipo === "cargo") return `<div style="${pt}font-size:${f.cargo}px;font-weight:700;color:${AZUL};${lh}">${p.lineas.map(esc).join("<br>")}</div>`;
    if (p.tipo === "texto") return `<div style="${pt}font-size:${f.texto}px;color:#000000;${lh}">${p.lineas.map(esc).join("<br>")}</div>`;
    const items = p.items.map((i) => i.href
      ? `<a href="${esc(i.href)}" style="color:${AZUL};text-decoration:none">${esc(i.texto)}</a>` : esc(i.texto));
    return `<div style="${pt}font-size:${f.texto}px;color:#000000;${lh}">${items.join("<br>")}</div>`;
  }).join("");
}

function generarHTML(m, opts = {}) {
  const avisos = [];
  const { pad, k, W } = m;
  const borde = m.st.linea ? "border-top:1px solid #000000;" : "";
  const tabla = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;
  const ue = m.unizarEs ? `<div style="padding-top:${ri(12 * k)}px">${htmlLogo(m.unizarEs, opts, avisos)}</div>` : "";
  let cuerpo;

  if (m.composicion === "horizontal") {
    let izq = htmlLogo(m.principal, opts, avisos);
    if (m.acompanantes.length) izq += `<div style="padding-top:${ri(14 * k)}px">${htmlFila(m.acompanantes, m.hueco, opts, avisos)}</div>`;
    if (m.secundario) {
      const s = htmlLogo(m.secundario, opts, avisos);
      if (s) izq += `<div style="padding-top:${ri(16 * k)}px">${s}</div>`;
    }
    cuerpo = `<tr><td style="padding:${pad.arriba}px ${m.huecoCol}px ${pad.abajo}px ${pad.x}px;vertical-align:top;width:${m.colLogos}px">${izq}</td>`
      + `<td style="padding:${pad.arriba}px ${pad.x}px ${pad.abajo}px 0;vertical-align:top;width:${m.colTexto}px">${htmlTexto(m)}${ue}</td></tr>`;
  } else if (m.composicion === "vertical") {
    let c = m.principal ? `<div style="padding-bottom:${ri(14 * k)}px">${htmlLogo(m.principal, opts, avisos)}</div>` : "";
    c += htmlTexto(m) + ue;
    const fila = [m.secundario, ...m.acompanantes].filter(Boolean);
    if (fila.length) c += `<div style="padding-top:${ri(16 * k)}px">${htmlFila(fila, m.hueco * 1.25, opts, avisos)}</div>`;
    cuerpo = `<tr><td style="padding:${pad.arriba}px ${pad.x}px ${pad.abajo}px ${pad.x}px;vertical-align:top">${c}</td></tr>`;
  } else {
    let c = htmlTexto(m) + (m.unizarEs ? `<div style="padding-top:${ri(8 * k)}px">${htmlLogo(m.unizarEs, opts, avisos)}</div>` : "");
    const fila = [...m.fila, ...m.acompanantes];
    if (fila.length) c += `<div style="padding-top:${ri(14 * k)}px">${htmlFila(fila, m.huecoFila, opts, avisos)}</div>`;
    cuerpo = `<tr><td style="padding:${pad.arriba}px ${pad.x}px ${pad.abajo}px ${pad.x}px;vertical-align:top">${c}</td></tr>`;
  }

  if (m.st.aviso) {
    const cols = m.composicion === "horizontal" ? ` colspan="2"` : "";
    cuerpo += `<tr><td${cols} style="padding:0 ${pad.x}px ${pad.abajo}px ${pad.x}px;font-size:${m.f.aviso}px;line-height:1.4;color:${GRIS}">${lineas(m.st.aviso).map(esc).join("<br>")}</td></tr>`;
  }
  const html = `<table ${tabla} style="border-collapse:collapse;${borde}font-family:${FUENTE_HTML};width:${W}px;max-width:100%;background:#ffffff">${cuerpo}</table>`;
  return { html, avisos };
}

function generarTexto(st) {
  const out = [];
  if (st.nombre) out.push(st.nombre + (st.pronombres ? ` (${st.pronombres})` : ""));
  out.push(...lineas(st.cargo), ...lineas(st.direccion));
  if (st.telefono) out.push("Tel. " + st.telefono);
  out.push(...correos(st));
  if (st.web) out.push(st.web.replace(/^https?:\/\//, "").replace(/\/$/, ""));
  if (st.instagram) out.push("Instagram @" + st.instagram);
  if (st.aviso) out.push("", ...lineas(st.aviso));
  return out.join("\n");
}

function documentoHTML(html, st) {
  return `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<title>Firma de ${esc(st.nombre || "correo")}</title>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;
}

/* ------------------------------------------------------------------ */
/* Interfaz                                                             */
/* ------------------------------------------------------------------ */
let ultimo = null; // { st, m, html, avisos }
let fuentesListas = false;

async function actualizar() {
  const st = leerEstado();
  guardar();
  $("#ancho-valor").textContent = st.ancho;
  sincronizarControles(st);
  if (!fuentesListas) {
    await Promise.all(["400", "700", "900"].map((w) => document.fonts.load(`${w} 16px Lato`)));
    fuentesListas = true;
  }
  const m = maqueta(st);
  const canvas = $("#lienzo");
  const dim = dibujarPNG(canvas, m, st.densidad);
  const { html, avisos } = generarHTML(m);
  const previa = generarHTML(m, { local: true });
  $("#vista-html").innerHTML = previa.html;
  ultimo = { st, m, html, avisos, dim };

  $("#medidas").textContent = `${dim.W} × ${dim.H} px visibles · PNG de ${canvas.width} × ${canvas.height} px (${st.densidad}×)`;
  const caracteres = html.length;
  const aviso = $("#aviso-html");
  const partes = [];
  if (avisos.length) partes.push(`El logo que has subido (${avisos.map(esc).join(", ")}) no sale en la versión HTML porque no tiene una dirección pública. Pega su URL en el apartado de logos o usa el PNG.`);
  if (caracteres > 9500) partes.push(`La firma HTML ocupa ${caracteres} caracteres y Gmail admite como mucho 10.000. Quita algún logo o el aviso legal.`);
  aviso.innerHTML = partes.map((p) => `<p>${p}</p>`).join("");
  aviso.hidden = partes.length === 0;
  $("#nombre-vacio").hidden = !!st.nombre;
}

function sincronizarControles(st) {
  $("#campo-url-principal").hidden = st.principal !== "propio";
  $("#campo-url-secundario").hidden = st.secundario !== "propio";
  $("#web").disabled = !$("#con-web").checked;
  $("#instagram").disabled = !$("#con-instagram").checked;
  $("#aviso").hidden = !$("#con-aviso").checked;
  $$(".opcion-densidad").forEach((e) => e.classList.toggle("activa", e.querySelector("input").checked));
}

/* Cargos: plantilla + género + parámetros */
function montarCargos() {
  const sel = $("#plantilla");
  const grupos = {};
  for (const c of CARGOS) (grupos[c.grupo] ||= []).push(c);
  sel.innerHTML = `<option value="">Elige un cargo…</option>` + Object.entries(grupos).map(([g, cs]) =>
    `<optgroup label="${esc(g)}">${cs.map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</optgroup>`).join("");
  $("#lista-titulaciones").innerHTML = TITULACIONES.map((t) => `<option value="${esc(t)}">`).join("");
  $("#param-curso").innerHTML = CURSOS.map((c) => `<option>${c}</option>`).join("");
  const refrescar = () => {
    const c = CARGOS.find((x) => x.id === sel.value);
    const params = c?.params || [];
    $$(".param").forEach((e) => { e.hidden = !params.includes(e.dataset.param); });
    $("#bloque-genero").hidden = !c || (c.g.f === c.g.m && c.g.m === c.g.n);
    $("#anadir-cargo").disabled = !c;
    $("#cargo-previo").textContent = c ? textoCargo(c) : "";
  };
  sel.addEventListener("change", refrescar);
  $$("#plantilla-params input, #plantilla-params select, input[name=genero]").forEach((e) => e.addEventListener("input", refrescar));
  $("#anadir-cargo").addEventListener("click", () => {
    const c = CARGOS.find((x) => x.id === sel.value);
    if (!c) return;
    const ta = $("#cargo");
    ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + textoCargo(c);
    actualizar();
  });
  refrescar();
}

function textoCargo(c) {
  const gen = $("input[name=genero]:checked")?.value || "n";
  const p = {
    vocalia: $("#param-vocalia").value.trim(), titulacion: $("#param-titulacion").value.trim(),
    curso: $("#param-curso").value, letra: $("#param-letra").value.trim(),
    departamento: $("#param-departamento").value.trim(), comision: $("#param-comision").value.trim(),
    asociacion: $("#param-asociacion").value.trim(),
  };
  return c.texto(c.g[gen], p, gen).replace(/\s+/g, " ").trim();
}

/* Logos propios */
function montarSubidas() {
  for (const [id, clave] of [["archivo-principal", "propioPrincipal"], ["archivo-secundario", "propioSecundario"]]) {
    $("#" + id).addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const datos = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
      await registrarPropio(clave, datos, file.name);
      $(`input[name="${clave === "propioPrincipal" ? "principal" : "secundario"}"][value="propio"]`).checked = true;
      actualizar();
    });
  }
  $("#url-principal").addEventListener("input", (e) => { if (imagenes.propioPrincipal) imagenes.propioPrincipal.urlPublica = e.target.value.trim(); });
  $("#url-secundario").addEventListener("input", (e) => { if (imagenes.propioSecundario) imagenes.propioSecundario.urlPublica = e.target.value.trim(); });
}

async function registrarPropio(clave, datos, nombre) {
  const img = await cargarImagen(datos);
  const urlId = clave === "propioPrincipal" ? "url-principal" : "url-secundario";
  imagenes[clave] = {
    img, ratio: (img.naturalWidth || 300) / (img.naturalHeight || 100), propia: true, datos,
    alt: (nombre || "Logo").replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " "),
    urlPublica: $("#" + urlId).value.trim(),
  };
  $(`#${clave === "propioPrincipal" ? "nombre-principal" : "nombre-secundario"}`).textContent = nombre || "logo propio";
}

/* Guardado local */
function guardar() {
  const datos = {};
  for (const e of $$("input, textarea, select", form)) {
    if (!e.id && e.type !== "radio") continue;
    if (e.type === "file") continue;
    if (e.type === "radio") { if (e.checked) datos["radio:" + e.name] = e.value; }
    else if (e.type === "checkbox") datos[e.id] = e.checked;
    else datos[e.id] = e.value;
  }
  for (const clave of ["propioPrincipal", "propioSecundario"]) {
    const im = imagenes[clave];
    if (im && im.datos && im.datos.length < 1_500_000) datos["img:" + clave] = [im.datos, im.alt];
  }
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(datos)); } catch (e) { /* sin espacio o sin permiso */ }
}

async function restaurar() {
  let datos;
  try { datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO) || "null"); } catch (e) { datos = null; }
  if (!datos) return;
  for (const [k, v] of Object.entries(datos)) {
    if (k.startsWith("radio:")) {
      const r = $(`input[name="${k.slice(6)}"][value="${CSS.escape(v)}"]`, form);
      if (r) r.checked = true;
    } else if (k.startsWith("img:")) {
      try { await registrarPropio(k.slice(4), v[0], v[1]); } catch (e) { /* imagen dañada */ }
    } else {
      const e = $("#" + CSS.escape(k), form);
      if (!e) continue;
      if (e.type === "checkbox") e.checked = !!v; else e.value = v;
    }
  }
}

/* Portapapeles y descargas */
function tostada(msg) {
  const t = $("#tostada");
  t.textContent = msg;
  t.classList.add("visible");
  clearTimeout(tostada.t);
  tostada.t = setTimeout(() => t.classList.remove("visible"), 2600);
}

async function copiar({ html, texto }) {
  if (navigator.clipboard && window.ClipboardItem && window.isSecureContext && html) {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([texto], { type: "text/plain" }),
      })]);
      return true;
    } catch (e) { /* dentro de un iframe sin permiso: se intenta lo antiguo */ }
  } else if (navigator.clipboard && window.isSecureContext && !html) {
    try { await navigator.clipboard.writeText(texto); return true; } catch (e) { /* idem */ }
  }
  const caja = document.createElement(html ? "div" : "textarea");
  caja.style.cssText = "position:fixed;left:-9999px;top:0;background:#fff";
  if (html) { caja.contentEditable = "true"; caja.innerHTML = html; } else caja.value = texto;
  document.body.appendChild(caja);
  let ok = false;
  try {
    if (html) {
      const rango = document.createRange();
      rango.selectNodeContents(caja);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rango);
    } else caja.select();
    ok = document.execCommand("copy");
  } catch (e) { ok = false; }
  getSelection().removeAllRanges();
  caja.remove();
  return ok;
}

function descargar(blob, nombre) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function nombreArchivo(ext) {
  const base = (ultimo?.st.nombre || "firma").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "firma";
  return `firma_${base}${ext}`;
}

function montarAcciones() {
  $("#copiar-firma").addEventListener("click", async () => {
    if (!ultimo) return;
    const ok = await copiar({ html: ultimo.html, texto: generarTexto(ultimo.st) });
    tostada(ok ? "Firma copiada. Pégala en los ajustes de firma de tu correo." : "No se ha podido copiar. Selecciona la vista previa HTML y cópiala a mano.");
  });
  $("#copiar-codigo").addEventListener("click", async () => {
    if (!ultimo) return;
    const ok = await copiar({ texto: ultimo.html });
    tostada(ok ? "Código HTML copiado." : "No se ha podido copiar el código.");
  });
  $("#copiar-texto").addEventListener("click", async () => {
    if (!ultimo) return;
    const ok = await copiar({ texto: generarTexto(ultimo.st) });
    tostada(ok ? "Texto copiado." : "No se ha podido copiar el texto.");
  });
  $("#descargar-png").addEventListener("click", () => {
    $("#lienzo").toBlob((b) => descargar(b, nombreArchivo(ultimo.st.densidad > 1 ? `@${ultimo.st.densidad}x.png` : ".png")), "image/png");
  });
  $("#descargar-html").addEventListener("click", () => {
    if (!ultimo) return;
    descargar(new Blob([documentoHTML(ultimo.html, ultimo.st)], { type: "text/html" }), nombreArchivo(".html"));
  });
  $("#borrar-datos").addEventListener("click", () => {
    try { localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* nada */ }
    location.reload();
  });
  // Pestañas de la vista previa y del tutorial
  $$("[role=tablist]").forEach((lista) => {
    const tabs = $$("[role=tab]", lista);
    const activar = (tab, foco) => {
      tabs.forEach((t) => {
        const sel = t === tab;
        t.setAttribute("aria-selected", sel);
        t.tabIndex = sel ? 0 : -1;
        $("#" + t.getAttribute("aria-controls")).hidden = !sel;
      });
      if (foco) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => activar(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); activar(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });
  // Enlaces del resultado que abren una pestaña concreta del tutorial
  $$("[data-tutorial]").forEach((a) => a.addEventListener("click", (e) => {
    const tab = $("#tab-" + a.dataset.tutorial);
    if (tab) { e.preventDefault(); tab.click(); $("#tutorial").scrollIntoView({ behavior: "smooth", block: "start" }); }
  }));
}

/* Composición: al cambiarla se propone un ancho adecuado */
function montarComposicion() {
  $$("input[name=composicion]").forEach((r) => r.addEventListener("change", () => {
    $("#ancho").value = ANCHO_REFERENCIA[r.value];
    actualizar();
  }));
}

let temporizador;
function programar() { clearTimeout(temporizador); temporizador = setTimeout(actualizar, 120); }

async function iniciar() {
  montarCargos();
  montarSubidas();
  montarComposicion();
  montarAcciones();
  try { await prepararLogos(); }
  catch (e) { $("#error-carga").hidden = false; console.error(e); return; }
  await restaurar();
  form.addEventListener("input", programar);
  form.addEventListener("change", programar);
  form.addEventListener("submit", (e) => e.preventDefault());
  actualizar();
}

iniciar();
