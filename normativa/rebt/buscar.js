/* Buscador de la sección Normativa REBT (en el navegador, sin servidor).
 * 1) Si lo escrito es una cita («ITC-BT-19 apdo. 2.2.2»), el primer resultado lleva a su ancla (NexellCitas).
 * 2) Búsqueda de texto en buscar.json (todas las palabras, sin tildes ni mayúsculas). Enter abre el primero. */
(function () {
  "use strict";
  var q = document.getElementById("q"), res = document.getElementById("res");
  if (!q || !res) return;
  var datos = null, cargando = null, t = null;
  var sinTilde = function (s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function cargar() {
    if (!cargando) cargando = fetch("buscar.json").then(function (r) { return r.json(); }).then(function (j) {
      datos = j.s.map(function (s) { s.n = sinTilde(s.t + " " + s.x); s.nt = sinTilde(s.t); return s; });
    });
    return cargando;
  }

  /** Fragmento con las palabras resaltadas. Se busca sobre el texto sin escapar y se escapa cada trozo:
   *  así «amp», «quot» o «mark» no casan dentro de las entidades ni de las etiquetas. */
  function fragmento(x, palabras) {
    var nx = sinTilde(x), i = nx.indexOf(palabras[0]);
    var a = Math.max(0, i - 80), s = (a ? "…" : "") + x.slice(a, a + 240) + (x.length > a + 240 ? "…" : "");
    var alts = palabras.filter(function (p) { return p.length >= 3; }).map(function (p) {
      return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").split("").map(function (c) {
        return { a: "[aáà]", e: "[eéè]", i: "[iíï]", o: "[oóò]", u: "[uúü]", n: "[nñ]" }[c] || c; }).join("");
    });
    if (!alts.length) return esc(s);
    var re = new RegExp(alts.join("|"), "gi"), h = "", p = 0, m;
    while ((m = re.exec(s))) {
      if (!m[0]) { re.lastIndex++; continue; }
      h += esc(s.slice(p, m.index)) + "<mark>" + esc(m[0]) + "</mark>";
      p = m.index + m[0].length;
    }
    return h + esc(s.slice(p));
  }

  function pintar() {
    var v = q.value.trim(), html = "";
    if (!v) { res.innerHTML = ""; return; }
    var cs = (window.NexellCitas ? NexellCitas.citas(v) : []).filter(function (c) { return c.href && c.tipo !== "guia"; });
    cs.forEach(function (c) {
      html += '<a class="r cita" href="' + esc(c.href.replace(/^\/normativa\/rebt\//, "")) + '"><b>Ir a ' + esc(c.texto) + "</b>" +
        (c.motivo ? "<span>" + esc(c.motivo) + "</span>" : "") + "</a>";
    });
    if (v.length >= 3) {
      if (!datos) { res.innerHTML = html + '<p class="r-info">Cargando…</p>'; cargar().then(pintar); return; }
      var libre = v;  // la parte que es una cita ya tiene su enlace: se busca el resto
      cs.slice().reverse().forEach(function (c) { libre = libre.slice(0, c.inicio) + " " + libre.slice(c.fin); });
      var palabras = sinTilde(libre).replace(/\b(itc|bt|apdos?|apartados?)\b|[.,;:()]/g, " ").split(/\s+/).filter(function (p) { return p.length > 1; });
      if (!palabras.length) { res.innerHTML = html; return; }
      var hits = datos.filter(function (s) { return palabras.every(function (p) { return s.n.indexOf(p) >= 0; }); });
      hits.sort(function (a, b) {
        var sa = palabras.filter(function (p) { return a.nt.indexOf(p) >= 0; }).length, sb = palabras.filter(function (p) { return b.nt.indexOf(p) >= 0; }).length;
        return sb - sa;
      });
      hits.slice(0, 40).forEach(function (s) {
        html += '<a class="r" href="' + esc(s.p + ".html" + (s.a ? "#" + s.a : "")) + '"><b>' + esc(s.t) + "</b><span>" + fragmento(s.x, palabras) + "</span></a>";
      });
      html += '<p class="r-info">' + hits.length + " resultado" + (hits.length === 1 ? "" : "s") + (hits.length > 40 ? " (se muestran 40)" : "") + "</p>";
    }
    res.innerHTML = html;
  }

  q.addEventListener("focus", cargar, { once: true });
  q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(pintar, 150); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { var a = res.querySelector("a.r"); if (a) { e.preventDefault(); location.href = a.href; } }
    if (e.key === "Escape") { q.value = ""; res.innerHTML = ""; }
  });
})();
