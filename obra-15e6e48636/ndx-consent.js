/* Nexell — consentimiento de cookies publicitarias (LSSI art. 22.2).
   Google Ads NO se carga hasta que el usuario acepta. Sin aceptación no hay etiqueta, cookies ni conversiones. */
(function () {
    var KEY = 'ndx_consent_ads', ADS_ID = 'AW-17992598707', loaded = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    function loadAds() {
        if (loaded) return; loaded = true;
        var s = document.createElement('script'); s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS_ID;
        document.head.appendChild(s);
        window.gtag('js', new Date()); window.gtag('config', ADS_ID);
    }
    window.ndx_track_form = function () { if (loaded) window.gtag('event', 'conversion', { 'send_to': ADS_ID + '/ALwKCOypjIMcELOJxYND', 'value': 350.0, 'currency': 'EUR' }); };
    window.ndx_track_call = function () { if (loaded) window.gtag('event', 'conversion', { 'send_to': ADS_ID + '/6Y-BCO-pjIMcELOJxYND', 'value': 1.0, 'currency': 'EUR' }); };
    document.addEventListener('click', function (e) { var l = e.target.closest && e.target.closest('a[href^="tel:"]'); if (l) window.ndx_track_call(); });
    function banner() {
        if (document.getElementById('ndx-consent')) return;
        var d = document.createElement('div'); d.id = 'ndx-consent'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies');
        d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#003C71;color:#fff;padding:14px 16px;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 -2px 12px rgba(0,0,0,.25);';
        var b = 'font:inherit;font-weight:600;padding:9px 18px;border-radius:6px;border:2px solid #fff;cursor:pointer;min-width:120px;';
        d.innerHTML = '<div style="max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;">' +
            '<p style="margin:0;flex:1 1 320px;">Usamos cookies de Google Ads para medir si nuestros anuncios generan solicitudes. Solo se activan si las aceptas. <a href="/obra-15e6e48636/politica-privacidad#cookies" style="color:#fff;text-decoration:underline;">Más información</a></p>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            '<button type="button" id="ndx-consent-no" style="' + b + 'background:#fff;color:#003C71;">Rechazar</button>' +
            '<button type="button" id="ndx-consent-si" style="' + b + 'background:#fff;color:#003C71;">Aceptar</button></div></div>';
        document.body.appendChild(d);
        document.getElementById('ndx-consent-si').onclick = function () { set('si'); d.remove(); loadAds(); };
        document.getElementById('ndx-consent-no').onclick = function () { set('no'); d.remove(); };
    }
    window.ndxCookies = function () { set(''); try { localStorage.removeItem(KEY); } catch (e) {} banner(); };
    var c = get();
    if (c === 'si') loadAds();
    else if (c !== 'no') { if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner); }
})();
