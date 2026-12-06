"use strict";
const T2 = TABLES2_PREP();
function TABLES2_PREP() {
  const t = JSON.parse(JSON.stringify(TABLES));
  Object.assign(t["rebt/rebt_limites_lga_di"].caida_tension_max_pct, EXTRA.cdt.caida_tension_max_pct);
  return t;
}
const E = NexellEngine(T2);
const T25 = TABLES["rebt/itc_bt_25_tabla1"], T10 = TABLES["rebt/itc_bt_10_tabla1"], EST = EXTRA.t2.estancias;
const DISTR = EXTRA.distr;
const GAM = EXTRA.cdt.conductividad_m_ohm_mm2, TD = EXTRA.tablaD, C13T = EXTRA.c13, DIR = EXTRA.di;
const $ = (id) => document.getElementById(id);
const nf = (x, d = 0) => Number(x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
const ns = (s) => nf(s, s % 1 ? 1 : 0);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IN_STD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
const ID_STD = [25, 40, 63, 80, 100];
const NOMBRES = { C1: "Iluminación", C2: "Tomas de uso general", C3: "Cocina y horno", C4: "Lavadora, lavavajillas y termo", C5: "Baño y auxiliares de cocina",
  C6: "Iluminación adicional", C7: "Tomas de uso general adicional", C8: "Calefacción", C9: "Aire acondicionado", C10: "Secadora", C11: "Automatización", C12: "Adicional", C13: "Recarga de vehículo eléctrico" };
const v25 = (c, k) => (T25.circuitos[c][k] || {}).valor;
// Números normativos: de las tablas del generador (nexell/regulations/rebt), inyectadas al compilar. Nunca a mano.
// ITC-BT-10 apdo. 3.3: W por m² y planta y mínimo por local (locales comerciales y oficinas).
const T10L = TABLES["rebt/itc_bt_10_apdo3_4_minimos"].locales_oficinas;
// ITC-BT-10 apdo. 2.1.2: superficie útil por encima de la cual la electrificación es elevada (estricto: «superiores a»).
const T10G = TABLES["rebt/itc_bt_10_apdo2_1_grado"].electrificacion_elevada;
// ITC-BT-10 apdo. 7 (apdo. 6 en 2002): la distribuidora está obligada a dar monofásico hasta este suministro (230 V).
const T10M = TABLES["rebt/itc_bt_10_apdo7_monofasicos"].suministros_monofasicos;
// El C7 de la ITC-BT-25 (apdo. 2.3.2) usa el mismo umbral; la tabla de la ITC-BT-25 solo guarda su literal (no deriva
// valores): se comprueba que el literal dice el umbral de la ITC-BT-10. Si no coincide, analiza() no decide el C7 por
// superficie y lo marca como dato que falta (bloquea el envío).
const c7Coincide = () => T25.circuitos_sin_fila_en_tabla.C7.includes(`mayor de ${T10G.superficie_util_umbral_m2} m2`);
// ITC-BT-25 Tabla 1: C8, C9 y C11 no tienen potencia por toma; su celda remite a una nota (C8 y C9 → nota 2, 5.750 W;
// C11 → nota 4, 2.300 W, «potencia máxima permisible por circuito»). Se lee la nota que cita la propia celda: sin nota
// o sin valor → error (no se calcula con un número que no está en la tabla).
function pmaxCirc(c) {
  const n = ((T25.circuitos[c] || {}).potencia_prevista_por_toma_W || {}).notas || [], v = n.length === 1 && T25.notas[n[0]] && T25.notas[n[0]].valores[0];
  if (!v || v.unidad !== "W" || !(v.valor > 0)) throw new Error(`tablas: la ITC-BT-25 Tabla 1 no da la potencia máxima por circuito de ${c}`);
  return { W: v.valor, nota: n[0] };
}
// valor numérico válido (finito y > 0) o null: una longitud, superficie o potencia vacía, 0 o negativa no se usa en un cálculo
const pos = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : null);
const miles = (x) => Number(x).toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 });  // 3.450

// ---------- AUD-003 (auditoría P0): estado de una fila calculada ----------
// El motor devuelve PARTIAL con «not_checked»: una fila calculada sin error parte de «CUMPLE LO COMPROBADO» y solo pasa a
// «OK» si TODAS las comprobaciones aplicables se ejecutaron y son conformes, sin supuestos (regla 7 de CLAUDE.md de
// nexelldox-mep). Lo no comprobado se lista, por fila, con su cita (logic.js, noComprobado).
const CLC = "CUMPLE LO COMPROBADO";
const conforme = (est) => typeof est === "string" && (est.startsWith("OK") || est.startsWith(CLC));  // sin error (completa o parcial)
const conAviso = (est) => (est === "OK" ? "OK CON AVISO" : est === CLC ? CLC + " CON AVISO" : est);
const conAvisoFuerte = (est) => (!conforme(est) ? est : est.startsWith("OK") ? "OK CON AVISO FUERTE" : CLC + " CON AVISO FUERTE");
