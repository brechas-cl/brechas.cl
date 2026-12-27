# Adquisición del registro público

Desde la raíz del proyecto, con Node.js 24, las dependencias instaladas y Git en `PATH`, ejecuta:

```sh
node --input-type=module -e "import { loadArchive } from './src/registry/archive.ts'; console.log(loadArchive(new URL('./', import.meta.url)))"
```

`loadArchive(root: URL): Registry` recibe la URL local del directorio raíz del proyecto, con `/` final. La usan el control previo de `pnpm build`, las colecciones de Astro y la CLI de revisiones. Las páginas consultan únicamente `getPublicRegistry()`. El navegador no consulta el registro. Solo las copias desechables creadas por `scripts/isolated-site.ts` para la demo y las pruebas se construyen con un adaptador local de ejemplos sintéticos.

## Primera lectura y caché

En una copia limpia, incluida CI, se necesita acceso HTTPS a `https://github.com/brechas-cl/registro.git`, espacio temporal y permiso de escritura en la raíz. GitHub recibe la petición del equipo que compila, incluida su dirección IP. La función solicita solo la revisión `c5c62daf5c519a67d75833697e0961b6d851a237`, con profundidad uno y sin etiquetas, en un repositorio temporal sin árbol de trabajo. No usa credenciales ni configuración personal de Git, no inicializa submódulos ni ejecuta código del registro.

Tras validar, guarda el commit, el árbol raíz y los tres blobs en `.registry-c5c62daf5c519a67d75833697e0961b6d851a237.pack`, ignorado por Git. Es una caché local parcial, no un respaldo. En cada lectura posterior Git reconstruye los identificadores de los objetos en otro repositorio temporal y se repiten las verificaciones sin conexión. Una caché de otra revisión no reemplaza la solicitada.

Ante una adquisición fallida o una caché incompatible, la función lanza `Cannot load public registry`. Detén la compilación. Si la caché se dañó o quedó incompleta, elimina ese archivo y repite la adquisición con conexión. Ejecuta la primera lectura una vez por copia antes de iniciar procesos paralelos.

## Límites

Solo se aceptan `manifest.json`, `schema.json` y `registry.json` como archivos regulares no ejecutables (`100644`) con los bytes exactos de `src/registry/contract.ts`. Esto fija también las versiones, los resúmenes SHA-256 y el formato. Los demás archivos del repositorio no se interpretan. El contrato v1 solo admite el estado inicial vacío. `registrySchema` valida la proyección de organizaciones, fuentes e incidentes.

Cambiar de revisión requiere revisar y actualizar el código y sus pruebas. Según la [decisión 0008](architecture/decisions/0008-registry-boundaries.md), reproducir bytes públicos no acredita permisos vigentes. Publicar fichas o historial requiere una nueva decisión humana. La evidencia y las decisiones privadas permanecen fuera de Git.

Ejecuta `pnpm test tests/archive.test.ts` para probar el flujo sin red con repositorios sintéticos.
