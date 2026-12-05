// ---------- legalización: ficha del cliente + parte técnica → Make (webhook 1, origen «nexell») ----------
// Solo se pasan valores que calcula este asistente. Lo que no calcula (págs. 2–4 del MTD, puesta a tierra, CGP, IGM…)
// no se rellena: el generador lo deja PENDIENTE. Redondeo para las casillas del MTD (las admite con ese nº de
// decimales): cargas, intensidades y caídas hacia ARRIBA; potencia máxima admisible hacia ABAJO (criterio conservador).
var LG_HOOK = "https://hook.eu1.make.com/wis5g3cdf7gavoprd7dh1891nakknhhm";
var LG_HOOK_FICHAS = "https://hook.eu1.make.com/6cyyivqgx5jkbbgikw4xssvwhdwtl3cm";  // Make «NEXELL OBRAS 3»: lista y lee _FICHAS CLIENTE con la clave
var LG_FICHA = null, LG_NOMBRE = "";
var LG_DIST = { "0021": "ide", "0022": "ufd" };
var LG_TECNICAS = ["circuitos", "cuadro", "protecciones", "di", "prevision_cargas", "resumen_tecnico", "enlace"];
// Nombre en la pág. 5 del MTD: la casilla mide 35,5 pt; estos caben a 4 pt (comprobado con las métricas Helvetica).
// Los circuitos de local llevan el nombre que se escribe; si no cabe, el MTD lo deja PENDIENTE y lo dice.
var LG_NOMBRE_MTD = { C1: "Alumbrado", C2: "Tomas", C3: "Cocina/horno", C4: "Lavad./termo", C5: "Baño/cocina", C6: "Alumbrado",
  C7: "Tomas", C8: "Calefacción", C9: "Climatiz.", C10: "Secadora", C11: "Domótica", C13: "Recarga VE" };
function lgNombre(r) {
  if (!r.base) return r.nombre;  // local
  const k = r.id.split(".")[0];
  if (k === "C12") return `${r.id} (${r.base})`;
  return `${r.id} ${LG_NOMBRE_MTD[k] || LG_NOMBRE_MTD[r.base] || ""}`.trim();
}

function lgArriba(x, d) { const k = 10 ** d; return Math.ceil(Math.round(x * k * 1e6) / 1e6) / k; }
function lgAbajo(x, d) { const k = 10 ** d; return Math.floor(Math.round(x * k * 1e6) / 1e6) / k; }

// Código de la pág. 4 (ITC-BT-20) para la derivación individual según el método elegido en el asistente.
var LG_TIPO_DI = { B1: "T.P.", B2: "T.P.", ENT: "ENTR." };

