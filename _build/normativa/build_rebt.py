"""Genera la sección Normativa REBT de nexell.es desde el texto consolidado oficial del BOE (BOE-A-2002-18099).

    python3 _build/normativa/build_rebt.py [--fuente RUTA_HTML_BOE] [--descargar-imagenes]

Salida (en la raíz de la web):
    normativa/rebt/index.html          índice: Real Decreto, Reglamento, ITC-BT-01 a 52, buscador, criterio legal
    normativa/rebt/real-decreto.html   RD 842/2002 (parte dispositiva) y Reglamento (arts. 1 a 29)
    normativa/rebt/itc-bt-NN.html      una página por ITC, con anclas estables por apartado y por tabla/figura
    normativa/rebt/anclas.json         todas las anclas generadas (las usan citas.js y los tests)
    normativa/rebt/buscar.json         índice del buscador (texto por apartado)
    normativa/rebt/citas.js            función cita → enlace (plantilla _build/normativa/citas.js + anclas)
    normativa/rebt/normativa.css, normativa/rebt/buscar.js

Reglas:
- La fuente es la copia archivada del BOE (SHA-256 en fuente_rebt.json). Si el SHA no coincide, se detiene.
- El texto se copia tal cual (elementos y texto del BOE); solo se añaden ids, se reescriben las rutas de imagen a la copia
  local registrada y los enlaces relativos del BOE a https://www.boe.es. Nada se resume ni se reescribe.
- Imágenes: copia local en normativa/rebt/img/, cada una con URL oficial y SHA-256 en fuente_rebt.json.
- Las Guías Técnicas del Ministerio no se reproducen: solo se enlazan (URL oficial del índice archivado).
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString, Tag

AQUI = Path(__file__).resolve().parent
WEB = AQUI.parents[1]
OUT = WEB / "normativa" / "rebt"
REG = json.loads((AQUI / "fuente_rebt.json").read_text(encoding="utf-8"))
FUENTE_DEF = WEB.parent / "nexelldox-mep" / REG["fuente_html"]["ruta"]

BOE = "https://www.boe.es"
URL_OFICIAL = REG["documento"]["url_consolidado"]
VERSION = REG["version_consolidada"]["fecha"]
FORMULAS = {f["sha256"] for f in REG["formulas_incrustadas"]["lista"]}

TAGS_OK = {"p", "strong", "em", "sup", "sub", "br", "table", "thead", "tbody", "tfoot", "tr", "td", "th", "col", "colgroup",
           "img", "a", "blockquote", "h4", "h5", "span", "b", "i", "u", "ul", "ol", "li"}
ATTRS_OK = {"class", "colspan", "rowspan", "src", "alt", "width", "href", "id"}

RE_APDO = re.compile(r"^(\d{1,2}(?:\.\d{1,2})*)\.?\s+(\S.*)$", re.S)
RE_CAP = re.compile(r"^(Tabla|TABLA|Figura|FIGURA|Esquema|ESQUEMA)\s+(\d+(?:\.\d+)*)\b")


def norm(t: str) -> str:
    return " ".join(t.split())


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


# --------------------------------------------------------------------------------------------- lectura de la fuente
def leer_fuente(ruta: Path) -> BeautifulSoup:
    if not ruta.exists():
        raise SystemExit(f"No está la fuente {ruta}.\n{REG['fuente_html']['_recuperar']}")
    b = ruta.read_bytes()
    if sha(b) != REG["fuente_html"]["sha256"]:
        raise SystemExit(f"SHA-256 distinto del registrado en fuente_rebt.json: {ruta}")
    s = BeautifulSoup(b.decode("utf-8"), "lxml")
    lit = norm(s.select_one("#barraSep").get_text(" ")) if s.select_one("#barraSep") else ""
    if REG["version_consolidada"]["literal"] not in lit:
        raise SystemExit("La cabecera del BOE no dice la versión registrada en fuente_rebt.json")
    return s


def comprobar_imagenes(descargar: bool) -> dict:
    """Devuelve {src_boe: ruta_relativa_local}. Comprueba (o descarga) cada imagen contra su SHA-256 registrado."""
    mapa = {}
    for im in REG["imagenes"]:
        dst = WEB / im["archivo"]
        if descargar and not (dst.exists() and sha(dst.read_bytes()) == im["sha256"]):
            req = urllib.request.Request(im["url"], headers={"User-Agent": "Mozilla/5.0 (nexell.es normativa)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                blob = r.read()
            if sha(blob) != im["sha256"]:
                raise SystemExit(f"SHA-256 distinto (la imagen del BOE cambió): {im['url']}")
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(blob)
        if not dst.exists() or sha(dst.read_bytes()) != im["sha256"]:
            raise SystemExit(f"Falta o no coincide la imagen {dst} (use --descargar-imagenes)")
        mapa[im["url"][len(BOE):]] = "img/" + dst.name
    return mapa


def bloques(s: BeautifulSoup) -> dict:
    return {d["id"]: d for d in s.select("div.bloque[id]")}


def redaccion(div: Tag) -> str:
    """Literal de la redacción seleccionada del bloque en el BOE (radio marcado), si el bloque tiene selector."""
    r = div.select_one("form input[checked]")
    if not r:
        return ""
    lab = div.select_one(f'label[for="{r.get("id")}"]')
    return norm(lab.get_text(" ")) if lab else ""


# --------------------------------------------------------------------------------------------- limpieza y anclas
def limpiar(div: Tag, imgs: dict) -> list[Tag]:
    """Hijos de contenido del bloque, saneados (lista blanca), con rutas de imagen y enlaces reescritos."""
    out = []
    for ch in list(div.children):
        if isinstance(ch, NavigableString) or not isinstance(ch, Tag):
            continue
        if ch.name == "form" or (ch.name == "p" and "bloque" in (ch.get("class") or [])):
            continue
        out.append(ch)
    for el in out:
        for t in [el, *el.find_all(True)]:
            if t.name not in TAGS_OK:
                t.unwrap() if t is not el else None
                continue
            for a in list(t.attrs):
                if a not in ATTRS_OK:
                    del t[a]
            if t.name == "img":
                src = t.get("src", "")
                if src.startswith("/datos/"):
                    if src not in imgs:
                        raise SystemExit(f"Imagen del BOE sin registrar en fuente_rebt.json: {src}")
                    t["src"] = imgs[src]
                    t["alt"] = "Imagen del BOE " + src.rsplit("/", 1)[1]
                    t["loading"] = "lazy"
                    w = t.attrs.pop("width", None)
                    if w:
                        t["style"] = f"width:{int(w)}px"
                elif src.startswith("data:image/"):
                    cab, _, dat = src.partition(",")
                    h = sha(base64.b64decode(dat)) if cab.endswith(";base64") else ""
                    if h not in FORMULAS:
                        raise SystemExit(f"Fórmula data: sin registrar en fuente_rebt.json (SHA-256 {h or 'no base64'})")
                    t["alt"] = "Fórmula (imagen del BOE)"
                    t["data-sha256"] = h
                    t.attrs.pop("width", None)
                else:
                    raise SystemExit(f"Imagen inesperada: {src[:80]}")
            if t.name == "a":
                h = t.get("href", "")
                if h.startswith("/"):
                    t["href"] = BOE + h
                elif not h.startswith(("http://", "https://", "#")):
                    del t["href"]
                if t.get("href", "").startswith("http"):
                    t["target"] = "_blank"
                    t["rel"] = "noopener"
    return out


def anclar_itc(items: list[Tag], clave: str, avisos: list) -> dict:
    """Añade ids estables: apartados (#apdo-2-2-2) y tablas/figuras/esquemas (#tabla-1). Devuelve {id: título}."""
    anclas: dict[str, str] = {}
    usados: set[str] = set()
    en_indice = False
    vistos_indice: set[str] = set()
    hijos: dict[str, int] = {"": 0}
    pref = ""
    # Índice sin rótulo «0. ÍNDICE» (p. ej. ITC-BT-52): la lista de títulos se repite después en el cuerpo
    saltar = -1
    unos = [i for i, x in enumerate(items) if x.name == "p" and re.match(r"^1\.\s+\S", norm(x.get_text(" ")))]
    if len(unos) >= 2 and not any(re.match(r"^0\.?\s*ÍNDICE$", norm(x.get_text(" "))) for x in items if x.name == "p"):
        a = RE_APDO.match(norm(items[unos[0]].get_text(" "))).group(2).rstrip(".").lower()
        for j in unos[1:]:
            if RE_APDO.match(norm(items[j].get_text(" "))).group(2).rstrip(".").lower() == a:
                saltar = j
                avisos.append(f"{clave}: índice sin rótulo; el cuerpo empieza en el párrafo {j}")
                break
    for idx, el in enumerate(items):
        if el.name != "p" or idx < saltar:
            continue
        cls = el.get("class") or []
        t = norm(el.get_text(" "))
        if re.match(r"^0\.?\s*ÍNDICE$", t):
            en_indice = True
            continue
        ma = re.match(r"^APÉNDICE ([IVX]+)$", t)
        if ma and not en_indice:
            pref = f"apendice-{ma.group(1).lower()}-"
            el["id"] = pref.rstrip("-")
            anclas[el["id"]] = t
            usados, hijos = set(), {"": 0}
            continue
        if ma:
            continue
        m = RE_APDO.match(t)
        if en_indice:
            if m and m.group(1) not in vistos_indice and len(t) <= 400:
                vistos_indice.add(m.group(1))
                continue
            en_indice = False  # se repite un número (vuelve el «1.»): empieza el cuerpo
        if m and ("parrafo" in cls or "parrafo_2" in cls or not cls):
            num, tit = m.group(1), m.group(2)
            partes = num.split(".")
            padre = ".".join(partes[:-1])
            k = int(partes[-1])
            punto = bool(re.match(r"^\d+\.\s", t))
            inicio_ok = tit[:1] == "(" or (tit[:1].isalpha() and tit[:1].isupper())
            if len(partes) == 1:  # apartado principal: «N. TÍTULO» corto (mayúsculas o negrita si acaba en punto)
                es_tit = (punto and inicio_ok and len(tit) <= 200 and not tit.endswith((";", ","))
                          and (not tit.endswith(".") or tit == tit.upper() or el.find("strong") is not None))
                en_linea = False
            else:  # subapartado: título propio o párrafo numerado («3.1 Para su ejecución…»): ambos son el apdo. citable
                es_tit = inicio_ok
                en_linea = len(tit) > 160
            fr = re.match(r"^(.{3,150}?\.)(?:\s+|\s*[–—]\s*)[A-ZÁÉÍÓÚÑ(«]", tit) if en_linea else None
            if es_tit and num not in usados and padre in hijos and k == hijos[padre] + 1:
                if en_linea:
                    tit = fr.group(1) if fr else tit[:100].rsplit(" ", 1)[0] + "…"
                aid = pref + "apdo-" + num.replace(".", "-")
                el["id"] = aid
                el["class"] = cls + ["apdo", f"nivel-{len(partes)}"]
                anclas[aid] = f"{num} {tit}"
                usados.add(num)
                hijos[padre] = k
                hijos[num] = 0
                continue
        mc = RE_CAP.match(t)
        if mc and ("centro_cursiva" in cls or "centro_redonda" in cls):
            tipo = mc.group(1).lower()
            aid = f"{tipo}-{mc.group(2).replace('.', '-')}"
            if aid in anclas:
                n = 2
                while f"{aid}-{n}" in anclas:
                    n += 1
                avisos.append(f"{clave}: «{t[:50]}» repetida; ancla {aid}-{n}")
                aid = f"{aid}-{n}"
            sig = next((x for x in items[idx + 1:idx + 2]), None)
            ant = items[idx - 1] if idx > 0 else None
            def es_obj(x):
                return x is not None and (x.name == "table" or (x.name == "p" and "imagen" in (x.get("class") or [])))
            destino = el if (es_obj(sig) or not es_obj(ant)) else ant  # pie debajo del objeto → ancla en el objeto
            if destino.get("id"):
                avisos.append(f"{clave}: {aid} comparte elemento con {destino['id']}; ancla en el pie")
                destino = el
            destino["id"] = aid
            el["class"] = cls + ["pie-objeto"]
            anclas[aid] = t
    return anclas


def anclar_rd(items: list[Tag], bid: str) -> dict:
    anclas = {}
    for el in items:
        if el.name == "h5":
            t = norm(el.get_text(" "))
            m = re.match(r"^Artículo (\d+)\.", t)
            if m:
                el["id"] = f"art-{m.group(1)}"
            elif t.startswith("Artículo único"):
                el["id"] = "articulo-unico"
            else:
                mm = re.match(r"^Disposición (adicional|transitoria|final|derogatoria) (\w+)", t)
                if mm:
                    el["id"] = "disposicion-" + mm.group(1) + "-" + mm.group(2).lower()
            if el.get("id"):
                anclas[el["id"]] = t
    return anclas


# --------------------------------------------------------------------------------------------- HTML de salida
def pagina(titulo: str, descripcion: str, canon: str, cuerpo: str, migas: str, enlace_boe: str, extra_head: str = "") -> str:
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(titulo)} | Normativa REBT | Nexell</title>
<meta name="description" content="{html.escape(descripcion)}">
<link rel="canonical" href="https://nexell.es/normativa/rebt/{canon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="normativa.css">
{extra_head}</head>
<body>
<nav class="nb">
  <a href="/" class="nb-logo"><img src="/logo-nexell-instalaciones.png" alt="Nexell Instalaciones"></a>
  <div class="nb-links"><a href="index.html">Normativa REBT</a><a href="/#herramientas">Herramientas</a></div>
