# Qué se puede publicar en nexell.es/normativa/

Informe para decidir antes de generar las páginas de RITE, CTE y RSIF (05/12/2026). Los textos legales y los avisos
legales se citan literalmente; las copias están en la biblioteca privada `NORMATIVA/_AVISOS_LEGALES/` (fuera de git)
y sus SHA-256 en `NORMATIVA/INDICE.csv`. Esto no es un dictamen jurídico: es la lectura literal de las normas y de los
avisos, con lo que queda dudoso marcado como dudoso.

## Conclusión

| Documento | ¿Se publica en nexell.es? | Base |
|---|---|---|
| RD 842/2002 + REBT + ITC-BT-01 a 52 (BOE consolidado) | **SÍ** (ya publicado) | LPI art. 13 + condiciones de reutilización del BOE |
| RD 1027/2007 + RITE + IT (BOE consolidado) | **SÍ** | ídem |
| RD 552/2019 + RSIF + IF-01 a 21, corrección de erratas y resoluciones de refrigerantes (BOE) | **SÍ** | ídem |
| RD 314/2006 + CTE Parte I (BOE consolidado) | **SÍ** | ídem |
| CTE Parte II: los DB (SE, SE-AE, SE-C, SE-A, SE-F, SE-M, SI, SUA, HE, HR, HS) | **SÍ, el texto** (no la maquetación del PDF del Ministerio) | LPI art. 13: los DB son «de carácter reglamentario» (CTE Parte I, art. 4) |
| DB «con comentarios» (Dcc) del Ministerio | **NO** (solo enlace) | No son disposición: «no teniendo carácter reglamentario»; el aviso de codigotecnico.org prohíbe reproducir |
| DB «con modificaciones señaladas» (Dcm) | **NO** como documento (su texto es el mismo del DB) | Maquetación del Ministerio |
| Documentos de Apoyo (DA) y guías del CTE | **NO** (solo enlace) | Documentos «sin carácter reglamentario»; aviso de codigotecnico.org |
| Guías Técnicas de Aplicación del REBT | **NO** (solo enlace) | Guía «de carácter no vinculante»; aviso legal de industria.gob.es |
| Guía de aplicación del RSIF y notas del Ministerio de Industria | **NO** (solo enlace) | Aviso legal de industria.gob.es |
| Guías técnicas del RITE (IDAE) y «Comentarios RITE-2007» | **NO** (solo enlace) | Las propias guías exigen aprobación del IDAE; aviso legal del IDAE |
| Notas aclaratorias y FAQ del RITE en miteco.gob.es | **CONDICIONADO**: el aviso de MITECO permite reutilizar citando la fuente. Recomendación: de momento, solo enlazar | Aviso legal de MITECO + Ley 37/2007 |

## 1. Textos de disposiciones legales: LPI art. 13

Real Decreto Legislativo 1/1996, texto refundido de la Ley de Propiedad Intelectual (BOE-A-1996-8930), literal:

> **Artículo 13. Exclusiones.** No son objeto de propiedad intelectual las disposiciones legales o reglamentarias y sus
> correspondientes proyectos, las resoluciones de los órganos jurisdiccionales y los actos, acuerdos, deliberaciones y
> dictámenes de los organismos públicos, así como las traducciones oficiales de todos los textos anteriores.

Entran por tanto el articulado de los RD, los Reglamentos y sus instrucciones técnicas complementarias (ITC-BT, IT del
RITE, IF del RSIF), con sus tablas, figuras y esquemas, y las resoluciones publicadas en el BOE.

**Condiciones del BOE.** El texto consolidado es además un documento del BOE, reutilizable según sus condiciones
(«licencia tipo aprobada por Resolución de la Agencia de fecha 27 de junio de 2024», aviso legal de boe.es), que
permiten «fines comerciales y no comerciales» y exigen, literal:

> Debe citarse la fuente de los documentos objeto de la reutilización, incluyendo en todo caso un enlace a la sede
> electrónica de la Agencia Estatal Boletín Oficial del Estado https://www.boe.es
>
> En el caso de la copia, reproducción, distribución y difusión pública o equivalente, la cita se realizará de la
> siguiente manera: "Fuente de los datos: Agencia Estatal Boletín Oficial del Estado".
>
> No se podrá reutilizar la información de un modo que sugiera que tiene carácter oficial. En particular, en el caso
> de la legislación consolidada, en cada texto que sea objeto de reutilización deberá indicarse expresamente que se
> trata de un texto consolidado de carácter meramente informativo.
>
> Debe mencionarse la fecha de la última actualización de los documentos objeto de la reutilización, siempre y cuando
> estuviera incluida en el documento original.
>
> Toda modificación o adaptación llevada a cabo sobre los documentos deberá identificarse como tal.

**Pendiente en las páginas REBT ya generadas** (decide el supervisor; no se ha tocado): hoy dicen «Texto consolidado
BOE-A-2002-18099, versión de fecha 03/09/2025… Texto oficial: BOE. Reproducción sin validez oficial.» Cumplen el enlace
y la fecha; para ajustarse a la letra de la licencia faltan las frases «Fuente de los datos: Agencia Estatal Boletín
Oficial del Estado» y «texto consolidado de carácter meramente informativo», y decir qué añade Nexell (ids/anclas,
rutas de imagen locales, enlaces). Mismo pie para RITE, CTE y RSIF.

## 2. CTE: los Documentos Básicos sí entran (el texto)

- El CTE lo aprueba el RD 314/2006. El propio CTE, Parte I, art. 4.1 (BOE-A-2006-5515, consolidado), literal:
  «Como complemento de los Documentos Básicos, **de carácter reglamentario**, incluidos en el CTE …, se crean los
  Documentos Reconocidos del CTE, definidos como documentos técnicos, **sin carácter reglamentario** …».
  Los DB son, por tanto, disposición reglamentaria → LPI art. 13.
- Problema práctico: el consolidado del BOE **no trae la Parte II**. Dice literalmente: «En suplemento aparte se publica
  la Parte II del Código Técnico de la Edificación, que se ha omitido. Puede consultarse la página web del Código
  Técnico de la Edificación.» La única versión consolidada de cada DB es el PDF de codigotecnico.org (p. ej. DB-SI ya
  con el RD 164/2025, BOE 10/04/2025; DB-HE/HS/SUA con el RD 450/2022).
- Aviso legal de codigotecnico.org (IETcc), cláusula 3.4, literal: el usuario «se compromete a abstenerse de
  reproducir, copiar, distribuir, poner a disposición o de cualquier otra forma comunicar públicamente, transformar o
  modificar los Contenidos, a menos que se cuente con la autorización del titular de los correspondientes derechos
  **o ello resulte legalmente permitido**». Reproducir el texto reglamentario del DB está legalmente permitido por el
  art. 13; la maquetación, el diseño, los logotipos y el propio PDF del portal no. El aviso no ofrece licencia de
  reutilización (Ley 37/2007) para nada más.
- Por tanto: publicar el **texto** de los DB (con tablas y figuras) regenerado en HTML propio, citando la disposición
  BOE de cada redacción y la versión de codigotecnico.org usada, y enlazando el PDF oficial. No alojar los PDF.
  Como no hay HTML oficial de la Parte II, la extracción desde PDF necesita doble transcripción y contraste (mismo
  estándar que las tablas normativas).
- Comentarios (Dcc): el propio documento dice, literal: «Los comentarios tienen un carácter orientativo e informativo
  no teniendo carácter reglamentario». No son disposición → no les alcanza el art. 13 → el aviso de codigotecnico.org
  prohíbe reproducirlos → **NO**.
- DA y guías del CTE: «sin carácter reglamentario» → **NO**.

## 3. Guías y documentos del Ministerio: no entran salvo licencia expresa

