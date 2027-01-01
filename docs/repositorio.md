# Control de cambios y recuperación de automatizaciones

Esta guía describe los controles del repositorio del software, `brechas-cl/brechas.cl`. Comprueba la configuración en GitHub al cambiar los flujos o los permisos. El registro público tiene controles propios.

## Protecciones requeridas

| Ámbito | Regla |
| --- | --- |
| Integración | Habilitar solo **Squash and merge**. Usar el título Conventional Commit del PR como primera línea del commit integrado. `pr-title` valida el título del PR, no el texto que alguien pueda editar al integrar. |
| Rama `main` | Exigir PR, historial lineal, conversaciones resueltas y los checks estrictos `verify` (CI) y `pr-title` (Conventional Commits): la rama debe estar al día con `main`. Aplicar las reglas también a administradores, sin excepciones para bots. Bloquear el borrado y el force push. |
| Etiquetas `v*` | Impedir la modificación y el borrado de etiquetas existentes. Mantener permitida la creación de una etiqueta nueva por Release Please con su permiso de escritura. |
| GitHub Actions | Exigir SHA completo y permitir solo las nueve referencias exactas de la lista de abajo. No habilitar categorías amplias ni comodines. Exigir aprobación para ejecuciones de **todos** los colaboradores de forks. Usar permisos mínimos para `GITHUB_TOKEN`, con elevación solo por trabajo. |
| Dependencias y secretos | Mantener alertas y actualizaciones de seguridad de Dependabot, análisis de secretos y protección de envíos activados. Revisar las alertas y los intentos de actualización fallidos, aunque CI pase. |
| Reportes privados | Activar **Private vulnerability reporting** en GitHub solo para vulnerabilidades del software. Sigue la [política de seguridad](../SECURITY.md); este canal no recibe incidentes de terceros ni rectificaciones editoriales. |

Quienes administran el repositorio aplican y comprueban estas reglas. La aprobación de una ejecución, la revisión de un PR y la integración son decisiones distintas. Los bots no aprueban revisiones.

## Automatizaciones

