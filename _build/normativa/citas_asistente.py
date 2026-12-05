"""Lista las citas del REBT que aparecen hoy en _build/asistente/*.js y comprueba que cada una resuelve a un ancla que
existe en normativa/rebt/ (con la función normativa/rebt/citas.js, la misma que usará el asistente).

    python3 _build/normativa/citas_asistente.py            # escribe _build/normativa/INFORME_CITAS.md
    python3 _build/normativa/citas_asistente.py --json     # salida JSON (la usan los tests)

Solo LEE el asistente. Los marcadores ${T10G.apartado_corto} y similares se sustituyen por su valor real: la variable
se busca en consts.js (const X = TABLES["…"].clave) y el valor en las TABLES embebidas en asistente-instalacion-electrica.html.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
WEB = AQUI.parents[1]
ASIS = WEB / "_build" / "asistente"
CITAS_JS = WEB / "normativa" / "rebt" / "citas.js"


def tablas() -> dict:
    h = (WEB / "asistente-instalacion-electrica.html").read_text(encoding="utf-8")
    i = h.index("const TABLES = ") + len("const TABLES = ")
    return json.JSONDecoder().raw_decode(h[i:])[0]


def variables(T: dict) -> dict:
    """{'T10G': {...}} desde las definiciones de consts.js."""
    out = {}
    src = (ASIS / "consts.js").read_text(encoding="utf-8")
    for m in re.finditer(r'const (\w+) = TABLES\["([^"]+)"\]\.(\w+);', src):
        out[m.group(1)] = T[m.group(2)][m.group(3)]
    return out


def lineas() -> list[dict]:
    V = variables(tablas())
    out = []
    for f in sorted(ASIS.glob("*.js")):
        for n, l in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not re.search(r"ITC|Gu[ií]a", l):
                continue
            sust = []
            def rep(m):
                v, k = m.group(1), m.group(2)
                if v in V and k in V[v]:
                    sust.append(f"${{{v}.{k}}} = {V[v][k]}")
                    return str(V[v][k])
                return m.group(0)
            t = re.sub(r"\$\{(\w+)\.(\w+)\}", rep, l)
            out.append({"archivo": f.name, "linea": n, "texto": t.strip(), "sustituciones": sust})
    return out


def resolver(ls: list[dict]) -> list[dict]:
    js = ("const C=require(process.argv[1]);let d='';process.stdin.on('data',x=>d+=x).on('end',()=>{"
          "const L=JSON.parse(d);process.stdout.write(JSON.stringify(L.map(l=>C.citas(l.texto))));});")
    r = subprocess.run(["node", "-e", js, str(CITAS_JS)], input=json.dumps(ls), capture_output=True, text=True, check=True)
    res = json.loads(r.stdout)
    anclas = json.loads((WEB / "normativa" / "rebt" / "anclas.json").read_text(encoding="utf-8"))["paginas"]
    out = []
    for l, cs in zip(ls, res):
        for c in cs:
            existe = None
            if c["tipo"] != "guia" and c["href"]:
                pag, _, anc = c["href"].split("/")[-1].partition("#")
                pag = pag.removesuffix(".html")
                existe = pag in anclas and (not anc or anc in anclas[pag]["anclas"])
            out.append({**{k: l[k] for k in ("archivo", "linea", "sustituciones")}, **c, "ancla_existe": existe})
    return out


def informe(cs: list[dict]) -> str:
    ok = [c for c in cs if c["exacto"] and (c["ancla_existe"] or c["tipo"] == "guia")]
    no = [c for c in cs if c not in ok]
    filas = lambda L: "\n".join(
        f"| {c['archivo']}:{c['linea']} | `{c['texto']}` | {c['tipo']} | {c['href'] or '—'} | {c['motivo'] or ''}"
        f"{' · ' + '; '.join(c['sustituciones']) if c['sustituciones'] else ''} |" for c in L)
    return f"""# Citas del REBT en el asistente → anclas de nexell.es/normativa/rebt/

Generado por `python3 _build/normativa/citas_asistente.py` (lee `_build/asistente/*.js` sin modificarlo).
Total: {len(cs)} citas · resuelven a un ancla existente: {len(ok)} · no exactas o sin ancla: {len(no)}.

«Exacta» = el ancla del apartado/tabla citado existe en la página generada. Las citas de las Guías Técnicas enlazan al
PDF oficial del Ministerio (no se reproducen). Los marcadores `${{…}}` se sustituyen por su valor de las tablas.

## No exactas o sin ancla ({len(no)})

| Dónde | Cita | Tipo | Enlace | Motivo |
|---|---|---|---|---|
{filas(no)}

## Resuelven ({len(ok)})

| Dónde | Cita | Tipo | Enlace | Nota |
|---|---|---|---|---|
{filas(ok)}
"""


if __name__ == "__main__":
    cs = resolver(lineas())
    if "--json" in sys.argv:
        print(json.dumps(cs, ensure_ascii=False))
    else:
        (AQUI / "INFORME_CITAS.md").write_text(informe(cs), encoding="utf-8")
        print(f"citas: {len(cs)} · informe: {AQUI / 'INFORME_CITAS.md'}")
