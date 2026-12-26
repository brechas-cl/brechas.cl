# Cómo incorporar una ficha y vincular sus fuentes

**El registro aún no recibe casos.** Antes de publicar el primero hay que cumplir las condiciones de la [hoja de ruta](roadmap.md). Para probar cambios técnicos, usa solo datos sintéticos en `tests/fixtures/`. Las pruebas los cargan en copias temporales del sitio.

## Antes de editar

Revisa la [carta fundacional](fundamentos.md) y la [metodología](metodologia.md). Prepara la ficha fuera del repositorio. GitHub es público, incluidas las ramas, las solicitudes de cambio y el historial. No subas borradores, reportes privados, datos personales, muestras ni enlaces a filtraciones. Tampoco los pegues en mensajes de error. Consulta la [política de seguridad](../SECURITY.md).

Antes de incorporar cualquier antecedente a Git, el equipo editorial debe comprobar las fuentes y revisar si alguien podría identificar a una persona al combinar los datos. Solo se pueden incorporar antecedentes aptos para difusión pública. El estado de la ficha no oculta su contenido en Git ni en la caché de compilación.

## Cómo completar el registro

Las tres colecciones están en [src/content/registry.json](../src/content/registry.json). Actualízalas juntas. Cada entrada lleva un `id` estable y único dentro de su colección. Usa letras minúsculas sin tildes, números y guiones entre palabras. El `id` de la ficha también sirve para su dirección web.

Guarda el archivo en UTF-8 sin marca de orden de bytes (BOM). Usa JSON estricto, sin comentarios ni comas finales. Escribe cada campo una sola vez por objeto, incluso en la raíz del archivo. `sourceId` y `source\u0049d` representan el mismo nombre. Puedes usar ese campo en distintas entradas de `evidence`.

1. **Organizaciones (`organizations`).** Reutiliza el `id` si la organización ya figura en el registro. Si falta, agrega su nombre (`name`), sector (`sector`), carácter público o privado (`ownership`) y país (`country`).
2. **Fuentes (`sources`).** Asigna un solo `id` y un solo tipo (`kind`) a cada documento, aunque lo cites en varias fichas. Registra el título (`title`), el emisor (`publisher`), la fecha de publicación (`publishedOn`, en formato `AAAA-MM-DD`) y el enlace público (`url`). Comprueba que abra sin iniciar sesión. Revisa la dirección completa, incluidos la ruta, los parámetros y el fragmento. Descarta enlaces con datos personales, seguimiento, credenciales o firmas temporales. No inventes fechas ni dupliques una fuente por citar otra página del documento.
3. **Ficha (`incidents`).** Incluye un resumen (`summary`) y los identificadores de las organizaciones en `organizationIds`, sin repetirlos. La revisión editorial parte pendiente (`editorialReview: "pending"`). Ese estado no autoriza la publicación.

### Qué respalda cada fuente

En `evidence`, vincula cada afirmación con el `id` del documento en `sourceId`. Indica por separado si respalda (`supports`) o contradice (`refutes`) la brecha de datos personales (`personal_data_breach`) o el impacto en Chile (`impact_in_chile`). Si un documento respalda ambos hechos, agrega dos entradas con el mismo `sourceId`.

Una fuente original (`original`) solo acredita lo que documenta de primera mano. Una fuente secundaria (`secondary`) no la reemplaza. Una solicitud de antecedentes (`information_request`) solo acredita que se pidió información.

Cada cifra (`figures`), categoría de datos (`risk.dataCategories`), evaluación del daño (`risk.harm`) y observación de exposición (`risk.exposure`) debe citar una fuente original mediante `sourceId`. Justifica por separado el daño y la exposición para el mismo escenario según la metodología. Consulta los [esquemas](../src/domain/schemas/) para ver los campos y valores admitidos.

Distingue personas de registros, estimaciones de cifras confirmadas y el alcance nacional del mundial. Escribe cada cantidad (`value`) como un entero no negativo, sin decimales ni exponentes, para evitar redondeos al leer el archivo. Omite las cantidades desconocidas.

## Cómo revisar el cambio

Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. La compilación valida el registro completo, incluso si ninguna página muestra fichas. Si un campo se repite, la compilación se detiene e indica la línea y la columna de la segunda aparición, sin mostrar el nombre ni los valores. Revisa ambas apariciones para decidir qué información corresponde conservar.

Si el error indica que se esperaba un entero, revisa la cantidad en la línea y la columna indicadas. Para otros errores de validación, una ruta como `registry.incidents[0].evidence[1].sourceId` señala la segunda referencia de la primera ficha. Corrige el campo en el archivo local y vuelve a compilar. Si hay un error de lectura o de sintaxis, revisa la codificación y el formato del archivo JSON localmente. No compartas su contenido para diagnosticar el error.

Si cambian antecedentes sustantivos, vuelve a revisar todas las fichas afectadas, incluidas las que compartan una fuente. La verificación y el nivel de riesgo son evaluaciones distintas. Ninguna reemplaza la revisión de privacidad ni la autorización independiente para publicar esa versión de la ficha.