| Flujo | Cuándo se ejecuta y con qué permisos |
| --- | --- |
| `CI` | En PR, push a `main` y `workflow_dispatch` en `main`. Con `contents: read`, `verify` instala las dependencias sin modificar `pnpm-lock.yaml`, ejecuta `pnpm check`, `pnpm test:coverage`, `pnpm build`, [`pnpm check:links`](validacion-enlaces.md), `pnpm build:landing`, la validación de la portada y las [pruebas en Chrome](pruebas-visuales.md). Conserva por un día `demo` (PR) o `site` (después de comprobar la vigencia del registro). Solo en PR y push guarda también `coverage/lcov.info` por un día y ejecuta `codecov` con `contents: read` e `id-token: write`. Usa OIDC para push a `main` y PR internos que no sean de Dependabot; para forks y Dependabot, la carga es sin token. |
| `Conventional Commits` | En apertura, edición, reapertura o actualización del PR. `pr-title` valida el título sin checkout ni permisos para `GITHUB_TOKEN`. |
| `Labeler` | En issues y, para preparar etiquetas, cuando cambia su workflow en `main` (`issues: write`). Para PR usa `workflow_run` de CI en estado `requested` (`pull-requests: write`): consulta metadatos del repositorio base y verifica que haya un solo PR hacia `main` con el mismo commit. No ejecuta código del PR ni descarga sus artefactos. Conserva las etiquetas existentes. |
| `Release Please` | Tras una CI exitosa de `main`. Solo para un push al commit vigente, el trabajo de versiones usa `contents: write`, `issues: write` y `pull-requests: write` para mantener el PR, sus etiquetas y la versión de GitHub. Para `workflow_dispatch`, `select` habilita la recompilación en `refresh` desde `v1.0.0`. Estos trabajos y [producción](#entrega-del-sitio) solo requieren lectura de Actions, contenido y PR. No publica en npm. |

Los cuatro workflows declaran `permissions: {}` a nivel de flujo. Configura `verify` y `pr-title` como los checks requeridos de GitHub Actions y confirma los nombres que GitHub muestra en un PR hacia `main`. No uses Codecov, Labeler ni Release Please como checks requeridos: un fallo de Codecov puede impedir el lanzamiento al dejar sin éxito la CI de `main`, aunque no sea un requisito directo para integrar el PR. Mientras Codecov reciba un prefijo de 40 caracteres del SHA-256 local, su estado puede faltar en GitHub; para verificar el envío, revisa el trabajo `codecov` y su resumen.

### Etiquetado de PR

`Labeler` usa `workflow_run` con las reglas de `main` cuando GitHub solicita una ejecución de `CI`. Si no puede identificar un único PR o el commit ya cambió, no agrega etiquetas.

Para comprobar un cambio del etiquetador, espera a que se integre en `main`. En un PR posterior, por ejemplo desde `fix/enlaces` con cambios en `docs/`, agrega una etiqueta manual y sube un nuevo commit. Revisa en **Actions** que se ejecute el trabajo `pull-requests` de `Labeler`. Confirma en el PR que aparezcan `bug` y `documentation` y se conserve la etiqueta manual.

### Lista permitida

Los ocho primeros valores corresponden a `uses:` en los flujos del proyecto. El último es una dependencia de Codecov para OIDC: usa una revisión de `actions/github-script` distinta de la del proyecto.

```text
actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce
pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115
actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9
actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333
codecov/codecov-action@303a32d7a59b442fa8d48b6a1cc6825c09c847a5
actions/github-script@3a2844b7e9c422d3c10d287c895573f7108da1b3
googleapis/release-please-action@27f1e904f8f8f51ba798e71484ab92895a74d0dc
actions/github-script@ed597411d8f924073f98dfc5c65a23a2325f34cd
```

### Dependabot y actualización de pines

`.github/dependabot.yml` revisa pnpm (`npm`) y `github-actions` desde `/` los lunes a las 09:00 de `America/Santiago`. Aplica una espera de siete días a versiones nuevas, sin retrasar las actualizaciones de seguridad. Agrupa las versiones menores y de parche de npm por tipo (producción o desarrollo) y las de Actions en un grupo. Los prefijos son `chore(deps)`, `chore(deps-dev)` y `ci(deps)`. La configuración versionada no acredita el estado de alertas o actualizaciones de seguridad en GitHub.

En los PR de Release Please, `verify` ejecuta `pnpm audit` después de `pnpm install --frozen-lockfile`. La consulta compara los paquetes y versiones instalados con las vulnerabilidades conocidas del registro de npm, incluidas las dependencias de desarrollo. Si detecta vulnerabilidades o falla la consulta, se detiene la verificación. Contrasta también las alertas de Dependabot en `main`.

`pnpm-workspace.yaml` acota dos `overrides` a `svgo@4.1.0` (usado por Astro), porque esa versión aún pide `css-select` 6 y `css-what` 7. Así se usa `css-select` 7 con sus dependencias compatibles (`domutils` >= 4.1.0) y `css-what` (>= 8.1.0) tanto en `svgo` como en `css-select`. Al actualizar SVGO, ejecuta `pnpm why domutils css-what`, `pnpm audit` y `pnpm exec vitest run tests/svg-optimizer.test.ts`. Retira esos `overrides` cuando el árbol sin ellos resuelva versiones corregidas y pase la prueba de optimización.

1. Antes de autorizar un SHA nuevo, verifica en el repositorio oficial de la acción que corresponde a la versión publicada y al commit esperado, no a un fork. Revisa el diff entre ambos SHA, incluidas las dependencias, las acciones que se invocan a su vez, las descargas externas, los permisos y los datos enviados. Para pnpm, revisa también los cambios del manifiesto y del lockfile, incluidas las dependencias transitivas. Un PR de Dependabot propone el cambio; no reemplaza esa revisión.
2. Cambia todas las apariciones del pin afectado y la lista documentada. Coordina con quien administra GitHub el reemplazo exacto del pin en la lista permitida antes de ejecutar las pruebas de esa propuesta. Durante el cambio pueden quedar pendientes corridas que todavía consumen el pin anterior: programa el cambio para no interrumpir una versión en curso. No amplíes la lista con comodines ni desactives los checks.
3. Ejecuta con Node.js 24 `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test:coverage`, `pnpm build` y `git diff --check`. En el PR al día con `main`, confirma `verify` y `pr-title` exitosos para la revisión vigente y sin conversaciones pendientes. Si viene de un fork, una persona autorizada revisa el contenido y aprueba la ejecución antes de esperar los resultados. Después del squash, comprueba CI en `main` y revisa las ejecuciones de los flujos afectados cuando se produzcan sus eventos reales.

## Condiciones de apertura

La [decisión de abrir el sitio completo](https://github.com/brechas-cl/brechas.cl/issues/35) corresponde a las personas autorizadas de la organización. Es independiente de la admisión de cada ficha en registro. Antes de reemplazar la portada «En preparación», comprueba en privado lo siguiente:

- **Privacidad y revisión jurídica.** Confirma la revisión jurídica y la [autorización para operar con expedientes](https://github.com/brechas-cl/brechas.cl/issues/134). Los canales de seguridad del software, privacidad y rectificación deben estar activos y probados por separado. Un ensayo no autoriza a recibir solicitudes reales.
- **Colección.** Exige fichas [verificadas y autorizadas](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#de-la-propuesta-a-la-publicación) de al menos dos [incidentes distintos](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#qué-casos-consideramos-en-chile). Comprueba el [seguimiento de fuentes](https://github.com/brechas-cl/brechas.cl/issues/133) y las autorizaciones de cada versión en todas las salidas públicas, incluida la vista previa. Si un desglose estadístico permite identificar a alguien, omítelo.
- **Orientación práctica.** Revisa los resultados de las [pruebas con personas](revision-equipo.md). Las [guías vigentes y autorizadas](politica-guias.md#qué-debe-resolver-cada-guía) deben permitir identificar sin ayuda el primer paso seguro y el canal oficial ante una posible filtración, problemas de acceso a una cuenta o un cargo desconocido, incluso sin JavaScript.
- **Entrega y retiro.** En un [entorno restringido](entrega.md#antes-de-cargar-ejemplos-en-el-entorno-restringido), ensaya la apertura con dos incidentes ficticios. Comprueba por HTTP el retiro hasta dejar una ficha y luego ninguna. Repite la prueba tras restaurar un respaldo anterior.

Contrasta la versión que se entregará con la autorizada. Si cambia una fuente, un permiso o el contenido, vuelve a comprobar el conjunto y sus salidas. Si falta una condición, aplaza la apertura. El mínimo inicial nunca justifica demorar un [retiro urgente](entrega.md#retiro-urgente), aunque la colección quede vacía.

La versión 1.0 se lanza sin buzón privado de sugerencias de terceros. Deja constancia de la decisión sobre su uso futuro. Para habilitarlo se requiere revisión jurídica, editorial y de privacidad, acceso restringido y pruebas de eliminación automática.

## Entrega del sitio

Cuando un cambio integrado en `main` de registro pasa `validate`, `refresh` envía el SHA del commit a la CI del sitio. Hasta `v1.0.0` solo se [actualiza la vista previa](architecture/decisions/0013-registry-refresh.md). La portada «En preparación» de producción no contiene datos del registro.

| Evento | `preview.brechas.cl` | `brechas.cl` |
| --- | --- | --- |
| Push del sitio a `main` | `site` de CI | Solo al crear una versión estable: `landing` para `v0.*` y `site` desde `v1.0.0` |
| Aviso de registro o reintento por `workflow_dispatch` | `site` de CI | Sin despliegue para `v0.*`. Desde `v1.0.0`, `stable-site-<intento>` generado desde el commit etiquetado |

La vista previa usa el código de `main` del sitio y producción usa la última versión estable. El trabajo `production` procesa una entrega a la vez. Verifica la versión, su PR de Release Please y la integridad del archivo. Para la portada comprueba que solo incluya los recursos permitidos. Para el sitio completo compara `registro.txt` con el último commit de `main` de registro y descarta las compilaciones desactualizadas.

### Preparar la entrega

1. Restringe el entorno `production` a `main`. Define ahí `CLOUDFLARE_ACCOUNT_ID` como variable y `CLOUDFLARE_API_TOKEN` como secreto, limitado al Worker en la cuenta y a los permisos necesarios para el dominio personalizado en la zona `brechas.cl`. No expongas el secreto a CI. Cloudflare procesa metadatos de red y seguridad.
2. Verifica el dominio personalizado `brechas.cl` de `wrangler.json`, el certificado y la compatibilidad de los registros DNS existentes. Exige HTTPS. Para `www`, verifica el registro DNS con proxy y la regla **Single Redirect**: condición `http.host eq "www.brechas.cl"`, destino dinámico `concat("https://brechas.cl", http.request.uri.path)`, código `301` y conservación de la consulta. No apliques esta regla a otros hosts. Mantén desactivados `workers.dev` y las URL de vista previa del Worker.

### Comprobar los dominios

- En `brechas.cl`, contrasta el contenido con el archivo elegido, comprueba HTTPS, cabeceras, CSP, rutas y errores 404. Revisa fichas, índices, descargas, `/robots.txt` y `/sitemap.xml`. Verifica que el sitio no cargue recursos de terceros. Prueba la redirección de `www` con una ruta y una consulta de prueba.
- En las [vistas previas](vista-previa.md#vistas-previas-de-ci), comprueba `Cache-Control: private, no-store, no-transform` y `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` en páginas, recursos, descargas y errores. Verifica que `/robots.txt` y `/sitemap.xml` respondan 404, que las URL canónicas apunten a `https://brechas.cl/` y que los buscadores puedan leer `noindex` en la vista pública. Aplica estas restricciones al servir las vistas, sin cambiar los archivos de CI ni las cabeceras del sitio principal.
- Sin sesión, comprueba que `preview.brechas.cl` sirva `site` de la última CI exitosa de `main` sin ejemplos y que los enlaces de PR pidan autenticación. Con sesión, verifica la demo y su retiro al cerrar el PR. El [ensayo editorial](ensayo-editorial.md) se mantiene aislado.

Ante un [retiro urgente](entrega.md#retiro-urgente), bloquea el acceso y detén las entregas sin esperar otra versión. La [guía de ensayo y recuperación](entrega.md) detalla cómo comprobar la disponibilidad, purgar la caché y verificar con el equipo editorial las rutas, índices y descargas antes de reabrir.

## Recuperación

### Un check falta o falla

Comprueba que el PR esté abierto hacia `main`, sin conflictos y al día con la base. Revisa el evento, el commit del PR y el primer paso que falló. Un PR actualizado requiere nuevos checks; editar el título para corregir `pr-title` dispara su validación. Si un pin fue rechazado, compara el `uses:` exacto del commit con la lista permitida. Si falta aprobación, corresponde a una persona autorizada revisar el cambio y usar el control de GitHub. Reejecuta solo una corrida existente si el fallo fue transitorio y la revisión sigue vigente. Si requiere una corrección, intégrala mediante PR. Para revertir un cambio ya integrado usa otro PR con squash y las mismas protecciones. Si el pin anterior es el objetivo de la reversión, verifícalo y coordina su autorización antes de validar ese PR.

Para `Labeler`, comprueba el [etiquetado de PR](#etiquetado-de-pr) con una nueva solicitud de CI hacia `main`. Reejecutar CI no emite un nuevo evento `requested`. No traslades la ejecución de código del PR a un workflow con permisos de escritura.

### Release Please no abre el PR o no crea la versión

1. Revisa que la CI de un push al `main` vigente haya concluido con éxito, incluido `codecov`. Un PR verde o una CI exitosa para un commit anterior no basta. En el workflow **Release Please**, comprueba si el trabajo se omitió por el evento o el SHA, si falló la acción, o si no hubo commits que ameritaran una versión. Para un fallo transitorio, vuelve a ejecutar el flujo fallido solo si su revisión sigue vigente; para un problema de configuración versionada, sigue el procedimiento de corrección por PR.
2. GitHub debe permitir que GitHub Actions cree PR. El ajuste se llama **Allow GitHub Actions to create and approve pull requests**: el workflow necesita la creación, pero no usa la capacidad de aprobar. Conserva los permisos de escritura acotados al trabajo de Release Please y no concedas excepciones de revisión, push a `main` ni edición de etiquetas existentes.
3. Si existe el PR de versión pero faltan checks, revisa **Actions** y la página del PR. GitHub trata de forma especial los eventos de PR originados por `GITHUB_TOKEN`: una ejecución puede quedar pendiente de aprobación. Apruébala desde el control habilitado luego de revisar el PR. Si no se generó ninguna corrida, comprueba que un evento normal del PR iniciado por una persona autorizada vuelva a disparar los workflows, por ejemplo una reapertura tras revisar la propuesta. Si sigue sin haber checks, detén la integración y registra el bloqueo; no uses credenciales adicionales ni sustituyas los checks por aprobaciones manuales.
4. En el PR de versión revisa `package.json`, `.release-please-manifest.json`, `CHANGELOG.md`, el título y los checks obligatorios. Después del squash y de la CI exitosa de `main`, confirma que la etiqueta nueva `vX.Y.Z` y la versión de GitHub apunten al commit esperado. Si ya existe una etiqueta con un destino incorrecto, no la muevas ni la borres: el equipo debe decidir una corrección hacia adelante por PR y una nueva versión.

En un registro de mantenimiento basta con indicar el SHA, los nombres de los checks, el resultado y el enlace a la corrida. Excluye datos personales, credenciales, evidencias privadas y material filtrado. Para reportar una vulnerabilidad del software, usa el canal privado indicado en la [política de seguridad](../SECURITY.md).
