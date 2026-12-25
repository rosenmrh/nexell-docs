/* NexellApp: trabajador que deja usar las herramientas sin conexión o con mala cobertura (decisión R4 de Rosen, 10/12/2026).
 * Lo escribe scripts/build_instalapp.py; los huecos entre llaves dobles los rellena el montaje.
 *  - Páginas de las herramientas: se guardan al instalar. Se piden primero a la red (así llega la última versión). Si la red
 *    falla o no ha terminado en ESPERA_MS (un sótano: hay raya de cobertura pero no llega nada), sale la copia guardada y
 *    la descarga sigue por detrás para la próxima vez.
 *  - Motor de los impresos (motor/, ~18 MB): solo se guarda al pulsar «Preparar para usar sin conexión» o al usarlo.
 *  - Cada archivo se guarda en cuanto llega: si se corta, el siguiente intento sigue por donde iba, y lo que no ha cambiado
 *    se toma de la copia anterior sin descargarlo. La versión anterior no se retira hasta que la nueva está entera.
 *  - Nada de otros dominios (callejero, fuentes oficiales…) pasa por aquí: sin red, esas consultas fallan como hoy.
 *  - Ningún dato de la obra pasa por aquí: las obras siguen en el almacenamiento del navegador de cada herramienta.
 */
