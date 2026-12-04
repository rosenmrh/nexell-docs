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

