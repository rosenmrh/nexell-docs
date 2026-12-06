function cuenta(e, regla) {
  const m = pos(e.m);  // vacía, 0 o negativa → null: el punto no se cuenta y la estancia va a «falta» (analiza)
  switch (regla) {
    case "1": case "2": case "3": return Number(regla);
    case "S10": return m == null ? null : (m > 10 ? 2 : 1);
    case "S6min3": return m == null ? null : Math.max(3, Math.ceil(m / 6));
    case "L5": return m == null ? null : Math.max(1, Math.ceil(m / 5));
    case "L5b": return m == null ? null : (m > 5 ? 2 : 1);
  }
  throw new Error("regla " + regla);
}

// ---------- puntos, grado y circuitos (ITC-BT-25 apdos. 2.3 y 4, Tablas 1 y 2) ----------
function analiza() {
  const unif = $("tipo").value === "unif";
  const opc = { calef: $("calef").checked, aa: $("aa").checked, auto: $("auto").checked, secad: $("secad").checked, irve: unif && $("irve").checked, mas: $("mas").checked };
  const pts = { luz: 0, C2: 0, C3: 0, C4: 0, C5: 0, C8: 0, C9: 0, C10: 0, C13: 0 }, falta = [];
  // Una estancia sin su medida (o con una no válida) no cuenta sus puntos variables: va a «falta», que bloquea el envío
  // de la ficha (legal.js). Nunca se descartan puntos en silencio (5.ª revisión, R1).
  estancias.forEach((e, i) => {
    const d = EST[e.tipo], mag = d.medida === "L" ? "longitud" : "superficie";
    if (d.medida && pos(e.m) == null) falta.push(`${d.nombre} ${i + 1}: ${e.m == null ? "falta " + mag : `${mag} no válida (${e.m})`}`);
    d.puntos.forEach((p) => {
      const n = cuenta(e, p.n);
      if (n == null) return;
      if (p.c === "C1") { if (p.tipo === "luz") pts.luz += n; }
      else pts[p.c] += n;
    });
  });
  // superficie útil: fija el grado (ITC-BT-10 apdo. 2.1.2) y el C7 (ITC-BT-25 apdo. 2.3.2). Vacía o no válida → «falta».
  const sraw = $("sutil").value.trim(), S = sraw === "" ? null : pos(Number(sraw)), UMB = T10G.superficie_util_umbral_m2, c7ok = c7Coincide();
  if (S == null) falta.push(sraw === "" ? `falta la superficie útil de la vivienda (fija el grado de electrificación, ITC-BT-10 apdo. ${T10G.apartado_corto}, y el circuito C7)`
    : `superficie útil de la vivienda no válida (${sraw})`);
  if (!c7ok) falta.push(`tablas: el literal del C7 (ITC-BT-25 apdo. 2.3.2) no dice el umbral de ${UMB} m² de la ITC-BT-10 apdo. ${T10G.apartado_corto}; no se decide el C7 por superficie`);
  const circ = [];
  const add = (id, base, n, extra = {}) => circ.push({ id, base, n, ...extra });
  // número de circuitos de cada tipo básico según los máximos de la Tabla 1
  const nC1 = Math.max(1, Math.ceil(pts.luz / v25("C1", "max_puntos_utilizacion_o_tomas")));
  let nC2 = Math.max(1, Math.ceil(pts.C2 / v25("C2", "max_puntos_utilizacion_o_tomas")));
  if (S != null && S > UMB && c7ok) nC2 = Math.max(nC2, 2);
  const nC3 = Math.max(1, Math.ceil(pts.C3 / v25("C3", "max_puntos_utilizacion_o_tomas"))) + (opc.mas ? 1 : 0);
  const nC4 = Math.max(1, Math.ceil(pts.C4 / v25("C4", "max_puntos_utilizacion_o_tomas")));
  const nC5 = Math.max(1, Math.ceil(pts.C5 / v25("C5", "max_puntos_utilizacion_o_tomas")));
  const reparte = (tot, k) => Array.from({ length: k }, (_, j) => Math.floor(tot / k) + (j < tot % k ? 1 : 0));
  reparte(pts.luz, nC1).forEach((n, j) => add(j === 0 ? "C1" : `C6${nC1 > 2 ? "." + j : ""}`, "C1", n));
  reparte(pts.C2, nC2).forEach((n, j) => add(j === 0 ? "C2" : `C7${nC2 > 2 ? "." + j : ""}`, "C2", n));
  let k12 = 0;
  const c12 = () => `C12${++k12 > 1 ? "." + k12 : ""}`;
  reparte(Math.max(pts.C3, 1), nC3).forEach((n, j) => add(j === 0 ? "C3" : c12(), "C3", Math.max(n, 1)));
  reparte(pts.C4, nC4).forEach((n, j) => add(j === 0 ? "C4" : c12(), "C4", n));
  reparte(pts.C5, nC5).forEach((n, j) => add(j === 0 ? "C5" : c12(), "C5", n));
  // C8 y C9: tantos circuitos como hagan falta para no pasar de la potencia máxima por circuito (ITC-BT-25 Tabla 1, nota 2)
  for (const [on, c] of [[opc.calef, "C8"], [opc.aa, "C9"]]) {
    if (!on) continue;
    const P = pos(potencias[c] ?? null), k = P ? Math.max(1, Math.ceil(P / pmaxCirc(c).W)) : 1;
    for (let j = 0; j < k; j++) add(k > 1 ? `${c}.${j + 1}` : c, c, pts[c], { P: P ? P / k : null, editP: j === 0, Ptot: P });
  }
  if (opc.secad) add("C10", "C10", 1);
  if (opc.auto) add("C11", "C11", null, { P: pos(potencias.C11 ?? null), editP: true });
  if (opc.irve) add("C13", "C13", 1, { P: c13ia * 230 });
  const motivos = [];
  if (S != null && S > UMB) motivos.push(`superficie útil > ${UMB} m²`);
  if (opc.calef) motivos.push("calefacción eléctrica");
  if (opc.aa) motivos.push("aire acondicionado");
  if (opc.auto) motivos.push("automatización o gestión");
  if (opc.irve) motivos.push("recarga de VE en vivienda unifamiliar");
  if (opc.secad) motivos.push("secadora (circuito C10)");
  if (circ.some((c) => /^C(6|7|12)/.test(c.id))) motivos.push("más de un circuito de un tipo básico");
  return { pts, circ, grado: motivos.length ? "ELEVADA" : "BASICA", motivos, falta, S, unif };
}

