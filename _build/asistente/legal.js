// ---------- legalización: ficha del cliente + parte técnica → Make (webhook 1, origen «nexell») ----------
// Solo se pasan valores que calcula este asistente. Lo que no calcula (págs. 2–4 del MTD, puesta a tierra, CGP, IGM…)
// no se rellena: el generador lo deja PENDIENTE. Redondeo para las casillas del MTD (las admite con ese nº de
// decimales): cargas, intensidades y caídas hacia ARRIBA; potencia máxima admisible hacia ABAJO (criterio conservador).
var LG_HOOK = "https://hook.eu1.make.com/wis5g3cdf7gavoprd7dh1891nakknhhm";
var LG_FICHA = null, LG_NOMBRE = "";
var LG_DIST = { "0021": "ide", "0022": "ufd" };
var LG_TECNICAS = ["circuitos", "cuadro", "protecciones", "di"];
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

// Devuelve { tecnica, instalacion, pendientes, avisos, errores } a partir del último cálculo (ULTIMO).
function fichaTecnica(U) {
  const out = { tecnica: {}, instalacion: {}, pendientes: [], avisos: [], errores: [] };
  if (!U) { out.errores.push("el asistente aún no ha calculado"); return out; }
  const tension = U.fases === 3 ? 400 : 230;
  out.instalacion = { tension_v: tension, suministro: U.fases === 3 ? "Trifásico" : "Monofásico", potencia_max_kw: lgAbajo(U.Pprev / 1000, 2) };
  if (U.viv) out.instalacion.grado_electrificacion = U.grado === "ELEVADA" ? "Elevada" : "Básica";
  // circuitos en el orden de los grupos diferenciales (el cuadro los cita por posición)
  const orden = U.grupos.flatMap((g) => g.c);
  const circuitos = orden.map((r) => {
    const U_V = r.fases === 3 ? 400 : 230, c = { nombre: lgNombre(r), U_V, material: "Cu", tipo_instalacion: U.metodo };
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
  out.pendientes.push("Págs. 2–4 del MTD (resumen técnico, previsión de cargas, presupuesto): no las calcula el asistente");
  return out;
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

$("lg-ficha").addEventListener("change", async (ev) => {
  const file = ev.target.files[0]; $("lg-estado").textContent = "";
  if (!file) { LG_FICHA = null; pintaLegal(); return; }
  try {
    const f = JSON.parse(await file.text());
    if (!f || typeof f !== "object" || !f.titular || !f.emplazamiento) throw new Error("no parece una ficha de cliente (faltan titular o emplazamiento)");
    LG_FICHA = f; LG_NOMBRE = file.name;
    // datos del cajetín y del cálculo que fija la ficha (el resto lo decide quien calcula)
    const t = f.titular, e = f.emplazamiento, i = f.instalacion || {};
    $("r-tit").value = t.tipo_persona === "juridica" ? (t.nombre || "") : [t.nombre, t.apellido1, t.apellido2].filter(Boolean).join(" ");
    $("r-dir").value = ficha_dir(e); $("r-mun").value = e.localidad || "";
    if (i.suministro) $("fases").value = /tri/i.test(i.suministro) ? "3" : "1";
    if (i.distribuidora) $("dist").value = LG_DIST[String(i.distribuidora).slice(0, 4)] || "otra";
  } catch (e) { LG_FICHA = null; $("lg-estado").textContent = "No se puede leer la ficha: " + e.message; }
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
