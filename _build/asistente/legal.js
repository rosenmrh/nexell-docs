// ---------- legalización: ficha del cliente + parte técnica → Make (webhook 1, origen «nexell») ----------
// Solo se pasan valores que calcula este asistente. Lo que no calcula (presupuesto, puesta a tierra, CGP, IGM…)
// no se rellena: el generador lo deja PENDIENTE. Redondeo para las casillas del MTD (las admite con ese nº de
// decimales): cargas, intensidades y caídas hacia ARRIBA; potencia máxima admisible hacia ABAJO (criterio conservador).
// Única excepción: en vivienda la potencia prevista ES la del IGA (ITC-BT-10 apdo. 2.2) y se escribe como la admisible
// (hacia abajo), para que prevista y admisible no difieran solo por el redondeo. Las cargas de la pág. 2 que salen de
// ella (prevista × coeficiente) se redondean hacia arriba, como las demás cargas. En local u oficina la prevista es una
// carga (ITC-BT-10 apdo. 3.3, suma de circuitos o la que se escribe) → hacia arriba; la admisible = la del IGA → abajo.
// De la ficha del cliente solo pasan sus datos administrativos (lista blanca): el resto lo pone el asistente o queda
// PENDIENTE, nunca lo que traiga un archivo de Drive.
// Avisos (SUPUESTOS, datos sin confirmar por el cliente, datos de la ficha que no se usan, y los criterios e
// incertidumbres del cálculo que pinta la página: notas de la distribuidora, Iz según la Guía BT-19 con la edición sin
// verificar, nivel Up por criterio, protector por criterio Nexell cuando no es obligatorio → ULTIMO.criterio, render.js):
// viajan en la ficha enviada en la clave raíz «_avisos» (lista de textos; contrato con el generador de nexelldox-mep) y
// son exactamente los que muestra el panel (lgAvisos). Los PENDIENTES no van ahí: el campo vacío ya lo marca el
// generador como PENDIENTE.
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
// Los circuitos de local llevan el nombre que se escribe (el bloque «Instalaciones industriales» de la pág. 5 no tiene
// casilla de nombre: el generador lo avisa y el nombre va en el unifilar).
var LG_NOMBRE_MTD = { C1: "Alumbrado", C2: "Tomas", C3: "Cocina/horno", C4: "Lavad./termo", C5: "Baño/cocina", C6: "Alumbrado",
  C7: "Tomas", C8: "Calefacción", C9: "Climatiz.", C10: "Secadora", C11: "Domótica", C13: "Recarga VE" };
function lgNombre(r, viv) {
  if (!viv || !r.base) return r.nombre;  // local (también sus circuitos de calefacción, climatización y recarga)
  const k = r.id.split(".")[0];
  if (k === "C12") return `${r.id} (${r.base})`;
  return `${r.id} ${LG_NOMBRE_MTD[k] || LG_NOMBRE_MTD[r.base] || ""}`.trim();
}