// ---------- cálculo de una línea con el motor ----------
function linea({ P, fases, L, In, line, metodo, ais, material = "Cu", cos = 1 }) {
  const x = { phases: fases, voltage_V: fases === 3 ? 400 : 230, power_W: P, cos_phi: cos, length_m: L, method: metodo, insulation: ais,
    arrangement: "1_empotrados_o_embutidos", n_circuits: 1, device: "MCB_UNE_EN_60898", in_A: In, conductivity: GAM[material][$("gam").value], line, section_mm2: 1.5 };
  if (metodo === "ENT") return enterrado(x, material);
  const r = E.evaluateDrawnLine(x);
  return { sel: r.selection.section_mm2, ib: r.ib_A, sel_r: r.selection, nc: r.selection.not_checked };
}
function enterrado(x, material) {
  if (x.insulation !== "XLPE") throw new E.MissingNormativeData("Enterrado bajo tubo: la Tabla D solo da XLPE.");
  const loaded = x.phases === 3 ? 3 : 2, col = TD.columnas[`${loaded}_XLPE_${material}`];
  const ib = (x.phases === 3 ? E.designCurrentThreePhase : E.designCurrentSinglePhase)(x.power_W, x.voltage_V, x.cos_phi, 1);
  const iVd = x.line === "interior_vivienda" ? x.in_A : ib, vdf = x.phases === 3 ? E.voltageDropThreePhase : E.voltageDropSinglePhase;
  for (const s of E.STANDARD_SECTIONS.filter((v) => v <= 120)) {
    const iz = col[String(s).replace(".", ",")]; if (iz == null) continue;
    const amp = { iz_table_A: iz, grouping_factor: 1, iz_A: iz, warnings: [E.EDITION_WARNING], key: { section_mm2: s, material } };
    const d = vdf(x.length_m, iVd, s, x.voltage_V, x.conductivity, x.cos_phi);
    const c = E.checkLine({ ib_A: ib, in_A: x.in_A, device: x.device, amp, section_mm2: s, drop_percent: d.drop_percent, line: x.line, material });
    if (c.status !== "FAIL") return { sel: s, ib, nc: c.not_checked };
  }
  return { sel: null, ib, nc: E.NOT_YET_CHECKED.slice() };
}
function caida(fases, L, I, S, material = "Cu") {
  const f = fases === 3 ? E.voltageDropThreePhase : E.voltageDropSinglePhase;
  return f(L, I, S, fases === 3 ? 400 : 230, GAM[material][$("gam").value], 1).drop_percent;
}

// ---------- límites de longitud, tubo y verosimilitud (TASK-010) ----------
// Curva de los PIA: dato si se elige; si no, SUPUESTO declarado curva C (GUÍA-BT-22 pág. 5: «habitualmente en las
// instalaciones de usos domésticos o análogos»). Nunca un hecho silencioso.
const curvaPIA = () => ({ c: $("curva").value || "C", sup: !$("curva").value || esAuto("curva") });  // predeterminada = supuesta
// Tubo: ITC-BT-21 Tabla 5 (empotradas) para A1 y B1. B1 puede ir también en superficie (Tabla 2): SUPUESTO conservador,
// la Tabla 5 da en todas las celdas con valor un diámetro ≥ que la Tabla 2 (test del motor). Conductores unipolares de
// igual sección: fase, neutro y protección (3) o tres fases, neutro y protección (5); la protección se toma de la misma
// sección que la fase (si es menor, la tabla no aplica y la regla del 3× exige el diámetro del cable: FABRICANTE).
function tuboDe(s, n, metodo) {
  if (metodo === "C") return { d: null, motivo: "sin tubo (método C, cable sobre pared)" };
  if (metodo === "B2") return { d: null, motivo: "PENDIENTE: el tubo de un cable multiconductor depende de su diámetro exterior (dato FABRICANTE); las ITC-BT-21 Tabla 2 y Tabla 5 son de conductores unipolares" };
  try { const t = E.tubeMinDiameter(s, n, "empotrada"); return { d: t.diameter_mm, ref: t.table, w: t.warnings }; }
  catch (e) {
    if (!(e instanceof E.MissingNormativeData)) throw e;
    // H7 (review): B1 admite tubo en superficie. Si la Tabla 5 da «–» y la Tabla 2 tiene valor, se usa la Tabla 2 como
    // SUPUESTO declarado (el tubo irá en superficie). A1 es solo empotrado: queda PENDIENTE.
    if (metodo === "B1") try { const t = E.tubeMinDiameter(s, n, "superficie");
      return { d: t.diameter_mm, ref: t.table, w: t.warnings, sup: `SUPUESTO: la ITC-BT-21 Tabla 5 (empotradas) no da diámetro para ${n} conductores de ${ns(s)} mm²; se toma la Tabla 2 (superficie, Ø ${t.diameter_mm} mm): el tubo debe ir en superficie o justificarse por la regla del 3× la sección ocupada` }; }
    catch (e2) { if (!(e2 instanceof E.MissingNormativeData)) throw e2; }
    return { d: null, motivo: "PENDIENTE: " + e.message };
  }
}
const LCC_CITA = "GUÍA-BT-22 oct05 R1: Icc mín > Im (pág. 8), L = 0,8·U·S·γ/Im·1/(1+m), γ = 56/1,5 (Cu a 145 °C), Im = extremo superior de la curva (págs. 12–13)";
// L máx. por ΔU y por cortocircuito con la sección adoptada; L > L máx. por cortocircuito → NO CUMPLE (err).
function limites(row, { fases, line, I }) {
  if (row.s == null || row.In == null) return;
  const cv = curvaPIA(), U = fases === 3 ? 400 : 230, lim = T2["rebt/rebt_limites_lga_di"].caida_tension_max_pct[line];
  row.lmax_du = E.voltageDropMaxLength(row.s, I, U, GAM.Cu[$("gam").value], lim, fases, 1);
  // SUPUESTO conservador: neutro de la misma sección que la fase (m = 1); en trifásico, con neutro (da menos que sin él)
  const cc = E.shortCircuitMaxLength(row.s, row.In, cv.c, 230, null, true, "Cu");
  row.lmax_cc = cc.L_max_m; row.im = cc.Im_A; row.curva = cv.c; row.lmax = Math.min(row.lmax_du, row.lmax_cc); row.wlim = cc.warnings;
  if (row.L != null && row.L > row.lmax_cc) {
    const sm = E.shortCircuitMinSection(row.L, row.In, cv.c, 230, true, "Cu");
    const e = `L = ${nf(row.L, 1)} m > L máx. por cortocircuito ${nf(row.lmax_cc, 1)} m con ${ns(row.s)} mm² y PIA ${row.In} A curva ${cv.c}${cv.sup ? " (supuesta)" : ""}, Im = ${nf(row.im)} A (${LCC_CITA})${sm ? `: subir a ${ns(sm)} mm² o bajar el PIA` : ""}`;
    row.err = row.err ? row.err + "; " + e : e;
  }
}
// CRITERIO NEXELL (no REBT, nexell/criterios/longitud_verosimil.json, v2): longitud verosímil por superficie y plantas.
// Vivienda (piso o unifamiliar): por encima de L_vivienda aviso con motivo opcional (no bloquea); por encima de
// f·L_vivienda: unifamiliar ERROR; piso AVISO FUERTE (v4, decisión de Rosen 06/12/2026, «Pasar a aviso fuerte»: el envío
// se permite, el aviso sale destacado y viaja a «_avisos» como CRITERIO NEXELL con «Justificación:»). Local: solo aviso.
// C13 / recarga de VE: el esquema 4a sale del cuadro de la vivienda hasta la plaza (ITC-BT-52 apdo. 3.1); sin datos de
// garaje en la ficha, el criterio de la vivienda solo da aviso, nunca error.
// TASK-011 C (CRITERIO NEXELL v3): datos de obra opcionales de la unifamiliar. «Recorrido exterior en parcela» suma al
// segundo límite (pozo, bomba o portón lejos de la casa, OBS-1); «Longitud hasta el punto de recarga» fija el aviso del C13
// (L_vivienda + longitud). Vacíos → el criterio no cambia. No válidos → el criterio no se aplica y se avisa.
function datosParcela(tipo) {
  if (tipo !== "unif") return { parcela: null, garaje: null };
  const rd = (id, n) => { const v = $(id).value.trim(); if (v === "") return null; const x = pos(Number(v)); return x == null ? { bad: `${n} no válido (${v})` } : x; };
  const parcela = rd("lparcela", "recorrido exterior en parcela"), garaje = rd("lrecarga", "longitud hasta el punto de recarga");
  const bad = [parcela, garaje].find((x) => x && x.bad);
  return bad ? { bad: bad.bad } : { parcela, garaje };
}
// regla de citas (revisión TASK-011, MAYOR-2): todo aviso del CRITERIO NEXELL cita su justificación
const JUST_CRIT = " Justificación: nexell/criterios/longitud_verosimil.json.";
function verosimil(row, S, tipo) {
  if (S == null || row.L == null) return;
  const pl = tipo === "local" || esAuto("plantas") ? "" : $("plantas").value.trim(), np = pl === "" ? null : Number(pl);  // predeterminado 1 = sin dato
  if (np != null && !(Number.isInteger(np) && np >= 1)) { row.motivoVer = `número de plantas no válido (${pl})`; return; }
  const dp = datosParcela(tipo);
  if (dp.bad) { row.motivoVer = dp.bad; return; }
  const irve = row.base === "C13", lim = E.plausibleLength(S, tipo, np, dp.parcela, dp.garaje);
  const st = irve ? E.plausibilityStatusC13(row.L, lim) : E.plausibilityStatus(row.L, lim);
  row.lver = lim;
  if (st === "OK") return;
  const txt = E.criterioLongitud.texto_error.replace("{S}", nf(S, S % 1 ? 1 : 0));
  const sup = lim.plantas_supuestas ? ` (${lim.plantas} planta supuesta)` : ` (${lim.plantas} plantas)`;
  const par = lim.parcela_m != null ? `, con ${nf(lim.parcela_m, 1)} m de recorrido exterior en parcela declarados` : tipo === "unif" ? "; si el recorrido sale por la parcela (pozo, bomba, portón), declara «Recorrido exterior en parcela»" : "";
  if (st === "ERROR" && !irve) { if (!row.err) row.est = "NO VEROSÍMIL"; row.errVer = `${nf(row.L, 1)} m > ${nf(lim.L_error_m, 1)} m: ${txt}${sup}${par}.${JUST_CRIT}`; return; }
  if (st === "AVISO_FUERTE" && !irve) {  // piso (v4): no bloquea
    row.fuerte = true; row.confirmar = true;
    row.avisoVer = `AVISO FUERTE · CRITERIO NEXELL (no REBT): ${nf(row.L, 1)} m > ${nf(lim.L_aviso_fuerte_m, 1)} m (${E.criterioLongitud.coeficientes.f_recorrido_exterior.valor} × ${nf(lim.L_vivienda_m, 1)} m de la vivienda)${sup}: ${txt}; ¿${E.criterioLongitud.texto_confirmacion.edif}? Se permite el envío.${JUST_CRIT}`;
    row.est = conAvisoFuerte(row.est);
    return;
  }
  const ref = irve ? (lim.L_recarga_m != null ? `recarga de VE: ${nf(row.L, 1)} m > ${nf(lim.L_recarga_m, 1)} m (vivienda ${nf(lim.L_vivienda_m, 1)} m + ${nf(lim.garaje_m, 1)} m hasta el punto de recarga declarados): revisa la longitud del C13`
      : `recarga de VE: el criterio ${tipo === "local" ? "del local" : "de la vivienda"} no aplica al recorrido hasta la plaza; ${nf(row.L, 1)} m > ${nf(lim.L_vivienda_m, 1)} m, confirmar con los datos del garaje («Longitud hasta el punto de recarga»)`)
    : tipo === "local" ? `${nf(row.L, 1)} m > ${nf(lim.L_vivienda_m, 1)} m para un local de ${nf(S)} m²; los casos complejos van a proyecto`
    : `${nf(row.L, 1)} m > ${nf(lim.L_aviso_m, 1)} m de una vivienda de ${nf(S)} m²${sup}: ¿${E.criterioLongitud.texto_confirmacion[tipo]}? Confírmalo`;
  row.avisoVer = `CRITERIO NEXELL (no REBT): ${ref}.${JUST_CRIT}`;
  // MAYOR-3 (revisión TASK-011): el motivo es OPCIONAL y no bloquea; no se pide si ya se declaró el recorrido por la parcela
  row.confirmar = !irve && tipo !== "local" && !(tipo === "unif" && lim.parcela_m != null);
  row.est = conAviso(row.est);
}

