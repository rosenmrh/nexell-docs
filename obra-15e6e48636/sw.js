/* NexellApp: trabajador que deja usar las herramientas sin conexión o con mala cobertura (decisión R4 de Rosen, 10/12/2026).
 * Lo escribe scripts/build_instalapp.py; los huecos entre llaves dobles los rellena el montaje.
 *  - Páginas de las herramientas: se guardan al instalar. Se piden primero a la red (así llega la última versión). Si la red
 *    falla o no ha terminado en ESPERA_MS (un sótano: hay raya de cobertura pero no llega nada), sale la copia guardada y
 *    la descarga sigue por detrás para la próxima vez.
 *  - Bancos de pruebas: no hacen falta en la obra y pesan; se guardan después, uno a uno, cuando los pide el lanzador.
 *  - Motor de los impresos (motor/, ~18 MB): solo se guarda al pulsar «Preparar para usar sin conexión» o al usarlo.
 *  - Cada archivo se guarda en cuanto llega: si se corta, el siguiente intento sigue por donde iba, y lo que no ha cambiado
 *    se toma de la copia anterior sin descargarlo. La versión anterior no se retira hasta que la nueva está entera.
 *  - Si el sitio pide entrar otra vez (acceso cerrado con sesión caducada: responde con un salto a otra dirección), sale la
 *    copia y el lanzador lo dice. Ese salto no se guarda nunca. «?entrar» va siempre a la red.
 *  - Nada de otros dominios (callejero, fuentes oficiales…) pasa por aquí: sin red, esas consultas fallan como hoy.
 *  - Ningún dato de la obra pasa por aquí: las obras siguen en el almacenamiento del navegador de cada herramienta.
 */
