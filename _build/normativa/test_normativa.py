"""Tests de la sección Normativa REBT (python3 -m pytest _build/normativa -q).

Necesitan la copia archivada del BOE (nexelldox-mep). Ruta: variable NEXELL_BOE_HTML o, por defecto, la de
fuente_rebt.json bajo ../nexelldox-mep. Si falta, FALLAN (no se omiten): recupérela con
    (en nexelldox-mep) python scripts/fuentes.py fetch nexell/regulations/_fuentes/rebt/legislacion/BOE-A-2002-18099
"""
from __future__ import annotations

import hashlib
import json
import os
import random
import re
import subprocess
import sys
from pathlib import Path

import pytest
from bs4 import BeautifulSoup

AQUI = Path(__file__).resolve().parent
WEB = AQUI.parents[1]
OUT = WEB / "normativa" / "rebt"
REG = json.loads((AQUI / "fuente_rebt.json").read_text(encoding="utf-8"))
VERSION = REG["version_consolidada"]["fecha"]
SEMILLA = int(os.environ.get("NEXELL_SEMILLA", "20261205"))
sys.path.insert(0, str(AQUI))


def norm(t: str) -> str:
    return " ".join(t.split())


@pytest.fixture(scope="session")
def boe() -> BeautifulSoup:
    ruta = Path(os.environ.get("NEXELL_BOE_HTML", WEB.parent / "nexelldox-mep" / REG["fuente_html"]["ruta"]))
    assert ruta.exists(), f"Falta la fuente del BOE: {ruta}. {REG['fuente_html']['_recuperar']}"
    b = ruta.read_bytes()
    assert hashlib.sha256(b).hexdigest() == REG["fuente_html"]["sha256"], "La fuente no es la copia registrada"
    # html.parser (no lxml, que usa el generador): extracción independiente
    return BeautifulSoup(b.decode("utf-8"), "html.parser")


def pag(nombre: str) -> BeautifulSoup:
    return BeautifulSoup((OUT / nombre).read_text(encoding="utf-8"), "html.parser")


ANCLAS = json.loads((OUT / "anclas.json").read_text(encoding="utf-8"))


# ------------------------------------------------------------------ 1. cada ITC del BOE tiene su página
def test_cada_itc_del_boe_tiene_pagina(boe):
    itcs = []
    for d in boe.find_all("div", class_="bloque"):
        h = d.find("h4", class_="anexo_num")
        if h and re.fullmatch(r"ITC-BT-\d{2}", norm(h.get_text())):
            itcs.append((norm(h.get_text()), d["id"]))
    assert [n for n, _ in itcs] == [f"ITC-BT-{i:02d}" for i in range(1, 53)]
    indice = pag("index.html")
    enlaces = {a["href"] for a in indice.find_all("a", href=True)}
    for n, bid in itcs:
        f = f"itc-bt-{n[-2:]}.html"
        assert (OUT / f).exists(), f
        p = pag(f)
        assert p.find(class_="cab-num").get_text() == n
        assert f in enlaces, f"el índice no enlaza {f}"
        assert p.find("a", href=f"{REG['documento']['url_consolidado']}#{bid}"), f"{f}: falta el enlace al bloque del BOE"
    assert not (OUT / "itc-bt-53.html").exists(), "la ITC-BT-53 es un borrador: no tiene página de texto"


def test_real_decreto_tiene_articulos_1_a_29(boe):
    p = pag("real-decreto.html")
    for i in range(1, 30):
        assert p.find(id=f"art-{i}"), f"art-{i}"
    assert p.find(id="articulo-unico")


# ------------------------------------------------------------------ 2. citas del asistente
NO_EXACTAS_CONOCIDAS = {
    # «ITC-BT-25 (nota 2, vivienda)»: la cita no dice de qué tabla es la nota → se enlaza la ITC, no un apartado
    ("logic.js", 171, "nota"),
}