// ---------- vivienda: tabla de circuitos ----------
function calcViv(A) {
  const metodo = $("metodo").value, ais = $("ais").value, out = [], avisos = [];
  for (const c of A.circ) {
    const b = c.base, In = b === "C13" ? c13ia : v25(b, "interruptor_automatico_A"), smin = v25(b, "seccion_minima_mm2");
    // El Ø de la ITC-BT-25 Tabla 1 (nota 3, «según ITC-BT-19» → ITC-BT-21) corresponde a la sección MÍNIMA: con la sección
    // adoptada se recalcula con la ITC-BT-21 (TASK-010; antes C8 35 mm² salía con Ø 25 en vez de 40).
    const tubo = null;
    let P = c.P;
    if (P == null && ["C1", "C2", "C3", "C4", "C5", "C10"].includes(b)) {
      // ITC-BT-25 apdo. 3: I = n × Ia × Fs × Fu, con Ia = potencia por toma / 230 V
      const pt = v25(b, "potencia_prevista_por_toma_W"), fs = v25(b, "Fs"), fu = v25(b, "Fu");
      P = Math.min(c.n, v25(b, "max_puntos_utilizacion_o_tomas")) * pt * fs * fu;
    }
    const Lin = largos[c.id] ?? null, L = pos(Lin), row = { ...c, In, smin, tubo, P, L, Lin, est: "PENDIENTE" };
    // potencia máxima por circuito de la ITC-BT-25 Tabla 1 (C8 y C9: nota 2; C11: nota 4). En C8 y C9 el reparto de
    // analiza() ya la respeta; la comprobación queda como guarda.
    if (["C8", "C9", "C11"].includes(b) && P != null) { const m = pmaxCirc(b); if (P > m.W) row.err = `potencia > ${miles(m.W)} W por circuito (ITC-BT-25 Tabla 1, nota ${m.nota})`; }
    // sin puntos no hay potencia de cálculo: P = null (no un 0 calculado que viaje como dato)
    if (c.n === 0 && ["C1", "C2", "C3", "C4", "C5"].includes(b)) { row.P = null; row.motivo = "sin puntos: añade la estancia que los lleva (cocina, baño…)"; out.push(row); continue; }
    if (P == null) { row.motivo = ["C8", "C9", "C11"].includes(b) && potencias[b] != null ? `potencia no válida (${potencias[b]} W)` : "falta la potencia"; out.push(row); continue; }
    // Si la intensidad de apdo. 3 supera el PIA fijado por la Tabla 1 (pasa en C4: 3 × 15 A × 0,66 × 0,75 = 22,3 A > 20 A),
    // el propio REBT es incoherente. SUPUESTO declarado: se dimensiona con Ib = In del PIA de la Tabla 1 y se avisa.
    if (b !== "C13" && P / 230 > In) { row.aviso = `SUPUESTO, no es norma: Ib según ITC-BT-25 apdo. 3 = ${nf(P / 230, 1)} A, mayor que el PIA de ${In} A de la ITC-BT-25 Tabla 1; se dimensiona con Ib = ${In} A. Justificación: el PIA que fija la ITC-BT-25 Tabla 1 limita la intensidad del circuito. Revisar el reparto de cargas del circuito.`; P = In * 230; row.P = P; }
    if (L == null) { row.motivo = Lin == null ? "falta la longitud" : `longitud no válida (${Lin} m)`; out.push(row); continue; }
    try {
      // C13 incluido: 3 % (ITC-BT-25 apdo. 3, Tabla 1). La ITC-BT-52 apdo. 5 permite 5 %; conflicto entre instrucciones
      // particulares → se aplica el más restrictivo (decisión del supervisor, review H1; nota en tablas/itc_bt_52_c13.json)
      const line = "interior_vivienda";
      const r = linea({ P, fases: 1, L, In, line, metodo, ais });
      row.ib = r.ib; row.nc = r.nc;
      if (r.sel == null) { row.est = "NO CUMPLE"; row.motivo = "ninguna sección hasta 120 mm²"; out.push(row); continue; }
      row.scalc = r.sel; row.s = Math.max(r.sel, smin); row.du = caida(1, L, In, row.s);
      const tb = tuboDe(row.s, 3, metodo); row.tubo = tb.d; row.tuboMotivo = tb.motivo; row.wtubo = tb.w; row.tuboSup = tb.sup;
      // N-2 (2.ª review, decisión del supervisor, lado seguro): C13 de unifamiliar = esquema 4a (ITC-BT-52 apdo. 3.1).
      // Lectura ambigua (la regla «como una DI» está en el apdo. 3.2): se aplica la más exigente, Ø = máx(ITC-BT-21, 32 mm de
      // la ITC-BT-15 apdo. 2) y cables del tipo de la ITC-BT-15. Aviso con los literales en «_avisos» (render.js).
      if (b === "C13") { row.c13_4a = true;
        if (row.tubo != null) row.tubo = Math.max(row.tubo, DIR.tubo_diametro_min_mm);
        else if (row.tuboMotivo && row.tuboMotivo.startsWith("PENDIENTE")) row.tuboMotivo += ` (mínimo ${DIR.tubo_diametro_min_mm} mm, ITC-BT-15 apdo. 2)`; }
      limites(row, { fases: 1, line, I: In });
      // bornes: dato FABRICANTE. CRITERIO declarado: si la sección supera la mínima de la Tabla 1, se avisa (sin valores inventados)
      if (row.s > smin) row.bornes = `sección ${ns(row.s)} mm² > mínima de la ITC-BT-25 Tabla 1 (${ns(smin)} mm²): comprobar en la ficha del fabricante que los bornes del PIA de ${In} A y de la toma admiten ${ns(row.s)} mm² (dato FABRICANTE, no comprobado)`;
      row.est = row.err ? "NO CUMPLE" : row.aviso || row.bornes ? CLC + " CON AVISO" : CLC;  // AUD-003: «OK» solo en cierraEstados
      verosimil(row, A.S, $("tipo").value);
    } catch (e) { row.est = "SIN DATO"; row.motivo = e.message; }
    out.push(row);
  }
  return { rows: out, avisos };
}

