# Adquisición del registro público

## Producción · v3

La [contribución de fichas](roadmap.md#registro-público) se realiza en registro. Antes de compilar con v3, comprueba que la [rama principal de registro](https://github.com/brechas-cl/registro/tree/main) ya incluya `v3/schema.json` y que el sitio admita esa versión del esquema. Una rama de trabajo o una PR abierta no sirven como edición oficial.

Para compilar una edición autorizada, define `BRECHAS_REGISTRY_REVISION` con el identificador completo del commit de `main` de registro (40 caracteres hexadecimales en minúsculas) y ejecuta `pnpm build`. La compilación comprueba que la revisión siga siendo la punta de `main` y lee `v3/schema.json` y los archivos `fichas/<id>.json` desde Git sin ejecutar código externo. Requiere red durante la compilación, sin caché local v3. Si una comprobación falla, se detiene sin volver a v1.

El árbol de Git identifica los archivos de la edición. Se comprueban la huella SHA-256 del esquema, el formato de cada ficha y las referencias a originales para ambos hechos. La colección se ordena en memoria y alimenta las páginas, la búsqueda, las estadísticas, los canales y las descargas. La ficha muestra las correcciones y actualizaciones. Los retiros y las reincorporaciones quedan en el historial de Git. El contrato no transporta expedientes, constancias de autorización, cronologías estructuradas ni actuaciones institucionales. Las aprobaciones y el permiso vigente se comprueban por separado.

Antes de integrar en registro, confirma la autorización para todas las salidas, incluida la vista previa pública. Tras validar el push a `main`, registro [solicita la compilación de ambos sitios](repositorio.md#entrega-del-sitio) con el SHA del commit. En los push del sitio a `main`, la CI consulta directamente la punta de registro. En ambos casos comprueba la validación de esa revisión y la asigna a `BRECHAS_REGISTRY_REVISION` durante la compilación. Ya no se configura como variable del repositorio.

La entrega exige que `dist/registro.txt` coincida con la revisión seleccionada y con `main` de registro. Tras una corrección o un retiro, comprueba las salidas de ambos dominios y sigue el [procedimiento de entrega y retiro urgente](entrega.md). Si falla la actualización, [reintenta con la revisión vigente](repositorio.md#reintentar-una-actualización-editorial). No reutilices una copia anterior.

## Ensayo de compatibilidad

Ejecuta `pnpm test tests/production-reader.test.ts tests/production-cards.test.ts` para probar la lectura de fichas sintéticas sin conexión. La [prueba del lector](../tests/production-reader.test.ts) usa una copia exacta del [esquema v3 de registro](https://github.com/brechas-cl/registro/blob/1acfc9d7734a0f313e883833946af9db178d9fc3/v3/schema.json). Si cambia la versión admitida, actualiza la copia y la huella en `src/registry/production.ts`.

Si dos fichas comparten una organización, ambas deben incluir los mismos campos y valores para esa organización. Omitir el sector en una y escribir «Sin información» en la otra genera un error. El sitio agrega ese texto solo después de comparar las fichas.

Cuando cambie el contrato, puedes probar la compatibilidad con una copia local revisada del código de registro. Este ensayo opcional ejecuta el verificador en una carpeta temporal solo con fichas sintéticas. Comprueba propuestas paralelas, la vuelta a borrador y siete estados del sitio: dos altas sucesivas, una actualización de fuente compartida, una corrección, dos retiros hasta quedar sin fichas y una reincorporación. Sin `BRECHAS_REGISTRY_TEST_DIR` se omite el ensayo entre repositorios, también en la CI del sitio.

```sh
BRECHAS_REGISTRY_TEST_DIR=/ruta/al/registro pnpm test tests/production-cards.test.ts
```

## Compatibilidad con v1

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

Solo se aceptan `manifest.json`, `schema.json` y `registry.json` como archivos regulares no ejecutables (`100644`) con los bytes exactos de `src/registry/contract.ts`. Esto fija también las versiones, los resúmenes SHA-256 y el formato. Los demás archivos del repositorio no se interpretan. El contrato v1 solo admite el estado inicial vacío. `registrySchema` valida la proyección de organizaciones, fuentes e incidentes.

Cambiar la revisión fija de v1 requiere revisar y actualizar el código y sus pruebas. Según la [decisión 0008](architecture/decisions/0008-registry-boundaries.md), reproducir bytes públicos no acredita permisos vigentes. Publicar fichas o historial requiere una nueva decisión humana. La evidencia y las decisiones privadas permanecen fuera de Git.

Ejecuta `pnpm test tests/archive.test.ts` para probar el flujo sin red con repositorios sintéticos.