// Devuelve { tecnica, instalacion, pendientes, avisos, errores } a partir del último cálculo (ULTIMO).
function fichaTecnica(U) {
  const out = { tecnica: {}, instalacion: {}, pendientes: [], avisos: [], errores: [] };
  if (!U) { out.errores.push("el asistente aún no ha calculado"); return out; }
  const tension = U.fases === 3 ? 400 : 230;
  if (!U.viv) out.errores.push("Local u oficina: la pág. 5 del MTD de Madrid solo tiene tablas de circuitos de viviendas, servicios generales e instalaciones industriales; falta decidir dónde van los de un local. No se envía.");
  // potencia máxima admisible = la que permite el IGA (en vivienda coincide con la prevista; en local puede ser mayor)
  const Padm = (U.fases === 3 ? Math.sqrt(3) * 400 : 230) * U.iga;
  out.instalacion = { tension_v: tension, suministro: U.fases === 3 ? "Trifásico" : "Monofásico", potencia_max_kw: lgAbajo(Padm / 1000, 2) };
  if (U.viv) out.instalacion.grado_electrificacion = U.grado === "ELEVADA" ? "Elevada" : "Básica";
  // el método de la Guía BT-19 (B1…) no dice si el tubo es flexible, curvable o rígido: el código lo elige quien instala
  const tipoCirc = $("lg-tipo") ? $("lg-tipo").value : "";
  if (!tipoCirc) out.errores.push("Elige la instalación de los circuitos (código del MTD) en el panel");
  // circuitos en el orden de los grupos diferenciales (el cuadro los cita por posición)
  const orden = U.grupos.flatMap((g) => g.c);
  const circuitos = orden.map((r) => {
    const U_V = r.fases === 3 ? 400 : 230, c = { nombre: lgNombre(r), U_V, material: "Cu" };
    if (tipoCirc) c.tipo_instalacion = tipoCirc;
    if (r.est === "NO CUMPLE") out.errores.push(`${r.id}: NO CUMPLE (${r.err || r.motivo || ""})`);
    else if (!r.est.startsWith("OK")) out.pendientes.push(`${r.id}: ${r.motivo || r.est}`);
    if (r.aviso) out.avisos.push(`${r.id}: ${r.aviso}`);
    if (r.P != null) { c.P_calc_kW = lgArriba(r.P / 1000, 2); c.P_inst_kW = c.P_calc_kW; }
    if (r.ib != null) c.I_calc_A = lgArriba(r.ib, 0);
    if (r.In != null) { c.fusible_o_PIA_A = r.In; c.P_max_adm_kW = lgAbajo((r.fases === 3 ? Math.sqrt(3) * 400 : 230) * r.In / 1000, 2); }
    if (r.s != null) c.conductores_seccion = r.s;
    if (r.L != null) c.L_max_m = r.L;  // longitud del circuito hasta el punto más alejado
    if (r.du != null) c.dU_max_V = lgArriba(r.du * U_V / 100, 2);  // caída calculada en ese punto
    if (U.ais === "PVC") c.U0U_kV = 0.75;  // H07V-K 450/750 V (lista de materiales del asistente)
    else out.pendientes.push(`${r.id}: tensión asignada del cable (aislamiento XLPE: el asistente no fija el cable)`);
    return c;
  });
  out.tecnica.circuitos = circuitos;
  out.tecnica.cuadro = {
    sobretensiones: { aplica: true, tipo: "T2", polos: U.fases === 3 ? 4 : 2 },
    diferenciales: (() => { let i = 0; return U.grupos.map((g) => ({ in_a: g.In, sensibilidad_ma: 30, polos: g.c[0] && g.c[0].fases === 3 ? 4 : 2,
      circuitos: g.c.map(() => ++i) })); })(),
  };
  out.tecnica.protecciones = { iga_a: U.iga, diferencial: true, diferencial_in_a: U.grupos.length ? U.grupos[0].In : null, diferencial_sensibilidad_ma: 30 };
  if (U.grupos.some((g) => g.claseA)) out.avisos.push("Diferencial de la recarga: clase A (ITC-BT-52). El unifilar del MTD no rotula la clase: indicarla a mano o en la memoria.");
  if (U.grupos.some((g) => g.In !== U.grupos[0].In)) out.avisos.push("Diferenciales de distinto calibre: el CIE recoge el primero; el resto va en el MTD y el unifilar.");
  if (U.di.est === "OK") out.tecnica.di = { seccion_mm2: U.di.s, material: "Cu", numero: 1 };
  else if (U.di.est === "NO CUMPLE") out.errores.push(`Derivación individual: NO CUMPLE (${U.di.motivo})`);
  else out.pendientes.push(`Derivación individual: ${U.di.motivo || U.di.est}`);
  paginas234(U, out);
  return out;
}

