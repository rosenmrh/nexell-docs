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
const VERSION = "866f7930eaa7";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "calculadora-seccion-cable", "asistente-instalacion-termica", "aumento-de-potencia", "esquema-unifilar", "esquema-hidraulico", "foto-cuadro", "foto-instalacion", "asistente-instalacion-electrica", "asistente-fv", "asistente-irve", "asistente-gas", "agente-obra", "materiales-presupuesto"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/aumento.zip", "motor/frio-a3.json", "motor/frio-a4.json", "motor/frio-b3.json", "motor/frio-b4.json", "motor/frio-c1.json", "motor/frio-c2.json", "motor/frio-c3.json", "motor/frio-c4.json", "motor/frio-d1.json", "motor/frio-d2.json", "motor/frio-d3.json", "motor/frio-e1.json", "motor/frio-sol.json", "motor/frio-tablas.json", "motor/fv.zip", "motor/gas.zip", "motor/generador.zip", "motor/impresos-1.zip", "motor/impresos-2.zip", "motor/impresos-3.zip", "motor/irve.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador-aumento.mjs", "motor/trabajador-fv.mjs", "motor/trabajador-gas.mjs", "motor/trabajador-irve.mjs", "motor/trabajador.mjs"];
const BANCOS = ["banco-electricidad", "banco-hidraulico", "banco-frio"];
const HUELLAS = {"app/": "82c32f7e1280aa2d8f0e6cfa5feb0a9eeec56d72e8330cdf3db52083aae6d0d3", "logo-nexell-h.png": "6527d4144b9684190037387c1c43a995a32bc24dbcbc034ea66b611f5789b719", "aviso-legal": "e2b918a8fe5a5b4db2d4fe022d011c69b243ecf0c3ab4f4a6fba01aabaaafc1d", "politica-privacidad": "293f8fe7fc36c01dfd53018f45c017727d9cf0a81bc607f3ed71ea8d720be6db", "esquema-hidraulico-lienzo": "e59caeebddd0438516819db0cab332e9d905ef7d5b4ee50e87f2700fcda07f0b", "instalapp/estilo.css": "ae4a5e1b27f4ee8a7e91c25a884c00bb5546fb1369cf15070b71793d66a7be63", "calculadora-seccion-cable": "919cf800d4539993e4801106ebe3904e9c7efc6a8e899f9fb90f49d7efd710d4", "asistente-instalacion-termica": "8bb9eefa6ba9c4758d90ee42f77711607f5599377fb244085ebdfffcbca6a226", "aumento-de-potencia": "9c1be316cacd9b2805d196230268100bc02aae3bafc76e3835f664ca48a54fc4", "esquema-unifilar": "7eb365a4bfa64407d2a0c2b6205a459ece09f4d6e45366b3aa330eb2f521a894", "esquema-hidraulico": "57fae5cffd9964bb1f32ec2addcf025972c55cd9c71ada369ad3e2a54c0a48cf", "foto-cuadro": "94a3a636f58ed6220b877794177e7b5a5a3dae28e435b33fe4d3c0de39759c0e", "foto-instalacion": "4e6f82901acf0329bc067e645174d32b480230b05955b8d454be661e03fce9ca", "asistente-instalacion-electrica": "cb522890ead587ab4c5ff7bcff0f2bf073c2d978a65f06a8031465101111773a", "asistente-fv": "c823c998b8af8d66008ab9781b63e425c759bb3c34bfbd7edd4c93b2691adec1", "asistente-irve": "28961ca9dbaf5074e620bf41ba9af725abb69086ec33d2877b554f12fdb2542c", "asistente-gas": "9574f0783857da643e7917269f7e601aed6417f4bf0eaf693c7792c35584daee", "agente-obra": "28ce4f7da262cca4c533724b98d43288f1d7b3a1c5e66618829a88e65a7ceeb0", "materiales-presupuesto": "de4130ddcdbba5cde49d5d25e51a47ce36b9f667307f32d5138733cca3e98bde", "banco-electricidad": "eea1ea9fbe8a8eb6af212962a3b2423d05bd95f20248df063fd5a8242af4628e", "banco-hidraulico": "5be0e008a3bfd65fea247106e27e58bb3cce690597c3d726158ec1e5988a47a8", "banco-frio": "1638c929d39a11bf7b11be8709a141642378c8e2d1c768774bb5f466b23d7fbf", "motor/LICENCIAS.txt": "51f00ed35fb83a67a1016d60380c49eca39ba2357934e042e628d8d287c3f75e", "motor/aumento.zip": "9357173b5ee50f3b9e98fcf6b71ff25845903e0756294692641dc9c4b9bd1561", "motor/frio-a3.json": "1cd11565f8fddd96a493f99c8e8886911526edb99d0bcc30aa5137e956f8e7f7", "motor/frio-a4.json": "1f061923b03429bb0d475cdc8b01dcd88dc1e044e988e9ddd94744afaf636509", "motor/frio-b3.json": "d497ad0613ee2877578c00c6baec759ca5aded22fa24455773ab67ffc81fa9aa", "motor/frio-b4.json": "b611c617f39d9e82dacd9b7e3594a861316205f9535d67b551ee73aacc1b9385", "motor/frio-c1.json": "8c436af120c04a68f09c2c1148bcaba1cef85cb6af173d76656f1c25f915e50b", "motor/frio-c2.json": "2668d15fb08ed5fade9931e8d067e2544aba6647c49b561a958752a81449f27e", "motor/frio-c3.json": "b3b1506caf68e886818e9ea2402919eaad8008970efb01db05e17629b0360d33", "motor/frio-c4.json": "66151177318ea975fe0f62cd5fa9faeb90678c446bdb32d39b09b486cca03cac", "motor/frio-d1.json": "18924ae4b99cefd9f9a10960bfa01d8c81116e3567df88cb657603f8385507b1", "motor/frio-d2.json": "c706845a6804d9388a9b57c71f2aafacad3c0db68cfc1eba6b281f142cd0150a", "motor/frio-d3.json": "d3d98fa677662d45e5bf30675bd50aeb5a82fa31cdafb402a83fe020f54dfc97", "motor/frio-e1.json": "90e71967a8d4e4f897db06c11311772e3330512259f6153b6715dc85978055d1", "motor/frio-sol.json": "fb3e48b1b90c470b166f027645d30cf9053c51e3550d49d21ce20fb90f552a0a", "motor/frio-tablas.json": "e6e6f2359372377ec8410c2e0734f494260c7e786f934ad1aac9ba34354bf66f", "motor/fv.zip": "dc7de75bcd88402d550105dbee695b467bfba417a5e3f31a84e64a8822549361", "motor/gas.zip": "92353ac46f3ed14386c52bba56dcfbcaac6c5a4ccf8b2990c2baa9e34ab985f9", "motor/generador.zip": "43831c9d503fbba7ed3233fd49d183a6701924a864c7e91362d5709f19eb2504", "motor/impresos-1.zip": "5e1552947ca62885df136dee269eb176c0792d68463184be35781122b34d56a6", "motor/impresos-2.zip": "a1caddd07ce4e824eca7f17716f4f4c858fe2e05a81414bca8cd45d28ce7a543", "motor/impresos-3.zip": "9aaf66fbff3726b83d0b3dd2eaafba6ca337b03dd80bf1ccc8b712f4fe1da784", "motor/irve.zip": "59627062f535b814995f39e94118421d4bf182ea367b436aec98a35be98777da", "motor/pyodide-lock.json": "5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010", "motor/pyodide.asm.mjs": "22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972", "motor/pyodide.asm.wasm": "e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329", "motor/pyodide.mjs": "1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70", "motor/python_stdlib.zip": "2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28", "motor/trabajador-aumento.mjs": "f56ce3794e09044fd6004d7e97b5a609360ffcfe85110c054234800556412965", "motor/trabajador-fv.mjs": "9b9b5ea78bd8404aaee57d7fc6a076b77455c4b1664e812df5bee9bc0ea9d2c2", "motor/trabajador-gas.mjs": "c027c1596fa5854625917799d39803efbd6818cd6cbfebc00922ee8a25716218", "motor/trabajador-irve.mjs": "7896f9372b0d9f87dd007f5e6344688e0ec820b766e8734b87b991c4c94aef63", "motor/trabajador.mjs": "3e5bc9ac35c643c27b33a4725161e02f3550c35c88e429f3c10d468a5f9e5a0a"};   // SHA-256 de cada archivo al montar: solo para reconocer los que no han cambiado
const CACHE = "instalapp-" + VERSION;
const PREFIJO_MOTOR = "instalapp-motor-";
const PREFIJO_BANCOS = "instalapp-bancos-";
const CACHE_MOTOR = "instalapp-motor-3e9d743fdad0";   // cambia solo si cambia el motor
const CACHE_BANCOS = "instalapp-bancos-0405c877f260";   // cambia solo si cambia un banco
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
