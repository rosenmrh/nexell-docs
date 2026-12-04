/* Nexell Dox — filtro básico contra envíos automatizados de formularios.
   Campo trampa oculto + tiempo mínimo antes de enviar. No sustituye a la validación en el receptor. */
(function () {
    var loaded = Date.now();
    var MIN_MS = 3000;
    function prepare() {
        var forms = document.querySelectorAll('form');
        for (var i = 0; i < forms.length; i++) {
            if (forms[i].querySelector('input[name="ndx_hp"]')) continue;
            var w = document.createElement('div');
            w.setAttribute('aria-hidden', 'true');
            w.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;';
            var inp = document.createElement('input');
            inp.type = 'text'; inp.name = 'ndx_hp'; inp.tabIndex = -1; inp.autocomplete = 'off';
            w.appendChild(inp);
            forms[i].appendChild(w);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepare); else prepare();
    document.addEventListener('submit', function (e) {
        var f = e.target;
        if (!f || f.tagName !== 'FORM') return;
        var hp = f.querySelector('input[name="ndx_hp"]');
        if ((hp && hp.value) || (Date.now() - loaded < MIN_MS)) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);
})();