</nav>
<div class="version" data-version="{VERSION}">Texto consolidado <strong>BOE-A-2002-18099</strong>, versión de fecha <strong>{VERSION}</strong>
  (última actualización publicada). Texto oficial: <a href="{enlace_boe}" target="_blank" rel="noopener">BOE</a>.
  Reproducción sin validez oficial.</div>
<div class="migas">{migas}</div>
{cuerpo}
<footer class="pie">
  <p>Texto consolidado BOE-A-2002-18099, versión de fecha {VERSION}. Texto oficial: <a href="{URL_OFICIAL}" target="_blank" rel="noopener">BOE</a>.
  Las disposiciones legales no son objeto de propiedad intelectual (art. 13 del texto refundido de la Ley de Propiedad Intelectual).
  Las Guías Técnicas del Ministerio no se reproducen: solo se enlazan.</p>
  <p>Nexell Instalaciones y Obras S.L. · <a href="/aviso-legal">Aviso legal</a></p>
</footer>
<script src="citas.js"></script>
<script src="buscar.js"></script>
</body>
</html>
"""


def buscador() -> str:
    return """<div class="buscador" role="search">
  <input type="search" id="q" placeholder="Buscar en el REBT o ir a una cita: «ITC-BT-19 apdo. 2.2.2», «caída de tensión»…" autocomplete="off" aria-label="Buscar en el REBT">
  <div id="res" class="res" aria-live="polite"></div>
