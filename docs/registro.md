# Cómo incorporar una ficha y vincular sus fuentes

**El registro aún no recibe casos.** Antes de publicar el primero hay que cumplir las condiciones de la [hoja de ruta](roadmap.md). Para probar cambios técnicos, usa solo datos sintéticos en `tests/fixtures/`. Las pruebas los cargan en copias temporales del sitio.

## Antes de editar

Revisa la [carta fundacional](fundamentos.md) y la [metodología](metodologia.md). Prepara la ficha fuera del repositorio. GitHub es público, incluidas las ramas, las solicitudes de cambio y el historial. No subas borradores, reportes privados, datos personales, muestras ni enlaces a filtraciones. Tampoco los pegues en mensajes de error. Consulta la [política de seguridad](../SECURITY.md).

Antes de incorporar cualquier antecedente a Git, el equipo editorial debe comprobar las fuentes y revisar si alguien podría identificar a una persona al combinar los datos. Solo se pueden incorporar antecedentes aptos para difusión pública. Esto incluye los motivos de las decisiones: deja las notas de trabajo y las consultas privadas fuera del repositorio. El estado de la ficha no oculta su contenido en Git ni en la caché de compilación.

## Cómo completar el registro

Las tres colecciones están en [src/content/registry.json](../src/content/registry.json). Actualízalas juntas. Cada entrada lleva un `id` estable y único dentro de su colección. Usa letras minúsculas sin tildes, números y guiones entre palabras. El `id` de la ficha también sirve para su dirección web.

Guarda el archivo en UTF-8 sin marca de orden de bytes (BOM). Usa JSON estricto, sin comentarios ni comas finales. Escribe cada campo una sola vez por objeto, incluso en la raíz del archivo. `sourceId` y `source\u0049d` representan el mismo nombre. Puedes usar ese campo en distintas entradas de `evidence`.

1. **Organizaciones (`organizations`).** Reutiliza el `id` si la organización ya figura en el registro. Si falta, agrega su nombre (`name`), sector (`sector`), carácter público o privado (`ownership`) y país (`country`).
2. **Fuentes (`sources`).** Asigna un solo `id` y un solo tipo (`kind`) a cada documento, aunque lo cites en varias fichas. Registra el título (`title`), el emisor (`publisher`), la fecha de publicación (`publishedOn`, en formato `AAAA-MM-DD`) y el enlace público (`url`). Comprueba que abra sin iniciar sesión. Revisa la dirección completa, incluidos la ruta, los parámetros y el fragmento. Descarta enlaces con datos personales, seguimiento, credenciales o firmas temporales. No inventes fechas ni dupliques una fuente por citar otra página del documento.
   - Registra `documentVersion` como entero positivo, sin decimales ni exponentes. Parte en `1` y auméntalo cuando el emisor cambie el documento, aunque conserve el enlace, el título y la fecha. No reutilices un número anterior. El registro rechaza versiones distintas del mismo documento, aunque los enlaces apunten a páginas diferentes. Comprueba el contenido público de la fuente: el registro no descarga documentos ni detecta cambios en sitios externos. No guardes copias privadas.
3. **Ficha (`incidents`).** Incluye el resumen público en `summary` y los identificadores de las organizaciones en `organizationIds`, sin repetirlos. Parte con `"editorialReview": { "decision": "pending" }`. Puedes omitir `privacyReview` y `publicationDecision` mientras estén pendientes.

### Qué respalda cada fuente

En `evidence`, vincula cada afirmación con el `id` del documento en `sourceId`. Indica por separado si respalda (`supports`) o contradice (`refutes`) la brecha de datos personales (`personal_data_breach`) o el impacto en Chile (`impact_in_chile`). Si un documento respalda ambos hechos, agrega dos entradas con el mismo `sourceId`.

Una fuente original (`original`) solo acredita lo que documenta de primera mano. Una fuente secundaria (`secondary`) no la reemplaza. Una solicitud de antecedentes (`information_request`) solo acredita que se pidió información.

Cada cifra (`figures`), categoría de datos (`risk.dataCategories`), evaluación del daño (`risk.harm`) y observación de exposición (`risk.exposure`) debe citar una fuente original mediante `sourceId`. Justifica por separado el daño y la exposición para el mismo escenario según la metodología. Consulta los [esquemas](../src/domain/schemas/) para ver los campos y valores admitidos.

Distingue personas de registros, estimaciones de cifras confirmadas y el alcance nacional del mundial. Escribe cada cantidad (`value`) como un entero no negativo, sin decimales ni exponentes, para evitar redondeos al leer el archivo. Omite las cantidades desconocidas.

### Qué se mostrará en el sitio

Prepara `publicCopy` antes de pedir las revisiones. Sin este contenido la ficha no se publica.

- `title`: título descriptivo de hasta 120 caracteres que indique qué ocurrió.
- `publishedOn`: fecha de publicación editorial **de esta versión** de la ficha, en formato `AAAA-MM-DD`. Es la fecha que ordena las publicaciones. No corresponde al incidente, a la fuente, a la autorización ni a la compilación. No deduzcas la fecha del incidente a partir de otra fecha.
- `recommendedActions`: una o más medidas concretas, en lenguaje claro, para quienes pudieran verse afectados.
- `uncertainty`: si corresponde, explica qué sigue sin saberse. No rellenes vacíos con supuestos.
- `riskExplanation`: si hay un nivel de riesgo determinado, explica en términos sencillos qué daño y qué exposición lo justifican. Sin esta explicación no se publica un nivel determinado ni la ficha. Si el riesgo es indeterminado, el sitio puede mostrar la ficha y los motivos de la incertidumbre. No se copian las justificaciones internas ni el texto del conflicto.