**industria.gob.es** (Guías REBT, guía y notas RSIF). El aviso legal (mintur.gob.es, enlazado como «Aviso legal» desde
las páginas de las guías), literal:

> Su uso, reproducción, distribución, comunicación pública, transformación o cualquier otra actividad similar o
> análoga, queda totalmente prohibida salvo que medie expresa autorización del Ministerio de Industria y Turismo. La
> licencia de uso de cualquier contenido de este Portal otorgada al usuario se limita a la descarga por parte del
> usuario de dicho contenido y el uso privado del mismo, siempre que los citados contenidos permanezcan íntegros.

Las guías no son disposición: la introducción de la Guía REBT dice que el art. 29 del Reglamento se refiere a «una Guía
técnica, de carácter no vinculante». Sin licencia expresa → la Ley 37/2007 no se aplica → **NO**. Uso interno
(descarga y uso privado, íntegros) sí está permitido: es lo que hace la biblioteca privada.

**IDAE** (autor de las guías técnicas del RITE, aunque MITECO las aloje). Aviso legal de idae.es, literal:

> No se podrán realizar actos de reproducción, modificación, distribución o comunicación pública del sitio web o alguno
> de sus elementos sin el previo consentimiento por escrito del IDAE.
>
> Los usuarios del sitio web únicamente podrán realizar un uso privado y personal de los contenidos de éste.

Y las propias guías, literal: «Cualquier reproducción, total o parcial, de la presente publicación debe contar con la
aprobación del IDAE» (Guía ACS) y «… debe contar con la aprobación por escrito del IDAE» (Comentarios RITE-2007).
→ **NO**.

**MITECO** (páginas del RITE). Aviso legal, literal:

> Esta información puede ser utilizada en parte o en su integridad, sin necesidad de autorización expresa, siempre que
> se cite la fuente de los documentos objeto de la reutilización, con excepción de los contenidos sobre los que
> existan derechos de propiedad intelectual o industrial por parte de terceros.

El mismo aviso invoca «la Ley 37/2007 sobre reutilización de la información del sector público y su Reglamento de
desarrollo, Real Decreto 1495/2011». La Ley 37/2007, art. 3.3, literal: «Esta ley no será aplicable a los siguientes
documentos …: e) Los documentos sobre los que existan derechos de propiedad intelectual o industrial por parte de
terceros». Aplicación:
- Guías del IDAE alojadas en MITECO: derechos de un tercero (IDAE) → excepción → **NO**.
- Notas aclaratorias y «Preguntas y respuestas» del RITE (Secretaría de Estado de Energía): el aviso sí permite
  reutilizarlas citando la fuente → **CONDICIONADO**. Recomendación: enlazarlas y, si se quiere reproducir alguna,
  hacerlo íntegra, con fuente, fecha y sin sugerir respaldo del Ministerio (mismas reglas que pide el BOE).

## 4. Qué cambia en la generación de RITE, CTE y RSIF (propuesta, no ejecutada)

1. RITE y RSIF: mismo esquema que el REBT, desde el consolidado HTML del BOE (`BOE-A-2007-15820`, versión
   02/08/2022; `BOE-A-2019-15228`, versión 18/08/2026), con imágenes registradas por SHA. RSIF: añadir las resoluciones
   de refrigerantes como páginas o anexos BOE.
2. CTE: Parte I desde el BOE; Parte II desde los PDF vigentes de codigotecnico.org (texto, no PDF), con doble
   transcripción. Comentarios, DA y guías: solo enlace.
3. Pie de todas las páginas: añadir «Fuente de los datos: Agencia Estatal Boletín Oficial del Estado», «texto
   consolidado de carácter meramente informativo», fecha de última actualización y nota de lo que añade Nexell.
4. Guías (REBT, RITE, RSIF, CTE): solo enlace a la URL oficial, nunca alojadas (test como el actual del REBT).
