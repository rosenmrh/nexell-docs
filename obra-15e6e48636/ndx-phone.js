/* Nexell — contacto por WhatsApp.
 * El teléfono NO se muestra en la web (decisión de Rosen, 04/12/2026): solo el botón de WhatsApp.
 * El número se reconstruye aquí para el enlace wa.me y no aparece como texto en ninguna página.
 */
(function(){
  var _p=['491','585','672','34'];
  var _n=_p[3]+_p[2]+_p[1]+_p[0];
  var waUrl='https://wa.me/'+_n+'?text='+encodeURIComponent('Hola, necesito información sobre una instalación');
  document.querySelectorAll('[data-ndx-tel]').forEach(function(el){
    if(el.getAttribute('data-ndx-tel')==='wa'){el.href=waUrl;}
    else{el.remove();}
  });
})();
