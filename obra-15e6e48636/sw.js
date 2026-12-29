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
const VERSION = "eddea1235023";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "calculadora-seccion-cable", "asistente-instalacion-termica", "aumento-de-potencia", "esquema-unifilar", "esquema-hidraulico", "foto-cuadro", "foto-instalacion", "asistente-instalacion-electrica", "asistente-fv", "asistente-irve", "asistente-gas", "agente-obra", "materiales-presupuesto"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/aumento.zip", "motor/fv.zip", "motor/gas.zip", "motor/generador.zip", "motor/impresos-1.zip", "motor/impresos-2.zip", "motor/impresos-3.zip", "motor/irve.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador-aumento.mjs", "motor/trabajador-fv.mjs", "motor/trabajador-gas.mjs", "motor/trabajador-irve.mjs", "motor/trabajador.mjs"];
const BANCOS = ["banco-electricidad", "banco-hidraulico", "banco-frio"];
const HUELLAS = {"app/": "43fa14e4abe1b1b2bf71e6acfc953e390c15ada57ddc310db5bd93a7d5081ade", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "c7031f6f788f4697bb9f447bf505e13775d0ae2afe210c26803b2c8c3091c65d", "instalapp/estilo.css": "ae4a5e1b27f4ee8a7e91c25a884c00bb5546fb1369cf15070b71793d66a7be63", "calculadora-seccion-cable": "8f935f95abb04b481ce39fd0b24147642dd7f9c3baf040284415db953b49a277", "asistente-instalacion-termica": "0f9034d743176098168db32a424965bc7615a57a46397f4b5fb06fa686eea039", "aumento-de-potencia": "20aae0a427e9939abab47801d77b1eb0988d566afd1f405f3cd542cd94e9c5fb", "esquema-unifilar": "981b305f403f5a8d21f314b19fe70cd84a4774c9c53760f59c702d2b9e16d346", "esquema-hidraulico": "e9b988a853714fac046634001971f01f87d748451910e5f13b5ca581eeb2ef7d", "foto-cuadro": "66d7c6d1d271052ad108caf62429dfcbb9e4f3814d2b42c9c6dd3b42c30e6df1", "foto-instalacion": "4a06f5f15f95e9745036bdc7387f95bb38a6e4abb138753a1e4450b6c129526c", "asistente-instalacion-electrica": "d235c53e3f54fa6cfabdfdc595d014dbbaf18da4b1ebe0e1c9ad50a65d7b7c44", "asistente-fv": "c2bdcbbeaa2266453372c4b7235614d41aab31065bbbec4d8d13960f78c00327", "asistente-irve": "6bfbf7b752159524bd38ab63aa027b44e66874b0b407424fc01ca0bc712f2619", "asistente-gas": "fbd7d441e430859a62e5376f630047f233d3efd27c86937954942f29752bc0c2", "agente-obra": "659b63bd9b255e87dc3bedb812639b65dd7cee914e018b0a016022c58afb6673", "materiales-presupuesto": "93dc78f1bba79494ac10875b2fbaea217c5c713e6d13931c6d43cf6e6061235f", "banco-electricidad": "72b4cc0241fe476f5bd98df70c5145593f9bb4c13038de87a8773861f3a3128a", "banco-hidraulico": "45dd97415e16f905817989c8a8b3d57c2bbcfe8c69ba54d8390a655b3cefae02", "banco-frio": "fe0310acccc584af124f0ab62a032b0327e5370c86d67c4c3d429a01904ae680", "motor/LICENCIAS.txt": "dbc3a3e647c727abacf1f2207a010a83810e8e4b2171c87f958fb873f41d0abd", "motor/aumento.zip": "4e4c0aef0817d642d1174278bdc6c49a301be298ceaf674b1e8abee2faa2256e", "motor/fv.zip": "1a02ca74b1ea3deac4370f7955305f996ddc67d1f35bf1d701b3b9f57d5caeab", "motor/gas.zip": "92353ac46f3ed14386c52bba56dcfbcaac6c5a4ccf8b2990c2baa9e34ab985f9", "motor/generador.zip": "b8b6e4102c76e02c34e4e04e263be3c4d83399a00105d6e300b14514cacc4609", "motor/impresos-1.zip": "5e1552947ca62885df136dee269eb176c0792d68463184be35781122b34d56a6", "motor/impresos-2.zip": "a1caddd07ce4e824eca7f17716f4f4c858fe2e05a81414bca8cd45d28ce7a543", "motor/impresos-3.zip": "9aaf66fbff3726b83d0b3dd2eaafba6ca337b03dd80bf1ccc8b712f4fe1da784", "motor/irve.zip": "2a8a166208ed7578eb737f4817000fa3a4eed26cb7d02b8b834f7ade08e6d3e2", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador-aumento.mjs": "7c6bdde5ff9886de433490c9ab6bda26e3fa45a7b68beade682bd1a9846d8779", "motor/trabajador-fv.mjs": "9b61ffc723509abf54747948b0c75f7e8dca0c2ec82ccda4818dc753bbf1f267", "motor/trabajador-gas.mjs": "c027c1596fa5854625917799d39803efbd6818cd6cbfebc00922ee8a25716218", "motor/trabajador-irve.mjs": "8032a9beb517ea10af0e87cbccbb18260754afabbc0ea90bbef67ea3b6dbe42c", "motor/trabajador.mjs": "c5cd6a6c776d43ff886223ddc5f5d3cf1f6adffeaaae0e615f89efaabd8adbcb"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const PREFIJO_BANCOS = "instalapp-bancos-";
const CACHE_MOTOR = "instalapp-motor-8447ea4a29af";   // cambia solo si cambia el motor
const CACHE_BANCOS = "instalapp-bancos-e41a59f8668b";   // cambia solo si cambia un banco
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
