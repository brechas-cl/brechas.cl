# Ensayo de entrega, retiro y recuperación

**Ante una exposición, [bloquea el acceso de inmediato](#retiro-urgente).** No esperes una versión ni la confirmación de la causa. Mantén el bloqueo si falta una comprobación.

La [política de entrega](architecture/decisions/0010-static-delivery.md) permite solo la portada en `brechas.cl` durante `v0.x.y`. Para desplegar, una persona de Mantenimiento debe integrar el PR de una versión estable de Release Please. **Antes de integrar la primera versión estable desde `v1.0.0`, documenta la [decisión de apertura](roadmap.md#condiciones-de-apertura)**: ese mismo cambio publica `site`, sin otra activación. Como la vista previa de `main` es pública, exige autorización para cada contenido antes de integrarlo.

## Repetir sin desplegar

En el entorno del [ensayo editorial](ensayo-editorial.md), instala las dependencias sin modificar `pnpm-lock.yaml` y ejecuta:

```sh
pnpm install --frozen-lockfile
pnpm editorial:rehearse
pnpm exec vitest run tests/delivery.test.ts
pnpm exec vitest run tests/restricted-delivery.test.ts
```

`pnpm editorial:rehearse` comprueba la custodia y las copias en disco sin servir un sitio. `tests/delivery.test.ts` verifica la selección de la versión, permisos declarados, separación de archivos y fallos de verificación con respuestas sintéticas de GitHub.

El ensayo HTTP de `tests/restricted-delivery.test.ts` se ejecuta por separado y en `pnpm test:coverage` de CI. Usa Workers Static Assets de Wrangler en `127.0.0.1` con la configuración de rutas del sitio y un Worker **solo de prueba**. No lo instales en Cloudflare. La autorización temporal local y la caché de prueba no representan el servicio de acceso ni la red de distribución del proveedor.

1. Sin archivos cargados, el ensayo exige 403 sin autorización y 503 sin contenido con autorización. Comprueba `noindex` y `no-store` en ambos casos.
2. Sirve dos fichas ficticias y guarda a propósito el mapa del sitio en la caché local. Contrasta por HTTP estado, cabeceras de `public/_headers` y bytes de cada recurso con la copia verificada. Comprueba que `/sitemap.xml` se sirve desde la caché y pasa la verificación.
3. Al suspender una ficha y vencer el permiso de la otra, vuelve a 503. Prueba la nueva copia sin purgar. Con las cabeceras correctas, el mapa todavía entrega los bytes de la versión anterior. El ensayo exige ese fallo específico. Vuelve al bloqueo sin archivos, purga la entrada y reabre la custodia con el control vigente. El recibo anterior sigue intacto.
4. Vuelve a preparar desde el mismo material con las decisiones actuales. Antes de confirmar, exige 404 para las dos fichas y la organización sin fichas, verifica otra vez los recursos, índices, descargas y canales y revalida los plazos. No se reactiva ninguna ficha.

El ensayo local comprueba el retorno al bloqueo. La [reversión del cambio de software](#retiro-urgente) por PR y la verificación en el proveedor requieren intervención del equipo responsable.

## Antes de cargar ejemplos en el entorno restringido

1. **Administración** designa a quien puede bloquear, purgar y recuperar, y a su reemplazo. Comprueba en GitHub y Cloudflare el plan, consumo, cuotas de ejecución, almacenamiento, acceso, reglas y purgas. Registra el costo incremental antes y después. Si no cabe en los servicios incluidos sin costo mensual adicional, detén el ensayo. No habilites planes, registros ni monitores de pago.
2. Usa un Worker vacío, un dominio de prueba y permisos separados de producción y de las [vistas previas](vista-previa.md#vistas-previas-de-ci). Antes de subir nada, exige HTTPS y una política de acceso que deniegue por defecto y admita solo al equipo autorizado. Comprueba en la configuración efectiva que `workers.dev` y las URL de versión estén desactivados y que no haya otras rutas públicas. Exige `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` y `Cache-Control: private, no-store, no-transform` también en errores. Excluye del caché del proveedor todo el host.
3. Prueba primero una respuesta vacía. Sin sesión y con una cuenta sin permiso, pide directamente `/`, una ruta de ficha ficticia, `/data/v1/incidents.json`, `/sitemap.xml` y una ruta inexistente. Exige denegación o autenticación sin entregar contenido, incluso al seguir el flujo sin conceder acceso. Las direcciones desactivadas no deben servir archivos. Con autorización, comprueba la respuesta vacía y las cabeceras. `noindex` no restringe el acceso. Si falla algún control, no cargues ejemplos.
4. Solo entonces sirve una copia sintética revisada. Repite las pruebas de acceso y el retiro descrito abajo. No uses el dominio ni el secreto de producción. Para contrastar la entrega de una versión usa **aparte** el archivo verificado de `main` sin modificar. Nunca mezcles ejemplos con ese archivo. Al terminar, bloquea, elimina las copias de prueba, purga y comprueba su ausencia; revoca los accesos temporales.

GitHub conserva `demo`, `landing` y `site` por un día. Trátalos como públicos. El PR solo aporta una demo no confiable para revisión autenticada; comprueba su retiro al cerrar el PR. Sin sesión, la vista pública de `main` debe mostrar solo `site` autorizado, sin ejemplos. En ambas vistas comprueba las cabeceras restrictivas anteriores, las canónicas de producción y 404 en `/robots.txt` y `/sitemap.xml`. No bloquees a los buscadores la lectura de `noindex` en la vista pública.

## Entregar y comprobar disponibilidad

1. **Mantenimiento** revisa el PR de Release Please, sus aprobaciones, checks del último cambio, versión, manifiesto e historial. Tras la integración humana, espera la CI del push y la [entrega de ese mismo commit](repositorio.md#entrega-del-sitio) antes de integrar otro cambio. Verifica que coincidan `main`, etiqueta estable, release, ejecución e intento exitoso. Exige el archivo único vigente de esa ejecución, `landing` antes de `v1.0.0` y `site` desde entonces. La descarga debe validar el SHA-256. No recompiles ni sustituyas el archivo por uno de un PR, otro push o un respaldo.
2. **Administración** confirma que `production` solo admita `main`. El trabajo de despliegue necesita lectura de acciones, contenido y PR. Solo el paso final de Wrangler recibe el identificador de cuenta y el secreto [limitado al despliegue](repositorio.md#preparar-la-entrega). No le des permisos de purga por comodidad. Ante denegación, fallo de API, archivo vencido, diferencias de integridad o referencias inválidas, detén la entrega. Comprueba el estado efectivamente servido si falló el último paso. No amplíes permisos ni omitas verificaciones para reintentar.
3. **Edición** contrasta la publicación con la custodia vigente. La CI y `scripts/production.ts` verifican el [contrato público](adquisicion.md) contra los archivos de una misma revisión de `registro/main` y vuelven a consultar las ramas. Un cambio de referencia durante la lectura o contenido desactualizado impide continuar. La comparación no acredita autorizaciones privadas. Si cambia el control después de la verificación, bloquea el acceso y vuelve a evaluar.
4. **Administración** comprueba desde fuera con GET, primero sin seguir redirecciones y después siguiendo el destino. Repite tras cada cambio y en la revisión periódica acordada con el reemplazo. Si falla el certificado, hay errores persistentes, cambia el cuerpo esperado o aparecen solicitudes externas inesperadas, avisa a Mantenimiento. Ante posible exposición, aplica el retiro urgente.

| Prueba | Resultado exigido |
| --- | --- |
| Dominio y `www` | Certificados válidos para ambos, HTTP lleva a HTTPS sin servir contenido. `https://www.brechas.cl/prueba/?control=1` responde 301 a `https://brechas.cl/prueba/?control=1`, sin bucles. |
| Portada | `/` responde 200 con «En preparación» y los recursos de `landing`. `/brechas/`, descargas, índices y una ruta inexistente no entregan el sitio completo. |
| Sitio completo autorizado | Compara los bytes descomprimidos con el archivo de CI, incluidos recursos, índices, `robots.txt`, `sitemap.xml` y la página 404. Revisa también las rutas del retiro. |
| Cabeceras y navegador | Contrasta respuestas normales y errores con `public/_headers`: `no-store, no-transform`, CSP, `nosniff`, `no-referrer` y `Permissions-Policy`. En una sesión limpia prueba preferencias clara y oscura, cambio de tema donde exista y recarga. Revisa consola y red: sin bloqueos de CSP ni inyecciones o recursos de terceros. No relajes `script-src`. |

Usa los avisos de Actions, métricas agregadas disponibles y comprobaciones directas, sin rastreo. La instalación y CI consultan servicios de paquetes, GitHub, el registro público y Codecov para cobertura; el despliegue usa Cloudflare. El proveedor y el control de acceso pueden procesar metadatos de red, identidad y seguridad aunque la observabilidad del Worker esté desactivada. Antes del ensayo, Privacidad y Administración revisan qué se registra, quién accede, la retención y el borrado. No adjuntes respuestas, solicitudes, identificadores privados, capturas de sesión ni registros completos.

## Retiro urgente

1. **Contener sin esperar una versión.** Edición o Privacidad suspende el ciclo en el [control vigente](recuperacion.md). En paralelo, Administración bloquea en el proveedor antes del caché, incluso en las vistas afectadas, y Mantenimiento detiene entregas en curso y pendientes. Si no puedes aislar todas las copias, bloquea el sitio completo. Verifica por HTTP desde fuera que ya no se entrega el contenido. Revisa también los archivos de Actions y solicita retirar las copias afectadas. Una purga no elimina descargas ajenas.
2. **Purgar.** Con el bloqueo activo, Administración identifica en cada zona las URL actuales y anteriores, variantes con y sin barra, consultas, redirecciones y claves alternativas. En el control de caché de Cloudflare, purga por URL las fichas y todos los derivados. Si no puedes enumerar las claves, coordina con quien administra la zona una purga más amplia antes de continuar. Comprueba el resultado y el bloqueo; una solicitud aceptada no prueba la ausencia. Repite en cada canal afectado.
3. **Revertir.** Mantén la respuesta de bloqueo sin archivos. Revierte el cambio de software por PR sobre `main` sin restaurar datos ni el control desde un respaldo. Nunca selecciones una versión anterior del Worker con contenido antiguo. Si se perdió la referencia independiente, detente hasta que la custodia pueda acreditar historial, suspensiones y ciclos vencidos. Una ficha suspendida requiere confirmar su ausencia antes de abrir un ciclo nuevo.
4. **Recuperar.** Prepara desde el registro y las decisiones vigentes. Si otra autorización venció, excluye también esa ficha y solicita revisión. Elimina dependencias huérfanas. Para producción, usa el flujo normal de versión, manteniendo el bloqueo público mientras una persona autorizada contrasta el resultado servido. Si el bloqueo impide comprobarlo, mantén el cierre hasta contar con acceso restringido de verificación.
5. **Comprobar antes de confirmar.** Con y sin caché del navegador, repite GET desde más de una conexión. Compara estados y cuerpos con el archivo verificado; revisa `Age`, `CF-Cache-Status` y `Cache-Control`, sin depender solo de esas cabeceras. Exige ausencia en rutas antiguas (404 o 410), portada, listados, organizaciones, fuentes, búsqueda, estadísticas, mapa, RSS, Atom y todos los JSON y CSV de `/data/v1/`. Verifica también que lo vigente siga disponible. Si aparece una copia anterior, vuelve al bloqueo y la purga. Solo tras revalidar el control y los plazos, Publicación confirma la revisión, Administración restablece el acceso autorizado y repite las comprobaciones externas.

En el PR o issue del ensayo registra fecha, versión, enlace público a la CI si corresponde, tipo de entorno, rol responsable, resultado de cada fase, costo adicional, pendientes y decisión de mantener el bloqueo o reabrir. Conserva las referencias de custodia por separado. No publiques URL privadas, detalles de acceso ni credenciales.
