# Adquisición del registro público

## Metodología editorial

La [metodología](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md) se edita solo en `brechas-cl/registro`. La página `/metodologia/` usa `src/generated/methodology.json`, que contiene el índice, el texto ya convertido a HTML, la matriz de riesgo, la URL de origen y la huella SHA-256 del documento. No edites ese archivo a mano. El sitio no descarga ni procesa el Markdown al compilar o al visitar la página.

Antes de actualizar la página, revisa el documento público y sus enlaces. Define `METODOLOGIA` con la ruta al archivo revisado. Desde la raíz del sitio, genera el recurso, comprueba que coincida con el original y prueba la página y la matriz:

```sh
pnpm methodology:sync "$METODOLOGIA"
pnpm methodology:sync --check "$METODOLOGIA"
pnpm test tests/methodology.test.ts tests/risk.test.ts
```

El comando lee solo ese archivo y rechaza HTML, imágenes y enlaces fuera de la documentación técnica del sitio. Con `--check` compara el resultado completo sin escribirlo. Revisa las diferencias en el JSON y comprueba el índice, los enlaces y la tabla en la vista previa antes de incorporar la actualización.

## Producción · fichas y guías v1

Puedes [proponer una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr) directamente en registro. Solo la [rama principal de registro](https://github.com/brechas-cl/registro/tree/main) contiene la edición oficial. Comprueba la compilación con la colección vacía antes de integrar la primera ficha v1.

Para compilar una edición autorizada, define `BRECHAS_REGISTRY_REVISION` con el identificador completo del commit de `main` de registro (40 caracteres hexadecimales en minúsculas) y ejecuta `pnpm build`. La compilación comprueba que la revisión siga siendo la punta de `main` y lee los esquemas y archivos `fichas/<id>.json` desde Git. El lector usa v1 si `v1/schema.json` coincide con el contrato activo. Durante el cambio, también reconoce el borrador incorporado en la [PR #18](https://github.com/brechas-cl/registro/pull/18) y las revisiones que aún usan v3. Los esquemas desconocidos detienen la compilación. Se requiere red y el sitio solo ejecuta su copia local revisada del validador.

Las [guías](modelo-guias.md) de `guias/<id>.json` requieren los contratos activos `v1/schema.json` y `v1/guide.schema.json` en esa misma revisión. Antes de entregar la edición a Astro se excluyen los borradores, las guías retiradas y los campos de mantenimiento. Si no hay archivos en `guias/`, la colección queda vacía. La lectura no requiere peticiones desde el navegador a GitHub ni a los sitios citados.

El lector comprueba los bytes del esquema, la estructura de las fichas y la coherencia de las referencias. El sitio muestra las categorías confirmadas y posibles, las cuentas y las cifras por territorio. Los localizadores, la fecha de consulta y campos como cronología, respuestas, actuaciones y contactos se validan en la ficha y permanecen en registro. Las descargas mantienen su contrato: omiten las cifras de cuentas, las categorías posibles y las categorías que ese formato aún no admite. Los retiros y las reincorporaciones quedan en el historial de Git. Las aprobaciones y el permiso vigente se comprueban por separado.

Cuando registro [solicita una compilación](repositorio.md#entrega-del-sitio), la CI recibe el SHA del commit. Cuando cambia el código en `main` del sitio, la CI consulta el último commit de `main` de registro. En ambos casos comprueba que la revisión esté vigente y haya pasado `validate`. La vista previa usa el código de `main`; la portada de producción permanece «En preparación» hasta la primera versión estable a partir de `v1.0.0`. Durante la compilación del sitio completo, `BRECHAS_REGISTRY_REVISION` contiene el SHA y `dist/registro.txt` identifica la revisión usada.

## Catálogo opcional de organizaciones en v1

El lector de producción exige el esquema v1 vigente y verifica los bytes de `v1/organization.schema.json` con la huella SHA-256 `3624853aa773c58c492ceed8a79d1f708077ef385216254841a28b0999e93722`. Sin ese marcador siguen disponibles las versiones anteriores, pero no se aceptan archivos del catálogo ni referencias nuevas.

Cada archivo `organizaciones/<id>.json` admite hasta 64 KiB y debe contener solo `id`, `name` y, si se conocen, `sector`, `ownership` y `country`. El identificador debe coincidir con el nombre del archivo. Se validan incluso las organizaciones sin fichas, pero solo las vinculadas a fichas publicadas pasan al directorio y a las descargas.

Una ficha puede mantener `organizations` o usar `organizationIds` con uno o más identificadores existentes y sin repeticiones. No puede incluir ambos campos, aunque uno sea `null`. El lector indexa el catálogo antes de resolver las referencias en el orden indicado y aplica la validación completa de v1. Si una organización incluida en la ficha está en el catálogo, sus campos deben coincidir antes de traducir el sector. Solo se traducen los códigos del catálogo.

Integra primero el lector en el sitio. Prueba con `pnpm exec vitest run tests/archive.test.ts tests/production-cards.test.ts` y compara la huella antes de activar el marcador en el registro. El control histórico del registro debe impedir retirar el marcador y dejar referencias rotas. Ante una corrección, Edición debe revisar cada ficha afectada, sin tener que copiar los metadatos ni editar fichas que siguen siendo correctas. El sitio comprueba una sola revisión: CI selecciona el commit validado, construye desde ese árbol con el mismo lector y vuelve a verificar la revisión antes de distribuir el resultado.

## Ensayo de compatibilidad

Ejecuta `pnpm test tests/production-reader.test.ts tests/production-cards.test.ts` para probar la lectura de fichas sintéticas sin conexión. Las pruebas usan copias exactas de los esquemas. Al cambiar el contrato v1, revisa en conjunto `v1/schema.json` y `v1/validation.mts` de registro, la huella en `src/registry/production.ts` y las copias del esquema y del validador que usa el sitio. Ensaya la migración en copias aisladas, contrasta fechas y cifras en todas las salidas e integra primero el lector compatible en el sitio y luego el contrato en registro.

Si dos fichas comparten una organización, ambas deben incluir los mismos campos y valores para esa organización. Omitir el sector en una y escribir «Sin información» en la otra genera un error. El sitio agrega ese texto solo después de comparar las fichas.

Para probar ambos contratos, usa una copia local revisada de registro que incluya `v1/guide.schema.json` y `v1/guide.validation.mts`. El ensayo ejecuta el verificador en una carpeta temporal con fichas y guías sintéticas. Comprueba propuestas paralelas, altas, correcciones, retiros y reincorporaciones de fichas. También comprueba que se puedan publicar guías con o sin fichas, que los borradores no aparezcan y que al retirar la última guía desaparezcan sus páginas y enlaces. Sin `BRECHAS_REGISTRY_TEST_DIR` se omite el ensayo entre repositorios, también en la CI del sitio.

```sh
BRECHAS_REGISTRY_TEST_DIR=/ruta/al/registro pnpm test tests/production-cards.test.ts
```

## Colección histórica vacía

Sin `BRECHAS_REGISTRY_REVISION`, el desarrollo y las pruebas usan el contrato histórico vacío. Desde la raíz del proyecto, con Node.js 24, las dependencias instaladas y Git en `PATH`, ejecuta:

```sh
node --input-type=module -e "import { loadArchive } from './src/registry/archive.ts'; console.log(loadArchive(new URL('./', import.meta.url)))"
```

`loadArchive(root: URL): Archive` recibe la URL local del directorio raíz del proyecto, con `/` final. La usan el control previo de `pnpm build`, las colecciones de Astro y la CLI de revisiones. Las páginas consultan las fichas mediante `getPublicRegistry()`. El navegador no consulta el registro. Solo las copias desechables creadas por `scripts/isolated-site.ts` para la demo y las pruebas se construyen con un adaptador local de ejemplos sintéticos.

### Primera lectura y caché

En una copia limpia, incluida CI, se necesita acceso HTTPS a `https://github.com/brechas-cl/registro.git`, espacio temporal y permiso de escritura en la raíz. GitHub recibe la petición del equipo que compila, incluida su dirección IP. La función solicita solo la revisión `c5c62daf5c519a67d75833697e0961b6d851a237`, con profundidad uno y sin etiquetas, en un repositorio temporal sin árbol de trabajo. No usa credenciales ni configuración personal de Git, no inicializa submódulos ni ejecuta código del registro.

Tras validar, guarda el commit, el árbol raíz y los tres blobs en `.registry-c5c62daf5c519a67d75833697e0961b6d851a237.pack`, ignorado por Git. Es una caché local parcial, no un respaldo. En cada lectura posterior Git reconstruye los identificadores de los objetos en otro repositorio temporal y se repiten las verificaciones sin conexión. Una caché de otra revisión no reemplaza la solicitada.

Ante una adquisición fallida o una caché incompatible, la función lanza `Cannot load public registry`. Detén la compilación. Si la caché se dañó o quedó incompleta, elimina ese archivo y repite la adquisición con conexión. Ejecuta la primera lectura una vez por copia antes de iniciar procesos paralelos.

### Límites

Solo se aceptan `manifest.json`, `schema.json` y `registry.json` en la raíz como archivos regulares no ejecutables (`100644`) con los bytes exactos de `src/registry/contract.ts`. Estos archivos corresponden al estado inicial vacío. `registrySchema` valida la proyección de organizaciones, fuentes e incidentes.

Cambiar la revisión fija de la colección histórica requiere revisar y actualizar el código y sus pruebas. Según la [decisión 0008](architecture/decisions/0008-registry-boundaries.md), reproducir bytes públicos no acredita permisos vigentes. Publicar fichas o historial requiere una nueva decisión editorial. La evidencia y las decisiones privadas permanecen fuera de Git.

Ejecuta `pnpm test tests/archive.test.ts` para probar el flujo sin red con repositorios sintéticos.