def test_citas_del_asistente_resuelven():
    import citas_asistente as ca
    cs = ca.resolver(ca.lineas())
    assert len(cs) > 50
    for c in cs:
        if c["tipo"] == "guia":
            assert c["href"] and c["href"].startswith("https://industria.gob.es/"), c
            continue
        assert c["ancla_existe"], f"{c['archivo']}:{c['linea']} {c['texto']} → {c['href']} no existe"
        if not c["exacto"]:
            assert (c["archivo"], c["linea"], c["tipo"]) in NO_EXACTAS_CONOCIDAS, f"cita nueva no exacta: {c}"


def _citas(textos):
    js = ("const C=require(process.argv[1]);let d='';process.stdin.on('data',x=>d+=x).on('end',()=>{"
          "process.stdout.write(JSON.stringify(JSON.parse(d).map(t=>C.citas(t))));});")
    r = subprocess.run(["node", "-e", js, str(OUT / "citas.js")], input=json.dumps(textos), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


CASOS = [
    ("ITC-BT-19 apdo. 2.2.2", ["/normativa/rebt/itc-bt-19.html#apdo-2-2-2"]),
    ("ITC-BT-25 Tabla 1 nota 5", ["/normativa/rebt/itc-bt-25.html#tabla-1", "/normativa/rebt/itc-bt-25.html#tabla-1"]),
    ("ITC-BT-10 apdo. 3.3", ["/normativa/rebt/itc-bt-10.html#apdo-3-3"]),
    ("según la ITC BT 19, apartado 2.2.3", ["/normativa/rebt/itc-bt-19.html#apdo-2-2-3"]),
    ("ITC-BT-25 apdos. 2.3 y 4, Tablas 1 y 2", ["/normativa/rebt/itc-bt-25.html#apdo-2-3", "/normativa/rebt/itc-bt-25.html#apdo-4",
                                                "/normativa/rebt/itc-bt-25.html#tabla-1", "/normativa/rebt/itc-bt-25.html#tabla-2"]),
    ("ITC-BT-10, 15 y 52", ["/normativa/rebt/itc-bt-10.html", "/normativa/rebt/itc-bt-15.html", "/normativa/rebt/itc-bt-52.html"]),
    ("ITC-BT-15, 23, 25 Tabla 2 y 52", ["/normativa/rebt/itc-bt-15.html", "/normativa/rebt/itc-bt-23.html",
                                        "/normativa/rebt/itc-bt-25.html#tabla-2", "/normativa/rebt/itc-bt-52.html"]),
    ("ITC-BT-10 apdo. 7 (apdo. 6 en 2002)", ["/normativa/rebt/itc-bt-10.html#apdo-7"]),
    ("la (ITC) BT-52", ["/normativa/rebt/itc-bt-52.html"]),
    ("ITC-BT-12 Esquema 2.2.1", ["/normativa/rebt/itc-bt-12.html#esquema-2-2-1"]),
    ("Guía BT-19", [REG["guias_ministerio"]["por_itc"]["19"]["url"]]),
    # revisión 05/12/2026: una cifra tras «,» o «y» solo es otra ITC si después viene fin, «,», «;», «)», «y» u otra cita
    ("según ITC-BT-25, 5 tomas", ["/normativa/rebt/itc-bt-25.html"]),
    ("ITC-BT-21, 20 tubos", ["/normativa/rebt/itc-bt-21.html"]),
    ("ITC-BT-19, 30 mA", ["/normativa/rebt/itc-bt-19.html"]),
    ("ITC-BT-25 y 16 A", ["/normativa/rebt/itc-bt-25.html"]),
    ("ITC-BT-10, 15; ITC-BT-19", ["/normativa/rebt/itc-bt-10.html", "/normativa/rebt/itc-bt-15.html", "/normativa/rebt/itc-bt-19.html"]),
    ("(ITC-BT-10 y 25)", ["/normativa/rebt/itc-bt-10.html", "/normativa/rebt/itc-bt-25.html"]),
    ("ITC-BT-10 y 25 apdo. 3", ["/normativa/rebt/itc-bt-10.html", "/normativa/rebt/itc-bt-25.html#apdo-3"]),
    # apéndices: «apdo. N del apéndice II» y «apéndice II, apdo. N»
    ("ITC-BT-03 apdo. 2.1 del apéndice I", ["/normativa/rebt/itc-bt-03.html#apendice-i-apdo-2-1"]),
    ("ITC-BT-03, apéndice I, apdo. 2.1", ["/normativa/rebt/itc-bt-03.html#apendice-i-apdo-2-1"]),
    ("ITC-BT-03 Apéndice II", ["/normativa/rebt/itc-bt-03.html#apendice-ii"]),
    ("ITC-BT-03 apdo. 2.1 del apéndice 1", ["/normativa/rebt/itc-bt-03.html#apendice-i-apdo-2-1"]),
    # minúsculas en Tabla, Figura y Esquema
    ("ITC-BT-19 tabla 2", ["/normativa/rebt/itc-bt-19.html#tabla-2"]),
    ("ITC-BT-12 esquema 2.2.1", ["/normativa/rebt/itc-bt-12.html#esquema-2-2-1"]),
    ("ITC-BT-12 ESQUEMA 2.2.1", ["/normativa/rebt/itc-bt-12.html#esquema-2-2-1"]),
    # un número con unidad no es un apartado
    ("ITC-BT-25 2.5 mm²", ["/normativa/rebt/itc-bt-25.html"]),
    ("ITC-BT-19 1.5 mm2", ["/normativa/rebt/itc-bt-19.html"]),
    ("ITC-BT-25 2.5 A", ["/normativa/rebt/itc-bt-25.html"]),
    ("ITC-BT-25 2.1 Generalidades", ["/normativa/rebt/itc-bt-25.html#apdo-2-1"]),
]


@pytest.mark.parametrize("texto,esperado", CASOS)
def test_funcion_cita(texto, esperado):
    assert [c["href"] for c in _citas([texto])[0]] == esperado


def test_cita_inexistente_no_inventa_ancla():
    c = _citas(["ITC-BT-19 apdo. 2.2.9", "ITC-BT-19 Tabla 9", "ITC-BT-60", "nada que citar 2.2.2"])
    assert c[0][0]["href"].endswith("itc-bt-19.html#apdo-2-2") and not c[0][0]["exacto"]
    assert c[1][0]["href"].endswith("itc-bt-19.html") and not c[1][0]["exacto"]
    assert c[2][0]["href"] is None and not c[2][0]["exacto"]
    assert c[3] == []
    d = _citas(["ITC-BT-03 apdo. 9.9 del apéndice II", "ITC-BT-03 apéndice IX"])
    assert d[0][0]["href"].endswith("itc-bt-03.html#apendice-ii") and not d[0][0]["exacto"]
    assert d[1][0]["href"].endswith("itc-bt-03.html") and not d[1][0]["exacto"]


def test_enlazar_escapa_html():
    js = "const C=require(process.argv[1]);process.stdout.write(C.enlazar('<b>ITC-BT-19 apdo. 2.2.2</b>'))"
    r = subprocess.run(["node", "-e", js, str(OUT / "citas.js")], capture_output=True, text=True, check=True).stdout
    assert r.startswith("&lt;b&gt;<a class=\"cita-rebt\" href=\"/normativa/rebt/itc-bt-19.html#apdo-2-2-2\">") and r.endswith("&lt;/b&gt;")


def _fragmento(casos):
    """Ejecuta fragmento() de buscar.js (el código entre «var sinTilde» y «function pintar», sin DOM)."""
    js = ("const fs=require('fs');const src=fs.readFileSync(process.argv[1],'utf8');"
          "const cuerpo=src.slice(src.indexOf('var sinTilde'),src.indexOf('function pintar'));"
          "const f=new Function(cuerpo+';return fragmento;')();let d='';process.stdin.on('data',x=>d+=x).on('end',()=>{"
          "process.stdout.write(JSON.stringify(JSON.parse(d).map(c=>f(c[0],c[1]))));});")
    r = subprocess.run(["node", "-e", js, str(OUT / "buscar.js")], input=json.dumps(casos), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def test_buscar_resalta_antes_de_escapar():
    """El resaltado se hace sobre el texto y luego se escapa: buscar «amp», «quot» o «mark» no rompe entidades ni etiquetas."""
    import html as h
    casos = [("R & amp; corriente", ["amp"]), ('el "quot" y la tensión', ["quot"]), ("<mark> marca", ["mark"]),
             ("caída de tensión < 3 %", ["caida", "tension"]), ("sin coincidencias", ["xyz"])]
    for (texto, palabras), out in zip(casos, _fragmento(casos)):
        assert "<" not in re.sub(r"</?mark>", "", out), (texto, out)  # solo <mark> como etiqueta
        assert h.unescape(re.sub(r"</?mark>", "", out)) == texto, (texto, out)  # el texto se conserva entero
        marcas = re.findall(r"<mark>(.*?)</mark>", out)
        for m in marcas:
            assert any(p in h.unescape(m).lower().replace("í", "i").replace("ó", "o") for p in palabras), (texto, m)
    assert _fragmento([("R & amp", ["amp"])])[0] == "R &amp; <mark>amp</mark>"
    assert _fragmento([("caída de tensión", ["caida"])])[0] == "<mark>caída</mark> de tensión"


# ------------------------------------------------------------------ 3. texto literal frente al BOE
def _bloque_boe(boe, pagina):
    bid = ANCLAS["paginas"][pagina]["bloque_boe"]
    d = boe.find("div", id=bid)
    return [norm(p.get_text(" ")) for p in d.find_all(["p", "h4", "h5"], recursive=False)
            if "bloque" not in (p.get("class") or [])]


def _muestra():
    r = random.Random(SEMILLA)
    pares = [(p, a) for p, v in ANCLAS["paginas"].items() if p.startswith("itc") for a in v["anclas"] if "apdo-" in a]
    return r.sample(pares, 30)


@pytest.mark.parametrize("pagina,ancla", _muestra())
def test_texto_literal_apartado_al_azar(boe, pagina, ancla):
    p = pag(f"{pagina}.html")
    el = p.find(id=ancla)
    assert el is not None
    num = ancla.split("apdo-")[1].replace("-", ".")
    t0 = norm(el.get_text(" "))
    assert re.match(rf"^{re.escape(num)}\.?\s", t0), f"el ancla {ancla} no está en el apartado {num}: {t0[:60]}"
    seq = [t0]
    for s in el.find_next_siblings(["p", "h4", "h5"], limit=4):
        seq.append(norm(s.get_text(" ")))
    ref = _bloque_boe(boe, pagina)
    i = [k for k, x in enumerate(ref) if x == seq[0]]
    assert i, f"{pagina}#{ancla}: el párrafo no está literal en el BOE"
    assert any(ref[k:k + len(seq)] == seq for k in i), f"{pagina}#{ancla}: la secuencia de párrafos difiere del BOE"


def test_tablas_literales_en_itc_al_azar(boe):
    r = random.Random(SEMILLA + 1)
    for pagina in r.sample([p for p in ANCLAS["paginas"] if p.startswith("itc")], 8):
        d = boe.find("div", id=ANCLAS["paginas"][pagina]["bloque_boe"])
        ref = [[norm(c.get_text(" ")) for c in tr.find_all(["td", "th"])] for t in d.find_all("table") for tr in t.find_all("tr")]
        got = [[norm(c.get_text(" ")) for c in tr.find_all(["td", "th"])] for t in pag(f"{pagina}.html").find("main").find_all("table") for tr in t.find_all("tr")]
        assert got == ref, pagina


def test_texto_completo_igual_al_boe(boe):
    """Todo el texto de cada ITC (sin la barra de navegación final) es el del bloque del BOE."""
    for pagina in [p for p in ANCLAS["paginas"] if p.startswith("itc")]:
        d = boe.find("div", id=ANCLAS["paginas"][pagina]["bloque_boe"])
        for x in d.find_all(["form"]) + d.find_all("p", class_="bloque"):
            x.decompose()
        m = pag(f"{pagina}.html").find("main")
        m.find("p", class_="navitc").decompose()
        assert norm(m.get_text(" ")) == norm(d.get_text(" ")), pagina


def _celdas(tablas):
    """Estructura celda a celda: (td/th, colspan, rowspan, texto, sup, sub) por fila de cada tabla."""
    out = []
    for t in tablas:
        filas = []
        for tr in t.find_all("tr"):
            filas.append([(c.name, c.get("colspan", "1"), c.get("rowspan", "1"), norm(c.get_text(" ")),
                           [norm(x.get_text(" ")) for x in c.find_all("sup")], [norm(x.get_text(" ")) for x in c.find_all("sub")])
                          for c in tr.find_all(["td", "th"])])
        out.append(filas)
    return out


def test_tablas_estructura_celda_a_celda(boe):
    """Todas las tablas de todas las páginas: mismas celdas, colspan, rowspan, texto, superíndices y subíndices que el BOE."""
    paginas = [p for p in ANCLAS["paginas"] if p.startswith("itc")]
    vistos = {"span": 0, "supsub": 0}
    for pagina in paginas:
        d = boe.find("div", id=ANCLAS["paginas"][pagina]["bloque_boe"])
        ref = _celdas(d.find_all("table"))
        vistos["span"] += sum(c[1] != "1" or c[2] != "1" for t in ref for f in t for c in f)
        vistos["supsub"] += sum(len(c[4]) + len(c[5]) for t in ref for f in t for c in f)
        got = _celdas(pag(f"{pagina}.html").find("main").find_all("table"))
        assert len(got) == len(ref), f"{pagina}: {len(got)} tablas frente a {len(ref)} en el BOE"
        for k, (g, r) in enumerate(zip(got, ref)):
            assert len(g) == len(r), f"{pagina} tabla {k}: filas"
            for f, (cg, cr) in enumerate(zip(g, r)):
                assert cg == cr, f"{pagina} tabla {k} fila {f}"
    # Real Decreto: bloques que no son ITC
    ids_itc = {ANCLAS["paginas"][p]["bloque_boe"] for p in paginas}
    ref = _celdas([t for d in boe.find_all("div", class_="bloque") if d.get("id") not in ids_itc and d.get("id") != "id"
                   for t in d.find_all("table")])
    assert _celdas(pag("real-decreto.html").find("main").find_all("table")) == ref
    assert vistos["span"] > 50 and vistos["supsub"] > 20, vistos  # el test mira celdas combinadas y sup/sub de verdad


ORDINAL = r"(?:primera|segunda|tercera|cuarta|quinta|sexta|séptima|octava|novena|décima|única)"


def test_cada_ancla_empieza_por_su_numero():
    """En TODAS las anclas, el texto del elemento (o el pie del objeto) empieza por su número o su rótulo."""
    malos = []
    for pagina, v in ANCLAS["paginas"].items():
        p = pag(f"{pagina}.html")
        for aid in v["anclas"]:
            el = p.find(id=aid)
            if el is None:
                malos.append((pagina, aid, "no existe"))
                continue
            t = norm(el.get_text(" "))
            m = re.fullmatch(r"(?:apendice-([ivx]+)-)?apdo-([\d-]+)", aid)
            if m:
                num = m.group(2).replace("-", ".")
                ok = re.match(rf"^{re.escape(num)}(?:\.\s|\s|\.$)", t) is not None
            elif re.fullmatch(r"apendice-[ivx]+", aid):
                ok = t == "APÉNDICE " + aid.split("-")[1].upper()
            elif re.fullmatch(r"(tabla|figura|esquema)-[\d-]+", aid):
                tipo = aid.split("-")[0]
                pie = el if "pie-objeto" in (el.get("class") or []) else next(
                    (x for x in (el.find_next_sibling(), el.find_previous_sibling()) if x is not None and "pie-objeto" in (x.get("class") or [])), None)
                mc = re.match(r"^(Tabla|TABLA|Figura|FIGURA|Esquema|ESQUEMA)\s+(\d+(?:\.\d+)*)", norm(pie.get_text(" "))) if pie else None
                base = f"{tipo}-{mc.group(2).replace('.', '-')}" if mc and mc.group(1).lower() == tipo else None
                ok = base is not None and (aid == base or re.fullmatch(re.escape(base) + r"-\d+", aid) is not None)
            elif aid.startswith("art-"):
                ok = t.startswith(f"Artículo {aid[4:]}.")
            elif aid == "articulo-unico":
                ok = t.startswith("Artículo único")
            elif aid.startswith("disposicion-"):
                _, tipo, ordn = aid.split("-", 2)
                ok = re.match(rf"^Disposición {tipo} {ordn}\b", t, re.I) is not None and re.fullmatch(ORDINAL, ordn) is not None
            else:
                ok = False
            if not ok:
                malos.append((pagina, aid, t[:60]))
    assert not malos, malos[:20]


# ------------------------------------------------------------------ 4. fecha de versión en todas las páginas
def test_ninguna_pagina_sin_fecha_de_version():
    paginas = sorted(OUT.glob("*.html"))
    assert len(paginas) == 54
    for f in paginas:
        p = BeautifulSoup(f.read_text(encoding="utf-8"), "html.parser")
        v = p.find(class_="version")
        assert v is not None, f.name
        assert f"Texto consolidado BOE-A-2002-18099, versión de fecha {VERSION}" in norm(v.get_text()), f.name
        assert v.find("a", href=re.compile(r"^https://www\.boe\.es/buscar/act\.php\?id=BOE-A-2002-18099")), f.name


# ------------------------------------------------------------------ 5. imágenes, guías, criterio
def test_imagenes_locales_registradas():
    reg = {i["archivo"]: i["sha256"] for i in REG["imagenes"]}
    usadas = set()
    for f in OUT.glob("*.html"):
        for im in BeautifulSoup(f.read_text(encoding="utf-8"), "html.parser").find_all("img"):
            s = im["src"]
            if s.startswith(("data:", "/logo")):
                continue
            ruta = "normativa/rebt/" + s
            assert ruta in reg, f"{f.name}: imagen sin registrar {s}"
            usadas.add(ruta)
    for r, h in reg.items():
        assert hashlib.sha256((WEB / r).read_bytes()).hexdigest() == h, r
    assert usadas == set(reg)


def test_formulas_incrustadas_registradas_con_sha():
    """Las fórmulas data:image de las páginas están en fuente_rebt.json (página + SHA-256 de los bytes), y todas se usan."""
    import base64
    reg = {(f["pagina"], f["sha256"]) for f in REG["formulas_incrustadas"]["lista"]}
    usadas = []
    for f in OUT.glob("*.html"):
        for im in BeautifulSoup(f.read_text(encoding="utf-8"), "html.parser").find_all("img", src=re.compile(r"^data:")):
            cab, dat = im["src"].split(",", 1)
            assert cab == "data:image/png;base64", (f.name, cab)
            raw = base64.b64decode(dat)
            usadas.append((f.stem, hashlib.sha256(raw).hexdigest()))
    assert sorted(usadas) == sorted(reg), set(usadas) ^ reg
    tam = {f["sha256"]: f["bytes"] for f in REG["formulas_incrustadas"]["lista"]}
    assert all(tam[h] > 0 for _, h in usadas)


def test_formulas_incrustadas_vienen_del_boe(boe):
    import base64
    en_boe = set()
    for d in boe.find_all("div", class_="bloque"):
        for im in d.find_all("img", src=re.compile(r"^data:")):
            raw = base64.b64decode(im["src"].split(",", 1)[1])
            en_boe.add((d["id"], hashlib.sha256(raw).hexdigest(), len(raw)))
    assert en_boe == {(f["bloque_boe"], f["sha256"], f["bytes"]) for f in REG["formulas_incrustadas"]["lista"]}


def test_guias_solo_enlazadas_a_dominio_del_ministerio():
    for f in OUT.glob("*.html"):
        t = f.read_text(encoding="utf-8")
        assert "plcmadrid" not in t.lower()
        for a in BeautifulSoup(t, "html.parser").find_all("a", href=re.compile(r"guia", re.I)):
            assert a["href"].startswith("https://industria.gob.es/"), (f.name, a["href"])
    assert not list(OUT.rglob("*.pdf")), "no se aloja ningún PDF (las guías no se reproducen)"


def test_indice_criterio_y_borrador():
    t = norm(pag("index.html").get_text(" "))
    assert "art. 13" in t and "Guías Técnicas de Aplicación del Ministerio no se reproducen" in t
    assert "ITC-BT-53" in t and "BORRADOR, NO VIGENTE" in t
    assert "Real Decreto 770/2025" in t