## Cómo registrar o renovar la revisión editorial

Primero confirma los hechos. Para publicar la ficha se necesitan dos decisiones más sobre la misma versión: la aprobación de privacidad y la autorización de publicación.

Cada decisión es humana y se registra por separado. Usa un rol o alias público estable, con el formato de un `id`, fechas reales en formato `AAAA-MM-DD` y un motivo breve (`rationale`) que se pueda hacer público. La huella (`revision`) identifica el material revisado. No acredita la identidad de quien decidió, la fecha real ni la veracidad del motivo. Tampoco lo hacen la autoría de un commit, una aprobación en GitHub o una prueba automática.

### 1. Confirmar los hechos

1. Desde la raíz del proyecto, ejecuta `node src/registry/revisions.ts`. El comando valida el registro sin modificarlo. Por cada ficha muestra, en orden, su posición en el archivo (desde `registry.incidents[0]`), la huella de la versión actual (`revision`), la decisión vigente y el estado de verificación. Si no hay fichas, no muestra filas.
2. Coteja el resumen, las conclusiones, ambos hechos, el alcance territorial, las cifras y el riesgo con las fuentes. Si cambió una organización o una fuente compartida, revisa **cada ficha que la cite**, aunque la fuente solo respalde una cifra o un factor de riesgo. Una decisión sobre otra versión queda pendiente, aun si el archivo conserva la decisión anterior. Las contradicciones, refutaciones y faltas de respaldo se siguen evaluando según la metodología.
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

Corregir una tilde en el resumen cambia la huella y deja la revisión pendiente. Compara ambas versiones en contexto. Si compruebas que la corrección no cambia el sentido, puedes mantener el criterio editorial sin repetir la revisión completa. Registra la decisión con la nueva huella y explica la comprobación en `rationale`. Si cambia una negación, una cifra, el territorio o el grado de certeza, o si tienes dudas, repite la revisión completa.

Si cambia la huella, para publicar debes renovar las **tres** decisiones. Nunca cambies solo el estado o la huella para recuperar una aprobación.

La huella incluye `publicCopy`, las organizaciones vinculadas y cada fuente citada con su `documentVersion`. El formato del JSON y el orden de las colecciones no cambian la huella. Sí pueden cambiarla el texto y el orden de las listas dentro de la ficha. `editorialReview`, `privacyReview` y `publicationDecision` quedan fuera de la huella. El [formato actual](architecture/decisions/0004-publication.md) no traslada aprobaciones de versiones anteriores.

Conserva en el historial la ficha revisada, sus dependencias y sus decisiones juntas. Revisa los cambios con `git log -p -- src/content/registry.json` para ver también las decisiones posteriores sobre una misma huella. En cada commit pertinente, consulta el archivo completo con `git show <commit>:src/content/registry.json` y ubica la ficha por su `id`. Para comprobar la huella, ejecuta `node src/registry/revisions.ts` en una copia de ese commit con sus dependencias. Así recuperas los antecedentes registrados, no el contenido histórico de un sitio externo.

## Cómo retirar la autorización

1. Reemplaza **todo** `publicationDecision` por `decision: "withdrawn"`, `withdrawnBy`, `withdrawnOn`, `rationale` y la `revision` de la versión retirada. Registra también el retiro si se revierte una revisión favorable. No esperes una nueva evaluación para retirar la ficha.
2. Ejecuta `pnpm build`. Revisa los nombres y el contenido de los archivos de `dist/`. Comprueba que ya no aparezcan la ruta, el título ni referencias a la ficha en la portada, los historiales, los índices, los metadatos u otras salidas. Las fuentes y organizaciones compartidas solo pueden seguir si otra ficha autorizada las cita. Si quedan rastros, detén el despliegue e investiga las salidas y cachés anteriores.
3. La compilación local no retira copias ya distribuidas. Al reemplazar el sitio, elimina los archivos obsoletos, invalida las cachés y vuelve a comprobar la dirección anterior y los índices. Si hubo exposición de información sensible, sigue la [política de seguridad](../SECURITY.md).
4. Para volver a publicar, repite las tres decisiones en orden, incluso si el material no cambió. Registra el motivo del cambio de criterio y la fecha de la nueva publicación. No restaures decisiones ni compilaciones antiguas: la huella no distingue dos decisiones sobre material idéntico.

## Cómo revisar el cambio

Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. La compilación valida el registro completo, incluso si ninguna página muestra fichas. Si un campo se repite, la compilación se detiene e indica la línea y la columna de la segunda aparición, sin mostrar el nombre ni los valores. Revisa ambas apariciones para decidir qué información corresponde conservar.

Si el error indica que se esperaba un entero, revisa la cantidad o la versión del documento en la línea y la columna indicadas. Para otros errores de validación, una ruta como `registry.incidents[0].evidence[1].sourceId` señala la segunda referencia de la primera ficha. Corrige el campo en el archivo local y vuelve a compilar. Si hay un error de lectura o de sintaxis, revisa la codificación y el formato del archivo JSON localmente. No compartas su contenido para diagnosticar el error.

La verificación y el nivel de riesgo son evaluaciones distintas. Ninguna reemplaza la revisión de privacidad ni la autorización independiente para publicar esa versión de la ficha.