"use strict";
const VERSION = "1b359ca5d091";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "instalapp/cabecera.svg", "asistente-instalacion-electrica", "agente-obra", "foto-instalacion", "materiales-presupuesto", "aumento-de-potencia", "esquema-unifilar", "calculadora-seccion-cable", "foto-cuadro", "asistente-fv", "asistente-irve", "asistente-instalacion-termica", "esquema-hidraulico", "asistente-gas"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/aumento.zip", "motor/fv.zip", "motor/gas.zip", "motor/generador.zip", "motor/impresos-1.zip", "motor/impresos-2.zip", "motor/impresos-3.zip", "motor/irve.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador-aumento.mjs", "motor/trabajador-fv.mjs", "motor/trabajador-gas.mjs", "motor/trabajador-irve.mjs", "motor/trabajador.mjs"];
const BANCOS = ["banco-electricidad", "banco-hidraulico", "banco-frio"];
const HUELLAS = {"app/": "6df4435cc3744a0422234eafae6264a439b2520842157ff12a5d780cbd1e7579", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "849ffb5db63f34cf53f456684e5a4657b05a260a78cdd12066cfd70773ab5a23", "instalapp/estilo.css": "0b933ad1c6088ccfbe3c562bf7d21dd284cbe4ff3885fac4a57928375974a4f2", "instalapp/cabecera.svg": "55bece70ee9b69e7644a8b0c958a86339af675c742edabc7c71b4d7e359fd0cb", "asistente-instalacion-electrica": "c592f8f35d1f76daa60f43481398f46bdeac91e85af23d32ece791ac93a74291", "agente-obra": "e6c518f0328da345e9683094ca6e23dfda9750c6afb9114503fbd98b03e45fa1", "foto-instalacion": "e8a845a7690c120d3c6aba266de44749031f72e405ab2e85f45b6655288716ae", "materiales-presupuesto": "44c0520493ea9bf8a6295c5e1b4bdda2fdad5d6a07f480868e52338d411d1a50", "aumento-de-potencia": "3cbbd8cb692be5acdf0e572a02aa1cde0d5fcebc24ec186120be6e5680199426", "esquema-unifilar": "60c44c7286c39c6e2bee05292ab391236961e84a6bbe5700cae59defacb64cef", "calculadora-seccion-cable": "bde8a1ba37516e7514ccaa8590055b109defe60918f0880477530b2f301a62ea", "foto-cuadro": "04d9874f8ac1e1d8479f424d5bea60f6d51cd337a1cdb539c6f2743e102f9df6", "asistente-fv": "986a5029dc1636d69efe2a71bde39024fbe11ee6b1ee6512529a6405c17bda9d", "asistente-irve": "6ba66240ccb78cf0cee4c4de7e4e9b83cc1bb378ca4624fb8148260e9385cefc", "asistente-instalacion-termica": "d9d9c55ba8da60105ac79ab34b62dc70e32020114e2d4e41475abf739caf1a0d", "esquema-hidraulico": "5878eebf91109f9f538381ae143e3833320f7c5b9c32a82d4f90064c9d87b6ea", "asistente-gas": "508afbec5125950dcc8a9aa1973f640986f611a2f02334daadc29a5d4759eb2a", "banco-electricidad": "8b3520c3666820b28270a132223e2ac243b82b25310671410fda153a1cbbf251", "banco-hidraulico": "75a6dbf44b222331a0b12c749ddba23f0c07f936e5f74113f8e7b3e81ad9032e", "banco-frio": "05072750e2a8abff85a4ba867aff5d32d16bb8216d9e52a8580c6843c9a96b25", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/aumento.zip": "db261f9835d7d1cb4b310dd3afb4d9e6cd002f7a3bb54df5c436baac17417ebd", "motor/fv.zip": "e42ef541a2c0b03e071fc948efb61daf17357415a4a1552c79b1728c50e1e52b", "motor/gas.zip": "c2d19296ce7f128554dbb789f795a8635b88fd31d4587143740e435f5dd04176", "motor/generador.zip": "b9a015a2a4d513637e01a6e8fda0cc8f5e6c050c2d299c49eca03ea67245e586", "motor/impresos-1.zip": "5e1552947ca62885df136dee269eb176c0792d68463184be35781122b34d56a6", "motor/impresos-2.zip": "a1caddd07ce4e824eca7f17716f4f4c858fe2e05a81414bca8cd45d28ce7a543", "motor/impresos-3.zip": "9aaf66fbff3726b83d0b3dd2eaafba6ca337b03dd80bf1ccc8b712f4fe1da784", "motor/irve.zip": "67fc704c5cd7b6997ddb60b21d62ab45fbfa386199f2791a5e8c2544ba5f66bf", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador-aumento.mjs": "d85d3d8f201ae21591a2317bcde559be94ea137244657046e8ff569aeae1e680", "motor/trabajador-fv.mjs": "913e2fdbdb50f18ca1a553f0983d381159f7b4dbebc2fc33265304fb54bb1f79", "motor/trabajador-gas.mjs": "a7f6985e3218c9456e9f8e2fd6bb60d12cc8e983cc4604b2faf544cb524e55ec", "motor/trabajador-irve.mjs": "109e3e5705ec7c897012bba5de4ee388031494c12bc3c0d6929f89054e7ea0ed", "motor/trabajador.mjs": "4ef887f524d0f4031fe024598735679dce1b00d1ccb0ee39931f1786e595e374"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const PREFIJO_BANCOS = "instalapp-bancos-";
const CACHE_MOTOR = "instalapp-motor-d760131f65fc";   // cambia solo si cambia el motor
const CACHE_BANCOS = "instalapp-bancos-aa52a5aad994";   // cambia solo si cambia un banco
const ESPERA_MS = 3000;        // lo que se espera a la red cuando hay copia guardada
const MALA_RED_MS = 30000;     // tras una espera agotada, lo siguiente (estilo, dibujos…) sale de la copia sin volver a esperar
let malaRedHasta = 0;
let caducada = false;          // la última página pedida respondió con un salto a la entrada
// al guardar, siempre del servidor: la caché del navegador podría dar la versión anterior
const nueva = (p) => new Request(BASE + p, { cache: "reload" });
// una sola copia por página, se abra como «/x», «/x.html» o «/x?ejemplo»
const clave = (url) => url.origin + url.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");

// Una respuesta a la que se llegó con un salto («/» lleva a «app/») no sirve para abrir una página: el navegador la rechaza
// y dice que el sitio no está disponible. El contenido es bueno: se devuelve sin la marca del salto.
const sinSalto = (r) => (r && r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r);

async function huella(r) {
  const h = await crypto.subtle.digest("SHA-256", await r.arrayBuffer());
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Copia el archivo de una versión anterior si es idéntico al de esta.
async function reutiliza(c, p, anteriores) {
  for (const k of anteriores) {
    const g = await (await caches.open(k)).match(BASE + p, { ignoreSearch: true });
    if (g && await huella(g.clone()) === HUELLAS[p]) { await c.put(BASE + p, sinSalto(g)); return true; }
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
    await c.put(BASE + p, sinSalto(r));      // si la descarga se corta, falla aquí y no queda guardado a medias
  }
  return faltan;
}

// Copias de otras versiones: «paginas», «motor» o «bancos».
const grupo = (k) => (k.startsWith(PREFIJO_MOTOR) ? "motor" : k.startsWith(PREFIJO_BANCOS) ? "bancos" : "paginas");
const copias = async (g) => (await caches.keys())
  .filter((k) => k.startsWith("instalapp-") && grupo(k) === g && ![CACHE, CACHE_MOTOR, CACHE_BANCOS].includes(k));
// hasta la versión anterior a esta separación, los bancos iban con las páginas
const copiasBancos = async () => [...await copias("bancos"), ...await copias("paginas")];

async function guardados(nombres, lista) {
  let n = 0;
  for (const p of lista) {
    for (const k of nombres) {
      if (await caches.has(k) && await (await caches.open(k)).match(BASE + p, { ignoreSearch: true })) { n++; break; }
    }
  }
  return n;
}

// Los bancos que han cambiado y solo están en la copia de páginas de antes de esa separación pasan a una copia de bancos
// anterior: esa copia de páginas se retira al activar, y el banco nuevo aún no ha llegado.
async function apartaBancos() {
  const paginas = await copias("paginas");
  for (const p of BANCOS) {
    if (await guardados([CACHE_BANCOS, ...await copias("bancos")], [p])) continue;
    for (const k of paginas) {
      const g = await (await caches.open(k)).match(BASE + p, { ignoreSearch: true });
      if (g) { await (await caches.open(PREFIJO_BANCOS + "anterior")).put(BASE + p, g); break; }
    }
  }
}

// Un banco cuenta como guardado aunque su copia sea de la versión anterior: se abre sin conexión.
async function estado() {
  return { caducada, motor: { total: MOTOR.length, hay: await guardados([CACHE_MOTOR], MOTOR) },
    bancos: { total: BANCOS.length, hay: await guardados([CACHE_BANCOS, ...await copias("bancos")], BANCOS) } };
}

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
    await completa(CACHE, PAGINAS, await copias("paginas"));
    const motores = await copias("motor");
    if (await yaPreparado(motores)) await completa(CACHE_MOTOR, MOTOR, motores);
    await completa(CACHE_BANCOS, BANCOS, await copiasBancos(), 0);   // solo los que no han cambiado: aquí no se descarga ninguno
    await apartaBancos();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  // los bancos de la versión anterior se quedan hasta tener los nuevos
  e.waitUntil(Promise.all([copias("paginas"), copias("motor")])
    .then((ks) => Promise.all(ks.flat().map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function delMotor(url) { return url.pathname.startsWith(BASE + "motor/"); }

async function pagina(e, req, url) {
  const k = clave(url), banco = BANCOS.some((p) => k === url.origin + BASE + p);
  const c = await caches.open(banco ? CACHE_BANCOS : CACHE);
  let copia = await c.match(k, { ignoreSearch: true });
  if (!copia && banco) {
    for (const a of await copias("bancos")) copia = copia || await (await caches.open(a)).match(k, { ignoreSearch: true });
  }
  let guardado = Promise.resolve();
  const red = fetch(req).then((r) => {
    if (req.mode === "navigate") caducada = r.type === "opaqueredirect";   // solo las páginas distinguen el salto
    if (r.ok && r.type === "basic" && !r.redirected) guardado = c.put(k, r.clone()).catch(() => { /* cortada o sin sitio: queda la copia que había */ });
    return r;
  });
  if (!copia) {
    try {
      const r = await red;
      e.waitUntil(guardado);
      return r;
    } catch (_) {
      return (req.mode === "navigate" && await (await caches.open(CACHE)).match(BASE + "app/"))
        || new Response("Sin conexión y sin copia guardada de esta página.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  }
  // con copia, la red solo gana si trae la página entera a tiempo: unas cabeceras sueltas no sirven de nada
  let cortada = false;
  const entera = red.then(async (r) => {
    // un salto o un fallo del servidor no valen más que la copia; una página retirada (404) sí se dice
    if (!r.ok || r.type !== "basic") { cortada = true; return r.status === 404 || r.status === 410 ? r : null; }
    await r.clone().arrayBuffer();
    return r;
  }).catch(() => { cortada = true; return null; });
  e.waitUntil(entera.then(() => guardado));
  const espera = Date.now() < malaRedHasta ? 0 : ESPERA_MS;
  const r = await Promise.race([entera, new Promise((bien) => setTimeout(bien, espera, null))]);
  if (r) { malaRedHasta = 0; return r; }
  if (!cortada) malaRedHasta = Date.now() + MALA_RED_MS;
  return sinSalto(copia);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) || url.searchParams.has("entrar")
    || url.pathname.startsWith("/cdn-cgi/")) return;      // entrar y salir (Cloudflare): nunca de una copia
  if (delMotor(url)) {          // pesado y fijo para cada versión: primero la copia guardada
    e.respondWith(caches.open(CACHE_MOTOR).then((c) => c.match(req, { ignoreSearch: true }).then((g) => g || fetch(req).then((r) => {
      if (r.ok) e.waitUntil(c.put(req, r.clone()).catch(() => { /* cortada: no se guarda */ }));
      return r;
    }))));
    return;
  }
  e.respondWith(pagina(e, req, url));
});

// El lanzador pide aquí tres cosas y siempre recibe además el estado (qué hay guardado ya):
//  - «preparar»: el motor. Con «porPartes», un archivo por mensaje: el navegador corta a los 5 minutos lo que tarde cada
//    mensaje, y el motor entero no cabe en ese tiempo con 3G. Sin «porPartes» (lanzador anterior aún abierto), todo seguido.
//  - «bancos»: el siguiente banco de pruebas que falte. Con todos, se retiran las copias anteriores.
//  - «estado»: nada más que el estado.
const TAREAS = {
  preparar: async (d) => completa(CACHE_MOTOR, MOTOR, await copias("motor"), d.porPartes ? 1 : Infinity),
  bancos: async () => {
    const faltan = await completa(CACHE_BANCOS, BANCOS, await copiasBancos(), 1);
    // si se está instalando otra versión, esas copias pueden ser las suyas
    if (!faltan && !self.registration.installing) await Promise.all((await copias("bancos")).map((k) => caches.delete(k)));
    return faltan;
  },
  estado: async () => 0,
};
const RESPUESTA = { preparar: "preparado", bancos: "bancos", estado: "estado" };
self.addEventListener("message", (e) => {
  const d = e.data || {}, origen = e.source;
  if (!Object.hasOwn(TAREAS, d.tipo)) return;
  e.waitUntil(TAREAS[d.tipo](d).then((faltan) => ({ ok: true, faltan }), () => ({ ok: false, faltan: 0 }))
    .then(async (r) => { if (origen) origen.postMessage({ tipo: RESPUESTA[d.tipo], ...r, ...await estado() }); }));
});
