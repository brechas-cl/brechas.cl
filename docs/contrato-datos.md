# Contrato de datos v1

Este contrato describe las descargas del sitio completo, no el formato para [proponer una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr). Antes de la apertura puedes consultarlas en `/datos/` de la [demo local](vista-previa.md), con datos ficticios.

Las descargas bajo `/data/v1/` contienen solo la versión vigente de las fichas autorizadas y sus referencias públicas. Cada compilación reemplaza el conjunto completo. Una corrección puede cambiar valores y una retirada puede eliminar filas y referencias. Actualiza todos los archivos juntos. Cita la ficha, la fecha de su versión y la fecha de consulta.

La cobertura depende de la evidencia disponible. El conjunto no mide todas las brechas en Chile ni permite calcular cuántas personas distintas han sido afectadas. Consulta la [metodología editorial](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#alcance-de-las-cifras) y las [condiciones de reutilización](datos-abiertos.md#condiciones-de-reutilización). La licencia MIT del código no se extiende a los datos.

## Archivos y relaciones

Todos los archivos usan UTF-8. Los tres listados JSON son arreglos, vacíos si no hay fichas. Cada `id` es una cadena estable dentro de su listado. Conserva incluso los ceros iniciales. Los vínculos se resuelven por identificador, no por posición ni nombre.

- **`incidents.json`**: una entrada por ficha, de la publicación más reciente a la más antigua, con desempate por `id` ascendente. `publishedOn` es la fecha de publicación de esa versión, no la de ocurrencia ni necesariamente la de primera publicación. `organizationIds` y `sourceIds` enumeran las organizaciones vinculadas y las fuentes citadas. `risk` expresa la evaluación editorial: bajo (`low`), medio (`medium`), alto (`high`), crítico (`critical`) o indeterminado (`undetermined`). Este último no equivale a riesgo bajo.
- **`organizations.json`**: por `id` ascendente, con nombre público (`name`) y sector (`sector`). Si se desconoce el sector, el valor es `Sin información`.
- **`sources.json`**: por `id` ascendente, con fecha de publicación de la fuente (`publishedOn`) y tipo (`kind`): original (`original`), secundaria (`secondary`) o solicitud de información (`information_request`). Todas las fechas se expresan como `AAAA-MM-DD`.
- **`metadata.json`**: objeto con la versión del contrato (`contractVersion`), la de la metodología (`methodologyVersion`), enlaces (`links`) y cantidades de fichas, organizaciones y fuentes (`counts`).

En cada ficha, `dataCategories` enumera sin repetir identidad, contacto, cuenta, finanzas, salud, biometría, ubicación u otra categoría (`identity`, `contact`, `account`, `financial`, `health`, `biometric`, `location`, `other`). Una lista vacía indica que no se informa ninguna categoría.

Cada elemento de `figures` atribuye a una fuente citada (`sourceId`) una cantidad entera (`value`) de personas (`people`) o registros (`records`), según `unit`. `precision` distingue cifras confirmadas (`confirmed`) y estimadas (`estimated`). `scope` indica Chile (`chile`), alcance mundial (`global`), otro territorio sin identificar (`other`) o ámbito desconocido (`unknown`). Se omiten las cifras menores de 5. Una lista vacía no significa cero. No sumes cifras: pueden superponerse o corresponder a unidades, fuentes o ámbitos distintos.

## CSV y validación

`incidents.csv` conserva el orden y los campos de las fichas, con encabezado y una fila por ficha, aunque tenga varias organizaciones o fuentes. Usa coma y fin de línea CRLF. Importa las columnas como texto. Lee primero el CSV (comillas dobles duplicadas dentro de celdas entrecomilladas) y luego interpreta como JSON las cuatro listas: `organizationIds`, `sourceIds`, `dataCategories` y `figures`. No hay títulos ni texto libre en las celdas. Sin fichas solo se entrega el encabezado.

`/data/v1/schema.json` usa JSON Schema 2020-12. Valida un objeto con los cuatro nombres de archivo JSON como claves y sus contenidos ya interpretados como valores. Para validar un solo archivo usa `#/$defs/` seguido del nombre completo, incluida la extensión. Los campos son obligatorios y los objetos no admiten claves adicionales. Para validar el CSV, convierte sus filas a objetos con las listas ya interpretadas y aplica la definición de `incidents.json`. Verifica aparte las referencias entre archivos y los recuentos.

Dentro de v1 se mantienen rutas, columnas, tipos, enumeraciones e interpretación de los campos. Los cambios incompatibles, incluso agregar campos a objetos cerrados, requieren una nueva versión y ruta del contrato. Las revisiones de fichas no cambian la versión del contrato.

**Ejemplos sintéticos:** [ficha y referencias de prueba](../tests/fixtures/registry.ts) y [conjunto de demostración](../tests/fixtures/demo.json). Para obtener ejemplos de los archivos resultantes, ejecuta `pnpm dev:demo` y abre `/datos/` en la dirección local indicada. Para comprobar la proyección, los límites y el rechazo de registros incompatibles, ejecuta `pnpm test tests/downloads.test.ts tests/open-data.test.ts`. La integración continua valida las descargas compiladas con Ajv (con el formato `date` activo) y procesa ambos canales con un lector XML.