// ---------- locales ----------
function calcLoc() {
  const metodo = $("metodo").value, ais = $("ais").value;
  return locales.map((c, i) => {
    const Lin = largos[`L${i + 1}`] ?? null, P = pos(c.P);
    const row = { id: `L${i + 1}`, nombre: c.nombre, base: null, P, L: pos(Lin), Lin, est: "PENDIENTE", fases: c.fases };
    if (P == null) { row.motivo = c.P == null ? "falta la potencia" : `potencia no válida (${c.P} W)`; return row; }
    const ib = (c.fases === 3 ? E.designCurrentThreePhase : E.designCurrentSinglePhase)(P, c.fases === 3 ? 400 : 230, 1, 1);
    row.In = IN_STD.find((a) => a >= ib) || null; row.ib = ib;
    if (!row.In) { row.est = "SIN DATO"; row.motivo = "Ib > 125 A"; return row; }
    if (row.L == null) { row.motivo = Lin == null ? "falta la longitud" : `longitud no válida (${Lin} m)`; return row; }
    try {
      const line = c.uso === "alum" ? "interior_no_vivienda_alumbrado" : "interior_no_vivienda_otros_usos";
      const r = linea({ P, fases: c.fases, L: row.L, In: row.In, line, metodo, ais });
      if (r.sel == null) { row.est = "NO CUMPLE"; row.motivo = "ninguna sección hasta 120 mm²"; return row; }
      row.s = row.scalc = r.sel; row.nc = r.nc; row.du = caida(c.fases, row.L, ib, row.s);
      const tb = tuboDe(row.s, c.fases === 3 ? 5 : 3, metodo); row.tubo = tb.d; row.tuboMotivo = tb.motivo; row.wtubo = tb.w; row.tuboSup = tb.sup;
      limites(row, { fases: c.fases, line, I: ib }); row.est = row.err ? "NO CUMPLE" : CLC; verosimil(row, pos(Number($("sloc").value)), "local");
    } catch (e) { row.est = "SIN DATO"; row.motivo = e.message; }
    return row;
  }).concat(extrasLoc());
}
function extrasLoc() {
  const metodo = $("metodo").value, ais = $("ais").value, fs = Number($("fases").value), out = [];
  const mk = (id, base, nombre, Pin, In, fases) => {
    const P = pos(Pin), Lin = largos[id] ?? null;
    const row = { id, base, nombre, P, In, fases, L: pos(Lin), Lin, est: "PENDIENTE", editP: base !== "C13", Ptot: P };
    if (P == null) { row.motivo = Pin == null ? "falta la potencia" : `potencia no válida (${Pin} W)`; return row; }
    row.ib = (fases === 3 ? E.designCurrentThreePhase : E.designCurrentSinglePhase)(P, fases === 3 ? 400 : 230, 1, 1);
    if (row.In == null) row.In = IN_STD.find((a) => a >= row.ib) || null;
    if (!row.In) { row.est = "SIN DATO"; row.motivo = "Ib > 125 A"; return row; }
    if (row.L == null) { row.motivo = Lin == null ? "falta la longitud" : `longitud no válida (${Lin} m)`; return row; }
    try {
      const line = "interior_no_vivienda_otros_usos";
      const r = linea({ P, fases, L: row.L, In: row.In, line, metodo, ais });
      if (r.sel == null) { row.est = "NO CUMPLE"; row.motivo = "ninguna sección hasta 120 mm²"; return row; }
      row.s = row.scalc = r.sel; row.nc = r.nc; row.du = caida(fases, row.L, row.ib, row.s);
      const tb = tuboDe(row.s, fases === 3 ? 5 : 3, metodo); row.tubo = tb.d; row.tuboMotivo = tb.motivo; row.wtubo = tb.w; row.tuboSup = tb.sup;
      limites(row, { fases, line, I: row.ib }); row.est = row.err ? "NO CUMPLE" : CLC; verosimil(row, pos(Number($("sloc").value)), "local");
    } catch (e) { row.est = "SIN DATO"; row.motivo = e.message; }
    return row;
  };
  // CRITERIO del asistente (local): con suministro trifásico, la calefacción o la climatización de más de la potencia
  // máxima por circuito monofásico de la ITC-BT-25 (nota 2, vivienda; aplicada por analogía) va en trifásico.
  if ($("calef").checked) out.push(mk("LC8", "C8", "Calefacción", potencias.C8 ?? null, null, (potencias.C8 ?? 0) > pmaxCirc("C8").W && fs === 3 ? 3 : 1));
  if ($("aa").checked) out.push(mk("LC9", "C9", "Aire acondicionado", potencias.C9 ?? null, null, (potencias.C9 ?? 0) > pmaxCirc("C9").W && fs === 3 ? 3 : 1));
  if ($("irve").checked) { const tab = fs === 3 ? C13T.trifasico_230_400V : C13T.monofasico_230V, f = tab.find(([a]) => a === c13ia) || tab[0];
    c13ia = f[0]; out.push(mk("LC13", "C13", "Recarga de vehículo eléctrico", f[1], f[0], fs)); }
  return out;
}
// ---------- tubo de la derivación individual (TASK-011 A1) ----------
// ITC-BT-15 apdo. 2 (Ø ≥ 32 mm y ampliación del 100 %) con la GUÍA-BT-15 Tablas F (mono) y G (tri), que ya incluyen la
// ampliación. Cable: B1 con PVC → ES07Z1-K unipolar (el H07Z1-K (AS) del asistente); B1 con XLPE → RZ1-K unipolar;
// B2 → RZ1-K multiconductor; enterrada → RZ1-K (unipolar o multiconductor: el mayor, SUPUESTO). Montaje sin indicar en
// B1/B2 → el mayor de superficial y empotrado (SUPUESTO conservador); si a uno le falta valor, PENDIENTE.
function tuboDI(s, fases, met, ais) {
  const mont = esAuto("dimont") ? "" : $("dimont").value, cables = met === "ENT" ? ["RZ1-K_U", "RZ1-K_multi"] : [met === "B2" ? "RZ1-K_multi" : ais === "XLPE" ? "RZ1-K_U" : "ES07Z1-K_U"];
  const monts = met === "ENT" ? ["enterrado"] : mont ? [mont] : ["superficial", "empotrado"];
  let best = null, w = [], faltan = [], err = null;
  for (const c of cables) for (const m of monts) {
    try { const t = E.diTubeDiameter(s, fases, c, m); w = t.warnings; if (!best || t.diameter_mm > best.diameter_mm) best = { ...t, cable: c, montaje: m }; }
    catch (e) { if (!(e instanceof E.MissingNormativeData)) throw e; faltan.push(m); err = err || e; }
  }
  if (!best) return { d: null, motivo: `PENDIENTE: ${err.message}` };
  // MENOR (revisión TASK-011): montaje sin indicar y una celda vacía → se usa el valor disponible, con aviso
  const sup = faltan.length ? `SUPUESTO, no es norma: la GUÍA-BT-15 Tabla ${fases === 1 ? "F" : "G"} no da valor para el montaje ${[...new Set(faltan)].join(" y ")}; se usa el de ${best.montaje} (Ø ${best.table_mm} mm). Justificación: es el único valor de la guía para esa sección; si el tubo va ${[...new Set(faltan)].join(" o ")}, el Ø sale del diámetro del cable (dato FABRICANTE, GUÍA-BT-15 pág. 14)`
    : cables.length > 1 ? "SUPUESTO conservador, no es norma: cable enterrado unipolar o multiconductor sin indicar, se toma el mayor diámetro de los dos. Justificación: la GUÍA-BT-15 Tablas F y G da un Ø por tipo de cable"
    : monts.length > 1 ? "SUPUESTO conservador, no es norma: montaje del tubo sin indicar, se toma el mayor de superficial y empotrado. Justificación: la GUÍA-BT-15 Tablas F y G da un Ø por montaje" : null;
  return { d: best.diameter_mm, montaje: best.montaje, ref: `${best.table} (${best.cable.replace("_U", " unipolar").replace("_multi", " multiconductor")}, ${best.montaje}): Ø ${best.table_mm} mm; ITC-BT-15 apdo. 2: Ø ≥ ${best.min_mm} mm y ampliación del ${best.ampliacion_pct} %`, sup, w };
}