// Págs. 2–4 del MTD (instalación de un solo usuario). Datos de obra que el asistente no calcula (poder de corte del
// IGA, fusibles de la caja, ubicación del equipo de medida) se escriben en el panel; vacíos → PENDIENTE en el MTD.
function lgNum(id) { const v = $(id) ? $(id).value.trim() : ""; return v === "" ? null : Number(v); }
function paginas234(U, out) {
  out.pendientes.push("Presupuesto (pág. 2): no lo calcula el asistente");
  if (!U.viv) { out.pendientes.push("Págs. 2–4 para locales: no las rellena el asistente (solo vivienda)"); return; }
  const di = U.di, kW = lgAbajo(U.Pprev / 1000, 2), tension = U.fases === 3 ? 400 : 230, polos = U.fases === 3 ? 4 : 2;
  const pdc = lgNum("lg-pdc"), fus = lgNum("lg-fus"), ubic = $("lg-ubic") ? $("lg-ubic").value : "";
  const difIn = U.grupos.length ? U.grupos[0].In : null, aisl = di.ais === "XLPE" ? "0,6/1" : "0,45/0,75";
  if (pdc == null) out.pendientes.push("Poder de corte del IGA: escríbelo en el panel (págs. 3)");
  if (fus == null) out.pendientes.push("Fusibles de la CPM/CGP: escríbelos en el panel (págs. 3 y 4)");
  if (!ubic) out.pendientes.push("Ubicación del equipo de medida: elígela en el panel (pág. 3)");
  // pág. 2 — solo vivienda unifamiliar: ITC-BT-10 Tabla 1, coeficiente de simultaneidad 1 para 1 vivienda
  if (U.tipo === "unif") {
    const tabla = U.grado === "ELEVADA" ? "viviendas_elevada" : "viviendas_basica";
    out.tecnica.prevision_cargas = { [tabla]: [{ tipo: U.grado === "ELEVADA" ? "VE1" : "VB1", P_max_prevista_kW: kW, n_viviendas: 1 }],
      viviendas: { media_kW: kW, coeficiente: 1, carga_kW: kW }, nocturna: { media_kW: 0, coeficiente: 0, carga_kW: 0 },
      carga_viviendas_A_kW: kW, sg: { total_kW: 0 }, carga_servicios_generales_B_kW: 0, carga_total_lga_kW: kW };
  } else out.pendientes.push("Previsión de cargas del edificio (pág. 2): no la calcula el asistente");
  if (di.est !== "OK") return;  // sin derivación calculada no hay págs. 3 y 4
  const duV = lgArriba(di.du * tension / 100, 2), sum = {};
  if (U.fases === 1) sum.monofasicos = 1;
  else if (U.Pprev <= 15000) sum.trif_hasta_15kW = 1;
  else if (U.Pprev <= 43600) sum.trif_15_43_6kW = 1;
  else sum.trif_mas_43_6kW = 1;
  const rt = { suministros: sum,
    derivaciones: [{ tipo: "VIV", numero: 1, P_max_prevista_kW: kW, P_max_adm_kW: kW, fases: U.fases, seccion_mm2: di.s, material: "Cu",
      tipo_aislamiento: aisl, caida_max_V: duV, ...(fus != null ? { fusible_A: fus } : {}) }],
    dispositivos: [{ derivacion_tipo: "VIV", fases: U.fases, seccion_mm2: di.s, iga_polos: polos, iga_in_a: U.iga,
      ...(pdc != null ? { iga_poder_corte_ka: pdc } : {}), dif_polos: polos, dif_in_a: difIn, dif_sensibilidad_ma: 30 }] };
  if (ubic) rt.ubicacion = { [ubic]: true };
  out.tecnica.resumen_tecnico = rt;
  // pág. 4 — fila de la derivación individual en el bloque de su grado
  const nc = U.fases === 3 ? 5 : 3;
  out.tecnica.enlace = { [U.grado === "ELEVADA" ? "elevada" : "basica"]: [{ P_calc_kW: kW, U_V: tension, I_calc_A: lgArriba(di.ib, 0),
    conductores_seccion: `${nc} x ${ns(di.s)}`, material: "Cu", U0U_kV: aisl, tipo_instalacion: LG_TIPO_DI[$("dimet").value],
    diametro_tubo_mm: di.tubo, n_tubos: 1, L_max_m: di.L, dU_max_V: duV, P_max_adm_kW: kW, P_inst_kW: kW,
    ...(fus != null ? { fusible_A: fus } : {}), IGA_A: U.iga, diferencial_A: difIn }] };
}

