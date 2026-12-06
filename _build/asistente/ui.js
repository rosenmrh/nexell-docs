// ---------- estado ----------
let estancias = [];       // {tipo, m}
let largos = {};          // id circuito → metros
let potencias = {};       // C8, C9, C11 → W
let c13ia = 16;           // CRITERIO NEXELL: 16 A predeterminado (escalón de 3.680 W de la ITC-BT-52 Tabla 1)
var c13auto = true;       // «var»: la lee la prueba. Pasa a false cuando quien instala elige el interruptor
let locales = [];         // {nombre, uso, P, fases}
// ---------- valores predeterminados (indicación de Rosen 06/12/2026, regla 11) ----------
// Los campos con data-auto="1" llevan el valor mínimo normativo o recomendable que pone el asistente; mientras quien
// instala no los cambia, cuentan como «predeterminados» (se dice en los avisos). Al escribir en ellos dejan de serlo; si
// se vacían, vuelve el predeterminado.
const esAuto = (id) => { const e = document.getElementById(id); return !!(e && e.dataset.auto === "1"); };
function ponAuto(id, v) { const e = document.getElementById(id); if (e && e.dataset.auto === "1") { e.value = v == null ? "" : String(v); e.dataset.av = e.value; } }
// MAYOR-N2 (2.ª revisión): cualquier input/change de quien instala quita la marca, aunque el valor coincida con el
// predeterminado. Vaciar el campo devuelve el predeterminado; el «change» que sigue a ese vaciado no cuenta como dato.
for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => {
  const t = e.target; if (!t || !t.dataset || !("auto" in t.dataset)) return;
  if (t.value === "") { t.dataset.auto = "1"; t.dataset.vaciado = "1"; return; }
  // eco del vaciado (el predeterminado que se acaba de reponer). MENOR-1 (verificación de la entrega 2): solo en <input>;
  // en un <select> elegir un valor, aunque sea el predeterminado, es siempre una elección de quien instala
  if (t.tagName === "INPUT" && t.dataset.vaciado === "1" && t.value === t.dataset.av) return;
  delete t.dataset.vaciado; t.dataset.auto = "";
}, true);
// TASK-011 B: motivo concreto de una longitud larga (CRITERIO NEXELL) por circuito, en lugar de la casilla genérica.
// Opciones de interfaz (no son números normativos). «otro» exige un texto corto.
const MOTIVOS_LONG = { cubierta: "cubierta", terraza: "terraza", trastero: "trastero", garaje: "garaje", parcela: "parcela / pozo / exterior", otro: "otro" };
const MOTIVO_MAX = 60;
var motivosL = {};        // «var»: la lee también la prueba. id circuito → { m: clave de MOTIVOS_LONG, t: texto si «otro», L: longitud a la que se dio }
// MAYOR-3 (revisión TASK-011): opcional; se borra si cambia la longitud del circuito (motivoDe compara L y la tabla lo borra)
// motivo válido del circuito o null (otro sin texto, o texto de más de MOTIVO_MAX caracteres → null)
function motivoDe(id, L) {
  const x = motivosL[id]; if (!x || !Object.prototype.hasOwnProperty.call(MOTIVOS_LONG, x.m)) return null;
  if (L !== undefined && x.L !== L) return null;
  if (x.m !== "otro") return MOTIVOS_LONG[x.m];
  const t = (x.t || "").trim(); return t && t.length <= MOTIVO_MAX ? `otro: ${t}` : null;
}
const SOB = EXTRA.sob;

