# Adquisición del registro público

## Producción · fichas v1

La [contribución de fichas](roadmap.md#registro-público) se realiza en registro. Para activar v1, integra primero este lector y luego el contrato en la [rama principal de registro](https://github.com/brechas-cl/registro/tree/main). Comprueba la compilación con la colección vacía antes de integrar la primera ficha v1. Una rama de trabajo o una PR abierta no sirven como edición oficial.

Para compilar una edición autorizada, define `BRECHAS_REGISTRY_REVISION` con el identificador completo del commit de `main` de registro (40 caracteres hexadecimales en minúsculas) y ejecuta `pnpm build`. La compilación comprueba que la revisión siga siendo la punta de `main` y lee los esquemas y archivos `fichas/<id>.json` desde Git. El lector usa v1 si `v1/schema.json` coincide con el contrato activo. Durante el cambio, también reconoce el borrador incorporado en la [PR #18](https://github.com/brechas-cl/registro/pull/18) y las revisiones que aún usan v3. Los esquemas desconocidos detienen la compilación. Se requiere red y el sitio solo ejecuta su copia local revisada del validador.

El lector comprueba los bytes del esquema, la estructura de las fichas y la coherencia de las referencias. El sitio muestra las categorías confirmadas y posibles, las cuentas y las cifras por territorio. Los localizadores, la fecha de consulta y campos como cronología, respuestas, actuaciones y contactos se validan en la ficha y permanecen en registro. Las descargas mantienen su contrato: omiten las cifras de cuentas, las categorías posibles y las categorías que ese formato aún no admite. Los retiros y las reincorporaciones quedan en el historial de Git. Las aprobaciones y el permiso vigente se comprueban por separado.

Cuando registro [solicita una compilación](repositorio.md#entrega-del-sitio), la CI recibe el SHA del commit. Cuando cambia el código en `main` del sitio, la CI consulta el último commit de `main` de registro. En ambos casos comprueba que la revisión esté vigente y haya pasado `validate`. La vista previa usa el código de `main`; la portada de producción permanece «En preparación» hasta la primera versión estable a partir de `v1.0.0`. Durante la compilación del sitio completo, `BRECHAS_REGISTRY_REVISION` contiene el SHA y `dist/registro.txt` identifica la revisión usada.

## Ensayo de compatibilidad

Ejecuta `pnpm test tests/production-reader.test.ts tests/production-cards.test.ts` para probar la lectura de fichas sintéticas sin conexión. Las pruebas usan copias exactas de los esquemas. Al cambiar el contrato v1, revisa en conjunto `v1/schema.json` y `v1/validation.mts` de registro, la huella en `src/registry/production.ts` y las copias del esquema y del validador que usa el sitio.

Si dos fichas comparten una organización, ambas deben incluir los mismos campos y valores para esa organización. Omitir el sector en una y escribir «Sin información» en la otra genera un error. El sitio agrega ese texto solo después de comparar las fichas.

Cuando cambie el contrato, puedes probar la compatibilidad con una copia local revisada del código de registro. Este ensayo opcional ejecuta el verificador en una carpeta temporal solo con fichas sintéticas. Comprueba propuestas paralelas, la vuelta a borrador y siete estados del sitio: dos altas sucesivas, una actualización de fuente compartida, una corrección, dos retiros hasta quedar sin fichas y una reincorporación. Sin `BRECHAS_REGISTRY_TEST_DIR` se omite el ensayo entre repositorios, también en la CI del sitio.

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

Cambiar la revisión fija de la colección histórica requiere revisar y actualizar el código y sus pruebas. Según la [decisión 0008](architecture/decisions/0008-registry-boundaries.md), reproducir bytes públicos no acredita permisos vigentes. Publicar fichas o historial requiere una nueva decisión humana. La evidencia y las decisiones privadas permanecen fuera de Git.

Ejecuta `pnpm test tests/archive.test.ts` para probar el flujo sin red con repositorios sintéticos.
