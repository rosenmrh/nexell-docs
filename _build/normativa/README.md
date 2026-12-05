# Normativa REBT (`/normativa/rebt/`)

Sección de nexell.es con el REBT completo: Real Decreto 842/2002 (parte dispositiva y Reglamento, arts. 1 a 29) y las
ITC-BT-01 a 52, con tablas y esquemas, copiados del texto consolidado oficial del BOE.

## Criterio legal y de fuentes

- **Texto y esquemas del RD 842/2002 y sus ITC-BT: se reproducen.** Las disposiciones legales o reglamentarias no son
  objeto de propiedad intelectual (art. 13 del Real Decreto Legislativo 1/1996, texto refundido de la Ley de Propiedad
  Intelectual).
- **Guías Técnicas de Aplicación del Ministerio: NO se reproducen.** Solo se enlaza su PDF en `industria.gob.es`
  (URL tomada del índice oficial archivado en nexelldox-mep, ver `fuente_rebt.json`).
- **Webs de terceros (p. ej. plcmadrid.es): nada copiado** (ni imágenes, ni PDF, ni maquetación). Solo se usaron como
  contraste de la lista de disposiciones modificadoras (`fuente_rebt.json` → `contraste_terceros`).
- **Borradores** (ITC-BT-53, corriente continua): no se reproducen; se listan como «BORRADOR, NO VIGENTE» con enlace al
  trámite oficial de audiencia pública del Ministerio.
- Cada página dice «Texto consolidado BOE-A-2002-18099, versión de fecha 03/09/2025… Texto oficial: BOE» y enlaza al
  bloque correspondiente del BOE. La reproducción no tiene validez oficial.

## Fuente

- `fuente_rebt.json`: HTML consolidado del BOE (copia archivada en nexelldox-mep, SHA-256 `d59aba42…`, descargado el
  03/11/2026; contrastado con la descarga del 05/12/2026: mismo texto, misma «Última actualización publicada el
  03/09/2025», que ya incorpora el RD 770/2025), las 63 imágenes del BOE (URL oficial + SHA-256), las 5 fórmulas que el
  BOE trae incrustadas como `data:image` (página, bloque y SHA-256 de los bytes; el generador se detiene si aparece una
  sin registrar y la página lleva `data-sha256`) y las guías.
- El texto se copia tal cual. El generador solo añade ids, reescribe las rutas de imagen a la copia local y los enlaces
  relativos del BOE a `https://www.boe.es`.

## Regenerar y probar

```bash
# 1. Original del BOE (en nexelldox-mep; no está en git):
python scripts/fuentes.py fetch nexell/regulations/_fuentes/rebt/legislacion/BOE-A-2002-18099
# 2. Generar (desde la raíz de nexell-docs):
python3 _build/normativa/build_rebt.py --fuente RUTA/BOE-A-2002-18099_2026-11-03.html   # --descargar-imagenes si faltan
# 3. Informe de citas del asistente y tests:
python3 _build/normativa/citas_asistente.py
NEXELL_BOE_HTML=RUTA/BOE-A-2002-18099_2026-11-03.html python3 -m pytest _build/normativa -q
```

Dependencias: Python 3 con `beautifulsoup4` y `lxml`; Node (tests de `citas.js`).
Si el BOE publica una versión nueva: descargarla, registrarla (ruta, SHA-256, fecha y literal de la versión) en
`fuente_rebt.json` y regenerar; el generador se detiene si el SHA o el literal de la versión no coinciden.

## Anclas

- Apartados: `itc-bt-19.html#apdo-2-2-2`. En apéndices: `itc-bt-03.html#apendice-ii-apdo-1-1`.
- Tablas, figuras y esquemas: `#tabla-1`, `#figura-3`, `#esquema-2-2-1` (si el pie va debajo, el ancla está en el objeto).
- Real Decreto: `real-decreto.html#art-16`, `#articulo-unico`, `#disposicion-final-tercera`.
- Lista completa: `normativa/rebt/anclas.json`.
- Limitación conocida: en el Apéndice II de la ITC-BT-03 la numeración se reinicia en cada unidad temática; se ancla la
  primera aparición de cada número.