</div>"""


def toc(anclas: dict) -> str:
    lis = []
    for aid, t in anclas.items():
        if aid.startswith("apdo-"):
            nivel = aid.count("-")
            if nivel <= 3:
                lis.append(f'<li class="t{nivel}"><a href="#{aid}">{html.escape(t)}</a></li>')
    objs = [f'<li class="t1"><a href="#{a}">{html.escape(t[:70])}</a></li>' for a, t in anclas.items() if not a.startswith("apdo-")]
    s = ""
    if lis:
        s += "<h2>Apartados</h2><ol>" + "".join(lis) + "</ol>"
    if objs:
        s += "<h2>Tablas y figuras</h2><ol>" + "".join(objs) + "</ol>"
    return s


def texto_secciones(items: list[Tag], pag: str, cab: str) -> list[dict]:
    """Índice del buscador: texto por apartado (o por página si no hay apartados)."""
    out, cur = [], {"p": pag, "a": "", "t": cab, "x": []}
    for el in items:
        if el.get("id", "").startswith(("apdo-", "art-", "articulo-unico", "disposicion-")):
            if cur["x"]:
                out.append(cur)
            cur = {"p": pag, "a": el["id"], "t": f"{cab} · {norm(el.get_text(' '))[:120]}", "x": []}
        cur["x"].append(norm(el.get_text(" ")))
    if cur["x"]:
        out.append(cur)
    for o in out:
        o["x"] = " ".join(o["x"])[:6000]
    return out


def modificadoras(s: BeautifulSoup) -> list[tuple[str, str]]:
    """(referencia BOE, nombre) de las disposiciones citadas en las notas del consolidado, en orden de referencia."""
    pat = re.compile(r"(Real Decreto \d+/\d{4}, de \d+ de \w+|Resolución de \d+ de \w+ de \d{4}[^.]*?(?=\.\s|$)|Sentencia del TS de \d+ de \w+ de \d{4})")
    refs: dict[str, str] = {}
    for p in s.select("div.bloque p.nota_pie, div.bloque p.nota_pie_2"):
        t = norm(p.get_text(" "))
        for a in p.find_all("a"):
            m = re.search(r"BOE-A-\d{4}-\d+", a.get("href", ""))
            if not m or m.group(0) in refs:
                continue
            pre = t[:t.find(norm(a.get_text(" ")))]
            nm = pat.findall(pre)
            refs[m.group(0)] = nm[-1] if nm else ("Corrección de errores" if "correcci" in pre.lower() else "")
    return sorted(refs.items(), key=lambda kv: [int(x) for x in kv[0].split("-")[2:]])


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fuente", type=Path, default=FUENTE_DEF)
    ap.add_argument("--descargar-imagenes", action="store_true")
    a = ap.parse_args()
    s = leer_fuente(a.fuente)
    imgs = comprobar_imagenes(a.descargar_imagenes)
    B = bloques(s)
    OUT.mkdir(parents=True, exist_ok=True)
    avisos: list[str] = []
    todas: dict[str, dict] = {}
    busq: list[dict] = []
    guias = REG["guias_ministerio"]["por_itc"]

    # ITC: bloques ib, ib-2 … ib-52, con su número del encabezado (no se supone el orden)
    itcs = []
    for bid, div in B.items():
        if not re.fullmatch(r"ib(-\d+)?", bid):
            continue
        hn = div.select_one("h4.anexo_num")
        ht = div.select_one("h4.anexo_tit") or hn.find_next_sibling(["h4", "p"])
        num, tit = norm(hn.get_text(" ")), norm(ht.get_text(" "))
        m = re.fullmatch(r"ITC-BT-(\d{2})", num)
        if not m:
            raise SystemExit(f"Encabezado de ITC inesperado en #{bid}: {num}")
        itcs.append((int(m.group(1)), bid, tit, div))
    itcs.sort()
    nums = [n for n, *_ in itcs]
    if nums != list(range(1, 53)):
        raise SystemExit(f"El BOE no trae ITC-BT-01 a 52 completas: {nums}")

    for i, (n, bid, tit, div) in enumerate(itcs):
        clave = f"itc-bt-{n:02d}"
        red = redaccion(div)
        items = limpiar(div, imgs)
        anclas = anclar_itc(items, clave, avisos)
        todas[clave] = {"titulo": f"ITC-BT-{n:02d} {tit}", "bloque_boe": bid, "redaccion": red, "anclas": list(anclas)}
        cuerpo_txt = "\n".join(str(x) for x in items)
        g = guias.get(f"{n:02d}")
        guia = (f'<p class="guia">Guía Técnica de Aplicación del Ministerio para esta ITC (no se reproduce): '
                f'<a href="{g["url"]}" target="_blank" rel="noopener">{html.escape(g["titulo"])}</a></p>') if g else ""
        prev = f'<a href="itc-bt-{n - 1:02d}.html">← ITC-BT-{n - 1:02d}</a>' if n > 1 else '<a href="real-decreto.html">← Reglamento</a>'
        nxt = f'<a href="itc-bt-{n + 1:02d}.html">ITC-BT-{n + 1:02d} →</a>' if n < 52 else ""
        red_html = f'<p class="redaccion">Redacción en el BOE: {html.escape(red)}</p>' if red else ""
        cuerpo = f"""<header class="cab"><p class="cab-num">ITC-BT-{n:02d}</p><h1>{html.escape(tit)}</h1>{red_html}{guia}</header>
