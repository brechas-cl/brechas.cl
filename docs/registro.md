# Cómo validar una ficha y vincular sus fuentes

**Para compartir una noticia, usa [Discussions del registro](https://github.com/brechas-cl/registro/discussions).** Si ya tienes un resumen, puedes [proponer una ficha por PR](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr) sin abrir antes una conversación ni una tarea. Propón un archivo por incidente. Incluso un borrador puede quedar público para siempre.

La colección puede crecer desde la primera [ficha autorizada](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#de-la-propuesta-a-la-publicación), antes de la [apertura del sitio](repositorio.md#condiciones-de-apertura). Antes de integrar un cambio de fuente o de autorización en registro, vuelve a comprobar la colección completa y sus salidas públicas.

## Antes de editar

Esta guía describe cómo ensayar la revisión editorial y comprobar la salida del sitio. Revisa la [carta fundacional](fundamentos.md) y la [metodología](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md). Para probar cambios técnicos, usa solo datos sintéticos de `tests/fixtures/` en copias temporales. No subas fichas reales al repositorio del software. No compartas reportes privados, datos personales, muestras ni enlaces a filtraciones, tampoco en mensajes de error. Consulta la [política de seguridad](../SECURITY.md).

El expediente editorial y las decisiones sobre cada versión se mantienen fuera de Git. El equipo editorial debe comprobar las fuentes y revisar si alguien podría identificar a una persona al combinar los datos. El [contrato de fichas v1](architecture/decisions/0012-production-cards.md) solo admite contenido apto para conservación permanente. Consulta la [matriz de campos y destinos](campos-registro.md) y la [política de transparencia](transparencia.md). `node scripts/export-contract.ts <directorio>` reproduce únicamente la colección histórica vacía.

Revisa también los nombres de archivo, los enlaces completos y los archivos que se copiarán desde `public/`. Hazlo antes de `git add`. Borrar el contenido en otro commit o retirar la autorización no lo elimina del historial público.

## De la redacción al modelo editorial

Esta tabla relaciona la [plantilla de ficha del registro](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#plantilla-de-ficha) con el modelo de ensayo. No es una lista de campos autorizados para conservar en Git.

| Parte de la ficha | Dónde comprobarla en el modelo |
| --- | --- |
| Qué ocurrió y a quiénes afecta | `publicCopy.title`, `summary`, `organizationIds` y los dos hechos de `evidence`. |
| Datos, alcance y riesgo | `risk`, `figures` y `publicCopy.riskExplanation`. Contrasta cada referencia con `sources` y la versión del documento. |
| Dudas y primer paso | `publicCopy.uncertainty` y `publicCopy.recommendedActions`. |
| Fechas, respuestas y actuaciones | `timeline`, `responses` y `proceedings`. |
| Publicación y cambios editoriales | `publicCopy.publishedOn` y `changes`. |

`recommendedActions` exige al menos una acción en texto plano. El modelo no vincula cada acción con su fuente. El respaldo se comprueba durante la [revisión editorial](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#pauta-de-redacción). Las notas internas y las decisiones quedan fuera de los textos públicos.

## Cómo completar el registro

En producción, el sitio lee una [revisión exacta del registro externo](adquisicion.md). Cada ficha es un archivo con los [campos públicos de v1](campos-registro.md).

**Solo para el ensayo:** las instrucciones siguientes usan tres colecciones y campos de revisión interna en una [copia con ejemplos sintéticos](vista-previa.md). No añadas esos campos a una propuesta pública ni guardes expedientes en ninguno de los dos repositorios.

Actualiza las tres colecciones juntas. Cada entrada lleva un `id` estable y único dentro de su colección. Usa letras minúsculas sin tildes, números y guiones entre palabras. El `id` de la ficha también sirve para su dirección web.

Guarda el archivo en UTF-8 sin marca de orden de bytes (BOM). Usa JSON estricto, sin comentarios ni comas finales. Escribe cada campo una sola vez por objeto, incluso en la raíz del archivo. `sourceId` y `source\u0049d` representan el mismo nombre. Puedes usar ese campo en distintas entradas de `evidence`.

1. **Organizaciones (`organizations`).** Reutiliza el `id` si la organización ya figura en el registro. Si falta, agrega su nombre (`name`), sector (`sector`), carácter público o privado (`ownership`) y país (`country`).
2. **Fuentes (`sources`).** Asigna un solo `id` y un solo tipo (`kind`) a cada documento, aunque lo cites en varias fichas. Registra el título (`title`), el emisor (`publisher`), la fecha de publicación (`publishedOn`, en formato `AAAA-MM-DD`) y el enlace público (`url`). Comprueba que abra sin iniciar sesión. Revisa la dirección completa, incluidos la ruta, los parámetros y el fragmento. Descarta enlaces con datos personales, seguimiento, credenciales o firmas temporales. No inventes fechas ni dupliques una fuente por citar otra página del documento.
   - Registra `documentVersion` como entero positivo, sin decimales ni exponentes. Parte en `1` y auméntalo cuando el emisor cambie el documento, aunque conserve el enlace, el título y la fecha. No reutilices un número anterior. El registro rechaza versiones distintas del mismo documento, aunque los enlaces apunten a páginas diferentes. Comprueba el contenido público de la fuente: el registro no descarga documentos ni detecta cambios en sitios externos. No guardes copias privadas.
3. **Ficha (`incidents`).** Incluye el resumen público en `summary` y los identificadores de las organizaciones en `organizationIds`, sin repetirlos. Parte con `"editorialReview": { "decision": "pending" }`. Puedes omitir `privacyReview` y `publicationDecision` mientras estén pendientes.

### Qué respalda cada fuente

En `evidence`, vincula cada afirmación con el `id` del documento en `sourceId`. Indica por separado si respalda (`supports`) o contradice (`refutes`) la brecha de datos personales (`personal_data_breach`) o el impacto en Chile (`impact_in_chile`). Si un documento respalda ambos hechos, agrega dos entradas con el mismo `sourceId`.

Una fuente original (`original`) solo acredita lo que documenta de primera mano. Una fuente secundaria (`secondary`) no la reemplaza. Una solicitud de antecedentes (`information_request`) solo acredita que se pidió información.

Cada cifra (`figures`), categoría de datos (`risk.dataCategories`), evaluación del daño (`risk.harm`) y observación de exposición (`risk.exposure`) debe citar una fuente original mediante `sourceId`. Justifica por separado el daño y la exposición para el mismo escenario según la [matriz de riesgo](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#cómo-asignamos-el-nivel). Consulta los [esquemas](../src/domain/schemas/) para ver los campos y valores admitidos.

Si una observación corresponde a otro escenario del incidente, consérvala en `risk.exposure` y márcala con `otherScenario: true`. Explica en `rationale` a qué grupo o datos se refiere, sin identificar a las personas.

Distingue personas de registros, estimaciones de cifras confirmadas y el alcance nacional del mundial. Escribe cada cantidad (`value`) como un entero no negativo, sin decimales ni exponentes, para evitar redondeos al leer el archivo. Omite las cantidades desconocidas.

### Fechas, respuestas y actuaciones

Estas listas del ensayo tienen su propio formato. En una [ficha v1](campos-registro.md), puedes documentar fechas y actuaciones en `timeline`, `organizationResponse` y `regulatoryActions`. Como el sitio aún no proyecta esos campos, explica en el resumen los hechos pertinentes con la precisión que permite la fuente.

Agrega solo las listas para las que haya antecedentes. No uses listas vacías. Cada acto lleva una referencia (`sourceId`) y su propia fecha (`date`). Conserva la precisión de la fuente: `AAAA-MM-DD`, `AAAA-MM` o `AAAA`. Si la fecha es aproximada, agrega `approximate: true`. Usa `unknown` sin `approximate` solo si la fuente acredita el acto, pero se desconoce cuándo ocurrió. El acto no puede ser posterior al documento que lo acredita. Para una medida futura, registra el anuncio y su fecha.

- **Cronología (`timeline`).** Distingue ocurrencia (`occurrence`), detección (`detection`), notificación a la autoridad (`authority_notification`), comunicación a las personas (`affected_people_communication`) y divulgación pública (`public_disclosure`) en `kind`. Reúne en `claims` las fechas y fuentes del mismo acto. Conserva las discrepancias: marca `disputed: true` si y solo si dos fuentes distintas indican fechas incompatibles, sin contar aproximaciones o fechas desconocidas. Un mes y un día de ese mismo mes son compatibles. No agregues la publicación editorial: la ficha la toma de `publicCopy`.
- **Respuestas (`responses`).** Indica una organización de la ficha (`organizationId`), el detalle (`detail`) y el tipo (`kind`): declaración (`statement`), anuncio (`announcement`), medida ejecutada (`implementation`), resultado acreditado (`outcome`), actualización (`update`) o desmentido (`denial`). Conserva la comunicación anterior y explica en la nueva a qué se refiere. No presentes una promesa como una medida ejecutada ni una medida como prueba de su resultado. Cronología y respuestas admiten fuentes originales y secundarias, salvo los resultados, que requieren una original.
- **Actuaciones (`proceedings`).** Registra un `id` único en la ficha, el organismo o tribunal (`authority`), el tipo (`kind`), el estado (`status`) y una descripción (`detail`). Para un oficio de solicitud de antecedentes, `information_request`, cita la solicitud y usa `issued`: solo acredita su emisión. Para investigaciones, resoluciones, recursos, sanciones firmes y cierres, usa una fuente original que acredite el estado, incluida la firmeza cuando corresponda. Solo los recursos (`appeal`) llevan `relatedId`, obligatorio y referido a una resolución de la misma ficha. Consulta los [estados por actuación](../src/domain/schemas/transparency.ts).

Revisa por separado si los nuevos antecedentes cambian `evidence` o `risk`. Estas listas no modifican por sí solas los hechos ni el nivel de riesgo. Evita nombres de personas y detalles que permitan identificarlas al combinar las distintas secciones.

### Qué se mostrará en el sitio

Prepara `publicCopy` antes de pedir las revisiones. Sin este contenido la ficha no se publica.

- `title`: título descriptivo de hasta 120 caracteres que indique qué ocurrió.
- `publishedOn`: fecha de publicación editorial **de esta versión** de la ficha, en formato `AAAA-MM-DD`. Es la fecha que ordena las publicaciones. No corresponde al incidente, a la fuente, a la autorización ni a la compilación. No deduzcas la fecha del incidente a partir de otra fecha.
- `recommendedActions`: una o más medidas concretas, en lenguaje claro, para quienes pudieran verse afectados.
- `uncertainty`: si corresponde, explica qué sigue sin saberse. No rellenes vacíos con supuestos.
- `riskExplanation`: si hay un nivel de riesgo determinado, explica en términos sencillos qué daño y qué exposición lo justifican. Sin esta explicación no se publica un nivel determinado ni la ficha. Si las fuentes sobre la gravedad del daño y el grado de exposición son distintas, conviene indicar cuál respalda cada evaluación. Si el riesgo es indeterminado, el sitio puede mostrar la ficha y los motivos de la incertidumbre. No se copian las justificaciones internas ni el texto del conflicto.

## Cómo registrar o renovar la revisión editorial

Primero confirma los hechos. Para publicar la ficha se necesitan dos decisiones más sobre la misma versión: la aprobación de privacidad y la autorización de publicación. Las [decisiones reales](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#de-la-propuesta-a-la-publicación) se mantienen fuera de Git y GitHub. Los objetos y comandos que siguen sirven para ensayar el procedimiento con datos ficticios.

Cada decisión es humana y se registra por separado. Usa un rol o alias público estable, con el formato de un `id`, fechas reales en formato `AAAA-MM-DD` y un motivo breve (`rationale`) que se pueda hacer público. La huella (`revision`) identifica el material revisado. No acredita la identidad de quien decidió, la fecha real ni la veracidad del motivo. Tampoco lo hacen la autoría de un commit, una aprobación en GitHub o una prueba automática.

### 1. Confirmar los hechos

1. En una copia aislada de prueba con ejemplos sintéticos, ejecuta `node src/registry/revisions.ts`. El comando valida el registro sin modificarlo. Por cada ficha ficticia muestra su posición en el archivo (desde `registry.incidents[0]`), la huella de la versión actual (`revision`), la decisión vigente y el estado de verificación. Fuera del ensayo no muestra filas: ni la copia histórica vacía ni las fichas públicas contienen esos expedientes. No uses esta herramienta para procesar material privado.
2. Coteja el resumen, las conclusiones, ambos hechos, el alcance territorial, las cifras y el riesgo con las fuentes. Revisa también cada fecha, respuesta, actuación y cambio editorial. Si cambió una organización o una fuente compartida, revisa **cada ficha que la cite**, aunque solo se cite en la cronología. Una decisión sobre otra versión queda pendiente, aun si el archivo conserva la decisión anterior. Las contradicciones, refutaciones y faltas de respaldo se siguen evaluando según las [reglas de verificación](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#verificación-y-revisión-humana).
3. Si aún no hay decisión, conserva `pending` sin otros campos. Para confirmar o descartar el caso, reemplaza el objeto `editorialReview` completo:

   | Campo | Qué registrar |
   | --- | --- |
   | `decision` | `confirmed` para confirmar o `excluded` para descartar. |
   | `factsChecked` | Solo para confirmar: `true` después de comprobar ambos hechos. |
   | `reviewer` | Rol editorial o alias público estable, con el mismo formato que un `id`. No uses datos personales. |
   | `reviewedOn` | Fecha de la decisión humana en formato `AAAA-MM-DD`. |
   | `rationale` | Motivo de la decisión, con antecedentes públicos. Si cambió la ficha, explica qué se revisó de nuevo. |
   | `revision` | Los 64 caracteres hexadecimales en minúscula de la versión que acabas de revisar. |

4. Vuelve a ejecutar el comando y comprueba la versión y la decisión. El comando informa sobre la verificación, no sobre el permiso para publicar. Solo sigue si el resultado es `verified` con confirmación vigente. Una confirmación no resuelve por sí sola una contradicción entre fuentes.

### 2. Revisar la privacidad

Revisa la versión completa, incluidos el resumen, los enlaces, los títulos de los documentos y las recomendaciones. Vuelve a abrir las fuentes y comprueba que sean públicas, pertinentes y seguras para enlazar. Considera qué se podría deducir al cruzar la organización, el territorio, las fechas, las categorías y las cifras con otras fichas o fuentes públicas. ¿Podría alguien reconocer a una persona, por ejemplo, en un grupo pequeño? Si hay dudas, detén la publicación. Reduce el detalle o elimina lo innecesario y vuelve a revisar el material modificado.

En `privacyReview` registra `decision`, `reviewer`, `reviewedOn`, `rationale` y la misma `revision`. Explica el resultado de la revisión sin describir cómo identificar a alguien. Usa `rejected` si se rechaza. Solo usa `approved` si puedes registrar además `combinationRisk: "acceptable"` y `publicSourcesChecked: true`. Esta evaluación es distinta del riesgo para las personas afectadas por la brecha.

### 3. Autorizar la publicación

Quien tenga la responsabilidad de publicar debe comprobar ambas revisiones y autorizar expresamente esa versión. En `publicationDecision` registra `decision: "authorized"`, el rol en `authorizedBy`, la fecha en `authorizedOn`, `rationale` y la misma `revision`. Ante una decisión pendiente, usa solo `{ "decision": "pending" }` en el objeto correspondiente. No adelantes permisos: la compilación no consulta el reloj ni programa publicaciones futuras.

Comprueba el orden: publicación de cada fuente citada → confirmación editorial → aprobación de privacidad → autorización → publicación editorial de la ficha. Si hay fechas invertidas, la ficha se omite. Pueden coincidir en un día; en ese caso, comprueba el orden real de las decisiones. Si falta una aprobación, se retiró o ya no corresponde a la versión actual, tampoco se publica. Un objeto mal formado detiene la compilación del registro completo.

### Correcciones e historial

Para cada publicación, modificación, retiro o republicación, registra en la custodia privada quién autorizó la decisión, la fecha, la versión afectada, qué cambió, el motivo y las fuentes públicas que la respaldan, si las hay. Distingue a quien autorizó el cambio de quien hizo el commit.

El contrato v1 incluye los cambios de cada ficha, con fecha, motivo y alcance. No exporta el expediente ni las constancias de autorización. Distingue el usuario de GitHub de quien autorizó la acción, su alias editorial y la autoría del commit. Mantén en privado la correspondencia con la identidad de la persona. Publicar esa atribución requerirá revisión jurídica y de privacidad y una ampliación del contrato. Cada campo requiere [permiso expreso para su conservación permanente](transparencia.md#qué-se-puede-divulgar) en Git. Si falta ese permiso, no exportes el campo ni retrases un retiro urgente.

El canal privado de rectificación aún no está habilitado. No solicites antecedentes privados por GitHub. Cuando esté disponible, el equipo editorial seguirá estos pasos:

1. Recibir y evaluar la solicitud en privado. Mantener fuera de Git la solicitud, las identidades y los documentos privados. Si hay riesgo para una persona, [retirar la ficha de inmediato](#cómo-retirar-la-autorización) y limitar la exposición sin esperar a resolver la solicitud.
2. Contrastar los antecedentes públicos y corregir la versión completa. Eliminar el dato que se deba suprimir también de las explicaciones previas, referencias y dependencias compartidas. Revisar las demás fichas afectadas.
3. En `changes`, distinguir una corrección de un error (`kind: "correction"`) de una actualización por nuevos antecedentes (`kind: "update"`). Indicar fecha, motivo (`reason`) y alcance (`scope`) sin copiar el valor retirado, ni siquiera para comparar versiones. En registro, cada entrada nueva lleva como `date` el `publishedOn` de esa versión. En el ensayo, la fecha del cambio no puede ser posterior a `publicCopy.publishedOn`.
4. Renovar las tres decisiones y recompilar. Comprobar la supresión en el contenido y los nombres de todo `dist/`, incluidas la ficha, las explicaciones anteriores, el listado que usa el buscador, la portada y los metadatos. Reemplazar las salidas anteriores y comprobar las cachés como en el procedimiento de retiro. La [prueba de supresión](../tests/editorial-history.test.ts) usa un marcador ficticio en dos compilaciones sucesivas; no reemplaza esta comprobación.

Corregir una tilde en el resumen cambia la huella y deja la revisión pendiente. Compara ambas versiones en contexto. Si compruebas que la corrección no cambia el sentido, puedes mantener el criterio editorial sin repetir la revisión completa. Registra la decisión con la nueva huella y explica la comprobación en `rationale`. Si cambia una negación, una cifra, el territorio o el grado de certeza, o si tienes dudas, repite la revisión completa.

Si cambia la huella, para publicar debes renovar las **tres** decisiones. Nunca cambies solo el estado o la huella para recuperar una aprobación.

La huella incluye `publicCopy`, la cronología, las respuestas, las actuaciones, el historial público, las organizaciones vinculadas y cada fuente citada con su `documentVersion`. El formato del JSON y el orden de las colecciones no cambian la huella. Sí pueden cambiarla el texto y el orden de las listas dentro de la ficha. `editorialReview`, `privacyReview` y `publicationDecision` quedan fuera de la huella. El [formato 3](architecture/decisions/0005-transparency.md) exige renovar las decisiones anteriores incluso en fichas sin los campos nuevos.

Consulta las decisiones en la custodia privada, con acceso y retención limitados. Una misma huella puede tener decisiones distintas en momentos distintos. El historial de Git no demuestra vigencia, autoría editorial ni publicación efectiva. Antes de recuperar una versión, contrástala con la última publicación confirmada y con los retiros posteriores.

## Cómo retirar la autorización

1. Aplica el [retiro urgente](entrega.md#retiro-urgente) sin esperar una nueva evaluación. Registra la decisión en la custodia privada, incluso si se revierte una revisión favorable. En el ensayo, reemplaza **todo** `publicationDecision` por `decision: "withdrawn"`, `withdrawnBy`, `withdrawnOn`, `rationale` y la `revision` retirada. Esos campos no pertenecen al contrato de fichas v1.
2. Tras [retirar la ficha de registro](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#correcciones-actualizaciones-y-retiros), selecciona la nueva revisión con `BRECHAS_REGISTRY_REVISION` y ejecuta `pnpm build`. Una compilación sin esa variable usa la colección histórica vacía y no comprueba el retiro. Revisa los nombres y el contenido de los archivos de `dist/`. Comprueba que ya no aparezcan la ruta, el título ni referencias a la ficha en la portada, los historiales, los índices, los metadatos, las descargas en `/data/v1/`, RSS ni Atom. Revisa también las estadísticas y sus umbrales. Las fuentes y organizaciones compartidas solo pueden seguir si otra ficha autorizada las cita. Si quedan rastros, detén el despliegue e investiga las salidas y cachés anteriores.
3. La compilación local no retira copias ya distribuidas. Al reemplazar el sitio, elimina los archivos obsoletos, invalida las cachés y vuelve a comprobar la dirección anterior y los índices. Si hubo exposición de información sensible, sigue la [política de seguridad](../SECURITY.md).
4. Para volver a publicar, repite las tres decisiones en orden, incluso si el material no cambió. Usa la misma ruta y una fecha posterior a la última versión publicada. Registra el motivo de la reincorporación en el commit, sin recuperar el texto retirado. No restaures decisiones ni compilaciones antiguas: la huella no distingue dos decisiones sobre material idéntico.

## Cómo revisar el cambio

Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. La compilación valida el registro seleccionado, incluso si ninguna página muestra fichas. Para comprobar la lectura de fichas y guías v1 en una copia temporal, sigue el [ensayo de compatibilidad](adquisicion.md#ensayo-de-compatibilidad).

En el modelo de ensayo, si un campo se repite, la compilación se detiene e indica la línea y la columna de la segunda aparición, sin mostrar el nombre ni los valores. Revisa ambas apariciones para decidir qué información corresponde conservar.

Si el error indica que se esperaba un entero, revisa la cantidad o la versión del documento en la línea y la columna indicadas. Para otros errores de validación, una ruta como `registry.incidents[0].evidence[1].sourceId` señala la segunda referencia de la primera ficha. Corrige el campo en el archivo local y vuelve a compilar. Si hay un error de lectura o de sintaxis, revisa la codificación y el formato del archivo JSON localmente. No compartas su contenido para diagnosticar el error.

La verificación y el nivel de riesgo son evaluaciones distintas. Ninguna reemplaza la revisión de privacidad ni la autorización independiente para publicar esa versión de la ficha.

### Qué comprueba la compilación

Usa `pnpm build` tanto en tu equipo como en la integración continua. Después de que Astro genera el sitio, el comando recorre `dist/` completo. Revisa los nombres de archivos y directorios. Para los archivos `.woff2` solo acepta copias idénticas, byte por byte, de DM Sans del paquete instalado en la carpeta de recursos de Astro (`_astro/`). Exige que las seis descargas y los dos canales coincidan byte por byte con la proyección del registro autorizado antes de compilar. Rechaza archivos adicionales en `data/`. La [política de datos abiertos](datos-abiertos.md) exige evaluar todas las salidas y sus cruces antes de autorizar una ficha. Lee el resto como texto UTF-8, incluidos HTML y metadatos, datos, índices de búsqueda, scripts y archivos copiados desde `public/`. Al buscar identificadores, distingue las dimensiones numéricas de imágenes y figuras SVG de sus enlaces y textos. Ejecutar `astro build` directamente omite este control.

En producción, las rutas de fichas y perfiles en `brechas/` y `organizaciones/` deben coincidir exactamente con la colección seleccionada. Cada directorio de detalle debe contener solo su `index.html`. El control no conoce los textos ni los identificadores de ediciones anteriores. Comprueba aparte que no queden referencias a material retirado en otras páginas y en copias ya distribuidas.

En el ensayo con el modelo completo, el control compara el registro validado con la [misma selección pública que usa el sitio](architecture/decisions/0004-publication.md). Busca campos internos, identificadores, enlaces y textos que quedaron fuera de la selección. Una ficha autorizada puede compartir una fuente, una organización o un texto con otra que se omitió. Por eso, los valores presentes en la selección pública no bastan para señalar una filtración.

El control distingue las carpetas raíz `datos/`, `estadisticas/` y `transparencia/`, la navegación, la versión del contrato y los enlaces exactos de descarga, suscripción, licencia y documentación de los identificadores omitidos. Por ejemplo, el enlace de navegación a `/datos/` no autoriza una ficha retirada en `/brechas/datos/`. La página de error común conserva el nombre `404.html` en la raíz. Se revisa su contenido y se rechazan las rutas de fichas retiradas, incluso si su identificador es `404`.

Si el comando falla, **no publiques `dist/`**. Astro puede haber dejado archivos en el disco. Para evitar que se divulguen rutas o contenido, el comando oculta los mensajes de Astro. Si aparece `Unsafe static output`, revisa localmente los archivos generados y comprueba que la carpeta exista, tenga archivos y no contenga enlaces simbólicos. Corrige el origen del problema y vuelve a compilar. Para reproducir errores, usa datos sintéticos en una copia temporal.

La búsqueda reconoce coincidencias textuales y algunos escapes de HTML y JSON, incluido el que usa Astro para `<` en `define:vars`. Si un nombre de organización o autoridad, un título o un enlace omitido coincide con el comienzo de otro del mismo tipo que sí se publica, el control permite el valor público completo, incluso cuando Astro codifica sus comillas como `&quot;`. Si el valor omitido aparece también por separado, la compilación falla. Esto incluye los títulos de una sola palabra que aparecen antes de ` | brechas.cl` en el elemento `<title>`.

El control busca nombres de organizaciones y autoridades de una sola palabra en el texto visible, los metadatos y los valores de texto de JSON, incluidos los bloques `application/ld+json` en HTML. No interpreta los identificadores de JavaScript como texto para el público. Una palabra que indica el país o el sector no identifica por sí sola a una organización. Tampoco se busca por separado el territorio de una cifra (`scope.name`), pero si coincide con el nombre de una organización omitida, ese nombre se sigue buscando.

Si un título omitido coincide con una categoría de datos, se permite la etiqueta exacta de `categoryLabels` junto con su código en la ficha (`data`) o en el filtro (`option`). Se siguen revisando las demás apariciones del título.

En las respuestas y actuaciones oficiales, el control solo reconoce un rótulo si el texto exacto y el código de `<data>` corresponden a un par publicado. Para el tipo se usa su código, por ejemplo, `<data value="announcement">Anuncio</data>` o `<data value="closure">Cierre del procedimiento</data>`. Para el estado se incluye también el tipo: `<data value="closure:closed_without_sanction">Cierre sin sanción</data>`. En una investigación, ese estado se muestra como «Cerrada sin sanción».

Si el título de una fuente no citada o el nombre o identificador de una organización omitida coincide con el texto o el código, se siguen revisando las demás apariciones en la misma página, incluso en rótulos con códigos incorrectos o no publicados.

Para evitar confundir palabras y cantidades con identificadores de fichas, el control busca estos identificadores en contextos como el final de una ruta (incluso antes de `.html`), las claves de índices JSON y las columnas separadas por tabulaciones. Distingue los atributos de la interfaz, como `for` y `aria-describedby`, las etiquetas de cierre y los ejemplos de fragmentos impresos en `code` de los enlaces y los datos. En los atributos de categorías y niveles de riesgo permite los códigos que usan las fichas públicas. Si uno de esos códigos coincide con el identificador de una ficha omitida, el control sigue buscando ese identificador en `data-id`, enlaces y otros datos. Se rechazan el directorio de la ficha omitida y las referencias a `/brechas/<id>/` aunque una organización publicada tenga el mismo identificador.

Si un identificador como `dark` coincide con una opción de tema, el control reconoce los valores de los botones dentro del selector y el script de tema solo si coincide exactamente con el original. Sigue revisando las demás apariciones del identificador, incluso en scripts modificados.

Puede haber coincidencias fortuitas. El control tampoco detecta por sí solo cifras o fechas aisladas, textos recortados, archivos comprimidos, imágenes ni material ausente del registro actual. No consulta los sitios enlazados ni evalúa el riesgo de identificar a alguien.

Al revisar el código, comprueba que las rutas, los metadatos, las páginas y los índices obtengan las fichas solo de `getPublicRegistry()` durante la compilación. Cada ficha puede incluir su historial de correcciones y actualizaciones. El portal consulta las constancias y los balances por separado mediante `getPublicTransparency()`, que devuelve una lista vacía de avisos y ningún indicador. Revisa también los archivos que se copian sin pasar por estas funciones. Contrasta la salida con las autorizaciones vigentes, incluidas las fichas corregidas o retiradas. Antes de agregar campos o cambiar el formato de un índice, actualiza el control y prueba en una copia temporal que detecte una inclusión indebida.
