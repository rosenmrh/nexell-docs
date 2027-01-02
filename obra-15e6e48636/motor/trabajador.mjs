// Trabajador del generador de impresos (CIE y MTD del eléctrico; IT 3.1.5 e IT 3.1.8 del térmico; memoria, A1 y A2 del agua; certificado de gas de las comunidades que tienen el suyo): ejecuta el código
// Python del motor en este navegador. No envía nada: solo descarga su propia carpeta (motor/) y responde a la página con
// los archivos hechos.
import { loadPyodide } from "./pyodide.mjs";

const VERSION = "6d7dbb9b54e1";
const TAMANOS = {"generador.zip": 4545104, "impresos-1.zip": 9992845, "impresos-2.zip": 9204450, "impresos-3.zip": 3497543, "pyodide.asm.wasm": 9597892, "python_stdlib.zip": 2545550};   // bytes de cada archivo grande, para decir por dónde va la descarga
const PAQUETES = ["generador.zip", "impresos-1.zip", "impresos-2.zip", "impresos-3.zip"];   // el generador y los modelos oficiales, repartidos
let listo = null;
const avisa = (texto) => postMessage({ progreso: texto });

// Cuenta lo que va llegando de los archivos grandes, también de los que pide Pyodide por su cuenta. Devuelve cómo dejarlo.
function cuentaDescarga() {
  const red = self.fetch, total = Object.values(TAMANOS).reduce((a, b) => a + b, 0);
  let van = 0, dicho = -1;
  const suma = (n) => {
    van += n;
    const p = Math.min(99, Math.floor((100 * van) / total));
    if (p > dicho) { dicho = p; avisa(`Cargando el generador: ${p} % (solo la primera vez)…`); }
  };
  suma(0);
  self.fetch = async (...a) => {
    const r = await red(...a), nombre = new URL(a[0].url || a[0], import.meta.url).pathname.split("/").pop();
    if (!r.ok || !r.body || !Object.hasOwn(TAMANOS, nombre)) return r;
    const paso = new TransformStream({ transform(t, c) { suma(t.byteLength); c.enqueue(t); } });
    return new Response(r.body.pipeThrough(paso), { status: r.status, headers: r.headers });
  };
  return () => { self.fetch = red; };
}

async function preparar() {
  const deja = cuentaDescarga();
  try { return await arrancar(); } finally { deja(); }
}

async function arrancar() {
  const base = new URL("./", import.meta.url).href;
  const [py, ...zips] = await Promise.all([
    loadPyodide({ indexURL: base }),
    ...PAQUETES.map((n) => fetch(`${base}${n}?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); })),
  ]);
  avisa("Arrancando el generador…");
  for (const zip of zips) py.unpackArchive(new Uint8Array(zip), "zip", { extractDir: "/nexell" });
  py.runPython(`
import json, sys
sys.path.insert(0, "/nexell")
from nexell.legalizacion import como_se_presenta, navegador

def _generar(entrada, logo):
    d = json.loads(entrada)
    try:
        if d.get("servicio") == "termico":
            r = navegador.generar_termico(d["ficha"], d["empresa"])
        elif d.get("servicio") == "agua":
            r = navegador.generar_agua(d["ficha"], d["empresa"])
        elif d.get("servicio") == "recarga":
            from nexell.legalizacion import irve
            r = irve.generar(d["ficha"], d["empresa"], logo.to_bytes() if logo is not None else None, **d["opciones"])
        elif d.get("servicio") == "gas":
            from nexell.gas import impresos_ccaa
            r = impresos_ccaa.generar(d["ficha"]["certificado"], d["ficha"]["borrador"])
        else:
            r = navegador.generar(d["ficha"], d["empresa"], logo.to_bytes() if logo is not None else None)
    except Exception as e:
        # los errores de datos del motor (dato fuera de lista, CUPS, datos que no coinciden…) dicen qué corregir
        propio = type(e).__module__.startswith("nexell.")
        return json.dumps({"error": str(e) if propio else f"{type(e).__name__}: {e}", "tipo": "datos" if propio else "interno"}, ensure_ascii=False), []
    try:      # aparte: si falla la tarjeta, los impresos salen igual
        r["estado"]["presentar"] = como_se_presenta.de_generador(d.get("servicio") or "electrico", d["ficha"], r["estado"], d.get("opciones"), archivos=r["archivos"])
    except Exception:
        r["estado"]["presentar"] = {"estado": "fallo", "pregunta": "No se ha podido preparar esta parte. Los impresos están bien: mira el trámite en la sede de tu comunidad"}
    return json.dumps({"estado": r["estado"]}, ensure_ascii=False), list(r["archivos"].items())
`);
  return py;
}

onmessage = async (ev) => {
  const { id, ficha, empresa, logo, servicio, opciones } = ev.data;
  try {
    listo = listo || preparar();
    const py = await listo;
    avisa({ termico: "Rellenando el IT 3.1.5 y el IT 3.1.8…", agua: "Haciendo la memoria, el A1 y el A2 del agua…", recarga: "Rellenando los impresos de la recarga…", gas: "Rellenando el certificado de gas…" }[servicio] || "Rellenando el CIE y la MTD…");
    const f = py.globals.get("_generar");
    const res = f(JSON.stringify({ ficha, empresa, servicio, opciones }), logo || undefined);
    const [json, archivos] = res.toJs();
    res.destroy(); f.destroy();
    postMessage({ id, ...JSON.parse(json), archivos: archivos.map(([nombre, bytes]) => ({ nombre, bytes: bytes.slice() })) });
  } catch (e) {
    listo = null;   // sin conexión o descarga cortada: el siguiente intento empieza de cero
    postMessage({ id, error: String((e && e.message) || e), tipo: "carga", archivos: [] });
  }
};