## Integrar en el asistente (pendiente: no se ha tocado `_build/asistente/`)

`normativa/rebt/citas.js` expone `NexellCitas` (navegador) o `module.exports` (Node), con las anclas existentes ya dentro:

```js
NexellCitas.citas("ITC-BT-25 Tabla 1 nota 5")
// → [{texto, inicio, fin, pagina:"itc-bt-25", tipo:"tabla", ancla:"tabla-1", href:"/normativa/rebt/itc-bt-25.html#tabla-1",
//     exacto:true, motivo:"", …}, …]
NexellCitas.enlazar(textoPlano)      // → HTML escapado con <a class="cita-rebt" href=…>
NexellCitas.enlazarNodo(elemento)    // → enlaza las citas de los nodos de texto ya pintados (no toca <a>, inputs, scripts)
```

Pasos para el agente del asistente:

1. Incluir `<script src="/normativa/rebt/citas.js"></script>` en `_build/asistente/head.html` (o incrustar su contenido
   al compilar, como las TABLES).
2. Tras pintar avisos, errores y recomendaciones: `NexellCitas.enlazarNodo(document.getElementById("…"))`, o usar
   `NexellCitas.enlazar(texto)` donde hoy se hace `esc(texto)`. `enlazar` ya escapa el HTML.
3. Estilo opcional: `.cita-rebt{…}`; `.cita-aprox` marca las citas que no resuelven a su ancla exacta (llevan `title` con
   el motivo).
4. En el informe impreso, mantener el texto de la cita (el enlace es un añadido).
5. Ejecutar `python3 _build/normativa/citas_asistente.py`: debe seguir dando 0 citas sin ancla. El test
   `test_citas_del_asistente_resuelven` falla si aparece una cita nueva que no resuelve.

Reglas del analizador: «apdos.»/«Tablas» en plural admiten lista («apdos. 2.3 y 4»); en singular, «Tabla 2 y 52» se lee
como otra ITC. «ITC-BT-10, 15 y 52» son tres ITC. Un paréntesis solo abre el primer calificativo: en «apdo. 7 (apdo. 6
en 2002)» no se enlaza el 6 (es otra redacción). Una nota sin tabla («(nota 2») enlaza la ITC y se marca no exacta.
Una cita a un apartado que no existe enlaza el superior y se marca no exacta: nunca se inventa un ancla.
Una cifra tras «,» o «y» solo es otra ITC si después viene fin (también fin de frase), «,», «;», «)», «y» u otra cita:
«ITC-BT-25, 5 tomas», «ITC-BT-19, 30 mA» o «ITC-BT-25 y 16 A» enlazan solo la primera ITC. Un número seguido de unidad
(«ITC-BT-25 2.5 mm²») no es un apartado. Apéndices: «apdo. 2.1 del apéndice I» y «apéndice I, apdo. 2.1» enlazan
`#apendice-i-apdo-2-1` (romanos o arábigos). «Tabla», «Figura», «Esquema» y «apdo.» se reconocen en mayúsculas o minúsculas.

## Abierto

- Qué se puede publicar de RITE, CTE y RSIF, y ajustes al pie de las páginas que pide la licencia del BOE:
  `PUBLICABLE.md`. Los originales oficiales (BOE, codigotecnico.org, guías) están en la biblioteca privada `NORMATIVA/`
  (fuera de git, con `INDICE.csv` y `LEEME.txt`).

- Otros reglamentos (RITE, CTE, RSIF, RIPCI…): mismo esquema (`_build/normativa/build_<regl>.py`, fuente oficial
  registrada, anclas y tests).
- Chat: `buscar.json` (texto por apartado) y `anclas.json` sirven de índice para recuperar apartados y citar con enlace.
