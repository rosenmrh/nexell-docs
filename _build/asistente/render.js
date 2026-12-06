// ---------- tabla de circuitos ----------
const EST_B = { OK: "ok", "OK CON AVISO": "warn", "NO CUMPLE": "err", "NO VEROSÍMIL": "err", "OK CON AVISO FUERTE": "fuerte", "SIN DATO": "warn", PENDIENTE: "pend",
  [CLC]: "parc", [CLC + " CON AVISO"]: "warn", [CLC + " CON AVISO FUERTE"]: "fuerte" };  // AUD-003
// AUD-003: lo no comprobado de una fila (o de la DI), legible y con sus citas; viaja a la página, al informe y a «_avisos»
const noCompTxt = (id, x) => `${id} · ${x.est}. Sin comprobar: ${x.noComp.join("; ")}.`;
// L máx. del circuito con la sección adoptada: la menor entre ΔU y cortocircuito (TASK-010)
// N-3: el método gráfico de la GUÍA-BT-22 aplica 0,8·U en el ORIGEN DEL CIRCUITO; la GUÍA-BT-ANEXO 3 pone el 0,8 en el inicio
// de la instalación del usuario (antes de la DI). Con derivaciones individuales largas la L máx. por cortocircuito puede ser optimista.
const LCC_ORIGEN = "L máx. por cortocircuito: el método de la GUÍA-BT-22 aplica el 0,8·U en el origen del circuito (cuadro); la GUÍA-BT-ANEXO 3 lo aplica en el inicio de la instalación del usuario, antes de la derivación individual. Con derivaciones individuales largas la L máx. por cortocircuito puede salir optimista: no se descuenta la resistencia de la DI.";
const lmaxTxt = (r) => (r.lmax != null ? nf(r.lmax, 0) : "—");
const lmaxTit = (r) => (r.lmax != null ? `ΔU: ${nf(r.lmax_du, 1)} m · cortocircuito (curva ${r.curva}, Im ${nf(r.im)} A): ${nf(r.lmax_cc, 1)} m` + (r.lver ? ` · verosímil (CRITERIO NEXELL): ${nf(r.lver.L_vivienda_m, 1)} m` : "") : "");
const tuboTxt = (r) => r.tubo ?? (r.tuboMotivo && r.tuboMotivo.startsWith("PENDIENTE") ? "PEND." : "—");
const nombreDe = (r) => r.nombre || NOMBRES[r.id.split(".")[0]] || NOMBRES[r.base] || "";
const polos = (f) => (f === 3 ? "4P" : "2P");
const CORTO = { C1: "Alumbrado", C2: "Tomas generales", C3: "Cocina y horno", C4: "Lavadora, lavavaj. y termo", C5: "Baño y aux. cocina", C6: "Alumbrado", C7: "Tomas generales",
  C8: "Calefacción", C9: "Climatización", C10: "Secadora", C11: "Domótica", C12: "Adicional", C13: "Recarga VE" };
const corto = (r) => (r.base === "C13" ? "Recarga VE" : r.nombre && !r.base ? r.nombre : CORTO[r.id.split(".")[0]] || CORTO[r.base] || nombreDe(r));
function pintaCircuitos(rows, viv) {
  $("ctab").innerHTML = `<thead><tr><th>Circ.</th><th>Uso</th>${viv ? '<th class="n">Pts</th>' : ""}<th class="n">P (W)</th><th class="n">PIA (A)</th><th class="n">L (m)</th>${viv ? '<th class="n">S mín</th>' : ""}<th class="n">S (mm²)</th><th class="n">ΔU (%)</th><th class="n" title="Longitud máxima con la sección adoptada: menor entre caída de tensión y cortocircuito">L máx.</th><th class="n">Tubo Ø</th><th>Estado</th></tr></thead><tbody>` +
    rows.map((r) => {
      const pin = r.editP ? `<input type="number" min="0" data-p="${r.base}" value="${potencias[r.base] ?? ""}" placeholder="W" title="Potencia total">` : r.P != null ? nf(r.P, 0) : "—";
      const c13 = r.base === "C13" ? ` <select data-c13="1" title="Interruptor de la recarga">${(r.fases === 3 ? C13T.trifasico_230_400V : C13T.monofasico_230V).map(([a, w]) => `<option value="${a}"${a === c13ia ? " selected" : ""}>${a} A · ${nf(w)} W</option>`).join("")}</select>` : "";
      const cls = r.est === "NO CUMPLE" ? "err" : r.est === "OK" || r.est === CLC ? "" : "warn";
      return `<tr class="${cls}"><td class="cid">${esc(r.id)}</td><td>${esc(nombreDe(r))}${r.base && r.id.startsWith("C12") ? ` <span class="hint">(${r.base})</span>` : ""}${c13}</td>${viv ? `<td class="n mono">${r.n ?? "—"}</td>` : ""}
        <td class="n mono">${pin}</td><td class="n mono">${r.In ?? "—"}</td><td class="n"><input type="number" min="0.5" step="0.5" data-len="${r.id}" value="${r.Lin ?? ""}" placeholder="m"></td>
        ${viv ? `<td class="n mono">${r.smin != null ? ns(r.smin) : "—"}</td>` : ""}<td class="n mono big">${r.s != null ? ns(r.s) : "—"}</td>
        <td class="n mono">${r.du != null ? nf(r.du, 2) : "—"}</td><td class="n mono" title="${esc(lmaxTit(r))}">${lmaxTxt(r)}</td><td class="n mono" title="${esc(r.tuboMotivo || "")}">${tuboTxt(r)}</td>
        <td><span class="b ${EST_B[r.est]}" title="${esc([r.err || r.errVer || r.motivo || r.aviso || r.avisoVer || "", r.noComp && r.noComp.length ? "Sin comprobar: " + r.noComp.join("; ") : ""].filter(Boolean).join(" · "))}">${r.est}</span></td></tr>`;
    }).join("") + "</tbody>";
}
$("ctab").addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.dataset.len) { largos[el.dataset.len] = el.value === "" ? null : Number(el.value); delete motivosL[el.dataset.len]; }  // MAYOR-3: otra longitud, otro motivo
  else if (el.dataset.p) potencias[el.dataset.p] = el.value === "" ? null : Number(el.value);
  else if (el.dataset.c13) { c13ia = Number(el.value); c13auto = false; }
  todo();
});