function calcDI(Pprev, fases) {
  const Lin = $("dilen").value.trim(), L = Lin === "" ? null : pos(Number(Lin)), iga = Number($("iga").value), met = $("dimet").value, dist = $("dist").value;
  const out = { iga, L, dist, met, notas: [] };
  if (L == null) return { ...out, est: "PENDIENTE", motivo: (Lin === "" ? "falta la longitud de la derivación individual" : `longitud de la derivación individual no válida (${Lin} m)`) + " (dato necesario para la ΔU de la ITC-BT-15 apdo. 3)" };
  try {
    const material = "Cu", ais = met === "ENT" ? "XLPE" : $("ais").value, line = $("dilinea").value;
    const r = linea({ P: Pprev, fases, L, In: iga, line, metodo: met, ais, material });
    if (r.sel == null) return { ...out, est: "NO CUMPLE", motivo: "ninguna sección hasta 120 mm² cumple la ΔU de la ITC-BT-15 apdo. 3 con la Iz de la GUÍA-BT-19 Tabla A" };
    let s = Math.max(r.sel, DIR.seccion_minima_mm2), du = caida(fases, L, r.ib, s);
    Object.assign(out, { s_rebt: s, ib: r.ib, ais, nc: r.nc });
    if (dist === "ide") {
      // MT 2.80.12 ed. 5, Cap. II apdo. 4: la DI se calcula para una potencia no inferior a 1,5 × la nominal del IGA
      const k = DISTR.ide.di_criterio_1_5.factor, P15 = k * (fases === 3 ? iga * 400 * Math.sqrt(3) : iga * 230);
      const ib15 = (fases === 3 ? E.designCurrentThreePhase : E.designCurrentSinglePhase)(P15, fases === 3 ? 400 : 230, 1, 1);
      const r15 = linea({ P: P15, fases, L, In: ib15, line, metodo: met, ais, material });
      if (r15.sel == null) return { ...out, est: "NO CUMPLE", motivo: `criterio i-DE (${nf(P15)} W): ninguna sección hasta 120 mm²` };
      Object.assign(out, { P15, ib15, s_ide: r15.sel, du15: caida(fases, L, ib15, Math.max(s, r15.sel)) });
      s = Math.max(s, r15.sel); du = caida(fases, L, r.ib, s);
      out.notas.push(`i-DE (MT 2.80.12 ed. 5, Cap. II apdo. 4): DI calculada para ${nf(P15)} W = 1,5 × IGA → ${ns(r15.sel)} mm²; REBT con la potencia prevista → ${ns(out.s_rebt)} mm². Se adopta ${ns(s)} mm².`);
    }
    // TASK-011 A1: antes Ø 32 fijo para cualquier sección (25 mm² en superficie exige Ø 50, GUÍA-BT-15 Tabla F)
    const tb = tuboDI(s, fases, met, ais);
    let tubo = tb.d;
    Object.assign(out, { tuboRef: tb.ref, tuboSup: tb.sup, tuboMotivo: tb.motivo, wtubo: tb.w });
    if (met !== "ENT" && tb.montaje) ponAuto("dimont", tb.montaje);  // predeterminado: el montaje más desfavorable
    if (dist === "ufd" && line === "DI_contadores_totalmente_concentrados") {
      const t = DISTR.ufd.di_tabla15, f = fases === 3 ? "tri" : "mono", j = t.In_A.indexOf(iga), fila = t[f][String(s)];
      if (fila && j >= 0) {
        out.lmax = fila[j]; if (tubo != null) tubo = Math.max(tubo, t.tubo_mm[f][String(s)]);
        out.notas.push(`UFD (ES.0100 ed. 5, Tabla 15): con ${ns(s)} mm² e IGA ${iga} A, longitud máxima ${fila[j]} m; tubo Ø ${t.tubo_mm[f][String(s)]} mm. Fusibles de 63 A, solo contra cortocircuitos.`);
        if (L > fila[j]) out.aviso = `Longitud ${nf(L, 1)} m mayor que la máxima de ${fila[j]} m de la Tabla 15 de UFD para ${ns(s)} mm² e IGA ${iga} A: subir sección.`;
      } else out.notas.push("UFD Tabla 15: sin fila para esta sección o IGA; comprobación no aplicable.");
    }
    return { ...out, est: out.aviso ? "NO CUMPLE" : CLC, motivo: out.aviso, s, du, tubo };  // AUD-003: «OK» solo en cierraEstados
  } catch (e) { return { ...out, est: "SIN DATO", motivo: e.message }; }
}

