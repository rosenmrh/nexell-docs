// Trabajador del generador de CIE y MTD: ejecuta el código Python del motor en este navegador. No envía nada: solo
// descarga su propia carpeta (motor/) y responde a la página con los archivos hechos.
import { loadPyodide } from "./pyodide.mjs";

const VERSION = "9b955b080a82";
let listo = null;
const avisa = (texto) => postMessage({ progreso: texto });

async function preparar() {
  avisa("Cargando el generador (solo la primera vez)…");
  const base = new URL("./", import.meta.url).href;
  const [py, zip] = await Promise.all([
    loadPyodide({ indexURL: base }),
    fetch(`${base}generador.zip?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(`generador.zip: ${r.status}`); return r.arrayBuffer(); }),
  ]);
  py.unpackArchive(new Uint8Array(zip), "zip", { extractDir: "/nexell" });
  py.runPython(`
import json, sys
sys.path.insert(0, "/nexell")
from nexell.legalizacion import navegador

def _generar(entrada, logo):
    d = json.loads(entrada)
    try:
        r = navegador.generar(d["ficha"], d["empresa"], logo.to_bytes() if logo is not None else None)
    except Exception as e:
        # los errores de datos del motor (dato fuera de lista, CUPS, datos que no coinciden…) dicen qué corregir
        propio = type(e).__module__.startswith("nexell.")
        return json.dumps({"error": str(e) if propio else f"{type(e).__name__}: {e}", "tipo": "datos" if propio else "interno"}, ensure_ascii=False), []
    return json.dumps({"estado": r["estado"]}, ensure_ascii=False), list(r["archivos"].items())
`);
  return py;
}

onmessage = async (ev) => {
  const { id, ficha, empresa, logo } = ev.data;
  try {
    listo = listo || preparar();
    const py = await listo;
    avisa("Rellenando el CIE y la MTD…");
    const f = py.globals.get("_generar");
    const res = f(JSON.stringify({ ficha, empresa }), logo || undefined);
    const [json, archivos] = res.toJs();
    res.destroy(); f.destroy();
    postMessage({ id, ...JSON.parse(json), archivos: archivos.map(([nombre, bytes]) => ({ nombre, bytes: bytes.slice() })) });
  } catch (e) {
    listo = null;   // sin conexión o descarga cortada: el siguiente intento empieza de cero
    postMessage({ id, error: String((e && e.message) || e), tipo: "carga", archivos: [] });
  }
};