// Une la ficha del cliente con la parte técnica. Una discrepancia con lo que dijo el cliente bloquea el envío.
function lgUnir(ficha, T) {
  const f = JSON.parse(JSON.stringify(ficha)), errores = [...T.errores];
  f.instalacion = f.instalacion || {};
  for (const [k, v] of Object.entries(T.instalacion)) {
    const prev = f.instalacion[k];
    if (prev != null && prev !== "" && String(prev).toLowerCase() !== String(v).toLowerCase())
      errores.push(`instalacion.${k}: el cliente indicó «${prev}» y el cálculo da «${v}». Corrige el cálculo o la ficha.`);
    else f.instalacion[k] = v;
  }
  for (const k of LG_TECNICAS) if (T.tecnica[k]) f[k] = T.tecnica[k];
  return { ficha: f, errores };
}

function lgReferencia(f) {
  const t = f.titular || {}, e = f.emplazamiento || {};
  const nom = t.tipo_persona === "juridica" ? t.nombre : [t.nombre, t.apellido1, t.apellido2].filter(Boolean).join(" ");
  return [[e.tipo_via, e.via, e.numero].filter(Boolean).join(" "), nom].filter(Boolean).join(" - ").slice(0, 80);
}

function pintaLegal() {
  const out = $("lg-out"), btn = $("lg-enviar");
  if (!out) return;
  if (!LG_FICHA) { out.innerHTML = '<p class="hint">Sin ficha cargada.</p>'; btn.disabled = true; return; }
  const T = fichaTecnica(ULTIMO), J = lgUnir(LG_FICHA, T);
  const li = (a, c) => a.map((x) => `<li class="${c}">${esc(x)}</li>`).join("");
  out.innerHTML = `<p class="note"><b>${esc(lgReferencia(LG_FICHA) || LG_NOMBRE)}</b> · ${T.tecnica.circuitos ? T.tecnica.circuitos.length : 0} circuitos · IGA ${ULTIMO ? ULTIMO.iga : "—"} A</p>
    <ul class="finds">${li(J.errores, "e")}${li(T.pendientes, "w")}${li(T.avisos, "i")}</ul>`;
  btn.disabled = J.errores.length > 0;
  btn.title = J.errores.length ? "Hay discrepancias o circuitos que no cumplen" : "";
}