<div class="doc">
<aside class="toc">{buscador()}{toc(anclas)}</aside>
<main class="texto" id="texto" data-itc="{clave}">
{cuerpo_txt}
<p class="navitc">{prev} <a href="index.html">Índice</a> {nxt}</p>
</main>
</div>"""
        migas = f'<a href="index.html">Normativa REBT</a> › ITC-BT-{n:02d}'
        enlace = f"{URL_OFICIAL}#{bid}"
        (OUT / f"{clave}.html").write_text(pagina(f"ITC-BT-{n:02d} {tit.capitalize()}", f"ITC-BT-{n:02d} del REBT: {tit}. Texto consolidado del BOE con anclas por apartado.",
                                                  f"{clave}.html", cuerpo, migas, enlace), encoding="utf-8")
        busq += texto_secciones(items, clave, f"ITC-BT-{n:02d}")

    # Real Decreto + Reglamento
    orden_rd = [b for b in B if not re.fullmatch(r"ib(-\d+)?", b) and b not in ("id",)]
    partes, anclas_rd, items_rd = [], {}, []
    for bid in orden_rd:
        div = B[bid]
        items = limpiar(div, imgs)
        anclas_rd.update(anclar_rd(items, bid))
        red = redaccion(div)
        sec = "\n".join(str(x) for x in items)
        if red:
            sec += f'\n<p class="redaccion">Redacción en el BOE: {html.escape(red)}</p>'
        partes.append(f'<section class="bloque-boe" data-bloque="{bid}">{sec}</section>')
        items_rd += items
    todas["real-decreto"] = {"titulo": REG["documento"]["titulo"], "anclas": list(anclas_rd)}
    lis = "".join(f'<li><a href="#{k}">{html.escape(v)}</a></li>' for k, v in anclas_rd.items())
    cuerpo = f"""<header class="cab"><p class="cab-num">Real Decreto 842/2002</p><h1>{html.escape(REG['documento']['titulo'])}</h1>
