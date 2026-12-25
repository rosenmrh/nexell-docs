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
const VERSION = "cce7a4b71331";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "instalapp/cabecera.svg", "asistente-instalacion-electrica", "asistente-instalacion-termica", "calculadora-seccion-cable", "esquema-unifilar", "esquema-hidraulico", "materiales-presupuesto", "banco-electricidad", "banco-hidraulico", "banco-frio"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/generador.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador.mjs"];
const HUELLAS = {"app/": "22c46b3df3e13d79b31bb72b26b5f8e07f68c6b806db22a344471e46a8aba827", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "b73b619d580a6b881e7a2b2ecf5675cf51e282b7bcf89a7bbf7198187193795c", "instalapp/estilo.css": "049fff885c5bbb37bc86e6ce648a98245ac5e35a8ca3e4e12dabc097049a7e7d", "instalapp/cabecera.svg": "55bece70ee9b69e7644a8b0c958a86339af675c742edabc7c71b4d7e359fd0cb", "asistente-instalacion-electrica": "fa09f73fdc03e87a848e4c8f503f14a6f1071bed26d3db3e475cbd17a34b249d", "asistente-instalacion-termica": "126d17164de3fa0192fb4648560e25279008857a12903e709bf8b7c71c6349dd", "calculadora-seccion-cable": "23cca0e76b111b3472688bc27bb95f7a0ec20ee78477ffd8e401a4bf356e2ff2", "esquema-unifilar": "d54c0feb32c1f16e998b7771bdceda72105b0b2549ba92c95647b0d237e6fd84", "esquema-hidraulico": "0a622f2a4fe9efad6e2f827129cc8b3bcd2847ee0dd992988632498170c66404", "materiales-presupuesto": "62da0008389319aff109a6a08a2a9c6db4a63c434d43610a8b3596cd0c9a6b95", "banco-electricidad": "b47b92d8865e05ce9bf6dec0d1de4926d27359ca71d88c8fc5cf07c1f0637b46", "banco-hidraulico": "0767198eeae6dff2c6bf53d6dd402d5432bcbc39addb89f499c5e8d705603097", "banco-frio": "7ade5aef9346062e6b0e61d782dbec7291098222ba22eedfd98f65408dd417d1", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/generador.zip": "f9fe75d9f33bcbc7d0bd1c682ee77dcd310b45bb5fecec500b80c1adb4f65e44", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador.mjs": "214f52ccb3ba4b79e54d77f1ab0a72e523d0aeb484842d2ad796892a007e402a"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const CACHE_MOTOR = "instalapp-motor-8e297fc417ad";   // cambia solo si cambia el motor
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