"use strict";
const VERSION = "98b43f5fa79e";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "instalapp/cabecera.svg", "asistente-instalacion-electrica", "asistente-instalacion-termica", "calculadora-seccion-cable", "esquema-unifilar", "esquema-hidraulico", "materiales-presupuesto", "banco-electricidad", "banco-hidraulico", "banco-frio"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/generador.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador.mjs"];
const HUELLAS = {"app/": "ad1436c65911cd697b6132f3d97b5d852cdf347adf328537d80bd5808e114ee1", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "b73b619d580a6b881e7a2b2ecf5675cf51e282b7bcf89a7bbf7198187193795c", "instalapp/estilo.css": "049fff885c5bbb37bc86e6ce648a98245ac5e35a8ca3e4e12dabc097049a7e7d", "instalapp/cabecera.svg": "55bece70ee9b69e7644a8b0c958a86339af675c742edabc7c71b4d7e359fd0cb", "asistente-instalacion-electrica": "06f25d07313ff6ecc401f537b8a236f96f3f7181292ad4cd9d1a66a0669807d1", "asistente-instalacion-termica": "6abe33ee1eece1c9c9bdff7c078d31afa8e680803d5d205b6f6475e673a1c79c", "calculadora-seccion-cable": "5cacd85c48ec6f0a6d651415cccdfb28d99cae96f01b4602db01beddcce88a2c", "esquema-unifilar": "045d7f7918ba2902dd781da8b811c598e92d2cb81e3ac3ebd1dcd894e1dbc3e5", "esquema-hidraulico": "c5d2ce275030c4d5fb922b04c5044ca7cc6792cdd311ed3cd85167083280d6d7", "materiales-presupuesto": "4698eb512b057e6b54eabf5e8679d913b1fcc8c95461abc8588f3661d1161596", "banco-electricidad": "b47b92d8865e05ce9bf6dec0d1de4926d27359ca71d88c8fc5cf07c1f0637b46", "banco-hidraulico": "0767198eeae6dff2c6bf53d6dd402d5432bcbc39addb89f499c5e8d705603097", "banco-frio": "7ade5aef9346062e6b0e61d782dbec7291098222ba22eedfd98f65408dd417d1", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/generador.zip": "f2dc6c81419a84988acbf70a8d10c6695ddf449fde6ac83c7529f3f6011d733a", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador.mjs": "de6084d49d94763e7a349c71d19d54971f3de561c1a905997900d397d29abaa9"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const CACHE_MOTOR = "instalapp-motor-ef050df0040e";   // cambia solo si cambia el motor
const ESPERA_MS = 3000;        // lo que se espera a la red cuando hay copia guardada
const MALA_RED_MS = 30000;     // tras una espera agotada, lo siguiente (estilo, dibujos…) sale de la copia sin volver a esperar
let malaRedHasta = 0;
// al guardar, siempre del servidor: la caché del navegador podría dar la versión anterior
const nueva = (p) => new Request(BASE + p, { cache: "reload" });
// una sola copia por página, se abra como «/x», «/x.html» o «/x?ejemplo»
const clave = (url) => url.origin + url.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");

async function huella(r) {
  const h = await crypto.subtle.digest("SHA-256", await r.arrayBuffer());
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Copia el archivo de una versión anterior si es idéntico al de esta.
async function reutiliza(c, p, anteriores) {
  for (const k of anteriores) {
    const g = await (await caches.open(k)).match(BASE + p, { ignoreSearch: true });
    if (g && await huella(g.clone()) === HUELLAS[p]) { await c.put(BASE + p, g); return true; }
  }
  return false;
}

// Completa una copia, archivo a archivo. Con «maximo», descarga como mucho ese número de archivos. Devuelve cuántos faltan.
async function completa(nombre, lista, anteriores, maximo = Infinity) {
  const c = await caches.open(nombre);
  let faltan = 0;
  for (const p of lista) {
    if (await c.match(BASE + p, { ignoreSearch: true }) || await reutiliza(c, p, anteriores)) continue;
    if (maximo-- <= 0) { faltan++; continue; }
    const r = await fetch(nueva(p));
    if (!r.ok) throw new Error(p + ": " + r.status);
    await c.put(BASE + p, r);      // si la descarga se corta, falla aquí y no queda guardado a medias
  }
  return faltan;
}

const copias = async (motor) => (await caches.keys())
  .filter((k) => k.startsWith("instalapp-") && k.startsWith(PREFIJO_MOTOR) === motor && k !== CACHE && k !== CACHE_MOTOR);

// Preparado = una versión anterior tiene las piezas grandes del motor (una copia vacía o empezada no cuenta).
async function yaPreparado(anteriores) {
  for (const k of anteriores) {
    const c = await caches.open(k);
    const hay = await Promise.all(["motor/generador.zip", "motor/pyodide.mjs"].map((p) => c.match(BASE + p, { ignoreSearch: true })));
    if (hay.every(Boolean)) return true;
  }
  return false;
}

// Si el instalador ya preparó el uso sin conexión con un motor anterior, el motor nuevo se descarga al instalar esta
// versión, antes de retirar la copia vieja (revisión de Codex, PR 146): así no pierde los impresos sin cobertura.
// Si algo falla, esta versión no se instala: sigue la anterior, entera, y lo ya descargado se aprovecha la próxima vez.
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    await completa(CACHE, PAGINAS, await copias(false));
    const motores = await copias(true);
    if (await yaPreparado(motores)) await completa(CACHE_MOTOR, MOTOR, motores);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("instalapp-") && k !== CACHE && k !== CACHE_MOTOR).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function delMotor(url) { return url.pathname.startsWith(BASE + "motor/"); }

async function pagina(e, req, url) {
  const c = await caches.open(CACHE), k = clave(url);
  const copia = await c.match(k, { ignoreSearch: true });
  let guardado = Promise.resolve();
  const red = fetch(req).then((r) => {
    if (r.ok && r.type === "basic") guardado = c.put(k, r.clone()).catch(() => { /* cortada o sin sitio: queda la copia que había */ });
    return r;
  });
  if (!copia) {
    try {
      const r = await red;
      e.waitUntil(guardado);
      return r;
    } catch (_) {
      return (req.mode === "navigate" && await c.match(BASE + "app/"))
        || new Response("Sin conexión y sin copia guardada de esta página.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  }
  // con copia, la red solo gana si trae la página entera a tiempo: unas cabeceras sueltas no sirven de nada
  let cortada = false;
  const entera = red.then(async (r) => {
    if (!r.ok || r.type !== "basic") return r;
    await r.clone().arrayBuffer();
    return r;
  }).catch(() => { cortada = true; return null; });
  e.waitUntil(entera.then(() => guardado));
  const espera = Date.now() < malaRedHasta ? 0 : ESPERA_MS;
  const r = await Promise.race([entera, new Promise((bien) => setTimeout(bien, espera, null))]);
  if (r) { malaRedHasta = 0; return r; }
  if (!cortada) malaRedHasta = Date.now() + MALA_RED_MS;
  return copia;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (delMotor(url)) {          // pesado y fijo para cada versión: primero la copia guardada
    e.respondWith(caches.open(CACHE_MOTOR).then((c) => c.match(req, { ignoreSearch: true }).then((g) => g || fetch(req).then((r) => {
      if (r.ok) e.waitUntil(c.put(req, r.clone()).catch(() => { /* cortada: no se guarda */ }));
      return r;
    }))));
    return;
  }
  e.respondWith(pagina(e, req, url));
});

// «Preparar»: con «porPartes», un archivo por mensaje. El navegador corta a los 5 minutos lo que tarde cada mensaje, y el
// motor entero no cabe en ese tiempo con 3G. Sin «porPartes» (lanzador anterior aún abierto), todo seguido.
self.addEventListener("message", (e) => {
  if (!e.data || e.data.tipo !== "preparar") return;
  const origen = e.source;
  e.waitUntil(copias(true).then((ks) => completa(CACHE_MOTOR, MOTOR, ks, e.data.porPartes ? 1 : Infinity))
    .then((faltan) => ({ ok: true, faltan }), () => ({ ok: false, faltan: 0 }))
    .then((d) => { if (origen) origen.postMessage({ tipo: "preparado", ...d }); }));
});