["lg-tipo", "lg-pdc", "lg-fus", "lg-ubic"].forEach((id) => $(id).addEventListener("input", pintaLegal));
function lgCargar(f, nombre) {
  if (!f || typeof f !== "object" || !f.titular || !f.emplazamiento) throw new Error("no parece una ficha de cliente (faltan titular o emplazamiento)");
  LG_FICHA = f; LG_NOMBRE = nombre;
  // datos del cajetín y del cálculo que fija la ficha (el resto lo decide quien calcula)
  const t = f.titular, e = f.emplazamiento, i = f.instalacion || {};
  $("r-tit").value = t.tipo_persona === "juridica" ? (t.nombre || "") : [t.nombre, t.apellido1, t.apellido2].filter(Boolean).join(" ");
  $("r-dir").value = ficha_dir(e); $("r-mun").value = e.localidad || "";
  if (i.suministro) $("fases").value = /tri/i.test(i.suministro) ? "3" : "1";
  if (i.distribuidora) $("dist").value = LG_DIST[String(i.distribuidora).slice(0, 4)] || "otra";
}
$("lg-ficha").addEventListener("change", async (ev) => {
  const file = ev.target.files[0]; $("lg-estado").textContent = "";
  if (!file) { LG_FICHA = null; pintaLegal(); return; }
  try { lgCargar(JSON.parse(await file.text()), file.name); }
  catch (e) { LG_FICHA = null; $("lg-estado").textContent = "No se puede leer la ficha: " + e.message; }
  todo();
});
async function lgFichas(datos) {
  const r = await fetch(LG_HOOK_FICHAS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: $("lg-clave").value.trim(), ...datos }) });
  const txt = await r.text();
  try { return JSON.parse(txt); } catch (e) { throw new Error("clave incorrecta o archivo fuera de _FICHAS CLIENTE"); }
}
$("lg-buscar").onclick = async () => {
  const est = $("lg-estado");
  if (!$("lg-clave").value.trim()) { est.textContent = "Escribe primero la clave."; return; }
  est.textContent = "Buscando fichas en Drive…";
  try {
    const L = await lgFichas({ accion: "listar" }), ids = L.ids ? L.ids.split("|") : [], nombres = L.nombres ? L.nombres.split("|") : [];
    $("lg-drive").innerHTML = `<option value="">— ${ids.length} ficha(s): elige una —</option>` + ids.map((id, k) => `<option value="${esc(id)}">${esc((nombres[k] || id).replace(/^FICHA CLIENTE /, "").replace(/\.json$/, ""))}</option>`).join("");
    est.textContent = ids.length ? "" : "No hay fichas en _FICHAS CLIENTE.";
  } catch (e) { est.textContent = "No se pudo buscar: " + e.message; }
};
$("lg-drive").addEventListener("change", async (ev) => {
  const id = ev.target.value, est = $("lg-estado");
  if (!id) return;
  est.textContent = "Cargando ficha…";
  try { lgCargar(await lgFichas({ accion: "leer", id }), ev.target.selectedOptions[0].text); est.textContent = ""; }
  catch (e) { LG_FICHA = null; est.textContent = "No se puede leer la ficha: " + e.message; }
  todo();
});
function ficha_dir(e) { return [[e.tipo_via, e.via, e.numero].filter(Boolean).join(" "), ["bloque", "escalera", "piso", "puerta"].map((k) => e[k]).filter(Boolean).join(" ")].filter(Boolean).join(", "); }

// Panel interno: solo con la dirección …#interno (o si este navegador ya guardó la clave). La clave no está en la página.
var LG_INTERNO = location.hash === "#interno";
try { const c = localStorage.getItem("nexell_clave_generar"); if (c) { $("lg-clave").value = c; LG_INTERNO = true; } } catch (e) { /* sin almacenamiento: se escribe cada vez */ }
$("s-legal").style.display = LG_INTERNO ? "" : "none";

$("lg-enviar").onclick = async () => {
  const clave = $("lg-clave").value.trim(), est = $("lg-estado");
  if (!LG_FICHA) return;
  if (!clave) { est.textContent = "Falta la clave de generación."; return; }
  const J = lgUnir(LG_FICHA, fichaTecnica(ULTIMO));
  if (J.errores.length) { est.textContent = "No se envía: " + J.errores.join(" · "); return; }
  $("lg-enviar").disabled = true; est.textContent = "Enviando…";
  try {
    const r = await fetch(LG_HOOK, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origen: "nexell", clave, ficha_json: JSON.stringify(J.ficha), referencia: lgReferencia(J.ficha) }) });
    if (!r.ok) throw new Error("respuesta " + r.status);
    try { localStorage.setItem("nexell_clave_generar", clave); } catch (e) { /* nada */ }
    est.textContent = "Enviado. La carpeta de la obra (CIE, MTD con unifilar y estado) aparecerá en Drive en un par de minutos; si falta algún dato, figura en estado.json.";
  } catch (e) { est.textContent = "No se pudo enviar: " + e.message; }
  finally { pintaLegal(); }
};
