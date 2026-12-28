// Trabajador del aumento de potencia: ejecuta en este navegador el motor del aumento (Python). No envía nada: solo descarga su propia
// carpeta (motor/) y responde a la página.
import { loadPyodide } from "./pyodide.mjs";

const VERSION = "dd2fd8d6d0b4";
let listo = null;

async function preparar() {
  const base = new URL("./", import.meta.url).href;
  const [py, zip] = await Promise.all([
    loadPyodide({ indexURL: base }),
    fetch(`${base}aumento.zip?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(`aumento.zip: ${r.status}`); return r.arrayBuffer(); }),
  ]);
  py.unpackArchive(new Uint8Array(zip), "zip", { extractDir: "/nexell" });
  py.runPython(`
import sys
sys.path.insert(0, "/nexell")
from nexell.aumento.navegador import responder
`);
  return py;
}

onmessage = async (ev) => {
  const { id, entrada } = ev.data;
  let py;
  try { listo = listo || preparar(); py = await listo; }
  catch (e) { listo = null; postMessage({ id, tipo: "carga", error: String((e && e.message) || e) }); return; }   // el siguiente intento empieza de cero
  try {
    const f = py.globals.get("responder");
    const r = f(entrada);
    f.destroy();
    postMessage({ id, resultado: JSON.parse(r) });
  } catch (e) { postMessage({ id, tipo: "interno", error: String((e && e.message) || e) }); }
};