var LG_TIPO_LOCAL = "LOCAL/OFICINA (NO LPC)", LG_MAX_LOCAL = 5;  // desplegable del CIE oficial; filas del bloque de la pág. 5
var LG_AVISO_LOCAL = "SUPUESTO, no es norma (pág. 5 del impreso del MTD, modelo de la Comunidad según la ITC-BT-04 apdo. 2.2): los circuitos del local van al bloque «Instalaciones industriales» (máx. 5). Justificación: analogía con la GUÍA-BT-04 pág. 5 («Previsión de cargas en instalaciones industriales, agrarias o de servicios»); el impreso de Madrid no tiene tabla para locales (confirmarlo con la EICI). Ese bloque no tiene casilla de nombre: el nombre de cada circuito figura solo en el unifilar.";
var LG_AVISO_PINST = "SUPUESTO, no es norma: Potencia instalada = U × In del PIA en cada circuito (pág. 5) y del IGA en la derivación individual (pág. 4). Justificación: costumbre del MTD firmado y legalizado (caso Senda) y analogía con la ITC-BT-52 Tabla 1 (potencias instaladas normalizadas = U × In); el impreso de Madrid (ITC-BT-04 apdo. 2.2) no la define";
var LG_AVISO_LOC_DI = "SUPUESTO, no es norma (págs. 3 y 4): «Tipo» de la derivación individual = «LOC». Justificación: casilla de texto libre del impreso de Madrid (ITC-BT-04 apdo. 2.2), sin lista de códigos; misma convención que «VIV» del MTD firmado.";
function lgArriba(x, d) { const k = 10 ** d; return Math.ceil(Math.round(x * k * 1e6) / 1e6) / k; }
function lgAbajo(x, d) { const k = 10 ** d; return Math.floor(Math.round(x * k * 1e6) / 1e6) / k; }
// N1 (7.ª revisión): potencia de cálculo de un circuito tal como se imprime en la pág. 5 (kW, 2 decimales hacia arriba) y
// suma de esas potencias impresas (kW, 2 decimales). El inspector de la EICI suma lo que ve impreso en la pág. 5 y lo compara
// con la prevista impresa de las págs. 2, 3 y 4; el generador hace la misma comprobación (madrid_mtd.
// _prevista_y_circuitos_local, sobre los valores que llegan). En un local la prevista sale de esta suma (render.js).
function lgPcalcKW(P) { return lgArriba(P / 1000, 2); }
// M2 (8.ª revisión): si la carga del circuito es exactamente la del PIA (P ≤ U·In, p. ej. recarga trifásica de 16 A =
// 11.085,1 W), redondear hacia arriba la imprimiría por encima de su admisible, que va hacia abajo (11,09 frente a
// 11,08 kW en la misma fila). Se escribe como la admisible, igual que la prevista de vivienda = potencia del IGA.
function lgPcalcFila(r) {
  const p = lgPcalcKW(r.P);
  if (r.In == null) return p;
  const admW = (r.fases === 3 ? Math.sqrt(3) * 400 : 230) * r.In, adm = lgAbajo(admW / 1000, 2);
  return r.P <= admW + 1e-6 && p > adm ? adm : p;
}
function lgSumaKW(kws) { return Math.round(kws.reduce((a, v) => a + v, 0) * 100) / 100; }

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
  const out = { tecnica: {}, instalacion: {}, pendientes: [], avisos: [], errores: [], dist: $("dist") ? $("dist").value : "", viv: !!(U && U.viv), grado: U ? U.grado : null };
  if (!U) { out.errores.push("el asistente aún no ha calculado"); return out; }
  const tension = U.fases === 3 ? 400 : 230;
  // R1 (5.ª revisión): con un dato que falta (medida de una estancia, superficie útil o del local, potencia de un circuito
  // del que sale la prevista…) los números que dependen de él no son datos: no se envía. Es lo mismo que pinta la página
  // en «Falta:» (render.js).
  if (U.falta && U.falta.length) out.errores.push(`Faltan datos: ${U.falta.join("; ")}. Los cálculos que dependen de ellos (ITC-BT-25 apdo. 4 y Tabla 2; ITC-BT-10 apdo. 2.1.2 y apdo. 3.3) no valen: no se envía.`);
  // H1 (6.ª revisión): local con la prevista escrita menor que la suma de sus circuitos (render.js, ITC-BT-10 apdo. 3.3)
  if (U.errPrev) out.errores.push(U.errPrev);
  // TASK-011 A: poder de corte que no cumple o dato no válido (render.js, cortocircuito()) → no se envía
  if (U.errCc && U.errCc.length) out.errores.push(...U.errCc.map((e) => `Cortocircuito: ${e}`));
  if (U.viv) {
    // ITC-BT-10 apdo. 2.1.2: superficie útil superior al umbral → electrificación elevada. analiza() ya lo aplica; esta
    // comprobación impide que una ficha con grado básico salga con más superficie útil que el umbral.
    out.superficie = U.S;
    const umb = T10G.superficie_util_umbral_m2;
    if (U.grado !== "ELEVADA" && U.S != null && U.S > umb)
      out.errores.push(`Grado básico con ${U.S} m² de superficie útil: con más de ${umb} m² útiles la electrificación es elevada (ITC-BT-10 apdo. ${T10G.apartado_corto}). No se envía.`);
  }
  if (!U.viv) {
    // Local u oficina: el generador pone los circuitos en el bloque «Instalaciones industriales» de la pág. 5 (5 filas)
    // cuando instalacion.tipo = «LOCAL/OFICINA (NO LPC)» y no hay grado de electrificación. SUPUESTO del generador
    // (madrid_mtd.SUPUESTO_LOCAL): el impreso no tiene tabla para locales; analogía con la Guía BT-04.
    out.instalacion_tipo = LG_TIPO_LOCAL; out.superficie = U.locPrev ? U.locPrev.S : null;
    const n = U.grupos.reduce((a, g) => a + g.c.length, 0);
    if (n > LG_MAX_LOCAL) out.errores.push(`Local u oficina con ${n} circuitos: la pág. 5 del MTD admite ${LG_MAX_LOCAL} (bloque «Instalaciones industriales») y la hoja anexa no está implementada. No se envía.`);
    out.avisos.push(LG_AVISO_LOCAL);
  }
  // potencia máxima admisible = la que permite el IGA (en vivienda coincide con la prevista; en local puede ser mayor)
  const Padm = (U.fases === 3 ? Math.sqrt(3) * 400 : 230) * U.iga;
  out.instalacion = { tension_v: tension, suministro: U.fases === 3 ? "Trifásico" : "Monofásico", potencia_max_kw: lgAbajo(Padm / 1000, 2) };
  if (U.viv) out.instalacion.grado_electrificacion = U.grado === "ELEVADA" ? "Elevada" : "Básica";
  // el método de la Guía BT-19 (B1…) no dice si el tubo es flexible, curvable o rígido: el código lo elige quien instala
  // predeterminado (indicación de Rosen 06/12/2026): el primer código compatible con el método del cálculo
  ponAuto("lg-tipo", (LG_COMPAT[U.metodo] || [])[0] || "");
  const tipoCirc = $("lg-tipo") ? $("lg-tipo").value : "", tipoAuto = esAuto("lg-tipo");
  if (!tipoCirc) out.errores.push("Elige la instalación de los circuitos (código del MTD) en el panel");
  else if (!(LG_COMPAT[U.metodo] || []).includes(tipoCirc))
    out.errores.push(`El código ${tipoCirc} no corresponde al método ${U.metodo} con que se han calculado los circuitos: cambia uno de los dos (compatibles: ${(LG_COMPAT[U.metodo] || []).join(", ") || "ninguno comprobado"}).`);
  else if (tipoAuto) out.avisos.push(`CRITERIO NEXELL (no REBT): código de instalación «${tipoCirc}» predeterminado (pág. 5); cámbialo si el tubo de la obra es otro. Justificación: es el primer código «en tubo» compatible con el método ${U.metodo} de la GUÍA-BT-19 Tabla A (empotrado en tubo flexible, el habitual en vivienda).`);
  else out.avisos.push(`SUPUESTO, no es norma (código de instalación, pág. 5): «${tipoCirc}» elegido en el panel por quien instala. Justificación: el método ${U.metodo} de la GUÍA-BT-19 Tabla A no distingue tubo flexible, curvable o rígido; su compatibilidad con el método es criterio del asistente (códigos «en tubo»), sin instrucción oficial.`);
  const dosDec = (x) => x != null && Math.abs(x * 100 - Math.round(x * 100)) > 1e-9;
  // H07V-K (450/750 V) es unipolar en tubo: solo vale para A1/B1 con PVC
  const cable075 = U.ais === "PVC" && (U.metodo === "A1" || U.metodo === "B1");
  // circuitos en el orden de los grupos diferenciales (el cuadro los cita por posición)
  const orden = U.grupos.flatMap((g) => g.c);
  const circuitos = orden.map((r) => {
    const U_V = r.fases === 3 ? 400 : 230, nom = lgNombre(r, U.viv), c = { U_V, material: "Cu" };
    if (nom && String(nom).trim()) c.nombre = String(nom).trim(); else out.pendientes.push(`${r.id}: sin nombre (escríbelo en la tabla de circuitos)`);
    if (tipoCirc) c.tipo_instalacion = tipoCirc;
    // H3 (6.ª revisión): un «err» del circuito (p. ej. C11 > 2.300 W, nota 4) bloquea sea cual sea el estado: con la
    // longitud sin escribir el estado es PENDIENTE y el error no puede perderse. Lo que además falte, va a pendientes.
    if (r.err) out.errores.push(`${r.id}: NO CUMPLE (${r.err})`);
    else if (r.est === "NO CUMPLE") out.errores.push(`${r.id}: NO CUMPLE (${r.motivo || ""})`);
    // TASK-010 · CRITERIO NEXELL (no REBT): longitud no verosímil en unifamiliar → no se envía (ERROR > 3·L_vivienda); el aviso
    // y el AVISO FUERTE del piso (v4, decisión de Rosen 06/12/2026) no bloquean y viajan a «_avisos»
    if (r.errVer) out.errores.push(`${r.id}: NO VEROSÍMIL (${r.errVer})`);
    // TASK-011 B: la confirmación es un motivo concreto por circuito (cubierta, terraza, trastero, garaje u otro con texto)
    // MAYOR-3 (revisión TASK-011): el motivo es opcional y nunca bloquea; viaja con el aviso, o «motivo no indicado»
    if (r.avisoVer) { const mo = r.confirmar ? motivoDe(r.id, r.L) : null;
      out.avisos.push(`${r.id}: ${r.avisoVer}${r.confirmar ? (mo ? ` Motivo declarado por quien instala: ${mo}.` : " Motivo no indicado (opcional).") : ""}`); }
    if (r.bornes) out.avisos.push(`${r.id}: ${r.bornes}`);
    if (!conforme(r.est) && r.est !== "NO CUMPLE" && r.est !== "NO VEROSÍMIL") out.pendientes.push(`${r.id}: ${r.motivo || r.est}`);
    if (r.aviso) out.avisos.push(`${r.id}: ${r.aviso}`);
    if (r.P != null) c.P_calc_kW = lgPcalcFila(r);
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
  out.tecnica.cuadro = {
    sobretensiones: { aplica: true, tipo: "T2", polos: U.fases === 3 ? 4 : 2 },
    // polos como los dibuja el propio asistente (render.js): 4 si la instalación o el circuito son trifásicos
    diferenciales: (() => { let i = 0; return U.grupos.map((g) => ({ in_a: g.In, sensibilidad_ma: 30, polos: lgPolosDif(U, g),
      circuitos: g.c.map(() => ++i) })); })(),
  };
  out.tecnica.protecciones = { iga_a: U.iga, diferencial: true, diferencial_in_a: U.grupos.length ? U.grupos[0].In : null, diferencial_sensibilidad_ma: 30 };
  if (U.grupos.some((g) => g.claseA)) out.avisos.push("Diferencial de la recarga: clase A (ITC-BT-52 apdo. 6.1). El unifilar del MTD no rotula la clase: indicarla a mano o en la memoria.");
  if (U.grupos.some((g) => g.In !== U.grupos[0].In)) out.avisos.push("Diferenciales de distinto calibre: el CIE recoge el primero; el resto va en el MTD (ITC-BT-04 apdo. 2.2) y el unifilar.");
  if (conforme(U.di.est)) out.tecnica.di = { seccion_mm2: U.di.s, material: "Cu", numero: 1 };
  else if (U.di.est === "NO CUMPLE") out.errores.push(`Derivación individual: NO CUMPLE (${U.di.motivo})`);
  else out.pendientes.push(`Derivación individual: ${U.di.motivo || U.di.est}`);
  paginas234(U, out);
  if (circuitos.some((c) => c.P_inst_kW != null) || out.tecnica.enlace) out.avisos.push(LG_AVISO_PINST);
  // criterios e incertidumbres del cálculo: las mismas cadenas que pinta la página en sus avisos (render.js)
  out.avisos.push(...U.criterio);
  return out;
}

function lgPolosDif(U, g) { return (g.c[0] && g.c[0].fases === 3 ? 3 : U.fases) === 3 ? 4 : 2; }

// Págs. 2–4 del MTD (instalación de un solo usuario). Datos de obra que el asistente no calcula (poder de corte del
// IGA, fusibles de la caja, ubicación del equipo de medida) se escriben en el panel; vacíos → PENDIENTE en el MTD.
// Local u oficina: ITC-BT-10 apdo. 3.3 (BOE-A-2002-18099, texto consolidado, última actualización 03/09/2025,
// consultado 05/12/2026): «Se calculará considerando un mínimo de 100 W por metro cuadrado y planta, con un mínimo por
// local de 3450 W a 230 V y coeficiente de simultaneidad 1.» (los mismos valores imprime la pág. 2 del impreso de Madrid
// en las filas «Local Comerc.» y «Oficinas»; render.js los usa para la prevista). Es un MÍNIMO: una prevista menor que
// máx(100 W/m² × superficie, 3.450 W) es un ERROR que bloquea el envío. X = 100 W/m² solo si la prevista sale de esa
// regla Y si X·Y/1000 coincide exactamente con el total escrito (2 decimales): con el mínimo de 3.450 W, la suma de los
// circuitos, la potencia escrita o una superficie cuyo X·Y/1000 tenga más de 2 decimales, la fórmula del impreso
// N·[Z+(X·Y)/1000] no daría el total escrito → X en blanco y aviso. Los valores (W/m², mínimo por local) salen de la
// tabla del generador nexell/regulations/rebt/itc_bt_10_apdo3_4_minimos.json, inyectada al compilar (T10L, consts.js).
function lgNum(id) { const v = $(id) ? $(id).value.trim().replace(",", ".") : ""; return v === "" ? null : Number(v); }
function paginas234(U, out) {
  out.pendientes.push("Presupuesto (pág. 2): no lo calcula el asistente");
  const di = U.di, tension = U.fases === 3 ? 400 : 230, polos = U.fases === 3 ? 4 : 2;
  // potencia máxima admisible = la del IGA (hacia abajo). Prevista: en vivienda ES la del IGA (abajo, ver cabecera);
  // en local es una carga (hacia arriba).
  const kWadm = lgAbajo((U.fases === 3 ? Math.sqrt(3) * 400 : 230) * U.iga / 1000, 2);
  const kW = U.viv ? lgAbajo(U.Pprev / 1000, 2) : lgArriba(U.Pprev / 1000, 2);
  if (!U.viv && kW > kWadm) out.errores.push(`Potencia prevista ${kW} kW mayor que la admisible del IGA ${kWadm} kW: sube el IGA.`);
  // N1 (7.ª revisión): en un local, la prevista impresa (págs. 2, 3 y 4) no puede ser menor que la suma de las potencias de
  // cálculo impresas en la pág. 5. render.js ya la calcula así (y errPrev cubre la escrita a mano); esto es la última
  // barrera sobre la ficha que sale, con los mismos valores que la ficha lleva.
  const sumC = lgSumaKW((out.tecnica.circuitos || []).map((c) => c.P_calc_kW).filter((v) => typeof v === "number" && Number.isFinite(v)));
  if (!U.viv && !U.errPrev && kW < sumC - 1e-9)
    out.errores.push(`Potencia prevista ${kW} kW (págs. 2, 3 y 4) menor que la suma de las potencias de cálculo de los circuitos impresas en la pág. 5, ${sumC} kW (ITC-BT-10 apdo. ${T10L.apartado_corto}, coeficiente de simultaneidad 1). No se envía.`);
  if (!U.viv) {
    const S = U.locPrev && U.locPrev.S ? U.locPrev.S : 0, Wmin = Math.max(T10L.W_m2 * S, T10L.minimo_W), w = (x) => Math.round(x * 100) / 100;
    if (U.Pprev < Wmin - 1e-9)
      out.errores.push(`Potencia prevista ${w(U.Pprev)} W menor que el mínimo de la ITC-BT-10 apdo. ${T10L.apartado_corto} (${T10L.W_m2} W por metro cuadrado y planta${S ? ` × ${S} m² = ${w(T10L.W_m2 * S)} W` : ""}, con un mínimo por local de ${miles(T10L.minimo_W)} W): ${w(Wmin)} W como mínimo. No se envía.`);
  }
  const dosDec = (x) => x != null && Math.abs(x * 100 - Math.round(x * 100)) > 1e-9;
  // BLOQUEANTE-1 (revisión TASK-011): sin poder de corte escrito, el del motor (mínimo exigido, render.js/cortocircuito()).
  // Nunca se envía en blanco; el valor y su cita viajan en «_avisos».
  // MAYOR-N1 (2.ª revisión): a la ficha solo va el poder de corte del aparato que escribe quien instala; el requisito mínimo
  // («≥ X kA») viaja como aviso y como pendiente, nunca como característica de un aparato.
  const pdcEscrito = esAuto("lg-pdc") ? null : lgNum("lg-pdc"), pdcMin = U.cc && U.cc.igaMinimo_kA != null ? U.cc.igaMinimo_kA : null;
  // predeterminados (indicación de Rosen 06/12/2026): fusibles = los que fija la distribuidora si el asistente los conoce;
  // ubicación del equipo de medida según el tipo de suministro (ITC-BT-16 apdos. 2.1 y 2.2)
  const fusAsis0 = /^(\d+) A/.exec(U.caja && U.caja.fusible || "");
  ponAuto("lg-fus", fusAsis0 ? fusAsis0[1] : "");
  ponAuto("lg-ubic", U.tipo === "edif" ? "centralizacion_modular" : "cpm_armario_fachada");
  const fusAuto = esAuto("lg-fus") && fusAsis0 != null, ubicAuto = esAuto("lg-ubic");
  const pdc = pdcEscrito, fus = esAuto("lg-fus") ? (fusAsis0 ? Number(fusAsis0[1]) : null) : lgNum("lg-fus"), ubic = $("lg-ubic") ? $("lg-ubic").value : "";
  if (fusAuto) out.avisos.push(`Fusibles predeterminados: ${fus} A, los que fija la distribuidora (${U.caja.base}; ${U.tipo === "edif" ? "ITC-BT-16 apdos. 1 y 2.2" : "ITC-BT-13 apdo. 2.2"}).`);
  if (ubic && ubicAuto) out.avisos.push(`CRITERIO NEXELL (no REBT): ubicación del equipo de medida «${$("lg-ubic").selectedOptions[0].text}» predeterminada (pág. 3); cámbiala si es otra. Justificación: ITC-BT-16 apdo. ${U.tipo === "edif" ? "2.2 (colocación concentrada; modular o en panel lo decide la obra)" : "2.1 (un solo usuario: caja de protección y medida)"}.`);
  const difIn = U.grupos.length ? U.grupos[0].In : null, aisl = lgAislDI(di.met, di.ais);
  if (pdc == null && pdcMin == null) out.pendientes.push("Poder de corte del IGA: sin la derivación individual calculada no hay requisito (GUÍA-BT-ANEXO 3); escribe el del aparato en el panel (pág. 3)");
  else if (pdc == null) { out.pendientes.push(`Poder de corte del IGA (pág. 3): escribe el del aparato instalado; mínimo requerido ≥ ${pdcMin} kA`);
    out.avisos.push(`Poder de corte mínimo requerido del IGA: ≥ ${pdcMin} kA (ITC-BT-17 apdo. 1.3: 4.500 A como mínimo; método simplificado de la GUÍA-BT-ANEXO 3). No es la característica de un aparato: el MTD lleva el poder de corte del IGA instalado cuando se escribe.`); }
  if (fus == null) out.pendientes.push("Fusibles de la CPM/CGP: escríbelos en el panel (págs. 3 y 4)");
  const fusAsis = /^(\d+) A/.exec(U.caja && U.caja.fusible || "");
  if (fus != null && fusAsis && Number(fusAsis[1]) !== fus) out.errores.push(`Fusibles: escribes ${fus} A y la distribuidora fija ${fusAsis[1]} A (${U.caja.fusible}).`);
  if (dosDec(di.L)) out.errores.push(`Derivación individual: longitud ${di.L} m con más de 2 decimales`);
  if (!ubic) out.pendientes.push("Ubicación del equipo de medida: elígela en el panel (pág. 3)");
  if (!U.viv) {
    // pág. 2 — un local u oficina (N = 1). Tipo de la fila y potencia de otros sistemas (Z): no los da el asistente.
    const tabla = $("lg-loc") ? $("lg-loc").value : "", lp = U.locPrev || {};
    if (!tabla) out.errores.push("Local: elige en el panel si es local comercial u oficina (tabla de la previsión de cargas, pág. 2).");
    const fila = { N: 1 };
    if (lp.S) { if (dosDec(lp.S)) out.errores.push(`Superficie del local ${lp.S} m² con más de 2 decimales`); fila.Y_m2 = lp.S; }
    else out.pendientes.push("Superficie del local (pág. 2): escríbela en «Circuitos del local»");
    const xy = lp.S ? T10L.W_m2 * lp.S / 1000 : null;
    if (lp.origen === "porM2" && Math.abs(xy - kW) < 1e-9) fila.X_W_m2 = T10L.W_m2;
    else if (lp.origen === "porM2") out.avisos.push(`Pág. 2: X·Y/1000 = ${T10L.W_m2} × ${lp.S} / 1000 = ${Math.round(xy * 1e6) / 1e6} kW no coincide con el total escrito ${kW} kW (2 decimales, hacia arriba): la casilla «Potencia real cálculo (X)» se deja en blanco para que la fórmula del impreso N·[Z+(X·Y)/1000] no dé otro total.`);
    else out.avisos.push(`Pág. 2: la potencia prevista (${kW} kW) sale de ${{ usuario: "la que has escrito", suma: "la suma de los circuitos", minimo: `el mínimo de ${miles(T10L.minimo_W)} W por local` }[lp.origen] || "otro criterio"}, no de ${T10L.W_m2} W/m² × superficie: la casilla «Potencia real cálculo (X)» se deja en blanco.`);
    fila.total_kW = kW;
    if (tabla) out.tecnica.prevision_cargas = { [tabla]: [fila], carga_locales_D_kW: kW, carga_total_lga_kW: kW };
  } else if (U.tipo === "unif") {
    // pág. 2 — solo vivienda unifamiliar: coeficiente de simultaneidad de la ITC-BT-10 Tabla 1 para 1 vivienda.
    // Una vivienda unifamiliar no tiene servicios generales de edificio (B = 0). Tarifa nocturna y tipo de vivienda no
    // los pregunta el asistente: se dejan en blanco.
    const tabla = U.grado === "ELEVADA" ? "viviendas_elevada" : "viviendas_basica", coef = T10.tabla["1"];
    out.tecnica.prevision_cargas = { [tabla]: [{ P_max_prevista_kW: kW, n_viviendas: 1 }],
      viviendas: { media_kW: kW, coeficiente: coef, carga_kW: lgArriba(kW * coef, 2) },
      carga_viviendas_A_kW: lgArriba(kW * coef, 2), sg: { total_kW: 0 }, carga_servicios_generales_B_kW: 0, carga_total_lga_kW: lgArriba(kW * coef, 2) };
  } else out.pendientes.push("Previsión de cargas del edificio (pág. 2): no la calcula el asistente");
  if (!conforme(di.est)) return;  // sin derivación calculada no hay págs. 3 y 4
  const duV = lgArriba(di.du * tension / 100, 2), sum = {};
  if (U.fases === 1) sum.monofasicos = 1;
  else if (U.Pprev <= 15000) sum.trif_hasta_15kW = 1;
  else if (U.Pprev <= 43600) sum.trif_15_43_6kW = 1;
  else sum.trif_mas_43_6kW = 1;
  // «Tipo» de la derivación: texto libre en el impreso (sin lista de códigos). VIV como en el MTD firmado (Senda);
  // LOC para local u oficina (abreviatura, misma convención).
  const tipoDI = U.viv ? "VIV" : "LOC";
  if (!U.viv) out.avisos.push(LG_AVISO_LOC_DI);
  const rt = { suministros: sum,
    derivaciones: [{ tipo: tipoDI, numero: 1, P_max_prevista_kW: kW, P_max_adm_kW: kWadm, fases: U.fases, seccion_mm2: di.s, material: "Cu",
      tipo_aislamiento: aisl, caida_max_V: duV, ...(fus != null ? { fusible_A: fus } : {}) }],
    dispositivos: [{ derivacion_tipo: tipoDI, fases: U.fases, seccion_mm2: di.s, iga_polos: polos, iga_in_a: U.iga,
      ...(pdc != null ? { iga_poder_corte_ka: pdc } : {}), dif_polos: U.grupos.length ? lgPolosDif(U, U.grupos[0]) : polos, dif_in_a: difIn, dif_sensibilidad_ma: 30 }] };
  if (ubic) rt.ubicacion = { [ubic]: true };
  out.tecnica.resumen_tecnico = rt;
  // pág. 4 — fila de la derivación individual en el bloque de su grado (vivienda) o en «Locales comerciales / oficinas».
  // P. total instalada = U × In del IGA (= admisible), mismo SUPUESTO que en los circuitos (LG_AVISO_PINST).
  const nc = U.fases === 3 ? 5 : 3;
  const bloque = U.viv ? (U.grado === "ELEVADA" ? "elevada" : "basica") : "locales_oficinas";
  out.tecnica.enlace = { [bloque]: [{ P_calc_kW: kW, U_V: tension, I_calc_A: lgArriba(di.ib, 0),
    conductores_seccion: `${nc} x ${ns(di.s)}`, material: "Cu", U0U_kV: aisl, tipo_instalacion: LG_TIPO_DI[di.met],
    diametro_tubo_mm: di.tubo, n_tubos: 1, L_max_m: di.L, dU_max_V: duV, P_max_adm_kW: kWadm, P_inst_kW: kWadm,
    ...(fus != null ? { fusible_A: fus } : {}), IGA_A: U.iga, diferencial_A: difIn }] };
}

// La ficha del formulario del cliente (datos-legalizacion.html) trae la superficie de su casilla «Superficie útil (m²)».
// Ese formulario es el único que escribe _cliente.enviado (fecha ISO) y _cliente.acepta_privacidad = true: con las dos,
// la superficie de la ficha se toma como útil. Sin ellas (ficha hecha a mano u otro origen) no consta → aviso, no error.
function lgSupUtil(f) {
  const c = f && f._cliente;
  return c != null && typeof c === "object" && c.acepta_privacidad === true && typeof c.enviado === "string" && !Number.isNaN(Date.parse(c.enviado));
}
// Une la ficha del cliente con la parte técnica. Una discrepancia con lo que dijo el cliente bloquea el envío.
function lgDistFicha(d) { return LG_DIST[String(d).trim().slice(0, 4)] || "otra"; }
// H2 (6.ª revisión): instalacion.superficie_m2 con la misma regla que el generador (madrid_mtd.superficie_m2): ausente
// (null o "") → null; si no, número finito y no negativo. Un texto (también «95»), un booleano o una lista son un error
// y no se convierten: el generador los rechaza y la ficha no puede salir de aquí.
function lgSupFicha(v) {
  if (v == null || v === "") return { v: null };
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return { error: `instalacion.superficie_m2: la ficha trae ${JSON.stringify(v)}; debe ser un número finito ≥ 0 en m², sin comillas ni unidad (misma regla que el generador; dato de la ITC-BT-10 apdo. 2.1.2 y apdo. 3.3). Corrige la ficha.` };
  return { v };
}
function lgUnir(ficha, T) {
  const errores = [...T.errores], ignorados = [], avisos = [], f = {}, fi = ficha.instalacion;
  if (fi == null) avisos.push("La ficha no trae «instalacion»: suministro, tensión y potencia salen solo del cálculo, sin confirmar por el cliente.");
  else {
    const sup = lgSupFicha(fi.superficie_m2);
    if (sup.error) errores.push(sup.error);
    // distribuidora: la de la ficha debe ser la elegida en el cálculo (fusibles, caja y criterio de la DI dependen de ella)
    if (fi.distribuidora != null && fi.distribuidora !== "" && lgDistFicha(fi.distribuidora) !== T.dist)
      errores.push(`instalacion.distribuidora: el cliente indicó «${fi.distribuidora}» y el cálculo está hecho para «${T.dist}». Corrige el cálculo o la ficha.`);
    // tipo: con un cálculo de vivienda, la ficha dice VIVIENDA; con uno de local, «LOCAL/OFICINA (NO LPC)» (el único
    // tipo con el que el generador pone los circuitos en la pág. 5; los emplazamientos especiales no son locales)
    if (fi.tipo != null && fi.tipo !== "" && T.viv && String(fi.tipo).trim().toUpperCase() !== "VIVIENDA")
      errores.push(`instalacion.tipo: el cliente indicó «${fi.tipo}» y el cálculo es de vivienda. Corrige el cálculo o la ficha.`);
    if (fi.tipo != null && fi.tipo !== "" && !T.viv && String(fi.tipo).split(/\s+/).filter(Boolean).join(" ").toUpperCase() !== LG_TIPO_LOCAL)
      errores.push(`instalacion.tipo: el cliente indicó «${fi.tipo}» y el cálculo es de local u oficina («${LG_TIPO_LOCAL}»). Corrige el cálculo o la ficha.`);
    // superficie: la de la pág. 1 (ficha) y la de la previsión de la pág. 2 (cálculo del local) deben coincidir
    if (!T.viv && sup.v != null && sup.v !== T.superficie)
      errores.push(`instalacion.superficie_m2: el cliente indicó ${fi.superficie_m2} m² y el cálculo del local usa ${T.superficie ?? "—"} m² (mínimo por superficie de la ITC-BT-10 apdo. 3.3). Corrige el cálculo o la ficha.`);
    // vivienda (R2, 5.ª revisión): la superficie útil del asistente fija el grado (ITC-BT-10 apdo. 2.1.2). Si la ficha es
    // del formulario del cliente (su casilla es «Superficie útil (m²)»), las dos son útiles: si difieren → error. Si no
    // consta que lo sea, no se sabe si es útil o construida → aviso. Superficie útil vacía: ya bloquea (R1, «falta»).
    if (T.viv && sup.v != null && T.superficie != null && !(Math.abs(sup.v - T.superficie) < 1e-9)) {
      const umb = T10G.superficie_util_umbral_m2, ap = `ITC-BT-10 apdo. ${T10G.apartado_corto}`;
      if (lgSupUtil(ficha))
        errores.push(`instalacion.superficie_m2: el cliente indicó una superficie útil de ${fi.superficie_m2} m² (formulario del cliente, casilla «Superficie útil») y el cálculo usa ${T.superficie} m² útiles (la superficie útil fija el grado, ITC-BT-10 apdo. 2.1.2). Corrige el cálculo o la ficha.`);
      else avisos.push(`instalacion.superficie_m2: la ficha indica ${fi.superficie_m2} m² y el cálculo usa ${T.superficie} m² útiles. No consta que la ficha venga del formulario del cliente: no se sabe si su superficie es útil o construida (la útil fija el grado, ITC-BT-10 apdo. 2.1.2). Compruébalo antes de firmar; si es útil, corrige el cálculo o la ficha${T.grado === "BASICA" && sup.v > umb ? ` (con más de ${umb} m² útiles la electrificación es elevada, ${ap})` : ""}.`);
    }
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
  if (T.instalacion_tipo) {
    if (f.instalacion.tipo == null || f.instalacion.tipo === "")
      avisos.push(`La ficha no trae el tipo de instalación: se envía «${T.instalacion_tipo}» según el cálculo (local u oficina), sin confirmar por el cliente.`);
    // siempre el valor canónico del desplegable del CIE (la ficha puede traerlo con otros espacios o en minúsculas;
    // si trae otro tipo, ya hay un error y no se envía)
    f.instalacion.tipo = T.instalacion_tipo;
  }
  for (const k of LG_TECNICAS) if (T.tecnica[k]) f[k] = T.tecnica[k];
  const J = { ficha: f, errores, ignorados, avisos };
  f._avisos = lgAvisos(T, J);
  return J;
}

// Avisos que muestra el panel (salvo errores y pendientes) = los que viajan en «_avisos» de la ficha enviada.
function lgIgnorados(J) { return J.ignorados.length ? ["No se usa de la ficha del cliente (no lo rellena él): " + J.ignorados.join(", ")] : []; }
function lgAvisos(T, J) { return [...lgIgnorados(J), ...J.avisos, ...T.avisos]; }

function lgReferencia(f) {
  const t = f.titular || {}, e = f.emplazamiento || {};
  const nom = t.tipo_persona === "juridica" ? t.nombre : [t.nombre, t.apellido1, t.apellido2].filter(Boolean).join(" ");
  return [[e.tipo_via, e.via, e.numero].filter(Boolean).join(" "), nom].filter(Boolean).join(" - ").slice(0, 80);
}

function pintaLegal() {
  const out = $("lg-out"), btn = $("lg-enviar");
  if (!out) return;
  if ($("lg-locwrap")) $("lg-locwrap").style.display = ULTIMO && !ULTIMO.viv ? "" : "none";
  if (!LG_FICHA) { out.innerHTML = '<p class="hint">Sin ficha cargada.</p>'; btn.disabled = true; return; }
  const T = fichaTecnica(ULTIMO), J = lgUnir(LG_FICHA, T);
  // data-k: e = error, p = pendiente, a = aviso (los «a» viajan en «_avisos» de la ficha enviada)
  const li = (a, c, k) => a.map((x) => `<li class="${/(^|: )AVISO FUERTE ·/.test(x) ? "f" : c}" data-k="${k}">${esc(x)}</li>`).join("");  // v4: destacado
  out.innerHTML = `<p class="note"><b>${esc(lgReferencia(LG_FICHA) || LG_NOMBRE)}</b> · ${T.tecnica.circuitos ? T.tecnica.circuitos.length : 0} circuitos · IGA ${ULTIMO ? ULTIMO.iga : "—"} A</p>
    <ul class="finds">${li(J.errores, "e", "e")}${li(lgIgnorados(J), "w", "a")}${li(J.avisos, "w", "a")}${li(T.pendientes, "w", "p")}${li(T.avisos, "i", "a")}</ul>`;
  btn.disabled = J.errores.length > 0;
  btn.title = J.errores.length ? "Hay discrepancias o circuitos que no cumplen" : "";
}

["lg-tipo", "lg-pdc", "lg-fus", "lg-ubic", "lg-loc"].forEach((id) => $(id).addEventListener("input", pintaLegal));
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
  if (typeof i.superficie_m2 === "number" && Number.isFinite(i.superficie_m2) && i.superficie_m2 > 0) $("sloc").value = String(i.superficie_m2);  // local (H2: solo un número)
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

// Panel interno: solo con la dirección …#interno. La clave no está en la página.
// Auditoría P0 (06/12/2026): la clave de generación NO se guarda en el navegador (ni localStorage, ni sessionStorage, ni
// cookies); se escribe en cada generación y el campo se vacía tras un envío correcto. Una clave guardada por versiones
// anteriores se borra al cargar, sin leerla ni usarla. La comprobación de verdad es la del servidor (Make).
var LG_INTERNO = location.hash === "#interno";
const LG_CLAVE_ANTIGUA = "nexell_clave_generar";
for (const st of ["localStorage", "sessionStorage"]) { try { window[st].removeItem(LG_CLAVE_ANTIGUA); } catch (e) { /* sin almacenamiento: nada que borrar */ } }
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
    $("lg-clave").value = "";  // Auditoría P0: la clave no se conserva; se escribe en la próxima generación
    // R10 (5.ª revisión): lo enviado lleva supuestos y avisos; quien firma los revisa antes de firmar
    const av = J.ficha._avisos || [], nSup = av.filter((a) => /SUPUESTO/.test(a)).length;
    est.textContent = "Enviado. La carpeta de la obra (CIE, MTD con unifilar y estado) aparecerá en Drive en un par de minutos; si falta algún dato, figura en estado.json. "
      + (av.length ? `Revisa antes de firmar los ${av.length} avisos que viajan con la ficha («_avisos»)${nSup ? `, ${nSup} de ellos SUPUESTOS` : ""}: son los de este panel.` : "Sin avisos ni supuestos que revisar.");
  } catch (e) { est.textContent = "No se pudo enviar: " + e.message; }
  finally { pintaLegal(); }
};
// TASK-011: recalcula una vez con legal.js cargado (predeterminados del panel que dependen de LG_COMPAT)
todo();
