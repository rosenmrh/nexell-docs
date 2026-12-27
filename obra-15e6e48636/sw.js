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
const VERSION = "66d51c204b42";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "instalapp/cabecera.svg", "asistente-instalacion-electrica", "asistente-instalacion-termica", "asistente-gas", "asistente-irve", "agente-obra", "foto-cuadro", "foto-instalacion", "calculadora-seccion-cable", "esquema-unifilar", "esquema-hidraulico", "materiales-presupuesto"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/gas.zip", "motor/generador.zip", "motor/irve.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador-gas.mjs", "motor/trabajador-irve.mjs", "motor/trabajador.mjs"];
const BANCOS = ["banco-electricidad", "banco-hidraulico", "banco-frio"];
const HUELLAS = {"app/": "71cc7c0a1f4138421f028e90a61954071a47cabc7d6e77e186b122a32e3c311b", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "4f9c7b01b0660f84dff8625e0ea5bf68a6beb56dfe78091d0a1e2ab8f5d502bf", "instalapp/estilo.css": "e8facdb143327defe781b2802ebbedf232318d3172ce439ad9f0decfe8e2394f", "instalapp/cabecera.svg": "55bece70ee9b69e7644a8b0c958a86339af675c742edabc7c71b4d7e359fd0cb", "asistente-instalacion-electrica": "5ca27fe8c75cbe9237fb7d81ee305ce7683f1f5760d0ecb40a078476f420bbc3", "asistente-instalacion-termica": "e2d3110116238695332a80d09e9f7a5ab7c866ec583e3560f0c113c8bdff524a", "asistente-gas": "6ae3978ed4cd2f7104bf4f1febb8aaa9022114c853fb637c815eed120ba9d228", "asistente-irve": "8b6d39efef1dccc3c427f4c7c8f33d888da9aa44299212765e497b48079bcdf5", "agente-obra": "0dc0353f75acd9b03de3c7a915988d4e0ddfe870262f58bc20d0eec6e20cac77", "foto-cuadro": "489a0a98758fb2dca815c06569fe2a6d7729e7b0498a97652723c4acc7c22595", "foto-instalacion": "b1885df6b60bc1856617988d83041cb6f9433a0fbacb9e0c8428931cfcca6ae5", "calculadora-seccion-cable": "5159da122db1c6d754c729f82359803b78b252a7eb27b01e78ce5c77f6be2359", "esquema-unifilar": "ecf429ec867a2f16cece044b1c193975b5ec00b4d330bd4c91f826130e89a98f", "esquema-hidraulico": "5ef90e3b18d497961972fdd85df0744a59448881052f7c5da6055b1bd657baef", "materiales-presupuesto": "b7299f9b3a64b655ad36cae0cda457ee46c683d01a3a12667b8427386e3783ad", "banco-electricidad": "191cf43838595d577d1424dbb1bf64ad60d983ea071405f9f495beed5d89867e", "banco-hidraulico": "7391a64d9f413777e1215ca551c5162c82a773a653592ba06e90b66cf30175d7", "banco-frio": "5af15ddd84cd3b88bb03413c1184269115fc271dd8d646e609e10b3c360d85a1", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/gas.zip": "7649f6716518faf936e4e55988e10def55a601d0ff1e0efbcb7a456e7db5d7a9", "motor/generador.zip": "53d5d298d09b879c79b6b19bee047ca008a2d594bff45c604455d78f88e14cc9", "motor/irve.zip": "29b6c42eadcbdf40a844049ff0e384b828aa9e1ca4bea91ab710138dcf90b95f", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador-gas.mjs": "1f842908c16ba4351df9219441aff3fdf5a6b351db17d4c291832979ebd4c38d", "motor/trabajador-irve.mjs": "fb545989da26236649454bff3e49b0fcbafb343fb2ec97abdfeb7f45203f270d", "motor/trabajador.mjs": "4ca592051b592672a4e9c0ae75c86c19e3c597727c8bd71e151e8a9c9b93c281"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const PREFIJO_BANCOS = "instalapp-bancos-";
const CACHE_MOTOR = "instalapp-motor-ed720c9d75bd";   // cambia solo si cambia el motor
const CACHE_BANCOS = "instalapp-bancos-01418754454f";   // cambia solo si cambia un banco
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
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) || url.searchParams.has("entrar")) return;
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