// ---------- Icc máxima, poder de corte e I²t ≤ k²S² (TASK-011 A2 y A3) ----------
// Icc máxima en el cuadro general (IGA y PIA en el mismo cuadro): GUÍA-BT-ANEXO 3, Icc = 0,8·U/R con R de la DI a 20 °C.
// Sin dato de la distribuidora, red de impedancia nula aguas arriba de la CGP/CPM (SUPUESTO conservador de la propia guía).
// Poder de corte: GUÍA-BT-22 pág. 7 condición 1 (≥ Icc máx. en el punto) e ITC-BT-17 apdo. 1.3 (IGA ≥ 4.500 A).
// I²t: GUÍA-BT-22 págs. 7–8, (I²t)PIA ≤ k²S²; la energía que deja pasar el PIA es dato FABRICANTE (sin él, PENDIENTE).
const fmtkA = (A) => `${nf(A / 1000, 2)} kA`;
// MAYOR-N1 (decisión del supervisor): por encima de 25 kA el método simplificado del ANEXO 3 queda fuera de su rango útil (aviso, nunca bloqueo)
const ICC_RANGO_UTIL_A = 25000;
function leeNum(id, k = 1) { if (esAuto(id)) return { v: null }; const v = $(id).value.trim().replace(",", "."); if (v === "") return { v: null }; const n = pos(Number(v)); return n == null ? { bad: v } : { v: n * k }; }
function cortocircuito(rows, di, tipo, ais) {
  const out = { avisos: [], errores: [], icc: null, iga: null, pia: null, w: [] };
  const red = leeNum("iccred", 1000), pIga = leeNum("lg-pdc", 1000), pPia = leeNum("pdcpia", 1000), i2t = leeNum("i2tpia");
  for (const [x, n, c] of [[red, "Icc de la red", "GUÍA-BT-ANEXO 3"], [pIga, "poder de corte del IGA", "ITC-BT-17 apdo. 1.3"], [pPia, "poder de corte de los PIA", "ITC-BT-17 apdo. 1.3; GUÍA-BT-22 pág. 7"], [i2t, "I²t de los PIA", "GUÍA-BT-22 págs. 7–8"]])
    if (x.bad != null) out.errores.push(`${n} no válido (${x.bad}), dato para la comprobación de la ${c}: corrígelo o déjalo vacío.`);
  if (out.errores.length) return out;
  if (!conforme(di.est) || di.s == null || di.L == null) {
    out.avisos.push("Icc máxima en el cuadro (GUÍA-BT-ANEXO 3): PENDIENTE (falta la derivación individual calculada); sin ella no se comprueban el poder de corte (ITC-BT-17 apdo. 1.3) ni el I²t ≤ k²S² (GUÍA-BT-22 págs. 7–8).");
    return out;
  }
  const r = E.iccMax([{ L_m: di.L, S_mm2: di.s, material: "Cu" }], red.v);
  out.icc = r.Icc_A; out.w.push(...r.warnings);
  const base = `Icc máxima en el cuadro = 0,8·230 V / R = ${fmtkA(r.Icc_A)} (GUÍA-BT-ANEXO 3; R = ${nf(r.R_ohm, 4)} Ω de la DI ${ns(di.s)} mm² × ${nf(di.L, 1)} m ida y vuelta a 20 °C${red.v != null ? ` + ${nf(r.R_red_ohm, 4)} Ω de red con ${fmtkA(red.v)} de la distribuidora` : ""}).`;
  out.avisos.push(base);
  if (tipo === "edif") out.avisos.push("SUPUESTO conservador, no es norma: la Icc máxima no incluye la resistencia de la LGA (de la CGP a la centralización, dato del edificio). Justificación: la GUÍA-BT-ANEXO 3 suma las resistencias desde la CGP; omitir un tramo da una Icc más alta.");
  // BLOQUEANTE-1 (revisión TASK-011, decisión del supervisor): solo bloquea IGA < 4.500 A o < Icc DATO de la
  // distribuidora sin protección serie. MAYOR-N1 (2.ª revisión): sin poder de corte escrito, el campo muestra el REQUISITO
  // MÍNIMO «≥ X kA» (X = máx(4,5; Icc) al kA entero hacia arriba); no es la característica de un aparato y no va a la ficha.
  const dato = red.v != null, sIga = $("serieiga").checked, sPia = $("seriepia").checked;
  out.iga = E.breakingCapacity(r.Icc_A, pIga.v, true, dato, sIga); out.pia = E.breakingCapacity(r.Icc_A, pPia.v, false, dato, sPia); out.w.push(...out.iga.warnings);
  const prop = (A) => Math.ceil(A / 1000 - 1e-9);  // kA entero, hacia arriba (requisito mínimo)
  out.igaMinimo_kA = prop(out.iga.required_A); out.piaMinimo_kA = prop(out.pia.required_A);
  out.igaPropuesto_kA = null;  // MAYOR-N1: nada «propuesto» como aparato
  ponAuto("lg-pdc", `≥ ${out.igaMinimo_kA} kA`); ponAuto("pdcpia", `≥ ${out.piaMinimo_kA} kA`);  // campos rellenos con el requisito
  if (!dato && r.Icc_A > ICC_RANGO_UTIL_A) out.avisos.push(`Icc del método simplificado de la GUÍA-BT-ANEXO 3 = ${fmtkA(r.Icc_A)} (> 25 kA): método simplificado fuera de su rango útil con DI muy corta; justifique con la Icc de la distribuidora o protección serie (GUÍA-BT-22 pág. 7, condición 1). El requisito mínimo figura igualmente; no bloquea.`);
  const orig = dato ? "Icc dato de la distribuidora" : "Icc orientativa del método simplificado de la GUÍA-BT-ANEXO 3";
  const tIga = `IGA: poder de corte ≥ ${fmtkA(out.iga.required_A)} (ITC-BT-17 apdo. 1.3: 4.500 A como mínimo; GUÍA-BT-22 pág. 7, condición 1, con la ${orig})`;
  const tPia = `PIA: poder de corte ≥ ${fmtkA(out.pia.required_A)} (GUÍA-BT-22 pág. 7, condición 1; ITC-BT-17 apdo. 1.3, con la ${orig})`;
  const NORM = "Es un requisito, no la característica de un aparato: la serie normalizada de poderes de corte de la UNE-EN 60898-1 no está en una fuente oficial disponible; instala un aparato con poder de corte igual o mayor y escríbelo.";
  for (const [x, t, v, nom] of [[out.iga, tIga, pIga.v, "IGA"], [out.pia, tPia, pPia.v, "PIA"]]) {
    if (x.status === "NO CUMPLE") out.errores.push(`${t}: el indicado (${fmtkA(v)}) NO CUMPLE: ${x.motivo}.`);
    else if (x.status === "AVISO") out.avisos.push(`${t}: el indicado (${fmtkA(v)}) es menor; ${x.motivo}.`);
    else if (x.status === "PROPUESTO") out.avisos.push(`${t}: poder de corte mínimo requerido ≥ ${prop(x.required_A)} kA (ITC-BT-17 apdo. 1.3 y método simplificado de la GUÍA-BT-ANEXO 3)${nom === "IGA" ? "; no va a la ficha como poder de corte del aparato: escribe el del IGA instalado en «Poder de corte IGA»" : ""}. ${NORM}`);
    else out.avisos.push(`${t}: ${fmtkA(v)}, cumple.`);
  }
  // I²t por circuito con la sección adoptada
  let peor = null;
  for (const row of rows) {
    if (row.s == null || row.In == null) continue;
    const k = E.conductorK("Cu", ais, row.s), c = E.i2tCheck(row.s, k.k, i2t.v, r.Icc_A);
    row.k = k.k; row.k2s2 = c.k2S2_A2s; row.i2t = c.status; row.tmax = c.t_max_s; out.w.push(...k.warnings);
    if (!peor || c.k2S2_A2s < peor.k2s2) peor = row;
    if (c.status === "NO CUMPLE") {
      const e = `I²t de los PIA ${miles(i2t.v)} A²s > k²S² = ${miles(Math.round(c.k2S2_A2s))} A²s (k ${k.k}, ${ns(row.s)} mm², GUÍA-BT-22 págs. 7–8): subir la sección o un PIA que deje pasar menos energía`;
      row.err = row.err ? row.err + "; " + e : e; row.est = "NO CUMPLE";
    }
  }
  if (peor) {
    const t = `I²t ≤ k²S² (GUÍA-BT-22 págs. 7–8, k de la UNE 20460-4-43): menor k²S² = ${miles(Math.round(peor.k2s2))} A²s en ${peor.id} (${ns(peor.s)} mm², k ${peor.k}); a ${fmtkA(r.Icc_A)} el conductor soporta ${nf(peor.tmax * 1000, 1)} ms`;
    // MENOR (revisión): el límite de la clase de limitación 3 de la UNE-EN 60898-1 no está en una fuente oficial disponible → PENDIENTE
    out.avisos.push(i2t.v == null ? `${t}. PENDIENTE: la energía que dejan pasar los PIA es dato del fabricante (escríbela bajo la tabla); los límites de las clases de limitación de energía de la UNE-EN 60898-1 no están en una fuente oficial disponible. Solo se comprueba con la Icc máxima; con la Icc mínima, la condición Icc mín > Im de la GUÍA-BT-22 pág. 8 (L máx. por cortocircuito).` : `${t}. PIA: ${miles(i2t.v)} A²s${rows.some((x) => x.i2t === "NO CUMPLE") ? " (NO CUMPLE en algún circuito)" : ", cumple en todos"}.`);
  }
  return out;
}

