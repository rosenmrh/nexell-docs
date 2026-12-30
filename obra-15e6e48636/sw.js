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
const VERSION = "88c4b0cd826a";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "calculadora-seccion-cable", "asistente-instalacion-termica", "aumento-de-potencia", "esquema-unifilar", "esquema-hidraulico", "foto-cuadro", "foto-instalacion", "asistente-instalacion-electrica", "asistente-fv", "asistente-irve", "asistente-gas", "agente-obra", "materiales-presupuesto"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/aumento.zip", "motor/fv.zip", "motor/gas.zip", "motor/generador.zip", "motor/impresos-1.zip", "motor/impresos-2.zip", "motor/impresos-3.zip", "motor/irve.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador-aumento.mjs", "motor/trabajador-fv.mjs", "motor/trabajador-gas.mjs", "motor/trabajador-irve.mjs", "motor/trabajador.mjs"];
const BANCOS = ["banco-electricidad", "banco-hidraulico", "banco-frio"];
const HUELLAS = {"app/": "262fe47cee82f0063e96170c126cf28351dde88c0ef3bffbe8574ffa20cd43f3", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "95c08b9801c83d213beb00f793f261e438ab2fe0d5c89b3c62277a78a492fc95", "instalapp/estilo.css": "ae4a5e1b27f4ee8a7e91c25a884c00bb5546fb1369cf15070b71793d66a7be63", "calculadora-seccion-cable": "7b9f772ca367109ed340f236a89c17f1198f6eb1e3a87a47648cdf26e4f76b61", "asistente-instalacion-termica": "51063bbc19f014e7319def7a94f5c0f9e07a9971d8f194db1189fe101db34e26", "aumento-de-potencia": "eb05a3c67ae87d31cb3df11d19da97e35bd47e6f6e9302be17b52da01cf7ad3b", "esquema-unifilar": "c449834036778d2666b912f2ee7071a7bb3d7eb06f372e3b7d6d19ebaf4a8c63", "esquema-hidraulico": "e6cf914e54e2955d436114c1c67655b65d9f440def0d08ba139d9be9073d2e3b", "foto-cuadro": "b029563b8c9d9f7d4e0f39c6f31a7ae1851871633956df5c2afcd2995bc682cd", "foto-instalacion": "832bfb81f7ad8a4191cc962494274211dbe0f0529c601950ff110f0b3ad76450", "asistente-instalacion-electrica": "9277346a998f74505dddc9e72cc95098ac56311e9ef0cecc6f1d684c16fbceb0", "asistente-fv": "77d6d621c5ef2715519c7c45586c8c2599b80603396779e0cfefef32b899ad6a", "asistente-irve": "b3f4cb4b3764f6e9f50a9d2d018614981e606ebd678b236fb4a4a3d00d6c4a64", "asistente-gas": "bdbebb621ddb8cdc5d858890decda7b3872ede566bdc389c1ef79f05066f5cf3", "agente-obra": "28ce4f7da262cca4c533724b98d43288f1d7b3a1c5e66618829a88e65a7ceeb0", "materiales-presupuesto": "42ccb89e6bae505c4a2013faf16ff4be7cb8599e35daacfcc1c8bdaf1b35e75d", "banco-electricidad": "3c5444923f6fac6d1480ad968ac7d31c11d24c84813faf8aff6df1bf750491f4", "banco-hidraulico": "368f9e24b3816e4230a627e1691591e2b41bf8858377adc0e74a61f533c5ac03", "banco-frio": "c8ff4205f451b5be59629765bf62fd9a78f6bae555121252cf1d0dc321893356", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/aumento.zip": "9357173b5ee50f3b9e98fcf6b71ff25845903e0756294692641dc9c4b9bd1561", "motor/fv.zip": "dc7de75bcd88402d550105dbee695b467bfba417a5e3f31a84e64a8822549361", "motor/gas.zip": "92353ac46f3ed14386c52bba56dcfbcaac6c5a4ccf8b2990c2baa9e34ab985f9", "motor/generador.zip": "43831c9d503fbba7ed3233fd49d183a6701924a864c7e91362d5709f19eb2504", "motor/impresos-1.zip": "5e1552947ca62885df136dee269eb176c0792d68463184be35781122b34d56a6", "motor/impresos-2.zip": "a1caddd07ce4e824eca7f17716f4f4c858fe2e05a81414bca8cd45d28ce7a543", "motor/impresos-3.zip": "9aaf66fbff3726b83d0b3dd2eaafba6ca337b03dd80bf1ccc8b712f4fe1da784", "motor/irve.zip": "59627062f535b814995f39e94118421d4bf182ea367b436aec98a35be98777da", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador-aumento.mjs": "f56ce3794e09044fd6004d7e97b5a609360ffcfe85110c054234800556412965", "motor/trabajador-fv.mjs": "9b9b5ea78bd8404aaee57d7fc6a076b77455c4b1664e812df5bee9bc0ea9d2c2", "motor/trabajador-gas.mjs": "c027c1596fa5854625917799d39803efbd6818cd6cbfebc00922ee8a25716218", "motor/trabajador-irve.mjs": "7896f9372b0d9f87dd007f5e6344688e0ec820b766e8734b87b991c4c94aef63", "motor/trabajador.mjs": "3e5bc9ac35c643c27b33a4725161e02f3550c35c88e429f3c10d468a5f9e5a0a"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const PREFIJO_BANCOS = "instalapp-bancos-";
const CACHE_MOTOR = "instalapp-motor-7a2a1effcaf1";   // cambia solo si cambia el motor
const CACHE_BANCOS = "instalapp-bancos-424ce8c4757e";   // cambia solo si cambia un banco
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