// ---------- motivo de las longitudes largas (TASK-011 B) ----------
// Un selector por circuito que pide confirmación (CRITERIO NEXELL): cubierta, terraza, trastero, garaje u otro (con texto).
function pintaMotivos(rows, tipo) {
  const pide = rows.filter((r) => r.confirmar);
  const prev = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.mott : null;
  $("lmotivos").innerHTML = pide.length ? `<p class="hint" style="margin:4px 0">Longitudes largas (CRITERIO NEXELL, no REBT): si quieres, indica por dónde sale el recorrido. Es opcional: no bloquea el envío y viaja a la ficha.</p>` +
    pide.map((r) => { const x = motivosL[r.id] && motivosL[r.id].L === r.L ? motivosL[r.id] : {}, ok = motivoDe(r.id, r.L) != null;
      return `<div class="g2 mot" style="margin:2px 0;align-items:center"><label class="f" for="mot-${esc(r.id)}">${esc(r.id)} · ${nf(r.L, 1)} m</label><div style="display:flex;gap:4px">
        <select id="mot-${esc(r.id)}" data-mot="${esc(r.id)}" data-l="${r.L}"><option value="">sin indicar</option>${Object.entries(MOTIVOS_LONG).map(([k, v]) => `<option value="${k}"${x.m === k ? " selected" : ""}>${v}</option>`).join("")}</select>
        ${x.m === "otro" ? `<input data-mott="${esc(r.id)}" data-l="${r.L}" maxlength="${MOTIVO_MAX}" value="${esc(x.t || "")}" placeholder="¿por dónde?">` : ""}<span class="b ${ok ? "ok" : "nrm"}">${ok ? "INDICADO" : "SIN INDICAR"}</span></div></div>`; }).join("") : "";
  if (prev) { const el = document.querySelector(`[data-mott="${prev}"]`); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
}
$("lmotivos").addEventListener("change", (ev) => { const id = ev.target.dataset.mot; if (id) { motivosL[id] = { ...(motivosL[id] || {}), m: ev.target.value, L: Number(ev.target.dataset.l) }; todo(); } });
$("lmotivos").addEventListener("input", (ev) => { const id = ev.target.dataset.mott; if (id) { motivosL[id] = { ...(motivosL[id] || {}), t: ev.target.value, L: Number(ev.target.dataset.l) }; todo(); } });

// ---------- sobretensiones: siempre en el cuadro ----------
function sobretensiones(rows, fases) {
  const aer = $("acom").value === "aer", irve = rows.some((r) => r.base === "C13"), base = [];
  if (aer) base.push("Transitorias obligatorias: alimentación por línea aérea (ITC-BT-23 apdo. 3.2).");
  if (irve) base.push(`Transitorias y temporales obligatorias en la recarga (ITC-BT-52 apdo. 6.4); temporales previstas para ${SOB.irve_temporales_max_fase_neutro_V} V fase-neutro.`);
  if (!aer && !irve) base.push("Situación natural (ITC-BT-23 apdo. 3.1): la norma no la exige. Se instala por criterio Nexell, no es norma. Justificación: proteger los equipos; nivel de protección según la ITC-BT-23 Tabla 1.");
  return { obligatoria: aer || irve, polos: fases === 3 ? "3P+N" : "1P+N", base,
    texto: `Protector combinado ${fases === 3 ? "3P+N" : "1P+N"}: transitorias tipo 2 + permanentes`,
    nivel: `Nivel de protección Up ≤ ${nf(SOB.tension_soportada_impulsos_230_400V_kV.II, 1)} kV (categoría II, ITC-BT-23 Tabla 1)` };
}

// ---------- símbolos (IEC 60617 simplificado) ----------
const SW = 'stroke="#111" stroke-width="1.4" fill="none"';
const ln = (x1, y1, x2, y2, o = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${SW} ${o}/>`;
const tx = (x, y, s, o = "") => `<text x="${x}" y="${y}" font-family="Inter,Arial,sans-serif" font-size="9.5" fill="#111" ${o}>${esc(s)}</text>`;
function symBreaker(x, y, h = 40) {
  return ln(x, y, x, y + 11) + ln(x - 4, y + 7, x + 4, y + 15) + ln(x + 4, y + 7, x - 4, y + 15) + ln(x, y + h - 11, x - 12, y + 13) + ln(x, y + h - 11, x, y + h);
}
function symDiff(x, y, h = 46) {
  return symBreaker(x, y, h - 8) + `<ellipse cx="${x}" cy="${y + h - 4}" rx="9" ry="3.6" ${SW}/>` + ln(x, y + h - 8, x, y + h) + ln(x - 9, y + h - 4, x - 15, y + h - 4) + ln(x - 15, y + h - 4, x - 15, y + 22, 'stroke-dasharray="2 2"') + ln(x - 15, y + 22, x - 7, y + 22, 'stroke-dasharray="2 2"');
}
function symFuse(x, y, h = 30) { return `<rect x="${x - 5}" y="${y}" width="10" height="${h}" ${SW}/>` + ln(x, y - 4, x, y + h + 4); }
function symSPD(x, y) {
  return `<rect x="${x - 11}" y="${y}" width="22" height="34" ${SW}/>` + `<polyline points="${x + 4},${y + 5} ${x - 4},${y + 17} ${x + 4},${y + 17} ${x - 4},${y + 29}" ${SW}/>` + `<polyline points="${x - 6},${y + 25} ${x - 4},${y + 29} ${x},${y + 26}" ${SW}/>`;
}
function symEarth(x, y) { return ln(x, y, x, y + 8) + ln(x - 10, y + 8, x + 10, y + 8) + ln(x - 6, y + 12, x + 6, y + 12) + ln(x - 2, y + 16, x + 2, y + 16); }
function slashes(x, y, k) { let s = ""; for (let i = 0; i < k; i++) s += ln(x - 5, y + i * 4 + 4, x + 5, y + i * 4 - 2); return s; }

// ---------- esquema unifilar ----------
function unifilarSVG(U) {
  const circs = U.grupos.flatMap((g) => g.c), n = Math.max(circs.length, 1), LM = 168, FX = 78, TY = 430, RH = 17, H = TY + RH * 7 + 34 + 112;
  const CW = Math.max(86, Math.min(130, (H * 1.45 - LM - 80) / n)), W = Math.max(900, LM + n * CW + 80);  // ocupa la hoja A4 apaisada
  let s = `<rect x="5" y="5" width="${W - 10}" height="${H - 10}" fill="#fff" stroke="#111" stroke-width="1.6"/>`;
  const nc = U.fases === 3 ? 5 : 3;
  // alimentación
  s += tx(FX - 12, 26, "RED DE DISTRIBUCIÓN · ACOMETIDA (ITC-BT-11, distribuidora)", 'font-weight="700"');
  s += ln(FX, 32, FX, 46) + symFuse(FX, 50) + tx(FX + 14, 60, U.caja.caja === "PENDIENTE" ? "CGP / CPM · PENDIENTE (distribuidora)" : U.caja.caja, 'font-weight="600"') + tx(FX + 14, 72, "Fusibles: " + U.caja.fusible, 'font-size="8.5"');
  s += ln(FX, 84, FX, 98) + `<rect x="${FX - 15}" y="98" width="30" height="20" ${SW}/>` + tx(FX, 112, "kWh", 'text-anchor="middle" font-size="8.5"') + tx(FX + 22, 112, "Equipo de medida");
  s += ln(FX, 118, FX, 172) + slashes(FX, 136, nc + 1);
  const d = U.di;
  s += tx(FX + 14, 138, d.s ? `Derivación individual ${nc}×${ns(d.s)} mm² Cu ${d.met === "B2" ? (d.ais === "XLPE" ? "RZ1-K 0,6/1 kV multiconductor" : "multiconductor 0,6/1 kV") : d.ais === "XLPE" ? "RZ1-K / H07Z1-K" : "H07Z1-K (AS)"}` : "Derivación individual · PENDIENTE", 'font-weight="600"');
  s += tx(FX + 14, 151, d.s ? `+ hilo de mando 1,5 mm² · tubo ${d.tubo != null ? `Ø ${d.tubo} mm` : "PENDIENTE"} · L = ${nf(d.L, 1)} m · ΔU = ${nf(d.du, 2)} %` : esc(d.motivo || ""));
  s += symBreaker(FX, 172) + tx(FX + 16, 190, `IGA ${polos(U.fases)} ${U.iga} A`, 'font-weight="700"') + tx(FX + 16, 202, "corte omnipolar");
  const xs = []; let x = LM;
  U.grupos.forEach((g) => { xs.push(x); x += g.c.length * CW; });
  const busEnd = U.grupos.length ? xs[xs.length - 1] + U.grupos[U.grupos.length - 1].c.length * CW / 2 : FX + 40;
  s += ln(FX, 212, FX, 232) + `<line x1="${FX}" y1="232" x2="${busEnd}" y2="232" stroke="#111" stroke-width="2.6"/>`;
  // sobretensiones
  s += ln(FX, 232, FX, 250) + symSPD(FX, 250) + symEarth(FX, 284);
  s += tx(FX, 316, "SPD", 'text-anchor="middle" font-weight="700"') + tx(FX, 328, U.spd.polos + " · T2 + perm.", 'text-anchor="middle" font-size="8.5"');
  s += tx(FX, 340, U.spd.obligatoria ? "obligatorio" : "criterio Nexell", 'text-anchor="middle" font-size="8.5"');
  // grupos diferenciales
  U.grupos.forEach((g, gi) => {
    const gx = xs[gi], gw = g.c.length * CW, cx = gx + gw / 2;
    s += ln(cx, 232, cx, 250) + symDiff(cx, 250) + tx(cx + 14, 268, `ID ${polos(g.c[0] && g.c[0].fases === 3 ? 3 : U.fases)} ${g.In} A`, 'font-weight="700"') + tx(cx + 14, 280, `30 mA${g.claseA ? " · clase A" : ""}`);
    const x1 = gx + CW / 2, x2 = gx + gw - CW / 2;
    s += ln(cx, 296, cx, 318) + `<line x1="${Math.min(x1, cx)}" y1="318" x2="${Math.max(x2, cx)}" y2="318" stroke="#111" stroke-width="2"/>`;
    g.c.forEach((c, ci) => {
      const px = gx + CW / 2 + ci * CW;
      s += ln(px, 318, px, 334) + symBreaker(px, 334) + tx(px + 10, 352, `${c.In ?? "?"} A`, 'font-weight="700"') + tx(px + 10, 364, c.fases === 3 ? "4P" : "1P+N", 'font-size="8.5"');
      s += ln(px, 374, px, TY) + slashes(px, 396, c.fases === 3 ? 5 : 3) + `<polygon points="${px - 3},${TY - 6} ${px + 3},${TY - 6} ${px},${TY}" fill="#111"/>`;
    });
  });
  // tabla bajo el esquema
  const filas = [["Circuito", (c) => c.id, 1, true], ["Uso", (c) => corto(c), 2], ["Potencia (W)", (c) => (c.P != null ? nf(c.P) : "—"), 1],
    ["Protección", (c) => `PIA ${c.In ?? "?"} A`, 1], ["Sección (mm²)", (c) => (c.s != null ? `${c.fases === 3 ? 5 : 3}×${ns(c.s)}` : "PENDIENTE"), 1, true],
    ["Tubo Ø (mm)", (c) => tuboTxt(c), 1], ["Longitud (m)", (c) => (c.L != null ? nf(c.L, 1) : "PENDIENTE"), 1], ["ΔU (%)", (c) => (c.du != null ? nf(c.du, 2) : "—"), 1]];
  let y = TY; const xR = LM + n * CW;
  s += `<rect x="14" y="${TY}" width="${xR - 14}" height="${RH * 7 + 34}" fill="none" stroke="#111" stroke-width="1.2"/>`;
  filas.forEach(([lab, f, hh, bold]) => {
    const h = RH * hh;
    s += `<rect x="14" y="${y}" width="${LM - 14}" height="${h}" fill="#EEF2F5" stroke="#111" stroke-width=".6"/>` + tx(20, y + 12, lab, 'font-weight="600" font-size="9"');
    circs.forEach((c, i) => {
      const cx = LM + i * CW + CW / 2, v = String(f(c));
      s += `<rect x="${LM + i * CW}" y="${y}" width="${CW}" height="${h}" fill="none" stroke="#111" stroke-width=".6"/>`;
      if (hh === 2) { const w = v.split(" "), l1 = [], l2 = []; w.forEach((p) => ((l1.concat(p).join(" ")).length <= 15 && !l2.length ? l1 : l2).push(p));
        const a2 = l2.join(" "); s += tx(cx, y + 13, l1.join(" "), 'text-anchor="middle" font-size="8.5"') + tx(cx, y + 26, a2.length > 16 ? a2.slice(0, 15) + "…" : a2, 'text-anchor="middle" font-size="8.5"'); }
      else s += tx(cx, y + 12, v, `text-anchor="middle" font-size="9"${bold ? ' font-weight="700"' : ""}${v === "PENDIENTE" ? ' fill="#A86200"' : ""}`);
    });
    y += h;
  });
  // cajetín
  const CY = H - 100, C = [14, 214, W * 0.62, W * 0.84, W - 14];
  s += `<rect x="14" y="${CY}" width="${W - 28}" height="86" fill="none" stroke="#111" stroke-width="1.4"/>`;
  for (let i = 1; i < 4; i++) s += ln(C[i], CY, C[i], CY + 86, 'stroke-width="1"');
  s += `<image href="${LOGO}" x="${C[0] + 40}" y="${CY + 20}" width="120" height="46" preserveAspectRatio="xMidYMid meet"/>`;
  s += tx(C[1] + 10, CY + 20, "ESQUEMA UNIFILAR", 'font-weight="700" font-size="13"') + tx(C[1] + 10, CY + 36, "Cuadro general de mando y protección", 'font-size="10.5"');
  s += tx(C[1] + 10, CY + 54, U.titulo) + tx(C[1] + 10, CY + 68, U.subtitulo) + tx(C[1] + 10, CY + 80, "Nexell Instalaciones y Obras S.L. · R.I. 206529", 'font-size="8.5" fill="#444"');
  const dd = U.datos, pv = (v) => v || "PENDIENTE";
  [["Titular", pv(dd.tit)], ["Emplazamiento", pv(dd.dir)], ["Municipio", pv(dd.mun)]].forEach(([k, v], i) => { s += tx(C[2] + 8, CY + 18 + i * 25, k, 'font-size="8" fill="#555"') + tx(C[2] + 8, CY + 30 + i * 25, v.slice(0, 40), `font-weight="600"${v === "PENDIENTE" ? ' fill="#A86200"' : ""}`); });
  [["Referencia", pv(dd.ref)], ["Fecha", dd.fecha], ["Escala · Hoja", `S/E · ${$("r-papel").value === "a3" ? "A3" : "A4"} · 3 / 4`]].forEach(([k, v], i) => { s += tx(C[3] + 8, CY + 18 + i * 25, k, 'font-size="8" fill="#555"') + tx(C[3] + 8, CY + 30 + i * 25, v, `font-weight="600"${v === "PENDIENTE" ? ' fill="#A86200"' : ""}`); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Esquema unifilar">${s}</svg>`;
}

// ---------- materiales ----------
function listaMateriales(rows, di, fases, grupos, iga, spd, caja) {
  const cab = {}, tub = {}, add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  rows.forEach((r) => { if (r.s == null || r.L == null) return; add(cab, r.c13_4a ? `H07Z1-K (AS) ${ns(r.s)} mm² (recarga de VE, cables del tipo de la ITC-BT-15)` : `H07V-K ${ns(r.s)} mm² (circuitos)`, (r.fases === 3 ? 5 : 3) * r.L); if (r.tubo) add(tub, `Tubo Ø ${r.tubo} mm (circuitos)`, r.L); });
  if (di && di.s) { add(cab, `${di.met === "B2" ? (di.ais === "XLPE" ? "RZ1-K 0,6/1 kV multiconductor" : "Multiconductor 0,6/1 kV (ITC-BT-15 apdo. 3)") : di.ais === "XLPE" ? "RZ1-K 0,6/1 kV" : "H07Z1-K (AS)"} ${ns(di.s)} mm² (derivación individual)`, (fases === 3 ? 5 : 3) * di.L); add(cab, "H07Z1-K (AS) 1,5 mm² rojo (hilo de mando)", di.L); add(tub, di.tubo != null ? `Tubo Ø ${di.tubo} mm (derivación individual)` : "Tubo de la derivación individual: Ø PENDIENTE", di.L); }
  const prot = [[`Caja de protección y medida / CGP: ${caja.caja} (modelo según la distribuidora)`, 1], [`Interruptor general automático ${polos(fases)} ${iga} A`, 1], [`Protector contra sobretensiones combinado ${spd.polos} (transitorias tipo 2 + permanentes)`, 1]];
  grupos.forEach((g) => prot.push([`Interruptor diferencial ${polos(g.c[0] && g.c[0].fases === 3 ? 3 : fases)} ${g.In} A 30 mA${g.claseA ? " clase A" : ""}`, 1]));
  const cv = curvaPIA(), pias = {}; rows.forEach((r) => { if (r.In) add(pias, `Interruptor automático ${r.fases === 3 ? "4P" : "1P+N"} ${r.In} A curva ${cv.c}${cv.sup ? " (supuesta)" : ""}`, 1); });
  Object.entries(pias).sort().forEach(([k, v]) => prot.push([k, v]));
  return { cab: Object.entries(cab), tub: Object.entries(tub), prot };
}
const matHTML = (m, cls = "ct") => {
  const t = (h, a, u) => `<table class="${cls}" style="margin-bottom:8px"><thead><tr><th>${h}</th><th class="n">${u}</th></tr></thead><tbody>${a.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n mono">${Number.isInteger(v) ? v : nf(v, 1)}</td></tr>`).join("") || `<tr><td colspan="2" class="hint">PENDIENTE: faltan longitudes</td></tr>`}</tbody></table>`;
  return t("Cable", m.cab, "m") + t("Tubo", m.tub, "m") + t("Aparamenta del cuadro", m.prot, "ud") +
    `<p class="hint">Metros netos, sin mermas. Conductores por circuito: fase, neutro y protección (tres fases, neutro y protección en trifásico). La curva de los automáticos es la elegida en «Curva de los PIA»; sin elegir, curva C supuesta (criterio habitual de vivienda, GUÍA-BT-22), no exigencia de la tabla.</p>`;
};

// ---------- informe ----------
function informe(R) {
  const pv = (v) => (v ? esc(v) : '<span class="pend">PENDIENTE</span>');
  const head = () => `<div class="rhead"><div><h1>Informe de diseño · Instalación eléctrica de baja tensión</h1><div class="sub">${esc(R.titulo)} · ${esc(R.subtitulo)}</div></div>
    <div><dl><dt>Titular</dt><dd>${pv(R.datos.tit)}</dd><dt>Ref.</dt><dd>${pv(R.datos.ref)}</dd><dt>Fecha</dt><dd>${esc(R.datos.fecha)}</dd></dl></div></div>`;
  const foot = (hoja) => `<div class="rfoot"><div class="lg"><img src="${LOGO}" alt="Nexell Instalaciones"></div>
    <div><b>Nexell Instalaciones y Obras S.L.</b> · CIF B87004370 · R.I. 206529 · nexell.es<br>Informe de diseño previo generado con el asistente de nexell.es: no sustituye a la memoria técnica de diseño ni al proyecto.</div>
    <div class="hj">Hoja<br><b>${hoja} / 4</b></div></div>`;
  const tr4 = (a) => a.map(([k1, v1, k2, v2]) => `<tr><td class="l">${k1}</td><td>${v1}</td><td class="l">${k2}</td><td>${v2}</td></tr>`).join("");
  const di = R.di;
  const p1 = `<section class="pg">${head()}
    <h3>1. Datos de la instalación</h3><table class="dat">${tr4([
      ["Titular", pv(R.datos.tit), "Referencia", pv(R.datos.ref)],
      ["Emplazamiento", pv(R.datos.dir), "Municipio", pv(R.datos.mun)],
      ["Tipo", esc(R.titulo), "Obra", esc(R.obra)],
      ["Suministro", esc(R.suministro), "Red de alimentación", esc(R.red)],
      [R.viv ? "Grado de electrificación" : "Superficie", esc(R.grado), R.viv ? "Superficie útil" : "Potencia mín. ITC-BT-10", esc(R.sup)],
      ["Potencia prevista", `${nf(R.Pprev)} W`, "Interruptor general", `${polos(R.fases)} ${R.iga} A`],
      ["Caída máx. total", R.dutot != null ? `${nf(R.dutot, 2)} % (DI + circuito más desfavorable)` : '<span class="pend">PENDIENTE</span>', "Circuitos que cumplen lo comprobado", `${R.nok} de ${R.rows.length}`]])}</table>
    <h3>2. Cuadro general de mando y protección</h3><table class="dat"><thead><tr><th>Aparato</th><th>Características</th><th>Protege</th><th>Base</th></tr></thead><tbody>
      <tr><td>Interruptor general automático</td><td>${polos(R.fases)} ${R.iga} A, corte omnipolar</td><td>Toda la instalación</td><td>${R.viv ? "ITC-BT-25 apdo. 2.1 (mín. 25 A); potencia = capacidad del IGA (ITC-BT-10 apdo. 2.2)" : "Calibre inmediato superior a la intensidad prevista"}</td></tr>
      <tr><td>Protector contra sobretensiones</td><td>${esc(R.spd.texto)}. ${esc(R.spd.nivel)}</td><td>Toda la instalación</td><td>${R.spd.base.map(esc).join("<br>")}</td></tr>
      ${R.grupos.map((g, i) => `<tr><td>Interruptor diferencial ID${i + 1}</td><td>${polos(g.c[0] && g.c[0].fases === 3 ? 3 : R.fases)} ${g.In} A · 30 mA${g.claseA ? " · clase A" : ""}</td><td>${g.c.map((c) => c.id).join(", ")}</td><td>${g.claseA ? "Exclusivo de la recarga (ITC-BT-52)" : R.viv ? "≤ 5 circuitos por diferencial; In ≥ IGA (ITC-BT-25)" : "Criterio de diseño"}</td></tr>`).join("")}
    </tbody></table>
    <h3>3. Derivación individual</h3><table class="dat">${tr4([
      ["Contadores", esc(R.dilinea), "Instalación", esc(R.dimet)],
      ["Sección", di.s ? `${R.fases === 3 ? 5 : 3}×${ns(di.s)} mm² Cu + hilo de mando 1,5 mm² rojo` : '<span class="pend">PENDIENTE</span>', "Longitud", di.L ? `${nf(di.L, 1)} m` : '<span class="pend">PENDIENTE</span>'],
      ["Intensidad (potencia prevista)", di.ib ? `${nf(di.ib, 2)} A` : "—", "Caída de tensión", di.du != null ? `${nf(di.du, 2)} % (máx. ${nf(R.dimax, 1)} %)` : "—"],
      ["Distribuidora", esc(R.distTxt), "Caja / fusibles", `${R.caja.caja === "PENDIENTE" ? '<span class="pend">PENDIENTE</span>' : esc(R.caja.caja)} · ${esc(R.caja.fusible)}<br><small>${esc(R.caja.base)}</small>`],
      ["Criterio de la distribuidora", di.notas && di.notas.length ? di.notas.map(esc).join("<br>") : "—", "", ""],
      ["Estado", esc(di.est) + (di.noComp && di.noComp.length ? `<br><small>Sin comprobar: ${esc(di.noComp.join("; "))}.</small>` : ""), "", ""],
      ["Tubo", di.tubo != null ? `Ø ${di.tubo} mm, ampliable al 100 % (ITC-BT-15 apdo. 2; GUÍA-BT-15 Tablas F/G)` : '<span class="pend">PENDIENTE</span>', "Cables", "No propagadores del incendio, baja emisión de humos (ITC-BT-15)"]])}</table>${foot(1)}</section><section class="pg">${head()}
    <h3>4. Circuitos</h3><table class="dat"><thead><tr><th>Circ.</th><th>Uso</th>${R.viv ? '<th class="n">Pts</th>' : ""}<th class="n">P (W)</th><th class="n">PIA (A)</th><th class="n">L (m)</th><th class="n">S (mm²)</th><th class="n">Tubo Ø</th><th class="n">ΔU (%)</th><th class="n">L máx. (m)</th><th>Estado</th></tr></thead><tbody>
      ${R.rows.map((r) => `<tr><td><b>${esc(r.id)}</b></td><td>${esc(nombreDe(r))}</td>${R.viv ? `<td class="n">${r.n ?? "—"}</td>` : ""}<td class="n">${r.P != null ? nf(r.P) : "—"}</td><td class="n">${r.In ?? "—"}</td><td class="n">${r.L != null ? nf(r.L, 1) : '<span class="pend">PEND.</span>'}</td><td class="n"><b>${r.s != null ? ns(r.s) : "—"}</b></td><td class="n">${tuboTxt(r)}</td><td class="n">${r.du != null ? nf(r.du, 2) : "—"}</td><td class="n">${lmaxTxt(r)}</td><td>${r.est}</td></tr>`).join("")}
    </tbody></table>
    <h3>5. Avisos, supuestos y pendientes</h3><ul>${R.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>${foot(2)}</section>`;
  const p2 = `<section class="pg land${$("r-papel").value === "a3" ? " a3" : ""}"><div class="unif">${R.svg}</div></section>`;
  const m = R.mat;
  const p3 = `<section class="pg">${head()}<h3>7. Lista de materiales</h3>${matHTML(m, "dat")}
    <h3>8. Alcance y base normativa</h3><ul>
      <li>REBT (RD 842/2002), texto consolidado BOE-A-2002-18099: ITC-BT-10, 15, 17, 19, 21, 23, 25 y 52; Guías técnicas BT-15 (Tablas F y G), BT-19 (Tablas A y D), BT-22 y ANEXO 3.</li>
      <li>Cortocircuito: Icc máxima en el cuadro por la GUÍA-BT-ANEXO 3, poder de corte exigido (ITC-BT-17 apdo. 1.3; GUÍA-BT-22) e I²t ≤ k²S² (GUÍA-BT-22) con los datos de los aparatos que se indiquen; sin ellos quedan PENDIENTES (ver avisos). No se han comprobado selectividad, protección serie ni puesta a tierra. Temperatura ambiente de referencia 40 °C.</li>
      <li>Herramienta de diseño previo: no sustituye a la memoria técnica de diseño ni al proyecto, que firma el instalador habilitado o el técnico competente.</li>
      <li>${esc(R.meta)}</li></ul>${foot(4)}</section>`;
  $("informe").innerHTML = p1 + p2 + p3;
}

// ---------- todo ----------
var ULTIMO = null;  // último cálculo completo: lo usa la ficha de legalización (legal.js); «var»: la lee también la prueba
function todo() {
  const tipo = $("tipo").value, viv = tipo !== "local", fases = Number($("fases").value);
  $("s-viv").style.display = viv ? "" : "none"; $("s-loc").style.display = viv ? "none" : "";
  document.querySelectorAll(".vivonly").forEach((el) => { el.style.display = viv ? "" : "none"; });
  document.querySelectorAll(".unifonly").forEach((el) => { el.style.display = tipo === "unif" ? "" : "none"; });
  const edif = tipo === "edif";
  $("irve").disabled = edif; if (edif) $("irve").checked = false; $("irvewrap").classList.toggle("off", edif);
  $("irvetxt").textContent = edif ? "desde el garaje" : tipo === "local" ? "ITC-BT-52 · clase A" : "C13 · ITC-BT-52";
  $("irvenota").textContent = edif ? "En edificio la recarga se alimenta desde el garaje según los esquemas de la ITC-BT-52 (apdo. 3), no desde el cuadro de la vivienda." : "";
  const opts = tipo === "unif" ? [["DI_unico_usuario_sin_LGA", "Un solo usuario, sin LGA (ΔU ≤ 1,5 %)"]]
    : [["DI_contadores_totalmente_concentrados", "Totalmente concentrados (ΔU ≤ 1 %)"], ["DI_contadores_concentrados_en_mas_de_un_lugar", "En más de un lugar (ΔU ≤ 0,5 %)"], ["DI_unico_usuario_sin_LGA", "Un solo usuario, sin LGA (ΔU ≤ 1,5 %)"]];
  const prevDI = $("dilinea").value;
  $("dilinea").innerHTML = opts.map(([v, t]) => `<option value="${v}"${v === prevDI ? " selected" : ""}>${t}</option>`).join("");

  // máximos por circuito de C8, C9 y C11 en las etiquetas del equipamiento: de la ITC-BT-25 Tabla 1 (notas 2 y 4)
  document.querySelectorAll("[data-pmax]").forEach((el) => { el.textContent = miles(pmaxCirc(el.dataset.pmax).W); });
  let rows, Pprev, A = null, grado = "—", sup = "—", locPrev = null, falta = [], errPrev = null, critRed = [];
  if (viv) {
    A = analiza();
    const sum = estancias.reduce((a, e) => a + (EST[e.tipo].medida === "S" && pos(e.m) ? e.m : 0), 0);
    $("sutilhint").textContent = sum ? `Suma de estancias: ${nf(sum, 1)} m²` : "";
    const gmin = T10.electrificacion[A.grado + "_W"], igaMin = A.grado === "ELEVADA" ? 40 : 25;
    const igas = (fases === 3 ? [16, 20, 25, 32, 40, 50, 63] : [25, 32, 40, 50, 63]).filter((a) => (fases === 3 ? a * 400 * Math.sqrt(3) : a * 230) >= gmin);
    const prevIga = Number($("iga").value);
    $("iga").innerHTML = igas.map((a) => `<option value="${a}"${a === prevIga ? " selected" : ""}>${polos(fases)} ${a} A · ${nf(fases === 3 ? a * 400 * Math.sqrt(3) : a * 230)} W</option>`).join("");
    if (!igas.includes(prevIga)) $("iga").value = String(fases === 3 ? igas[0] : igaMin);
    const iga = Number($("iga").value);
    Pprev = fases === 3 ? iga * 400 * Math.sqrt(3) : iga * 230;
    $("igahint").textContent = `Mín. ${nf(gmin)} W (${A.grado === "ELEVADA" ? "elevada" : "básica"})${fases === 1 ? ` · mono hasta ${nf(T10M.suministro_monofasico_max_W)} W (ITC-BT-10 apdo. ${T10M.apartado_corto})` : ""}`;
    grado = A.S == null ? "PENDIENTE" : A.grado === "ELEVADA" ? "Elevada" : "Básica"; sup = A.S ? `${nf(A.S, 1)} m²` : "PENDIENTE";
    rows = calcViv(A).rows; falta = A.falta;
  } else {
    rows = calcLoc();
    // ITC-BT-10 apdo. 3.3 (tabla itc_bt_10_apdo3_4_minimos, T10L), coeficiente de simultaneidad 1: prevista = la escrita,
    // o la mayor entre la suma de TODOS los circuitos del local (los escritos L1…, y calefacción LC8, climatización LC9 y
    // recarga LC13: todas las filas de la tabla de circuitos) y máx(W/m² × superficie, mínimo por local). Si falta la
    // superficie o la potencia de un circuito (y no se escribe la prevista), la prevista no se puede calcular: va a
    // «falta», que bloquea el envío (R1, 5.ª revisión). Una prevista escrita menor que la suma de los circuitos es un
    // ERROR (H1, 6.ª revisión): con simultaneidad 1 no puede ser menor que la suma de lo que se instala.
    const sraw = $("sloc").value.trim(), S = sraw === "" ? null : pos(Number(sraw)), praw = $("ploc").value.trim(), pUser = praw === "" ? null : pos(Number(praw));
    const pmin = Math.max(T10L.W_m2 * (S || 0), T10L.minimo_W), sumP = rows.reduce((a, r) => a + (pos(r.P) || 0), 0);
    // N1 (7.ª revisión): la suma que cuenta es la de las potencias de cálculo tal como se imprimen en la pág. 5 (kW, 2
    // decimales hacia arriba cada una, lgPcalcKW): con 4 × 1.001 W la pág. 5 dice 4 × 1,01 = 4,04 kW y la prevista impresa
    // (págs. 2, 3 y 4) no puede ser 4,01 kW. sumW = esa suma en W (múltiplo de 10 W, ≥ sumP).
    const sumKW = lgSumaKW(rows.filter((r) => pos(r.P) != null).map((r) => lgPcalcFila(r))), sumW = Math.round(sumKW * 100) * 10;
    const sinP = rows.filter((r) => pos(r.P) == null).map((r) => r.id);
    if (S == null) falta.push(`${sraw === "" ? "falta la superficie del local" : `superficie del local no válida (${sraw})`}: sin ella no se comprueba el mínimo de la ITC-BT-10 apdo. ${T10L.apartado_corto} (${T10L.W_m2} W/m² × superficie) ni se rellena la pág. 2`);
    if (praw !== "" && pUser == null) falta.push(`potencia prevista escrita no válida (${praw})`);
    if (praw === "" && sinP.length) falta.push(`${sinP.join(", ")} sin potencia (o no válida): la prevista del local es la suma de los circuitos o el mínimo de la ITC-BT-10 apdo. ${T10L.apartado_corto}, la mayor, y no se puede calcular; escribe esas potencias o la prevista`);
    // prevista calculada = la mayor entre la suma impresa de los circuitos y el mínimo por m² (el mínimo manda salvo que la
    // suma impresa lo supere, también cuando la suma exacta no lo supera: 3.449 W exactos pueden imprimirse 3,47 kW)
    $("ploc").placeholder = String(Math.max(pmin, sumW));
    Pprev = pUser ?? Math.max(pmin, sumW);
    // M1 (8.ª revisión): en el local, IGA, Ib y derivación individual se calculan con la prevista tal como se imprime en
    // las págs. 2, 3 y 4 (kW, 2 decimales hacia arriba), no con la exacta: 11.085 W se imprime 11,09 kW → 11.090 W.
    Pprev = Math.round(lgArriba(Pprev / 1000, 2) * 100) * 10;
    // de dónde sale la prevista (la usa la pág. 2 del MTD: X = W/m² de la tabla solo si sale de esa regla)
    locPrev = { S, sumP, sumKW, origen: pUser != null ? "usuario" : sumW > pmin ? "suma" : T10L.W_m2 * (S || 0) >= T10L.minimo_W ? "porM2" : "minimo" };
    // la escrita, comparada como se imprime: en kW, 2 decimales hacia arriba (legal.js), frente a la suma impresa. Igual sí.
    const pUserKW = pUser != null ? lgArriba(pUser / 1000, 2) : null;
    if (pUser != null && pUserKW < sumKW - 1e-9) errPrev = `Potencia prevista escrita ${miles(pUser)} W (${pUserKW} kW en las págs. 2, 3 y 4, 2 decimales hacia arriba) menor que la suma de los circuitos del local tal como se imprime en la pág. 5, ${sumKW} kW (potencia de cálculo de cada circuito a 2 decimales hacia arriba; suma exacta ${miles(sumP)} W). ITC-BT-10 apdo. ${T10L.apartado_corto}, coeficiente de simultaneidad 1: la prevista tiene que imprimirse con al menos ${sumKW} kW (por ejemplo, ${miles(sumW)} W). No se envía.`;
    if (pUser == null && locPrev.origen === "suma" && sumW !== sumP) critRed = [`Prevista del local = suma de las potencias de cálculo de los circuitos tal como se imprimen en la pág. 5 (cada una a 2 decimales hacia arriba): ${sumKW} kW = ${miles(sumW)} W (suma exacta ${miles(sumP)} W). Se usa la impresa para que la pág. 5 cuadre con las págs. 2, 3 y 4; el IGA y la derivación individual se calculan con ella (ITC-BT-10 apdo. ${T10L.apartado_corto}, coeficiente de simultaneidad 1).`];
    const ib = (fases === 3 ? E.designCurrentThreePhase : E.designCurrentSinglePhase)(Pprev, fases === 3 ? 400 : 230, 1, 1);
    const igas = IN_STD.filter((a) => a >= ib), prevIga = Number($("iga").value);
    $("iga").innerHTML = igas.map((a) => `<option value="${a}"${a === prevIga ? " selected" : ""}>${polos(fases)} ${a} A</option>`).join("");
    if (!igas.includes(prevIga) && igas.length) $("iga").value = String(igas[0]);
    $("igahint").textContent = `Prevista ${nf(Pprev)} W · mín. ${nf(pmin)} W (ITC-BT-10 3.3)`;
    grado = S != null ? `${nf(S, 1)} m²` : "PENDIENTE"; sup = `${nf(pmin)} W (${T10L.W_m2} W/m², mín. ${miles(T10L.minimo_W)} W)`;
  }
  rows.forEach((r) => { if (r.fases == null) r.fases = 1; });
  const iga = Number($("iga").value), di = calcDI(Pprev, fases), caja = cajaDistribuidora(tipo, fases, Pprev, iga);
  // TASK-011 A2/A3: Icc máxima, poder de corte e I²t; un I²t que no cumple deja el circuito en NO CUMPLE
  const cc = cortocircuito(rows, di, tipo, $("ais").value);
  cierraEstados(rows, di, cc);  // AUD-003: «OK» solo si no queda nada sin comprobar
  pintaCircuitos(rows, viv);
  pintaMotivos(rows, tipo);

  const okRows = rows.filter((r) => conforme(r.est));
  const worst = okRows.filter((r) => r.du != null).reduce((m, r) => Math.max(m, r.du), 0);
  const dutot = conforme(di.est) && okRows.length === rows.length && rows.length ? di.du + worst : null;
  const spd = sobretensiones(rows, fases);

  // diferenciales
  const generales = rows.filter((r) => r.base !== "C13"), c13r = rows.find((r) => r.base === "C13");
  const ngr = Math.max(1, Math.ceil(generales.length / 5)), per = Math.ceil(generales.length / ngr), idIn = ID_STD.find((a) => a >= iga) || iga;
  const grupos = [];
  for (let g = 0; g < ngr; g++) { const c = generales.slice(per * g, per * (g + 1)); if (c.length) grupos.push({ In: idIn, c }); }
  if (c13r) grupos.push({ In: ID_STD.find((a) => a >= c13r.In) || c13r.In, c: [c13r], claseA: true });

  // avisos. Los de criterio y los que dependen de fuentes con incertidumbre (notas de la distribuidora, poder de corte de
  // UFD, protector instalado por criterio Nexell sin exigencia de la norma, edición de la Guía BT-19 no verificada, nivel
  // Up por criterio) se pintan aquí y viajan tal cual en «_avisos» de la ficha enviada (ULTIMO.criterio → legal.js).
  const critDist = [...(di.notas || []), ...($("dist").value === "ufd" ? [`UFD (ES.0100 apdo. 13.2): IGA con poder de corte de ${nf(DISTR.ufd.iga.poder_corte_min_A)} A como mínimo.`] : [])];
  // R8 (5.ª revisión): la nota 5 de la ITC-BT-25 Tabla 1 (vivienda) también viaja en «_avisos»
  const nota5 = viv ? ["ITC-BT-25 Tabla 1 nota 5: secciones mínimas para dos conductores y tierra, PVC bajo tubo empotrado; la sección adoptada es la mayor entre el mínimo y el cálculo."] : [];
  // ITC-BT-10 apdo. 7 (redacción vigente; apdo. 6 en la de 2002): la distribuidora solo está obligada a dar suministro
  // monofásico hasta el valor de la tabla rebt/itc_bt_10_apdo7_monofasicos (T10M, doble transcripción). Viaja en «_avisos».
  const mmax = T10M.suministro_monofasico_max_W;
  const critMono = fases === 1 && Pprev > mmax ? [`Monofásico por encima de ${nf(mmax)} W: la ITC-BT-10 apdo. ${T10M.apartado_corto} solo obliga a la distribuidora a dar suministro monofásico hasta ${nf(mmax)} W a ${T10M.tension_V} V. Consultar con la distribuidora o pasar a trifásico.`] : [];
  const critCalc = [...critRed, ...critMono, ...(spd.obligatoria ? [] : spd.base), ...nota5, E.EDITION_WARNING, spd.nivel + "."];
  const avisos = [], fl = [];
  if (falta.length) avisos.push("Falta: " + falta.join("; ") + ".");
  if (errPrev) avisos.push(errPrev);
  // un «err» del circuito es NO CUMPLE sea cual sea su estado (H3, 6.ª revisión); lo que además falte se pinta aparte
  rows.forEach((r) => { if (r.aviso) avisos.push(`${r.id}: ${r.aviso}`); if (r.err) avisos.push(`${r.id} · NO CUMPLE: ${r.err}`);
    if (r.errVer) avisos.push(`${r.id} · NO VEROSÍMIL: ${r.errVer}`);
    if (!conforme(r.est) && !(r.err && r.est === "NO CUMPLE") && r.est !== "NO VEROSÍMIL") avisos.push(`${r.id} · ${r.est}: ${r.motivo || ""} (dato necesario para dimensionar el circuito: ITC-BT-19 apdo. 2.2.2 y GUÍA-BT-19 Tabla A).`);
    if (r.avisoVer) avisos.push(`${r.id}: ${r.avisoVer}${r.confirmar ? (motivoDe(r.id, r.L) ? ` Motivo declarado por quien instala: ${motivoDe(r.id, r.L)}.` : " Motivo no indicado (opcional).") : ""}`);
    if (r.motivoVer) avisos.push(`${r.id}: CRITERIO NEXELL (no REBT) no aplicado, ${r.motivoVer}. Justificación: nexell/criterios/longitud_verosimil.json.`);
    if (r.bornes) avisos.push(`${r.id}: ${r.bornes}.`);
    if (r.tuboMotivo && r.tuboMotivo.startsWith("PENDIENTE")) avisos.push(`${r.id} · tubo ${r.tuboMotivo}.`); });
  // TASK-010: supuestos de tubo, curva y longitud máxima, y transcripción única de las tablas nuevas (viajan a «_avisos»)
  const cvp = curvaPIA(), conLim = rows.some((r) => r.lmax != null), conTubo = rows.some((r) => r.tubo != null);
  const critLim = [];
  if (conLim) critLim.push(`L máx. por circuito = menor entre caída de tensión (ITC-BT-19 apdo. 2.2.2${viv ? "; ITC-BT-25 apdo. 3 con I = In, también en la recarga de VE, 3 %" : ""}) y cortocircuito (${LCC_CITA}). El REBT no fija una longitud máxima en metros. SUPUESTOS (no es norma): neutro de igual sección que la fase; trifásico con neutro. Justificación: con neutro igual (m = 1) y con neutro en trifásico la fórmula de la GUÍA-BT-22 pág. 12 da la L menor (lado seguro). El factor 0,8 es el de la fórmula de la guía; leerlo como tensión al inicio del circuito reducida al 80 % es interpretación, no cita.`);
  if (conLim && cvp.sup) critLim.push("SUPUESTO, no es norma: curva C en todos los PIA (valor predeterminado; cámbialo en «Curva de los PIA» si es otra). Justificación: GUÍA-BT-22 pág. 5, curva C «habitualmente en las instalaciones de usos domésticos». Con curva D la L máx. por cortocircuito es la mitad: elige la curva real en «Curva de los PIA».");
  if (conTubo && ["B1", "A1"].includes($("metodo").value)) critLim.push(`Tubo: ITC-BT-21 Tabla 5 (empotradas) con ${rows.some((r) => r.fases === 3) ? "3 o 5" : "3"} conductores unipolares de la sección adoptada (protección de la misma sección que la fase).${$("metodo").value === "B1" ? " SUPUESTO conservador, no es norma: B1 puede ir en superficie (ITC-BT-21 Tabla 2). Justificación: la ITC-BT-21 Tabla 5 da en todas las celdas con valor un diámetro igual o mayor que la Tabla 2." : ""}`);
  const wT1 = [...new Set(rows.flatMap((r) => [...(r.wlim || []), ...(r.wtubo || [])]))];
  rows.forEach((r) => { if (r.tuboSup) critLim.push(`${r.id}: ${r.tuboSup}.`); });
  // H1 (review): C13 al 3 % con la nota del conflicto entre instrucciones particulares (informativo, viaja a «_avisos»)
  // N-1 (2.ª review): la nota del conflicto 3 %/5 % es solo de vivienda; en local el C13 va al 5 % sin conflicto
  const hayC13 = rows.some((r) => r.base === "C13");
  if (hayC13 && viv) critLim.push(C13T.nota_conflicto_caida);
  // 2.ª revisión: el 16 A del C13 es un predeterminado, no una exigencia
  if (hayC13 && c13auto) critLim.push(`CRITERIO NEXELL (no REBT): interruptor de la recarga ${c13ia} A predeterminado; cámbialo si la obra prevé otra potencia. Justificación: es un escalón normalizado de la ITC-BT-52 Tabla 1 (16 A: 3.680 W monofásico, 11.085 W trifásico), el habitual para una plaza de vivienda.`);
  if (hayC13 && !viv) critLim.push(C13T.nota_caida_local);
  if (rows.some((r) => r.c13_4a)) critLim.push(C13T.aviso_tubo_4a);
  // TASK-011 C: datos de obra declarados que afinan el CRITERIO NEXELL (viajan a «_avisos»)
  const dpar = datosParcela(tipo);
  if (!dpar.bad && (dpar.parcela != null || dpar.garaje != null)) critLim.push(`CRITERIO NEXELL v${E.criterioLongitud._version} (no REBT), datos de obra declarados por quien instala (Justificación: nexell/criterios/longitud_verosimil.json, «datos_opcionales»):${dpar.parcela != null ? ` recorrido exterior en parcela ${nf(dpar.parcela, 1)} m (suma al segundo límite)` : ""}${dpar.parcela != null && dpar.garaje != null ? ";" : ""}${dpar.garaje != null ? ` longitud hasta el punto de recarga ${nf(dpar.garaje, 1)} m (límite del aviso del C13)` : ""}.`);
  // N-3 (2.ª review): dónde se aplica el 0,8
  if (conLim) critLim.push(LCC_ORIGEN);
  critLim.push(...wT1);
  if (!conforme(di.est)) avisos.push(`Derivación individual · ${di.est}: ${di.motivo}`);
  // TASK-011 A1: tubo de la DI (GUÍA-BT-15 + ITC-BT-15 apdo. 2) y A2/A3: cortocircuito (los NO CUMPLE bloquean el envío)
  const critCc = [];
  if (conforme(di.est)) { if (di.tuboRef) critCc.push(`Tubo de la derivación individual: ${di.tuboRef}.`); if (di.tuboSup) critCc.push(`Tubo de la derivación individual: ${di.tuboSup}.`);
    if (di.tuboMotivo) avisos.push(`Derivación individual · tubo ${di.tuboMotivo}`); }
  critCc.push(...cc.avisos, ...new Set([...(di.wtubo || []), ...cc.w]));
  cc.errores.forEach((e) => avisos.push(`Cortocircuito · NO CUMPLE: ${e}`));
  // AUD-003: por fila y para la DI, lo que queda sin comprobar (viaja a «_avisos» con ULTIMO.criterio)
  const critNoComp = [...rows.filter((r) => r.noComp && r.noComp.length).map((r) => noCompTxt(r.id, r)), ...(di.noComp && di.noComp.length ? [noCompTxt("Derivación individual", di)] : [])];
  avisos.push(...critNoComp, ...critDist);
  if (caja.fusible.startsWith("PENDIENTE")) avisos.push(`Fusibles de la ${tipo === "edif" ? "derivación individual" : "CPM"}: PENDIENTE, los fija la distribuidora (${tipo === "edif" ? "ITC-BT-16 apdos. 1 y 2.2: fusibles de seguridad en el origen de cada derivación individual, en la concentración de contadores" : "ITC-BT-13 apdo. 2.2: caja de protección y medida con los fusibles generales, de los tipos de la empresa suministradora"}).`);
  avisos.push(...critCalc, ...critLim, ...critCc);
  $("cfind").innerHTML = avisos.map((a) => `<li class="${/NO CUMPLE/.test(a) ? "e" : /(^|: )AVISO FUERTE ·/.test(a) ? "f" : /PENDIENTE|Falta|SUPUESTO|SIN DATO|Sin comprobar/.test(a) ? "w" : "i"}">${esc(a)}</li>`).join("");

  // cuadro (panel derecho)
  const ico = (k) => `<svg viewBox="0 0 34 34">${k === "b" ? symBreaker(17, -3, 40) : k === "d" ? symDiff(20, -6, 44) : symSPD(17, 0)}</svg>`;
  $("cuadro").innerHTML = `<div class="dev">${ico("b")}<div><b>IGA ${polos(fases)} ${iga} A</b><p>Corte omnipolar${viv ? " · ITC-BT-25 2.1" : ""}</p></div></div>
    <div class="dev">${ico("s")}<div><b>Sobretensiones ${spd.polos}</b> <span class="b ${spd.obligatoria ? "err" : "nrm"}">${spd.obligatoria ? "OBLIGATORIO" : "CRITERIO"}</span><p>Combinado: transitorias T2 + permanentes. ${esc(spd.base.join(" "))}</p></div></div>
    ${grupos.map((g, i) => `<div class="dev">${ico("d")}<div><b>ID${i + 1} ${g.In} A · 30 mA${g.claseA ? " · clase A" : ""}</b><p class="mono">${g.c.map((c) => c.id).join(" · ")}</p></div></div>`).join("")}
    <p class="note">${viv ? "Un diferencial por cada 5 circuitos como máximo; In ≥ IGA (ITC-BT-25)." : "Agrupación de diferenciales: criterio de diseño."}</p>
    <div class="kv" id="ccout">${cc.icc != null ? `<span>Icc máx. cuadro</span><span>${fmtkA(cc.icc)}${$("iccred").value.trim() ? "" : " (SUPUESTO)"}</span><span>Poder de corte IGA</span><span>≥ ${fmtkA(cc.iga.required_A)} · ${cc.iga.status}</span><span>Poder de corte PIA</span><span>≥ ${fmtkA(cc.pia.required_A)} · ${cc.pia.status}</span>` : `<span>Icc máx. cuadro</span><span>PENDIENTE</span>`}</div>`;
  $("diout").innerHTML = conforme(di.est)
    ? `<p class="note"><span class="b ${EST_B[di.est]}">${di.est}</span>${di.noComp && di.noComp.length ? " Sin comprobar: " + esc(di.noComp.join("; ")) + "." : ""}</p><div class="kv"><span>Sección</span><span>${fases === 3 ? 5 : 3}×${ns(di.s)} mm² Cu</span><span>Intensidad</span><span>${nf(di.ib, 2)} A</span><span>ΔU derivación</span><span>${nf(di.du, 2)} %</span><span>ΔU total máx.</span><span>${dutot != null ? nf(dutot, 2) + " %" : "PENDIENTE"}</span><span>Hilo de mando</span><span>1,5 mm² rojo</span><span>Tubo</span><span title="${esc(di.tuboRef || di.tuboMotivo || "")}">${di.tubo != null ? `Ø ${di.tubo} mm` : "PENDIENTE"}</span>${di.s_ide != null ? `<span>REBT / i-DE 1,5×IGA</span><span>${ns(di.s_rebt)} / ${ns(di.s_ide)} mm²</span>` : ""}${di.lmax != null ? `<span>L máx. UFD</span><span>${di.lmax} m</span>` : ""}<span>Caja</span><span>${esc(caja.caja)}</span><span>Fusibles</span><span>${esc(caja.fusible.startsWith("PENDIENTE") ? "PENDIENTE" : caja.fusible)}</span></div>
       <p class="note">ITC-BT-15: mín. 6 mm², cables no propagadores del incendio. Comprobada con el IGA; la protección de la DI son los fusibles de CGP/CPM.</p>${(di.notas || []).map((n) => `<p class="note">${esc(n)}</p>`).join("")}`
    : `<p class="note"><span class="b ${EST_B[di.est]}">${di.est}</span> ${esc(di.motivo)}</p>${(di.notas || []).map((n) => `<p class="note">${esc(n)}</p>`).join("")}`;

  // KPIs
  const nok = okRows.length;
  $("kpis").innerHTML = [[viv ? grado : "Local", viv ? "Electrificación" : "Superficie " + grado], [nf(Pprev) + " W", "Potencia prevista"], [`${iga} A`, "IGA"],
    [dutot != null ? nf(dutot, 2) + " %" : "—", "ΔU total máx."], [`${nok}/${rows.length}`, "Cumplen lo comprobado", !rows.length || nok < rows.length ? "ko" : (rows.every((r) => r.est.startsWith("OK")) ? "ok" : "")]]  // AUD-003: verde solo si todas son «OK»
    .map(([v, l, c]) => `<div class="kpi ${c || ""}"><b class="mono">${esc(v)}</b><span>${esc(l)}</span></div>`).join("");

  // esquema, materiales, informe
  const datos = { tit: $("r-tit").value.trim(), dir: $("r-dir").value.trim(), mun: $("r-mun").value.trim(), ref: $("r-ref").value.trim(), fecha: new Date().toLocaleDateString("es-ES") };
  const tipoTxt = { unif: "Vivienda unifamiliar", edif: "Vivienda en edificio", local: "Local u oficina" }[tipo];
  const titulo = tipoTxt, subtitulo = `${fases === 3 ? "Trifásica 230/400 V" : "Monofásica 230 V"} · ${viv ? "electrificación " + grado.toLowerCase() : nf(Pprev) + " W"} · ${nf(Pprev)} W`;
  const svg = unifilarSVG({ iga, fases, grupos, di, spd, datos, titulo, subtitulo, caja });
  $("unif").innerHTML = svg;
  const mat = listaMateriales(rows, di, fases, grupos, iga, spd, caja);
  $("mat").innerHTML = matHTML(mat);
  const meta = `Motor eléctrico v${META.engine_version} (huella ${META.engine_sha256.slice(0, 12)}, ${META.source_commit}); tablas ${META.tables.join(", ")}; ITC-BT-15, 23, 25 Tabla 2 y 52 y Guía BT-19 Tabla D transcritas del BOE y de la Guía el 04/12/2026.`;
  $("meta").textContent = meta;
  ULTIMO = { tipo, viv, fases, iga, Pprev, grado: A ? A.grado : null, S: A ? A.S : null, falta, errPrev, locPrev, rows, grupos, di, spd, caja, metodo: $("metodo").value, ais: $("ais").value,
    criterio: [...critNoComp, ...critDist, ...critCalc, ...critLim, ...critCc], errCc: cc.errores, cc };
  // predeterminados del panel de legalización (indicación de Rosen 06/12/2026), también sin ficha cargada
  ponAuto("lg-tipo", (typeof LG_COMPAT !== "undefined" && LG_COMPAT[ULTIMO.metodo] || [])[0] || "");
  ponAuto("lg-ubic", tipo === "edif" ? "centralizacion_modular" : "cpm_armario_fachada");
  if (typeof pintaLegal === "function") pintaLegal();
  informe({ caja, distTxt: $("dist").selectedOptions[0].text, viv, fases, iga, Pprev, grado, sup, rows, grupos, di, spd, svg, mat, avisos, meta, datos, titulo, subtitulo, dutot, nok,
    obra: $("obra").selectedOptions[0].text, suministro: $("fases").selectedOptions[0].text, red: $("acom").selectedOptions[0].text,
    dilinea: $("dilinea").selectedOptions[0] ? $("dilinea").selectedOptions[0].text : "", dimet: $("dimet").selectedOptions[0].text,
    dimax: T2["rebt/rebt_limites_lga_di"].caida_tension_max_pct[$("dilinea").value] });
}
["dist", "cpmins", "tipo", "fases", "obra", "acom", "sutil", "plantas", "curva", "iccred", "pdcpia", "i2tpia", "lg-pdc", "dimont", "lparcela", "lrecarga", "serieiga", "seriepia", "calef", "aa", "auto", "secad", "irve", "mas", "metodo", "ais", "gam", "dilinea", "dilen", "dimet", "iga", "ploc", "sloc", "r-tit", "r-dir", "r-mun", "r-ref", "r-papel"]
  .forEach((id) => $(id).addEventListener("input", todo));
$("tipo").addEventListener("change", () => { if ($("tipo").value === "local" && !locales.length) $("ejemplo").click(); });
$("bpdf").onclick = () => { todo(); window.print(); };
$("ejemplo").click();