// ---------- AUD-003 (auditoría P0): lo que queda sin comprobar, por fila ----------
// El motor marca cada línea PARTIAL con «not_checked» (cortocircuito_Ik_y_poder_de_corte, proteccion_termica_conductor_cc,
// selectividad y, si hay secciones menores sin dato, minimalidad_no_demostrada). El asistente cubre parte con los datos
// de la página (cortocircuito(): Icc máxima, poder de corte, I²t; limites(): Icc mínima > Im). Cada clave del motor se
// resuelve aquí: comprobada y conforme → no se lista; si no, un texto en español con su cita (regla de citas). Una clave
// desconocida no se calla nunca. No se añaden comprobaciones nuevas: solo se dice cuáles faltan.
const ncSinIcc = (cc) => `sin Icc máxima (GUÍA-BT-ANEXO 3): ${cc.errores && cc.errores.length ? "hay un dato no válido en el cortocircuito" : "falta la derivación individual calculada"}`;
const NC_CIRCUITO = {
  cortocircuito_Ik_y_poder_de_corte: (r, cc) => {
    const t = [];
    if (cc.icc == null) t.push(`poder de corte del PIA frente a la Icc máxima del cuadro (ITC-BT-17 apdo. 1.3; GUÍA-BT-22 pág. 7, condición 1): ${ncSinIcc(cc)}`);
    else if (cc.pia.status === "PROPUESTO") t.push(`poder de corte del PIA ≥ ${fmtkA(cc.pia.required_A)} (ITC-BT-17 apdo. 1.3; GUÍA-BT-22 pág. 7, condición 1): falta el del aparato instalado («Poder de corte de los PIA»)`);
    else if (cc.pia.status === "AVISO") t.push(`poder de corte del PIA ≥ ${fmtkA(cc.pia.required_A)} (ITC-BT-17 apdo. 1.3; GUÍA-BT-22 pág. 7, condición 1): el indicado no queda justificado, ${cc.pia.motivo}`);
    if (curvaPIA().sup) t.push("Icc mínima > Im (GUÍA-BT-22 pág. 8): hecha con la curva C predeterminada, no con la del aparato (GUÍA-BT-22 pág. 5); indica la curva real en «Curva de los PIA»");
    return t;
  },
  proteccion_termica_conductor_cc: (r, cc) => r.i2t === "CUMPLE" ? []
    : [cc.icc == null ? `I²t del PIA ≤ k²S² del conductor (GUÍA-BT-22 págs. 7–8): ${ncSinIcc(cc)}`
      : `I²t que deja pasar el PIA ≤ k²S²${r.k2s2 != null ? ` = ${miles(Math.round(r.k2s2))} A²s` : ""} del conductor (GUÍA-BT-22 págs. 7–8): falta el I²t del fabricante («I²t que dejan pasar los PIA»)`],
  selectividad: () => ["selectividad del PIA con el IGA que le precede (ITC-BT-19 apdo. 2.4): depende de las curvas del fabricante; el asistente no la comprueba"],
  minimalidad_no_demostrada: () => ["sección mínima no demostrada: hay secciones menores sin Iz en la GUÍA-BT-19 Tabla A (la adoptada cumple lo comprobado)"],
};
const NC_DI = {
  cortocircuito_Ik_y_poder_de_corte: () => ["protección de la derivación individual contra cortocircuitos por los fusibles de la CGP/CPM o de la centralización: poder de corte e Icc mínima (GUÍA-BT-22 págs. 7–8); calibre y tipo de los fusibles, dato de la distribuidora"],
  proteccion_termica_conductor_cc: () => ["I²t de los fusibles ≤ k²S² de la derivación individual (GUÍA-BT-22 págs. 7–8): dato de la distribuidora y del fabricante"],
  selectividad: () => ["selectividad del IGA con los fusibles que le preceden (ITC-BT-19 apdo. 2.4): dato del fabricante y de la distribuidora; el asistente no la comprueba"],
  minimalidad_no_demostrada: NC_CIRCUITO.minimalidad_no_demostrada,
};
// regla 10 (citas): una clave sin texto no tiene norma que citar; cita la regla que obliga a mostrarla y el módulo del motor que la declara
const ncDesconocida = (k) => `comprobación «${k}» que el motor declara pendiente, sin texto en el asistente (no comprobada): CLAUDE.md regla 7 (la incertidumbre llega a la salida); motor: nexell/electrical/sizing.py NOT_YET_CHECKED`;
// claves del motor sin texto en el asistente (la prueba exige que no haya ninguna)
function ncSinTexto() { return [...E.NOT_YET_CHECKED, "minimalidad_no_demostrada"].filter((k) => !Object.prototype.hasOwnProperty.call(NC_CIRCUITO, k) || !Object.prototype.hasOwnProperty.call(NC_DI, k)); }
function noComprobado(nc, mapa, r, cc) {
  // sin la lista del motor (null) se toma la de pendientes por defecto, lado seguro; una lista vacía es «todo comprobado»
  return (Array.isArray(nc) ? nc : E.NOT_YET_CHECKED).flatMap((k) => (Object.prototype.hasOwnProperty.call(mapa, k) ? mapa[k](r, cc) : [ncDesconocida(k)]));
}
// Cierra el estado de cada fila y de la DI tras cortocircuito(): «OK» solo con la lista vacía. Un poder de corte de los PIA
// que NO CUMPLE (dato de la distribuidora) es un incumplimiento del PIA de cada circuito: la fila pasa a NO CUMPLE.
function cierraEstados(rows, di, cc) {
  for (const r of rows) {
    if (conforme(r.est) && cc.pia && cc.pia.status === "NO CUMPLE") {
      const e = `poder de corte de los PIA NO CUMPLE: ${cc.pia.motivo}`;
      r.err = r.err ? r.err + "; " + e : e; r.est = "NO CUMPLE";
    }
    r.noComp = conforme(r.est) ? noComprobado(r.nc, NC_CIRCUITO, r, cc) : null;
    if (r.noComp) r.est = estadoFinal(r.est, r.noComp);
  }
  di.noComp = conforme(di.est) ? noComprobado(di.nc, NC_DI, di, cc) : null;
  if (di.noComp) di.est = estadoFinal(di.est, di.noComp);
}
// Punto único de decisión: lo calculado antes solo dice «sin error» y el nivel de aviso; aquí se decide «OK» (nada sin
// comprobar) o «CUMPLE LO COMPROBADO» (algo sin comprobar), aunque un paso anterior hubiera escrito «OK».
function estadoFinal(est, noComp) { return (noComp.length ? CLC : "OK") + est.replace(/^(OK|CUMPLE LO COMPROBADO)/, ""); }
// KPI «Cumplen lo comprobado» (verificación de la auditoría P0, MENOR A): verde solo si TODAS las filas son exactamente «OK»
// (sin avisos y sin comprobaciones pendientes); «OK CON AVISO», «OK CON AVISO FUERTE» o «CUMPLE LO COMPROBADO…» → neutro;
// ámbar si no hay filas o alguna no cumple. nok = filas sin error (conforme).
function claseKpiCumplen(rows, nok) { return !rows.length || nok < rows.length ? "ko" : rows.every((r) => r.est === "OK") ? "ok" : ""; }

