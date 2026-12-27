# Suscripciones RSS y Atom

Para seguir las fichas públicas y sus cambios, copia una de estas direcciones en tu lector de noticias:

- RSS: <https://brechas.cl/rss.xml>
- Atom: <https://brechas.cl/atom.xml>

brechas.cl no pide una cuenta, no mantiene una lista de suscriptores ni añade rastreadores a los feeds. Tu lector consulta el archivo y puede guardar copias según su propia configuración.

Cada archivo se genera al compilar el sitio. Incluye una entrada por ficha autorizada, de la más reciente a la más antigua según la fecha de publicación de la versión vigente. Si dos fichas tienen la misma fecha, se ordenan por identificador. Tanto el identificador como el enlace de la entrada son la dirección pública de la ficha y se mantienen al editarla. Algunos lectores pueden no volver a notificar una entrada que ya conocen.

La fecha de la versión aparece en `pubDate` (RSS) o `updated` (Atom). Se expresa a las 00:00 UTC para representar el día editorial: no indica la hora real de publicación, la fecha de la primera versión ni la del incidente. La fecha general del feed usa la versión más reciente. Si el registro está vacío, RSS omite `lastBuildDate` y Atom usa `1970-01-01T00:00:00Z` como valor técnico obligatorio, sin entradas.

Además del título, el enlace, el identificador y la fecha, las entradas pueden incluir los tipos de cambio registrados en el día más reciente del historial de la ficha: `correction` (corrección de un error) y `update` (actualización por nuevos antecedentes). Si ambos constan para ese día, se incluyen los dos sin inferir cuál ocurrió primero. El feed no incluye el motivo, el alcance ni textos de versiones anteriores.

Al retirar una ficha, esta deja de aparecer en la siguiente compilación. El sitio no puede borrar las copias que hayan guardado lectores o servicios externos.

## Verificación local

Ejecuta `pnpm test tests/feeds.test.ts` para verificar el contrato y `pnpm build` para generar `dist/rss.xml` y `dist/atom.xml`. Para probar el sitio con fichas ficticias, ejecuta `pnpm dev:demo` y abre `/rss.xml` o `/atom.xml` en la dirección local indicada. Los datos de esa vista están en [`tests/fixtures/demo.json`](../tests/fixtures/demo.json).
