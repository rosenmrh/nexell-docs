// ---------- legalización: ficha del cliente + parte técnica → Make (webhook 1, origen «nexell») ----------
// Solo se pasan valores que calcula este asistente. Lo que no calcula (págs. 2–4 del MTD, puesta a tierra, CGP, IGM…)
// no se rellena: el generador lo deja PENDIENTE. Redondeo para las casillas del MTD (las admite con ese nº de
// decimales): cargas, intensidades y caídas hacia ARRIBA; potencia máxima admisible hacia ABAJO (criterio conservador).
// Única excepción: en vivienda la potencia prevista ES la del IGA (ITC-BT-10 apdo. 2.2) y se escribe como la admisible
// (hacia abajo), para que prevista y admisible no difieran solo por el redondeo. Las cargas de la pág. 2 que salen de
// ella (prevista × coeficiente) se redondean hacia arriba, como las demás cargas.
// De la ficha del cliente solo pasan sus datos administrativos (lista blanca): el resto lo pone el asistente o queda
// PENDIENTE, nunca lo que traiga un archivo de Drive.
var LG_HOOK = "https://hook.eu1.make.com/wis5g3cdf7gavoprd7dh1891nakknhhm";
var LG_HOOK_FICHAS = "https://hook.eu1.make.com/6cyyivqgx5jkbbgikw4xssvwhdwtl3cm";  // Make «NEXELL OBRAS 3»: lista y lee _FICHAS CLIENTE con la clave
var LG_FICHA = null, LG_NOMBRE = "";
var LG_DIST = { "0021": "ide", "0022": "ufd" };
var LG_CLIENTE = ["titular", "representante", "emplazamiento", "_cliente"];
var LG_CLIENTE_INST = ["tipo", "actuacion", "suministro", "distribuidora", "superficie_m2", "cups"];  // datos-legalizacion.html
// Códigos ITC-BT-26 compatibles con el método de la Guía BT-19 usado en el cálculo (criterio: los que son «en tubo»;
// A1 = tubo empotrado en pared aislante → solo empotrados). Canal, canalización prefabricada y método C: sin comprobar.
var LG_COMPAT = { A1: ["E.T.F.", "E.T.C."], B1: ["E.T.F.", "E.T.C.", "S.T.C.", "S.T.R."], B2: ["E.T.F.", "E.T.C.", "S.T.C.", "S.T.R."], C: [] };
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

var LG_AVISO_PINST = "SUPUESTO: Potencia instalada = U × In del PIA (costumbre del MTD firmado; analogía ITC-BT-52 Tabla 1; sin definición oficial en el impreso de Madrid)";
function lgArriba(x, d) { const k = 10 ** d; return Math.ceil(Math.round(x * k * 1e6) / 1e6) / k; }
function lgAbajo(x, d) { const k = 10 ** d; return Math.floor(Math.round(x * k * 1e6) / 1e6) / k; }

// Código de la pág. 4 (ITC-BT-20) para la derivación individual según el método elegido en el asistente.
var LG_TIPO_DI = { B1: "T.P.", B2: "T.P.", ENT: "ENTR." };
// Tensión asignada del cable de la derivación individual. ITC-BT-15 apdo. 3 «Cables» (BOE-A-2002-18099, texto
// consolidado, última actualización 03/09/2025, consultado 05/12/2026): «Los conductores a utilizar serán de cobre o
// aluminio, aislados y normalmente unipolares, siendo su tensión asignada 450/750 V. […] Para el caso de cables
// multiconductores o para el caso de derivaciones individuales en el interior de tubos enterrados, el aislamiento de los
// conductores será de tensión asignada 0,6/1 kV.»  B2 = multiconductor y ENT = enterrada → 0,6/1 aunque el aislamiento
// sea PVC; B1 con PVC (unipolar H07Z1-K) → 0,45/0,75; B1 con XLPE → 0,6/1 (RZ1-K, el cable que nombra el asistente).
function lgAislDI(met, ais) { return met === "B2" || met === "ENT" || ais === "XLPE" ? "0,6/1" : "0,45/0,75"; }