<p class="redaccion">{html.escape(REG['documento']['publicacion'])}. Incluye el Reglamento electrotécnico para baja tensión (artículos 1 a 29).</p></header>
<div class="doc"><aside class="toc">{buscador()}<h2>Artículos y disposiciones</h2><ol>{lis}</ol></aside>
<main class="texto" id="texto" data-itc="real-decreto">{''.join(partes)}
<p class="navitc"><a href="index.html">Índice</a> <a href="itc-bt-01.html">ITC-BT-01 →</a></p></main></div>"""
    (OUT / "real-decreto.html").write_text(pagina("Real Decreto 842/2002 y Reglamento", "Real Decreto 842/2002 y Reglamento electrotécnico para baja tensión (arts. 1 a 29), texto consolidado del BOE.",
                                                  "real-decreto.html", cuerpo, '<a href="index.html">Normativa REBT</a> › Real Decreto', URL_OFICIAL), encoding="utf-8")
    busq += texto_secciones(items_rd, "real-decreto", "RD 842/2002")

    # Índice
    filas = []
    for n, bid, tit, _ in itcs:
        g = guias.get(f"{n:02d}")
        gl = f' <a class="g" href="{g["url"]}" target="_blank" rel="noopener" title="Guía Técnica del Ministerio (enlace oficial)">Guía</a>' if g else ""
        filas.append(f'<li><a href="itc-bt-{n:02d}.html"><span class="n">ITC-BT-{n:02d}</span> {html.escape(tit)}</a>{gl}</li>')
    mods = "".join(f'<li><a href="{BOE}/buscar/doc.php?id={r}" target="_blank" rel="noopener">{r}</a> {html.escape(nom)}</li>'
                   for r, nom in modificadoras(s))
    borr = "".join(f'<li class="borrador"><span><span class="n">{html.escape(b["itc"])}</span> {html.escape(b["titulo"])} <span class="estado">{html.escape(b["estado"])}</span>'
                   f'<br><small>{html.escape(b["tramite"])} No se reproduce: <a href="{b["url_tramite"]}" target="_blank" rel="noopener">trámite oficial</a> · '
                   f'<a href="{b["url_proyecto_pdf"]}" target="_blank" rel="noopener">proyecto (PDF)</a>.</small></span></li>' for b in REG.get("borradores", []))
    crit = "".join(f"<li>{html.escape(c)}</li>" for c in REG["criterio_legal"])
    cuerpo = f"""<header class="cab"><p class="cab-num">Normativa</p><h1>Reglamento electrotécnico para baja tensión (REBT)</h1>