// ---------- estancias (vivienda) ----------
$("addtipo").innerHTML = Object.entries(EST).map(([k, e]) => `<option value="${k}">${esc(e.nombre)}</option>`).join("");
function pintaEstancias() {
  $("estancias").innerHTML = estancias.map((e, i) => {
    const d = EST[e.tipo];
    return `<div class="r3"><select data-i="${i}" data-k="tipo">${Object.entries(EST).map(([k, x]) => `<option value="${k}"${k === e.tipo ? " selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select>
      ${d.medida ? `<input type="number" min="0.5" step="0.5" data-i="${i}" data-k="m" value="${e.m ?? ""}" placeholder="${d.medida === "L" ? "m" : "m²"}" title="${d.medida === "L" ? "Longitud (m)" : "Superficie (m²)"}">` : `<span class="hint" style="text-align:center">—</span>`}
      <button class="x" type="button" data-del="${i}" title="Quitar">×</button></div>`;
  }).join("") || `<p class="hint">Añade las estancias o pulsa «Ejemplo».</p>`;
}
$("estancias").addEventListener("input", (ev) => {
  const el = ev.target, i = Number(el.dataset.i);
  if (el.dataset.k === "tipo") { estancias[i] = { tipo: el.value, m: null }; pintaEstancias(); }
  else if (el.dataset.k === "m") estancias[i].m = el.value === "" ? null : Number(el.value);
  todo();
});
$("estancias").addEventListener("click", (ev) => { const d = ev.target.dataset.del; if (d !== undefined) { estancias.splice(Number(d), 1); pintaEstancias(); todo(); } });
$("add").onclick = () => { estancias.push({ tipo: $("addtipo").value, m: null }); pintaEstancias(); todo(); };

// ---------- circuitos del local ----------
function pintaLoc() {
  $("loclist").innerHTML = locales.map((c, i) => `<div class="r5"><input data-l="${i}" data-k="nombre" value="${esc(c.nombre)}">
    <select data-l="${i}" data-k="uso"><option value="alum"${c.uso === "alum" ? " selected" : ""}>Alumbrado</option><option value="otros"${c.uso === "otros" ? " selected" : ""}>Fuerza</option></select>
    <input type="number" min="0" data-l="${i}" data-k="P" value="${c.P ?? ""}">
    <select data-l="${i}" data-k="fases"><option value="1"${c.fases === 1 ? " selected" : ""}>1F</option><option value="3"${c.fases === 3 ? " selected" : ""}>3F</option></select>
    <button class="x" type="button" data-ldel="${i}" title="Quitar">×</button></div>`).join("") || `<p class="hint">Sin circuitos: añade los del local.</p>`;
}
$("loclist").addEventListener("input", (ev) => { const el = ev.target, i = Number(el.dataset.l); if (isNaN(i)) return;
  const k = el.dataset.k; locales[i][k] = k === "P" ? (el.value === "" ? null : Number(el.value)) : k === "fases" ? Number(el.value) : el.value; todo(); });
$("loclist").addEventListener("click", (ev) => { const d = ev.target.dataset.ldel; if (d !== undefined) { locales.splice(Number(d), 1); pintaLoc(); todo(); } });
$("addloc").onclick = () => { locales.push({ nombre: `Circuito ${locales.length + 1}`, uso: "otros", P: null, fases: 1 }); pintaLoc(); todo(); };

// ---------- ejemplo ----------
$("ejemplo").onclick = () => {
  if ($("tipo").value === "local") {
    locales = [{ nombre: "Alumbrado sala", uso: "alum", P: 1200, fases: 1 }, { nombre: "Alumbrado almacén", uso: "alum", P: 400, fases: 1 },
      { nombre: "Tomas generales", uso: "otros", P: 3000, fases: 1 }, { nombre: "Escaparate", uso: "alum", P: 600, fases: 1 }];
    largos = { L1: 25, L2: 18, L3: 22, L4: 10 }; $("sloc").value = "80"; pintaLoc();
  } else {
    estancias = [{ tipo: "acceso" }, { tipo: "vestibulo" }, { tipo: "salon", m: 24 }, { tipo: "cocina", m: 11 }, { tipo: "dormitorio", m: 14 }, { tipo: "dormitorio", m: 10 },
      { tipo: "dormitorio", m: 9 }, { tipo: "bano" }, { tipo: "bano" }, { tipo: "pasillo", m: 7 }, { tipo: "terraza", m: 6 }].map((e) => ({ m: null, ...e }));
    $("sutil").value = "95"; largos = { C1: 18, C2: 22, C3: 9, C4: 10, C5: 12 }; pintaEstancias();
  }
  if (!$("dilen").value) $("dilen").value = "12";
  todo();
};

// ---------- pestañas ----------
document.querySelectorAll(".tab").forEach((t) => t.onclick = () => {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === t));
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === t.dataset.v));
});