// ---------- caja de protección y medida según la distribuidora (un solo usuario) ----------
function cajaDistribuidora(tipo, fases, Pprev, iga) {
  const dist = $("dist").value, emp = $("cpmins").value === "Empotrable";
  if (dist === "otra") return { caja: "PENDIENTE", fusible: "PENDIENTE", base: "Distribuidora sin especificaciones transcritas: consultar sus normas particulares." };
  if (tipo === "edif") return { caja: "CGP + centralización de contadores (del edificio)", fusible: dist === "ufd" ? "63 A (UFD, Tabla 15)" : "PENDIENTE: lo fija la distribuidora",
    base: dist === "ufd" ? DISTR.ufd.di_tabla15._cita : "MT 2.80.12: fusibles de la DI en la centralización; calibre no tabulado" };
  const I = fases === 3 ? Pprev / (400 * Math.sqrt(3)) : Pprev / 230;
  if (dist === "ide") {
    const F = DISTR.ide.cpm_tabla1.filas, pick = (suf, ins) => F.find((x) => x.designacion.startsWith(suf) && x.instalacion === ins);
    const ins = emp ? "Empotrable" : "Intemperie";
    let f;
    if (fases === 1) f = I <= 63 ? pick("CPM1", ins) : null;
    else f = I > 63 ? pick("CMT-300E", "Empotrable") : pick("CPM2", ins);
    return { caja: f ? f.designacion : "PENDIENTE", fusible: "PENDIENTE: calibre que fija i-DE (bases BUC 00)", base: `NI 42.72.00 ed. 5, Tabla 1${f ? " · " + f.suministro : ""}` };
  }
  // umbrales de la propia Tabla 11 de UFD transcrita («CPM monofásico con P≤14490W», «CPM trifásico con P≤15kW»):
  // si el texto no trae el umbral, la caja queda PENDIENTE
  const F = DISTR.ufd.cpm_tabla11.filas, lim = (t) => { const m = /P≤\s*(\d+(?:[.,]\d+)?)\s*(k?)W/.exec(t || ""); return m ? Number(m[1].replace(",", ".")) * (m[2] ? 1000 : 1) : null; };
  const l1 = lim(F[0] && F[0][1]), l3 = lim(F[1] && F[1][1]);
  const cod = fases === 1 ? (l1 != null && Pprev <= l1 ? F[0] : null) : l3 == null ? null : Pprev <= l3 ? F[1] : I <= 63 ? F[2] : F[3];
  return { caja: cod ? cod[0] : "PENDIENTE", fusible: "PENDIENTE: calibre que fija UFD", base: `ES.0100 ed. 5, Tabla 11${cod ? " · " + cod[1] : ""}` };
}

