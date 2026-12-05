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
  var ANCLAS = {"itc-bt-01":[],"itc-bt-02":[],"itc-bt-03":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-3-1","apdo-3-2","apdo-4","apdo-5","apdo-5-1","apdo-5-2","apdo-5-3","apdo-5-4","apdo-5-5","apdo-5-6","apdo-5-7","apdo-5-8","apdo-5-9","apdo-5-10","apdo-5-11","apdo-6","apdo-7","apendice-i","apendice-i-apdo-1","apendice-i-apdo-2","apendice-i-apdo-2-1","apendice-i-apdo-2-1-1","apendice-i-apdo-2-1-2","apendice-i-apdo-2-2","apendice-i-apdo-2-3","apendice-ii","apendice-ii-apdo-1","apendice-ii-apdo-1-1","apendice-ii-apdo-1-2","apendice-ii-apdo-1-3","apendice-ii-apdo-1-4","apendice-ii-apdo-1-5","apendice-ii-apdo-1-6","apendice-ii-apdo-2","apendice-ii-apdo-2-1","apendice-ii-apdo-2-2","apendice-ii-apdo-2-3","apendice-ii-apdo-2-4","apendice-ii-apdo-3","apendice-ii-apdo-3-1","apendice-ii-apdo-3-2","apendice-ii-apdo-3-3","apendice-ii-apdo-3-4","apendice-ii-apdo-3-5","apendice-ii-apdo-4","apendice-ii-apdo-4-1","apendice-ii-apdo-4-2","apendice-ii-apdo-4-3","apendice-ii-apdo-4-4","apendice-ii-apdo-2-5","apendice-ii-apdo-2-6","apendice-ii-apdo-2-7","apendice-ii-apdo-3-1-1","apendice-ii-apdo-3-1-2","apendice-ii-apdo-3-2-1","apendice-ii-apdo-3-2-2","apendice-ii-apdo-3-2-3","apendice-ii-apdo-3-2-4","apendice-ii-apdo-3-3-1","apendice-ii-apdo-3-3-2","apendice-ii-apdo-3-4-1","apendice-ii-apdo-3-4-2","apendice-ii-apdo-3-5-1","apendice-ii-apdo-3-5-2","apendice-ii-apdo-3-6","apendice-ii-apdo-3-6-1","apendice-ii-apdo-3-6-2"],"itc-bt-04":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-4","apdo-5","apdo-5-1","apdo-5-2","apdo-5-3","apdo-5-4","apdo-5-5","apdo-5-6","apdo-6"],"itc-bt-05":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-4","apdo-4-1","apdo-4-2","apdo-5","apdo-5-1","apdo-5-2","apdo-5-2-1","apdo-5-2-2","apdo-5-2-3","apdo-6","apdo-6-1","apdo-6-2","apdo-6-3"],"itc-bt-06":["apdo-1","apdo-1-1","apdo-1-1-1","apdo-1-1-2","apdo-1-2","apdo-1-3","apdo-1-4","apdo-1-5","apdo-2","apdo-2-1","apdo-2-2","apdo-2-2-1","apdo-2-2-2","apdo-2-3","tabla-1","tabla-2","apdo-3","apdo-3-1","apdo-3-1-1","apdo-3-1-2","apdo-3-2","apdo-3-2-1","apdo-3-2-1-1","apdo-3-2-1-2","figura-1","apdo-3-2-2","apdo-3-3","apdo-3-4","apdo-3-5","apdo-3-6","apdo-3-7","apdo-3-8","apdo-3-9","apdo-3-9-1","apdo-3-9-1-1","apdo-3-9-1-2","apdo-3-9-1-3","apdo-3-9-1-4","apdo-3-9-1-5","apdo-3-9-1-6","apdo-3-9-1-7","apdo-3-9-1-8","apdo-3-9-1-9","apdo-3-9-2","apdo-3-9-2-1","apdo-3-9-2-2","apdo-3-9-2-3","apdo-3-9-2-4","apdo-3-9-2-5","apdo-3-9-2-6","apdo-3-9-2-7","apdo-4","apdo-4-1","apdo-4-2","apdo-4-2-1","apdo-4-2-1-1","tabla-3","apdo-4-2-1-2","tabla-4","tabla-5","apdo-4-2-2","apdo-4-2-2-1","apdo-4-2-2-2","tabla-6","apdo-4-2-2-3","tabla-7","apdo-4-2-3","tabla-8","tabla-9","apdo-4-3","tabla-10","apdo-4-4"],"itc-bt-07":["apdo-1","tabla-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-1-3","apdo-2-1-3-1","apdo-2-1-3-2","apdo-2-1-4","apdo-2-1-5","apdo-2-1-6","apdo-2-2","apdo-2-2-1","apdo-2-2-2","apdo-2-2-3","apdo-2-3","apdo-3","apdo-3-1","apdo-3-1-1","tabla-2","apdo-3-1-2","apdo-3-1-2-1","tabla-3","tabla-4","tabla-5","apdo-3-1-2-2","apdo-3-1-2-2-1","tabla-6","apdo-3-1-2-2-2","tabla-7","apdo-3-1-2-2-3","tabla-8","apdo-3-1-2-2-4","tabla-9","apdo-3-1-3","apdo-3-1-4","apdo-3-1-4-1","tabla-10","tabla-11","tabla-12","apdo-3-1-4-2","apdo-3-1-4-2-1","tabla-13","apdo-3-1-4-2-2","apdo-3-1-4-2-3","tabla-14","tabla-15","apdo-3-2","tabla-16","tabla-17","apdo-3-3"],"itc-bt-08":["apdo-1","apdo-1-1","figura-1","figura-2","figura-3","apdo-1-2","figura-4","apdo-1-3","figura-5","apdo-1-4","apdo-2","tabla-1"],"itc-bt-09":["apdo-1","apdo-2","apdo-3","apdo-4","apdo-5","apdo-5-1","apdo-5-2","apdo-5-2-1","apdo-5-2-2","apdo-5-2-3","apdo-6","apdo-6-1","apdo-6-2","apdo-7","apdo-7-1","apdo-7-2","apdo-8","apdo-9","apdo-10"],"itc-bt-10":["apdo-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-2","apdo-3","apdo-3-1","tabla-1","apdo-3-2","apdo-3-3","apdo-3-4","apdo-4","apdo-4-1","apdo-4-2","apdo-5","apdo-5-1","apdo-5-2","apdo-6","apdo-7"],"itc-bt-11":["apdo-1","apdo-1-1","apdo-1-2","tabla-1","apdo-1-2-1","tabla-2","apdo-1-2-2","apdo-1-2-3","apdo-1-2-4","apdo-1-3","apdo-1-4"],"itc-bt-12":["apdo-1","apdo-1-1","apdo-1-2","apdo-2","apdo-2-1","esquema-2-1","apdo-2-2","apdo-2-2-1","esquema-2-2-1","apdo-2-2-2","esquema-2-2-2","apdo-2-2-3","esquema-2-2-3"],"itc-bt-13":["apdo-1","apdo-1-1","apdo-1-2","apdo-2","apdo-2-1","apdo-2-2"],"itc-bt-14":["apdo-1","apdo-2","apdo-3","tabla-1"],"itc-bt-15":["apdo-1","apdo-2","tabla-1","apdo-3"],"itc-bt-16":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-2-1","apdo-2-2-2","apdo-3","apdo-4"],"itc-bt-17":["apdo-1","apdo-1-1","apdo-1-2","apdo-1-3"],"itc-bt-18":["apdo-1","apdo-2","apdo-3","figura-1","apdo-3-1","apdo-3-2","tabla-1","apdo-3-3","apdo-3-4","tabla-2","apdo-4","apdo-4-1","apdo-5","apdo-6","apdo-7","apdo-8","apdo-9","tabla-3","tabla-4","tabla-5","apdo-10","apdo-11","apdo-12"],"itc-bt-19":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-2-1","apdo-2-2-2","apdo-2-2-3","tabla-1","apdo-2-2-4","apdo-2-3","tabla-2","apdo-2-4","apdo-2-5","apdo-2-6","apdo-2-7","apdo-2-8","apdo-2-9","tabla-3","apdo-2-10","apdo-2-11"],"itc-bt-20":["apdo-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-1-3","apdo-2-2","tabla-1","tabla-2","apdo-2-2-1","apdo-2-2-2","apdo-2-2-3","apdo-2-2-4","apdo-2-2-5","apdo-2-2-6","apdo-2-2-7","apdo-2-2-8","apdo-2-2-9","apdo-2-2-10","apdo-3"],"itc-bt-21":["apdo-1","apdo-1-1","apdo-1-2","apdo-1-2-1","tabla-1","tabla-2","apdo-1-2-2","tabla-3","tabla-4","tabla-5","apdo-1-2-3","tabla-6","tabla-7","apdo-1-2-4","tabla-8","tabla-9","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","tabla-10","apdo-2-4","apdo-3","apdo-3-1","apdo-3-2","tabla-11","apdo-4","apdo-4-1"],"itc-bt-22":["apdo-1","apdo-1-1","apdo-1-2","tabla-1"],"itc-bt-23":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-3-1","apdo-3-2","apdo-4","tabla-1"],"itc-bt-24":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-3-4","figura-1","apdo-3-5","apdo-4","apdo-4-1","apdo-4-1-1","tabla-1","figura-2","figura-3","apdo-4-1-2","figura-4","apdo-4-1-3","figura-5","figura-6","tabla-2","figura-7","figura-8","apdo-4-2","apdo-4-3","figura-9","figura-10","apdo-4-4","apdo-4-5"],"itc-bt-25":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","apdo-2-3-1","apdo-2-3-2","apdo-3","tabla-1","apdo-4","tabla-2"],"itc-bt-26":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-3-4","apdo-3-5","apdo-4","apdo-5","apdo-6","apdo-6-1","apdo-6-1-1","apdo-6-1-2","apdo-6-2","apdo-6-3","apdo-7","apdo-7-1","apdo-7-2"],"itc-bt-27":["apdo-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-1-3","apdo-2-1-4","apdo-2-2","apdo-2-3","tabla-1","apdo-3","apdo-4","figura-1","figura-2","figura-3","figura-4","figura-5","figura-6","figura-7"],"itc-bt-28":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","apdo-3","apdo-3-1","apdo-3-1-1","apdo-3-1-2","apdo-3-1-3","apdo-3-2","apdo-3-3","apdo-3-3-1","apdo-3-3-2","apdo-3-4","apdo-3-4-1","apdo-3-4-2","apdo-4","apdo-5","apdo-6"],"itc-bt-29":["apdo-1","apdo-2","apdo-3","apdo-4","apdo-4-1","apdo-4-1-1","apdo-4-1-2","apdo-4-2","apdo-5","apdo-6","apdo-6-1","apdo-6-2","apdo-6-3","apdo-7","apdo-7-1","apdo-7-2","tabla-1","apdo-7-3","apdo-8","apdo-8-1","apdo-8-2","tabla-2","apdo-8-3","apdo-9","apdo-9-1","apdo-9-2","apdo-9-3","tabla-3","tabla-4","tabla-5"],"itc-bt-30":["apdo-1","apdo-1-1","apdo-1-1-1","apdo-1-1-2","apdo-1-1-3","apdo-1-2","apdo-1-3","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-2","apdo-2-3","apdo-2-4","apdo-2-5","apdo-3","apdo-4","apdo-5","apdo-6","apdo-7","apdo-8","apdo-9","apdo-9-1"],"itc-bt-31":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-2-1","apdo-2-2-2","apdo-2-2-3","apdo-2-2-4","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-3-4","apdo-4","figura-1","figura-2","figura-3","figura-4","figura-5"],"itc-bt-32":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-4","apdo-4-1","apdo-4-2","apdo-5","apdo-5-1","apdo-5-2","apdo-6"],"itc-bt-33":["apdo-1","apdo-2","apdo-2-1","apdo-3","apdo-3-1","apdo-3-2","apdo-4","apdo-4-1","apdo-4-2","apdo-5","apdo-5-1","apdo-5-2","apdo-5-3","apdo-6","apdo-6-1"],"itc-bt-34":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-4","apdo-5","apdo-6","apdo-6-1","apdo-6-2","apdo-6-3","apdo-6-4","apdo-6-4-1","apdo-6-4-2","apdo-6-4-3","apdo-6-4-4","apdo-6-5","apdo-6-6","apdo-6-7"],"itc-bt-35":["apdo-1","apdo-2"],"itc-bt-36":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-3","apdo-4"],"itc-bt-37":["apdo-1"],"itc-bt-38":["apdo-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-1-3","apdo-2-1-4","apdo-2-1-5","apdo-2-2","figura-1","apdo-2-3","figura-2","apdo-2-4","apdo-2-4-1","apdo-2-4-2","apdo-2-4-3","apdo-3"],"itc-bt-39":["apdo-1","apdo-2","apdo-3"],"itc-bt-40":["apdo-1","apdo-2","apdo-3","apdo-4","apdo-4-1","apdo-4-2","apdo-4-3","apdo-4-3-1","apdo-4-3-2","apdo-4-3-2-1","apdo-4-3-2-2","apdo-4-3-3","apdo-4-3-4","apdo-5","apdo-6","apdo-7","apdo-8","apdo-8-1","apdo-8-2","apdo-8-2-1","apdo-8-2-2","apdo-8-2-3","apdo-8-3","apdo-9","apdo-10","figura-1","figura-2","figura-3","figura-4","tabla-1","tabla-2","figura-5"],"itc-bt-41":["apdo-1","apdo-2"],"itc-bt-42":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-3-3-1","apdo-3-3-2","apdo-4","apdo-4-1","apdo-4-2","apdo-4-3","apdo-4-3-1","apdo-4-3-2","apdo-4-3-3"],"itc-bt-43":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","tabla-1","apdo-2-3","apdo-2-4","apdo-2-5","apdo-2-6","apdo-2-7"],"itc-bt-44":["apdo-1","apdo-2","apdo-2-1","apdo-2-1-1","apdo-2-1-2","apdo-2-1-3","apdo-2-1-4","apdo-2-2","apdo-2-3","apdo-3","apdo-3-1","apdo-3-2","apdo-4","apdo-5"],"itc-bt-45":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","apdo-3","apdo-3-1","apdo-3-1-1","apdo-3-1-2","apdo-3-2","apdo-3-3"],"itc-bt-46":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-2-1","apdo-3-3","apdo-3-4","apdo-3-5","apdo-4","apdo-4-1","apdo-5","apdo-5-1","apdo-6"],"itc-bt-47":["apdo-1","apdo-2","apdo-3","apdo-3-1","apdo-3-2","apdo-3-3","apdo-4","apdo-5","apdo-6","tabla-1","apdo-7","apdo-8"],"itc-bt-48":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","apdo-3"],"itc-bt-49":["apdo-1","apdo-2","apdo-2-1","apdo-2-2","apdo-2-3","apdo-2-4","apdo-2-5","apdo-3"],"itc-bt-50":["apdo-1","apdo-2"],"itc-bt-51":["apdo-1","apdo-2","apdo-3","apdo-4","apdo-5","apdo-5-1","apdo-5-2","apdo-5-3"],"itc-bt-52":["apdo-1","apdo-2","apdo-3","apdo-3-1","tabla-1","apdo-3-2","apdo-3-3","apdo-3-3-1","apdo-3-3-2","apdo-4","apdo-4-1","apdo-4-2","apdo-4-3","apdo-5","tabla-2","apdo-5-1","apdo-5-2","apdo-5-3","apdo-5-4","tabla-3","apdo-5-5","apdo-6","apdo-6-1","apdo-6-2","apdo-6-2-1","apdo-6-2-2","apdo-6-2-3","apdo-6-2-3-1","apdo-6-2-3-2","apdo-6-3","apdo-6-4","apdo-7","apdo-7-1"],"real-decreto":["articulo-unico","disposicion-adicional-primera","disposicion-adicional-segunda","disposicion-adicional-tercera","disposicion-adicional-cuarta","disposicion-transitoria-primera","disposicion-transitoria-segunda","disposicion-transitoria-tercera","disposicion-derogatoria-única","disposicion-final-primera","disposicion-final-segunda","disposicion-final-tercera","art-1","art-2","art-3","art-4","art-5","art-6","art-7","art-8","art-9","art-10","art-11","art-12","art-13","art-14","art-15","art-16","art-17","art-18","art-19","art-20","art-21","art-22","art-23","art-24","art-25","art-26","art-27","art-28","art-29"]};
  var GUIAS = {"03":{"titulo":"BT-03. Instaladores autorizados en baja tensión","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_03_sep03R1.pdf"},"04":{"titulo":"BT-04. Documentación y puesta en servicio de las instalaciones","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_04_sep03R1.pdf"},"05":{"titulo":"BT-05. Verificaciones e Inspecciones","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_05_sep03R1.pdf"},"10":{"titulo":"BT-10. Previsión de cargas para suministros en baja tensión","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_10_sep03R1.pdf"},"12":{"titulo":"BT-12. Esquemas","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_12_sep03R1.pdf"},"13":{"titulo":"BT-13. Cajas generales de protección","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_13_sep03R1.pdf"},"14":{"titulo":"BT-14. Línea general de alimentación","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_14_sep03R1.pdf"},"15":{"titulo":"BT-15. Derivaciones Individuales","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_15_sep03R1.pdf"},"16":{"titulo":"BT-16. Contadores: Ubicación y sistemas de Instalación","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_16_sep03R1.pdf"},"17":{"titulo":"BT-17. Dispositivos generales e individuales de mando y protección .","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/ITC-BT-17_guia_E_Sep_20_R2.pdf"},"19":{"titulo":"BT-19. Instalaciones interiores o receptoras. Prescripciones generales","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_19_feb09R2.pdf"},"20":{"titulo":"BT-20. Instalaciones interiores o receptoras. Sistemas de instalación","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_20_sep03R1.pdf"},"21":{"titulo":"BT-21. Tubos y canales protectoras","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_21_sep03R1.pdf"},"25":{"titulo":"BT-25. Instalaciones interiores en viviendas. Número de circuitos y características","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_25_jul12R2.pdf"},"26":{"titulo":"BT-26. Instalaciones interiores en viviendas. Prescripciones generales de instalaciones","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_26_sep03R1.pdf"},"27":{"titulo":"BT-27. Locales que contienen una bañera o ducha","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_27_sep03R1.pdf"},"49":{"titulo":"BT-49. Instalaciones eléctricas en muebles","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_49_sep03R1.pdf"},"28":{"titulo":"BT-28. Instalaciones en locales de pública concurrencia","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_28_mar15R3.pdf"},"09":{"titulo":"BT-09. Instalaciones de alumbrado exterior","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/ITC-BT-09_guia_E_jul_20_R2.pdf"},"08":{"titulo":"BT-08. Sistema de conexión del neutro y de las masas en redes de distribución de energía eléctrica","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_08_oct05R1.pdf"},"18":{"titulo":"BT-18. Instalaciones de puesta a tierra","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_18_oct05R1.pdf"},"22":{"titulo":"BT-22. Protección contra sobreintensidades","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_22_oct05R1.pdf"},"23":{"titulo":"BT-23. Protección contra sobretensiones","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_23_nov19R4.pdf"},"24":{"titulo":"BT-24. Protección contra los contactos directos e indirectos","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_24_jun19R2.pdf"},"29":{"titulo":"BT-29. Instalaciones eléctricas de los locales con riesgo de incendio o explosión","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_29_nov19R4.pdf"},"30":{"titulo":"BT-30. Instalaciones en locales de características especiales","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_30_feb09R1.pdf"},"33":{"titulo":"BT-33. Instalaciones provisionales y temporales de obras","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/ITC-BT-33%20guia%20E%20ene%2024%20R2.pdf"},"40":{"titulo":"BT-40. Instalaciones generadoras de baja tensión","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/Guia_bt_40_sep13R1.pdf"},"52":{"titulo":"BT-52. Infraestructuras para la recarga de vehículos eléctricos","url":"https://industria.gob.es/Calidad-Industrial/seguridadindustrial/instalacionesindustriales/baja-tension/Documents/bt/guia_bt_52_nov17R1.pdf"}};
  var VERSION = "03/09/2025";
  var BASE = "/normativa/rebt/";

  var N = "\\d+(?:\\.\\d+)*";
  var RE_ITC = /(?:\bITC[\s -]*BT|\(ITC\)[\s ]*BT)[\s -]*(\d{1,2})(?![\d.]\d)/g;
  var RE_GUIA = /\bGu[ií]a(?:[\s ]+[Tt][ée]cnica)?(?:[\s ]+de[\s ]+[Aa]plicaci[óo]n)?[\s -]+BT[\s -]*(\d{1,2})\b/g;
  // Unidad tras un número: «2.5 mm²», «30 mA», «16 A» no son apartados ni ITC
  var UNIDAD = "\\s*(?:%|°|º|Ω|²|(?:mm|cm|dm|km|m|mA|kA|A|mV|kV|V|kVA|VA|kW|W|kWh|Wh|Hz|ms|s|min|h|kg|g|l|lx|ohm|K)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ]))";
  var Q = [
    // lista («apdos. 2.3 y 4», «Tablas 1 y 2») solo con la palabra en plural; en singular, «Tabla 2 y 52» es otra ITC
    { tipo: "apdo", re: new RegExp("^\\s*,?\\s*\\(?\\s*(?:apdos\\.|apartados)\\s*(" + N + ")((?:\\s*(?:,|y)\\s*" + N + "(?![\\d]))*)", "i") },
    { tipo: "apdo", re: new RegExp("^\\s*,?\\s*\\(?\\s*(?:apdo\\.|apartado)\\s*(" + N + ")()", "i") },
    { tipo: "tabla", re: /^\s*,?\s*\(?\s*Tablas\s+(\d+)((?:\s*(?:,|y)\s*\d+(?!\d))*)/i },
    { tipo: "tabla", re: /^\s*,?\s*\(?\s*Tabla\s+(\d+)()/i },
    { tipo: "figura", re: /^\s*,?\s*\(?\s*Figuras?\s+(\d+)()/i },
    { tipo: "esquema", re: new RegExp("^\\s*,?\\s*\\(?\\s*Esquemas?\\s+(" + N + ")()", "i") },
    { tipo: "apendice", re: /^\s*,?\s*\(?\s*ap[ée]ndice\s+([IVX]+|\d{1,2})(?![\w.]\w)()/i },
    { tipo: "apdo", re: new RegExp("^[  ]+(\\d+\\.\\d+(?:\\.\\d+)*)(?!\\d)(?!" + UNIDAD + ")()") },
    { tipo: "nota", re: /^\s*,?\s*\(?\s*notas?\s+(\d+)()/i }
  ];
  // «apdo. 2.1 del apéndice I»: el apéndice va detrás del apartado
  var RE_DEL_APX = /^\s*,?\s*del\s+ap[ée]ndice\s+([IVX]+|\d{1,2})(?![\w.]\w)/i;
  // Otra ITC tras «,» o «y» («ITC-BT-10, 15 y 52») solo si el número va seguido de fin, «,», «;», «)», «y», fin de
  // frase u otra cita. «ITC-BT-25, 5 tomas», «ITC-BT-19, 30 mA», «ITC-BT-25 y 16 A» no son otra ITC.
  var SIGUE_CITA = "(?=\\s*(?:$|[,;)]|y\\b|\\.(?!\\d)|\\(?\\s*(?:apdos?\\.|apartados?|tablas?|figuras?|esquemas?|notas?|ap[ée]ndice|ITC|Gu[ií]a)))";
  var RE_OTRA = new RegExp("^\\s*(?:,|\\by\\b)\\s*(\\d{1,2})(?!\\d)(?![.,]\\d)" + SIGUE_CITA, "i");

  function romano(x) {
    if (/^[IVX]+$/i.test(x)) return x.toUpperCase();
    var n = parseInt(x, 10), r = "", t = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    t.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } });
    return r;
  }

  function pagina(n) { n = parseInt(n, 10); return (n < 10 ? "itc-bt-0" : "itc-bt-") + n; }

  /** Ancla para (página, tipo, número[, prefijo de apéndice «apendice-i-»]). Devuelve {ancla, exacto, motivo}. */
  function resolver(pag, tipo, num, apx) {
    apx = apx || "";
    var lista = ANCLAS && ANCLAS[pag];
    if (ANCLAS && !lista) return { ancla: null, exacto: false, motivo: "no hay página " + pag };
    if (!tipo || tipo === "nota") return { ancla: "", exacto: !tipo, motivo: tipo ? "nota sin tabla: se enlaza la ITC" : "" };
    var id;
    if (tipo === "apendice") id = "apendice-" + romano(num).toLowerCase();
    else id = (tipo === "apdo" ? apx + "apdo-" : tipo + "-") + String(num).replace(/\./g, "-");
    if (!lista || lista.indexOf(id) >= 0) return { ancla: id, exacto: true, motivo: "" };
    var donde = apx ? " del apéndice " + apx.split("-")[1].toUpperCase() : "";
    if (tipo === "apdo") {
      var p = String(num).split(".");
      while (p.length > 1) {
        p.pop();
        var sup = apx + "apdo-" + p.join("-");
        if (lista.indexOf(sup) >= 0) return { ancla: sup, exacto: false, motivo: "no existe el apdo. " + num + donde + ": se enlaza el " + p.join(".") };
      }
      if (apx && lista.indexOf(apx.replace(/-$/, "")) >= 0)
        return { ancla: apx.replace(/-$/, ""), exacto: false, motivo: "no existe el apdo. " + num + donde + ": se enlaza el apéndice" };
    }
    return { ancla: "", exacto: false, motivo: "no existe " + id + " en " + pag + ": se enlaza la ITC" };
  }

  function ref(texto, ini, fin, pag, tipo, num, extra, apx) {
    var r = resolver(pag, tipo, num, apx);
    var o = { texto: texto.slice(ini, fin), inicio: ini, fin: fin, pagina: pag, tipo: tipo || "itc", numero: num || "",
              apendice: apx ? apx.split("-")[1].toUpperCase() : "", ancla: r.ancla, exacto: r.exacto, motivo: r.motivo,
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
      var pag = pagina(m[1]), pos = RE_ITC.lastIndex, ini = m.index, propias = 0, tablaPrev = null, apx = "", apxRef = -1;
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
          var desde = propias ? a : ini;
          if (apxRef >= 0 && q.tipo === "apdo") {  // «apéndice I, apdo. 2.1»: una sola cita, desde el apéndice
            desde = out[apxRef].inicio;
            out.splice(apxRef, 1);
            propias--;
          }
          apxRef = -1;
          if (q.tipo === "apendice") {
            apx = "apendice-" + romano(mm[1]).toLowerCase() + "-";
            out.push(ref(texto, desde, fin, pag, "apendice", mm[1]));
            apxRef = out.length - 1;
            propias++;
            tablaPrev = null;
          } else if (q.tipo === "nota") {
            if (tablaPrev) out.push(ref(texto, a, fin, pag, "tabla", tablaPrev, { nota: mm[1], motivo: "la nota " + mm[1] + " está en la tabla " + tablaPrev }));
            else out.push(ref(texto, propias ? a : ini, fin, pag, "nota", mm[1], { nota: mm[1] }));
          } else {
            var dl = q.tipo === "apdo" ? RE_DEL_APX.exec(texto.slice(fin)) : null;
            var apxEste = dl ? "apendice-" + romano(dl[1]).toLowerCase() + "-" : (q.tipo === "apdo" ? apx : "");
            for (var j = 0; j < nums.length; j++) {
              var s = j === 0 ? desde : pos + mm[0].lastIndexOf(nums[j]);
              var e = j === 0 ? (nums.length > 1 ? a + nums[0].length : fin) : s + nums[j].length;
              out.push(ref(texto, s, e, pag, q.tipo, nums[j], null, apxEste));
              propias++;
            }
            if (dl) {  // la cita abarca «… del apéndice I»
              fin += dl[0].length;
              var u = out[out.length - 1];
              u.fin = fin; u.texto = texto.slice(u.inicio, fin);
            }
            tablaPrev = q.tipo === "tabla" ? nums[nums.length - 1] : null;
          }
          pos = fin; hecho = true; break;
        }
        if (hecho) continue;
        var o = RE_OTRA.exec(texto.slice(pos));
        if (o) {  // «ITC-BT-10, 15, 19 y 52»: otra ITC
          if (!propias) out.push(ref(texto, ini, pos, pag));
          pag = pagina(o[1]); ini = pos + o[0].lastIndexOf(o[1]); pos += o[0].length; propias = 0; tablaPrev = null; apx = ""; apxRef = -1;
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

  var api = { citas: citas, enlazar: enlazar, enlazarNodo: enlazarNodo, resolver: resolver, pagina: pagina, romano: romano,
              version: VERSION, base: function (b) { if (b) BASE = b; return BASE; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.NexellCitas = api;
})(typeof window !== "undefined" ? window : this);
