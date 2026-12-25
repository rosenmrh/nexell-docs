/* NexellApp: trabajador que deja usar las herramientas sin conexión (decisión R4 de Rosen, 10/12/2026).
 * Lo escribe scripts/build_instalapp.py; los huecos entre llaves dobles los rellena el montaje.
 *  - Páginas de las herramientas: se guardan al instalar. Se piden primero a la red (así llega siempre la última versión)
 *    y, sin red, salen de la copia guardada.
 *  - Motor de los impresos (motor/, ~18 MB): solo se guarda al pulsar «Preparar para usar sin conexión» o al usarlo.
 *  - Nada de otros dominios (callejero, fuentes oficiales…) pasa por aquí: sin red, esas consultas fallan como hoy.
 *  - Ningún dato de la obra pasa por aquí: las obras siguen en el almacenamiento del navegador de cada herramienta.
 */
"use strict";
const VERSION = "09a020bc326b";
const BASE = "/obra-15e6e48636/";
const PAGINAS = ["app/", "logo-nexell-h.png", "aviso-legal", "politica-privacidad", "esquema-hidraulico-lienzo", "instalapp/estilo.css", "instalapp/cabecera.svg", "asistente-instalacion-electrica", "asistente-instalacion-termica", "calculadora-seccion-cable", "esquema-unifilar", "esquema-hidraulico", "materiales-presupuesto", "banco-electricidad", "banco-hidraulico", "banco-frio"];
const MOTOR = ["motor/LICENCIAS.txt", "motor/generador.zip", "motor/pyodide-lock.json", "motor/pyodide.asm.mjs", "motor/pyodide.asm.wasm", "motor/pyodide.mjs", "motor/python_stdlib.zip", "motor/trabajador.mjs"];
const CACHE = "instalapp-" + VERSION;
const CACHE_MOTOR = "instalapp-motor-540a3aaa6d59";   // cambia solo si cambia el motor
// al guardar, siempre del servidor: la caché del navegador podría dar la versión anterior
const nueva = (p) => new Request(BASE + p, { cache: "reload" });

// Si el instalador ya preparó el uso sin conexión con un motor anterior, el motor nuevo se descarga al instalar esta
// versión, antes de retirar la copia vieja (revisión de Codex, PR 146): así no pierde los impresos sin cobertura.
function yaPreparado() {
  return caches.keys().then((ks) => ks.some((k) => k.startsWith("instalapp-motor-") && k !== CACHE_MOTOR));
}
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGINAS.map(nueva)))
    .then(() => yaPreparado())
    .then((si) => si ? caches.open(CACHE_MOTOR).then((c) => c.addAll(MOTOR.map(nueva))) : null)
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("instalapp-") && k !== CACHE && k !== CACHE_MOTOR).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function delMotor(url) { return url.pathname.startsWith(BASE + "motor/"); }

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (delMotor(url)) {          // pesado y fijo para cada versión: primero la copia guardada
    e.respondWith(caches.open(CACHE_MOTOR).then((c) => c.match(req, { ignoreSearch: true }).then((g) => g || fetch(req).then((r) => {
      if (r.ok) c.put(req, r.clone());
      return r;
    }))));
    return;
  }
  // el resto: primero la red; si responde bien, se renueva la copia; sin red, la copia guardada
  e.respondWith(fetch(req).then((r) => {
    if (r.ok && r.type === "basic") { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
    return r;
  }).catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })
    .then((g) => g || (req.mode === "navigate" ? c.match(BASE + "app/") : undefined))
    .then((g) => g || new Response("Sin conexión y sin copia guardada de esta página.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })))));
});

self.addEventListener("message", (e) => {
  if (!e.data || e.data.tipo !== "preparar") return;
  const origen = e.source;
  e.waitUntil(caches.open(CACHE_MOTOR).then((c) => c.addAll(MOTOR.map(nueva)))
    .then(() => true, () => false)
    .then((ok) => { if (origen) origen.postMessage({ tipo: "preparado", ok }); }));
});
