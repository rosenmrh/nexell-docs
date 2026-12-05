/* NexellCitas — convierte citas del REBT en enlaces a su apartado de nexell.es/normativa/rebt/.
 *
 *   NexellCitas.citas("ITC-BT-19 apdo. 2.2.2")  → [{texto, inicio, fin, pagina, ancla, href, exacto, motivo, tipo}]
 *   NexellCitas.enlazar("…texto plano…")        → HTML escapado con <a class="cita-rebt" href=…> en cada cita
 *   NexellCitas.enlazarNodo(elemento)           → enlaza en el DOM los nodos de texto de un elemento ya pintado
 *
 * Plantilla: _build/normativa/build_rebt.py la copia a normativa/rebt/citas.js e inserta las anclas que existen
 * (ANCLAS) y la versión del BOE. Con ANCLAS, una cita solo es «exacta» si su ancla existe; si no, se enlaza el
 * apartado superior o la página y se dice por qué (motivo). Nunca se inventa un ancla.
 * Las Guías Técnicas del Ministerio no se reproducen: «Guía BT-19» enlaza a su PDF oficial (GUIAS).
 */
(function (raiz) {
  "use strict";
  var ANCLAS = /*ANCLAS*/null;
  var GUIAS = /*GUIAS*/null;
  var VERSION = /*VERSION*/"";
  var BASE = "/normativa/rebt/";

  var N = "\\d+(?:\\.\\d+)*";
  var RE_ITC = /(?:\bITC[\s -]*BT|\(ITC\)[\s ]*BT)[\s -]*(\d{1,2})(?![\d.]\d)/g;
  var RE_GUIA = /\bGu[ií]a(?:[\s ]+[Tt][ée]cnica)?(?:[\s ]+de[\s ]+[Aa]plicaci[óo]n)?[\s -]+BT[\s -]*(\d{1,2})\b/g;
  var Q = [
    // lista («apdos. 2.3 y 4», «Tablas 1 y 2») solo con la palabra en plural; en singular, «Tabla 2 y 52» es otra ITC
    { tipo: "apdo", re: new RegExp("^\\s*,?\\s*\\(?\\s*(?:apdos\\.|apartados)\\s*(" + N + ")((?:\\s*(?:,|y)\\s*" + N + "(?![\\d]))*)") },
    { tipo: "apdo", re: new RegExp("^\\s*,?\\s*\\(?\\s*(?:apdo\\.|apartado)\\s*(" + N + ")()") },
    { tipo: "tabla", re: /^\s*,?\s*\(?\s*Tablas\s+(\d+)((?:\s*(?:,|y)\s*\d+(?!\d))*)/ },
    { tipo: "tabla", re: /^\s*,?\s*\(?\s*Tabla\s+(\d+)()/ },
    { tipo: "figura", re: /^\s*,?\s*\(?\s*Figuras?\s+(\d+)()/ },
    { tipo: "esquema", re: new RegExp("^\\s*,?\\s*\\(?\\s*Esquemas?\\s+(" + N + ")()") },
    { tipo: "apdo", re: /^[  ]+(\d+\.\d+(?:\.\d+)*)(?![\d])()/ },
    { tipo: "nota", re: /^\s*,?\s*\(?\s*notas?\s+(\d+)()/ }
  ];
  var RE_OTRA = /^\s*(?:,|\by\b)\s*(\d{1,2})(?![\d.]\d|\s*(?:%|W|A|V|kW|m|mm))/;

  function pagina(n) { n = parseInt(n, 10); return (n < 10 ? "itc-bt-0" : "itc-bt-") + n; }

  /** Ancla para (página, tipo, número). Devuelve {ancla, exacto, motivo}. */
  function resolver(pag, tipo, num) {
    var lista = ANCLAS && ANCLAS[pag];
    if (ANCLAS && !lista) return { ancla: null, exacto: false, motivo: "no hay página " + pag };
    if (!tipo || tipo === "nota") return { ancla: "", exacto: !tipo, motivo: tipo ? "nota sin tabla: se enlaza la ITC" : "" };
    var pref = tipo === "apdo" ? "apdo-" : tipo + "-";
    var id = pref + String(num).replace(/\./g, "-");
    if (!lista || lista.indexOf(id) >= 0) return { ancla: id, exacto: true, motivo: "" };
    if (tipo === "apdo") {
      var p = String(num).split(".");
      while (p.length > 1) {
        p.pop();
        var sup = "apdo-" + p.join("-");
        if (lista.indexOf(sup) >= 0) return { ancla: sup, exacto: false, motivo: "no existe el apdo. " + num + ": se enlaza el " + p.join(".") };
      }
    }
    return { ancla: "", exacto: false, motivo: "no existe " + id + " en " + pag + ": se enlaza la ITC" };
  }

  function ref(texto, ini, fin, pag, tipo, num, extra) {
    var r = resolver(pag, tipo, num);
    var o = { texto: texto.slice(ini, fin), inicio: ini, fin: fin, pagina: pag, tipo: tipo || "itc", numero: num || "",
              ancla: r.ancla, exacto: r.exacto, motivo: r.motivo,
              href: r.ancla === null ? null : BASE + pag + ".html" + (r.ancla ? "#" + r.ancla : "") };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }

  /** Todas las citas del texto, en orden. */
  function citas(texto) {
    texto = String(texto == null ? "" : texto);
    var out = [], m;
    RE_ITC.lastIndex = 0;
    while ((m = RE_ITC.exec(texto))) {
      var pag = pagina(m[1]), pos = RE_ITC.lastIndex, ini = m.index, propias = 0, tablaPrev = null;
      for (var guard = 0; guard < 20; guard++) {
        var resto = texto.slice(pos), hecho = false;
        for (var i = 0; i < Q.length; i++) {
          var q = Q[i], mm = q.re.exec(resto);
          if (!mm) continue;
          // «(» solo abre el primer calificativo: en «apdo. 7 (apdo. 6 en 2002)» el paréntesis no es otra cita
          if (propias && /^\s*,?\s*\(/.test(mm[0])) { mm = null; break; }
          if (/^\s*en\s+(?:19|20)\d\d|^\s*de\s+la\s+redacci/.test(resto.slice(mm[0].length))) { mm = null; break; }
          var nums = [mm[1]].concat((mm[2] || "").split(/\s*(?:,|y)\s*/).filter(Boolean));
          var a = pos + mm[0].indexOf(mm[1], mm[0].search(/\S/)), fin = pos + mm[0].length;
          if (q.tipo === "nota") {
            if (tablaPrev) out.push(ref(texto, a, fin, pag, "tabla", tablaPrev, { nota: mm[1], motivo: "la nota " + mm[1] + " está en la tabla " + tablaPrev }));
            else out.push(ref(texto, propias ? a : ini, fin, pag, "nota", mm[1], { nota: mm[1] }));
          } else {
            for (var j = 0; j < nums.length; j++) {
              var s = j === 0 ? (propias ? a : ini) : pos + mm[0].lastIndexOf(nums[j]);
              var e = j === 0 ? (nums.length > 1 ? a + nums[0].length : fin) : s + nums[j].length;
              out.push(ref(texto, s, e, pag, q.tipo, nums[j]));
              propias++;
            }
            tablaPrev = q.tipo === "tabla" ? nums[nums.length - 1] : null;
          }
          pos = fin; hecho = true; break;
        }
        if (hecho) continue;
        var o = RE_OTRA.exec(texto.slice(pos));
        if (o) {  // «ITC-BT-10, 15, 19 y 52»: otra ITC
          if (!propias) out.push(ref(texto, ini, pos, pag));
          pag = pagina(o[1]); ini = pos + o[0].lastIndexOf(o[1]); pos += o[0].length; propias = 0; tablaPrev = null;
          continue;
        }
        break;
      }
      if (!propias) out.push(ref(texto, ini, pos, pag));
      RE_ITC.lastIndex = pos;
    }
    RE_GUIA.lastIndex = 0;
    while ((m = RE_GUIA.exec(texto))) {
      var g = GUIAS && GUIAS[("0" + parseInt(m[1], 10)).slice(-2)];
      out.push({ texto: m[0], inicio: m.index, fin: RE_GUIA.lastIndex, pagina: null, tipo: "guia", numero: m[1], ancla: null,
                 exacto: !!g, href: g ? g.url : null, motivo: g ? "Guía Técnica del Ministerio (no se reproduce: enlace oficial)" : "sin guía oficial registrada para BT-" + m[1] });
    }
    out.sort(function (x, y) { return x.inicio - y.inicio; });
    return out.filter(function (c, k) { return !k || c.inicio >= out[k - 1].fin; });  // sin solapes
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function a(c) {
    var t = c.motivo ? ' title="' + esc(c.motivo) + '"' : "";
    var ext = c.tipo === "guia" ? ' target="_blank" rel="noopener"' : "";
    return '<a class="cita-rebt' + (c.exacto ? "" : " cita-aprox") + '" href="' + esc(c.href) + '"' + t + ext + ">" + esc(c.texto) + "</a>";
  }

  /** Texto plano → HTML escapado con enlaces. */
  function enlazar(texto) {
    texto = String(texto == null ? "" : texto);
    var cs = citas(texto).filter(function (c) { return c.href; }), out = "", p = 0;
    cs.forEach(function (c) { out += esc(texto.slice(p, c.inicio)) + a(c); p = c.fin; });
    return out + esc(texto.slice(p));
  }

  /** Enlaza las citas de los nodos de texto de un elemento del DOM (no toca enlaces, scripts ni campos). */
  function enlazarNodo(el) {
    if (!el || typeof document === "undefined") return 0;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodos = [], n, k = 0;
    while ((n = w.nextNode())) {
      if (n.parentNode.closest && n.parentNode.closest("a,script,style,textarea,input,select,option")) continue;
      if (/ITC|Gu[ií]a/.test(n.nodeValue)) nodos.push(n);
    }
    nodos.forEach(function (t) {
      var h = enlazar(t.nodeValue);
      if (h.indexOf("<a ") < 0) return;
      var span = document.createElement("span");
      span.innerHTML = h;
      k += span.querySelectorAll("a").length;
      t.parentNode.replaceChild(span, t);
    });
    return k;
  }

  var api = { citas: citas, enlazar: enlazar, enlazarNodo: enlazarNodo, resolver: resolver, pagina: pagina,
              version: VERSION, base: function (b) { if (b) BASE = b; return BASE; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.NexellCitas = api;
})(typeof window !== "undefined" ? window : this);