<p class="redaccion">Real Decreto 842/2002 y sus Instrucciones Técnicas Complementarias ITC-BT-01 a ITC-BT-52, con tablas y esquemas,
copiados del texto consolidado oficial del BOE. Cada apartado tiene su enlace directo (por ejemplo, <a href="itc-bt-19.html#apdo-2-2-2">ITC-BT-19 apdo. 2.2.2</a>).</p></header>
<main class="indice">
{buscador()}
<h2>Real Decreto y Reglamento</h2>
<ul class="lista"><li><a href="real-decreto.html"><span class="n">RD 842/2002</span> Real Decreto y Reglamento electrotécnico para baja tensión (artículos 1 a 29)</a></li></ul>
<h2>Instrucciones Técnicas Complementarias</h2>
<ul class="lista">{''.join(filas)}</ul>
<h2>En tramitación (no vigente)</h2>
<ul class="lista">{borr}</ul>
<h2>Disposiciones que han modificado el texto</h2>
<p class="redaccion">Según las notas del propio texto consolidado del BOE (versión {VERSION}).</p>
<ul class="criterio">{mods}</ul>
<h2>Fuente y criterio</h2>
<ul class="criterio">{crit}
<li>Fuente: <a href="{URL_OFICIAL}" target="_blank" rel="noopener">texto consolidado BOE-A-2002-18099</a>, «{html.escape(REG['version_consolidada']['literal'])}».
Guías Técnicas: <a href="{REG['guias_ministerio']['indice_url']}" target="_blank" rel="noopener">índice oficial del Ministerio</a>.</li></ul>
</main>"""
    (OUT / "index.html").write_text(pagina("Reglamento electrotécnico para baja tensión", "REBT completo: Real Decreto 842/2002 e ITC-BT-01 a 52 con tablas y esquemas, texto consolidado del BOE con enlace directo a cada apartado.",
                                           "index.html", cuerpo, "Normativa REBT", URL_OFICIAL), encoding="utf-8")

    meta = {"version_consolidada": VERSION, "fuente_sha256": REG["fuente_html"]["sha256"], "paginas": todas}
    (OUT / "anclas.json").write_text(json.dumps(meta, ensure_ascii=False, indent=0), encoding="utf-8")
    (OUT / "buscar.json").write_text(json.dumps({"version": VERSION, "s": busq}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    compacto = {k: v["anclas"] for k, v in todas.items()}
    plantilla = (AQUI / "citas.js").read_text(encoding="utf-8")
    if "/*ANCLAS*/null" not in plantilla:
        raise SystemExit("citas.js sin marcador /*ANCLAS*/null")
    (OUT / "citas.js").write_text(plantilla.replace("/*ANCLAS*/null", json.dumps(compacto, ensure_ascii=False, separators=(",", ":")))
                                  .replace("/*GUIAS*/null", json.dumps(guias, ensure_ascii=False, separators=(",", ":")))
                                  .replace("/*VERSION*/\"\"", json.dumps(VERSION)), encoding="utf-8")
    for f in ("normativa.css", "buscar.js"):
        (OUT / f).write_text((AQUI / f).read_text(encoding="utf-8"), encoding="utf-8")
    n_anc = sum(len(v["anclas"]) for v in todas.values())
    print(f"páginas: {len(todas) + 1} · anclas: {n_anc} · secciones de búsqueda: {len(busq)} · imágenes: {len(imgs)}")
    for x in avisos:
        print("AVISO", x)
    return 0


if __name__ == "__main__":
    sys.exit(main())