// Devuelve { tecnica, instalacion, pendientes, avisos, errores } a partir del último cálculo (ULTIMO).
function fichaTecnica(U) {
  const out = { tecnica: {}, instalacion: {}, pendientes: [], avisos: [], errores: [], dist: $("dist") ? $("dist").value : "", viv: !!(U && U.viv) };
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
  else if (!(LG_COMPAT[U.metodo] || []).includes(tipoCirc))
    out.errores.push(`El código ${tipoCirc} no corresponde al método ${U.metodo} con que se han calculado los circuitos: cambia uno de los dos (compatibles: ${(LG_COMPAT[U.metodo] || []).join(", ") || "ninguno comprobado"}).`);
  const dosDec = (x) => x != null && Math.abs(x * 100 - Math.round(x * 100)) > 1e-9;
  // H07V-K (450/750 V) es unipolar en tubo: solo vale para A1/B1 con PVC
  const cable075 = U.ais === "PVC" && (U.metodo === "A1" || U.metodo === "B1");
  // circuitos en el orden de los grupos diferenciales (el cuadro los cita por posición)
  const orden = U.grupos.flatMap((g) => g.c);
  const circuitos = orden.map((r) => {
    const U_V = r.fases === 3 ? 400 : 230, c = { nombre: lgNombre(r), U_V, material: "Cu" };
    if (tipoCirc) c.tipo_instalacion = tipoCirc;
    if (r.est === "NO CUMPLE") out.errores.push(`${r.id}: NO CUMPLE (${r.err || r.motivo || ""})`);
    else if (!r.est.startsWith("OK")) out.pendientes.push(`${r.id}: ${r.motivo || r.est}`);
    if (r.aviso) out.avisos.push(`${r.id}: ${r.aviso}`);
    if (r.P != null) c.P_calc_kW = lgArriba(r.P / 1000, 2);
    // potencia instalada = U × In del PIA (hacia abajo, como la máxima admisible). SUPUESTO: el impreso de Madrid no
    // define «Potencia total instalada»; es la costumbre del único MTD firmado y legalizado (Senda,
    // tests/golden_cases/senda_perdida_unifamiliar/mtd_literal.json de nexelldox-mep: P_calc = P_adm = P_inst = 230·In
    // en los 24 circuitos) y tiene analogía en la ITC-BT-52 Tabla 1 («potencias instaladas normalizadas» = U·In).
    // Se avisa en el panel (LG_AVISO_PINST). P_calc_kW sigue siendo la de la ITC-BT-25 apdo. 3 (n × Ia × Fs × Fu).
    if (r.In != null) c.P_inst_kW = lgAbajo((r.fases === 3 ? Math.sqrt(3) * 400 : 230) * r.In / 1000, 2);
    else out.pendientes.push(`${r.id}: potencia instalada`);
    if (dosDec(r.L)) out.errores.push(`${r.id}: longitud ${r.L} m con más de 2 decimales (la casilla del MTD admite 2)`);
    if (r.ib != null) c.I_calc_A = lgArriba(r.ib, 0);
    if (r.In != null) { c.fusible_o_PIA_A = r.In; c.P_max_adm_kW = lgAbajo((r.fases === 3 ? Math.sqrt(3) * 400 : 230) * r.In / 1000, 2); }
    if (r.s != null) c.conductores_seccion = r.s;
    if (r.L != null) c.L_max_m = r.L;  // longitud del circuito hasta el punto más alejado
    if (r.du != null) c.dU_max_V = lgArriba(r.du * U_V / 100, 2);  // caída calculada en ese punto
    if (cable075) c.U0U_kV = 0.75;  // H07V-K 450/750 V (lista de materiales del asistente)
    else out.pendientes.push(`${r.id}: tensión asignada del cable (con ${U.ais} y método ${U.metodo} el asistente no fija el cable)`);
    return c;
  });
  out.tecnica.circuitos = circuitos;
  if (circuitos.some((c) => c.P_inst_kW != null)) out.avisos.push(LG_AVISO_PINST);
  out.tecnica.cuadro = {
    sobretensiones: { aplica: true, tipo: "T2", polos: U.fases === 3 ? 4 : 2 },
    // polos como los dibuja el propio asistente (render.js): 4 si la instalación o el circuito son trifásicos
    diferenciales: (() => { let i = 0; return U.grupos.map((g) => ({ in_a: g.In, sensibilidad_ma: 30, polos: lgPolosDif(U, g),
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

function lgPolosDif(U, g) { return (g.c[0] && g.c[0].fases === 3 ? 3 : U.fases) === 3 ? 4 : 2; }

// Págs. 2–4 del MTD (instalación de un solo usuario). Datos de obra que el asistente no calcula (poder de corte del
// IGA, fusibles de la caja, ubicación del equipo de medida) se escriben en el panel; vacíos → PENDIENTE en el MTD.
function lgNum(id) { const v = $(id) ? $(id).value.trim() : ""; return v === "" ? null : Number(v); }
function paginas234(U, out) {
  out.pendientes.push("Presupuesto (pág. 2): no lo calcula el asistente");
  if (!U.viv) { out.pendientes.push("Págs. 2–4 para locales: no las rellena el asistente (solo vivienda)"); return; }
  const di = U.di, kW = lgAbajo(U.Pprev / 1000, 2), tension = U.fases === 3 ? 400 : 230, polos = U.fases === 3 ? 4 : 2;
  const dosDec = (x) => x != null && Math.abs(x * 100 - Math.round(x * 100)) > 1e-9;
  const pdc = lgNum("lg-pdc"), fus = lgNum("lg-fus"), ubic = $("lg-ubic") ? $("lg-ubic").value : "";
  const difIn = U.grupos.length ? U.grupos[0].In : null, aisl = lgAislDI(di.met, di.ais);
  if (pdc == null) out.pendientes.push("Poder de corte del IGA: escríbelo en el panel (págs. 3)");
  if (fus == null) out.pendientes.push("Fusibles de la CPM/CGP: escríbelos en el panel (págs. 3 y 4)");
  const fusAsis = /^(\d+) A/.exec(U.caja && U.caja.fusible || "");
  if (fus != null && fusAsis && Number(fusAsis[1]) !== fus) out.errores.push(`Fusibles: escribes ${fus} A y la distribuidora fija ${fusAsis[1]} A (${U.caja.fusible}).`);
  if (dosDec(di.L)) out.errores.push(`Derivación individual: longitud ${di.L} m con más de 2 decimales`);
  if (!ubic) out.pendientes.push("Ubicación del equipo de medida: elígela en el panel (pág. 3)");
  // pág. 2 — solo vivienda unifamiliar: coeficiente de simultaneidad de la ITC-BT-10 Tabla 1 para 1 vivienda.
  // Una vivienda unifamiliar no tiene servicios generales de edificio (B = 0). Tarifa nocturna y tipo de vivienda no
  // los pregunta el asistente: se dejan en blanco.
  if (U.tipo === "unif") {
    const tabla = U.grado === "ELEVADA" ? "viviendas_elevada" : "viviendas_basica", coef = T10.tabla["1"];
    out.tecnica.prevision_cargas = { [tabla]: [{ P_max_prevista_kW: kW, n_viviendas: 1 }],
      viviendas: { media_kW: kW, coeficiente: coef, carga_kW: lgArriba(kW * coef, 2) },
      carga_viviendas_A_kW: lgArriba(kW * coef, 2), sg: { total_kW: 0 }, carga_servicios_generales_B_kW: 0, carga_total_lga_kW: lgArriba(kW * coef, 2) };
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
      ...(pdc != null ? { iga_poder_corte_ka: pdc } : {}), dif_polos: U.grupos.length ? lgPolosDif(U, U.grupos[0]) : polos, dif_in_a: difIn, dif_sensibilidad_ma: 30 }] };
  if (ubic) rt.ubicacion = { [ubic]: true };
  out.tecnica.resumen_tecnico = rt;
  // pág. 4 — fila de la derivación individual en el bloque de su grado
  const nc = U.fases === 3 ? 5 : 3;
  out.tecnica.enlace = { [U.grado === "ELEVADA" ? "elevada" : "basica"]: [{ P_calc_kW: kW, U_V: tension, I_calc_A: lgArriba(di.ib, 0),
    conductores_seccion: `${nc} x ${ns(di.s)}`, material: "Cu", U0U_kV: aisl, tipo_instalacion: LG_TIPO_DI[di.met],
    diametro_tubo_mm: di.tubo, n_tubos: 1, L_max_m: di.L, dU_max_V: duV, P_max_adm_kW: kW, P_inst_kW: kW,
    ...(fus != null ? { fusible_A: fus } : {}), IGA_A: U.iga, diferencial_A: difIn }] };
}

// Une la ficha del cliente con la parte técnica. Una discrepancia con lo que dijo el cliente bloquea el envío.
function lgDistFicha(d) { return LG_DIST[String(d).trim().slice(0, 4)] || "otra"; }
function lgUnir(ficha, T) {
  const errores = [...T.errores], ignorados = [], avisos = [], f = {}, fi = ficha.instalacion;
  if (fi == null) avisos.push("La ficha no trae «instalacion»: suministro, tensión y potencia salen solo del cálculo, sin confirmar por el cliente.");
  else {
    // distribuidora: la de la ficha debe ser la elegida en el cálculo (fusibles, caja y criterio de la DI dependen de ella)
    if (fi.distribuidora != null && fi.distribuidora !== "" && lgDistFicha(fi.distribuidora) !== T.dist)
      errores.push(`instalacion.distribuidora: el cliente indicó «${fi.distribuidora}» y el cálculo está hecho para «${T.dist}». Corrige el cálculo o la ficha.`);
    // tipo: el asistente solo envía vivienda; cualquier otro tipo de la ficha con un cálculo de vivienda no se envía
    if (fi.tipo != null && fi.tipo !== "" && T.viv && String(fi.tipo).trim().toUpperCase() !== "VIVIENDA")
      errores.push(`instalacion.tipo: el cliente indicó «${fi.tipo}» y el cálculo es de vivienda. Corrige el cálculo o la ficha.`);
  }
  for (const [k, v] of Object.entries(ficha)) {
    if (LG_CLIENTE.includes(k)) f[k] = JSON.parse(JSON.stringify(v));
    else if (k !== "instalacion") ignorados.push(k);
  }
  f.instalacion = {};
  for (const [k, v] of Object.entries(ficha.instalacion || {})) {
    if (LG_CLIENTE_INST.includes(k)) f.instalacion[k] = v; else ignorados.push(`instalacion.${k}`);
  }
  for (const [k, v] of Object.entries(T.instalacion)) {
    const prev = f.instalacion[k];
    if (prev != null && prev !== "" && String(prev).toLowerCase() !== String(v).toLowerCase())
      errores.push(`instalacion.${k}: el cliente indicó «${prev}» y el cálculo da «${v}». Corrige el cálculo o la ficha.`);
    else f.instalacion[k] = v;
  }
  for (const k of LG_TECNICAS) if (T.tecnica[k]) f[k] = T.tecnica[k];
  return { ficha: f, errores, ignorados, avisos };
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
    <ul class="finds">${li(J.errores, "e")}${li(J.ignorados.length ? ["No se usa de la ficha del cliente (no lo rellena él): " + J.ignorados.join(", ")] : [], "w")}${li(J.avisos, "w")}${li(T.pendientes, "w")}${li(T.avisos, "i")}</ul>`;
  btn.disabled = J.errores.length > 0;
  btn.title = J.errores.length ? "Hay discrepancias o circuitos que no cumplen" : "";
}

["lg-tipo", "lg-pdc", "lg-fus", "lg-ubic"].forEach((id) => $(id).addEventListener("input", pintaLegal));
function lgCargar(f, nombre) {
  const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
  if (!obj(f) || !obj(f.titular) || !obj(f.emplazamiento)) throw new Error("no parece una ficha de cliente (faltan titular o emplazamiento, o no son objetos)");
  if (f.instalacion != null && !obj(f.instalacion)) throw new Error("no parece una ficha de cliente («instalacion» no es un objeto)");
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
  // Make con clave mala responde «Accepted» (texto, no JSON): toda respuesta que no tenga la forma esperada se rechaza
  const mal = () => new Error("clave incorrecta o respuesta inesperada");
  if (!r.ok) throw mal();
  let j;
  try { j = JSON.parse(await r.text()); } catch (e) { throw mal(); }
  if (j == null || typeof j !== "object" || Array.isArray(j)) throw mal();
  if (datos.accion === "listar" && (typeof j.ids !== "string" || typeof j.nombres !== "string")) throw mal();
  return j;
}
$("lg-buscar").onclick = async () => {
  const est = $("lg-estado");
  if (!$("lg-clave").value.trim()) { est.textContent = "Escribe primero la clave."; return; }
  est.textContent = "Buscando fichas en Drive…";
  try {
    const L = await lgFichas({ accion: "listar" }), ids = L.ids ? L.ids.split("|") : [], nombres = L.nombres ? L.nombres.split("|") : [];
    // ids y nombres llegan unidos por «|»: si un nombre lleva «|» se desplazan y una opción cargaría otra ficha
    if (ids.length !== nombres.length) {
      $("lg-drive").innerHTML = '<option value="">— lista no válida —</option>';
      est.textContent = `Lista de Drive no válida: ${ids.length} identificadores y ${nombres.length} nombres (algún nombre de archivo contiene «|»). Renombra el archivo en _FICHAS CLIENTE o carga la ficha desde un archivo.`;
      return;
    }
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
  $("lg-enviar").disabled = true; est.textContent = "Comprobando la clave…";
  try {
    await lgFichas({ accion: "listar" });  // Make responde «Accepted» también con clave mala: se comprueba antes
    est.textContent = "Enviando…";
    const r = await fetch(LG_HOOK, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origen: "nexell", clave, ficha_json: JSON.stringify(J.ficha), referencia: lgReferencia(J.ficha) }) });
    if (!r.ok) throw new Error("respuesta " + r.status);
    try { localStorage.setItem("nexell_clave_generar", clave); } catch (e) { /* nada */ }
    est.textContent = "Enviado. La carpeta de la obra (CIE, MTD con unifilar y estado) aparecerá en Drive en un par de minutos; si falta algún dato, figura en estado.json.";
  } catch (e) { est.textContent = "No se pudo enviar: " + e.message; }
  finally { pintaLegal(); }
};
