# Cómo contribuir

Para compartir una noticia o investigar un incidente, usa [Discussions del registro](https://github.com/brechas-cl/registro/discussions). Si ya tienes un resumen, consulta [cómo proponer una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr).

Esta guía cubre la documentación, el diseño, la accesibilidad, las pruebas y el código del sitio. Lee la [carta fundacional](docs/fundamentos.md) y el [código de conducta](CODE_OF_CONDUCT.md).

Usa solo datos ficticios en los ejemplos y las pruebas. Este repositorio no recibe propuestas sobre incidentes reales. No compartas datos personales, credenciales ni enlaces a filtraciones.

## Tu primer aporte

1. Puedes proponer un cambio directamente o buscar una tarea con la etiqueta [good first issue](https://github.com/brechas-cl/brechas.cl/labels/good%20first%20issue) o [help wanted](https://github.com/brechas-cl/brechas.cl/labels/help%20wanted). Si eliges una tarea, revisa el estado, la asignación, los comentarios y las solicitudes de cambio abiertas. Indica qué parte te interesa para evitar duplicar el trabajo.
2. Comprueba qué se pide entregar. Si la tarea consiste en informar el resultado de una prueba, basta con describir los pasos y lo observado en la conversación de la tarea.
3. Para cambiar archivos, crea una rama desde `main` y prepara el [entorno local](#entorno-local). Usa español de Chile en contenido público e inglés en código, commits y títulos de pull requests (PR).
4. Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. Revisa los cambios antes de abrir el PR. Describe el motivo, las pruebas y el impacto en privacidad y accesibilidad.

Mantén el código, las pruebas y la configuración [sin comentarios](docs/politica-codigo.md). Usa nombres descriptivos y documenta las decisiones en las guías del proyecto o en un ADR, como la [decisión de arquitectura](docs/architecture/decisions/0001-static.md).

## Entorno local

Necesitas Git, Node.js 24 LTS (desde 24.14.0) y pnpm 11.25.0. Desde la raíz del repositorio ejecuta:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre la dirección que indica Astro. Sin `BRECHAS_REGISTRY_REVISION`, el sitio usa una [versión histórica vacía del registro](docs/adquisicion.md#colección-histórica-vacía). La primera lectura requiere acceso HTTPS a GitHub. Las siguientes verifican la misma revisión en la caché local.

Para explorar fichas de ejemplo, usa `pnpm dev:demo`. La [vista previa con datos ficticios](docs/vista-previa.md) se genera en una carpeta temporal. Puedes seguir el [recorrido de revisión](docs/revision-equipo.md) para probar la navegación y la accesibilidad.

### Pruebas y compilación

- `pnpm check` revisa el formato, las reglas de código y los tipos.
- `pnpm test` ejecuta las pruebas con datos ficticios. `pnpm test:coverage` también genera el informe de cobertura.
- `pnpm build` genera el sitio en `dist/`. Usa `pnpm preview` para verlo localmente.
- `pnpm test:visual http://127.0.0.1:4322/` ejecuta las [pruebas de navegador](docs/pruebas-visuales.md) con la demo en marcha. `node scripts/browser-ci.ts` inicia y detiene su propia demo, como en CI.
- `pnpm editorial:rehearse` ejecuta el [ensayo de recuperación editorial](docs/ensayo-editorial.md) en Linux.

## Reglas editoriales

Propón los cambios a la [metodología editorial](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md) en `brechas-cl/registro`. Es la única versión que se edita. Una vez revisada, [sincroniza la página del sitio](docs/adquisicion.md#metodología-editorial). Si cambia una regla, actualiza también su implementación en `src/domain/` y las pruebas del caso que motiva el cambio. Mantén los ejemplos en `tests/fixtures/`, fuera del sitio generado.

En el modelo de ensayo, valida el conjunto con `registrySchema.parse` antes de usar `verifyIncident(ficha, registro)` y `assessRisk`. El esquema comprueba las referencias. Usa `verification.review.decision` para consultar la decisión vigente y sigue las [instrucciones de revisión editorial](docs/registro.md#cómo-registrar-o-renovar-la-revisión-editorial) para renovarla. Las [fichas públicas de producción](docs/campos-registro.md) no contienen decisiones internas.

## Issues y pull requests

Consulta los objetivos en [Milestones](https://github.com/brechas-cl/brechas.cl/milestones). En [Issues](https://github.com/brechas-cl/brechas.cl/issues) encontrarás las tareas y sus criterios de aceptación.

Puedes enviar un PR sin abrir una tarea ni esperar asignación. Reserva cada tarea para una entrega que se pueda comprobar por separado. Incluye los pasos internos en una lista y marca un bloqueo solo si impide avanzar.

Elige el formulario que corresponda y conserva el prefijo del título: `[Task]` para tareas, `[Bug]` para errores, `[Enhancement]` para mejoras y `[Question]` para preguntas. Los formularios de tareas, errores y mejoras asignan además el tipo de issue de GitHub correspondiente (`Task`, `Bug` o `Feature`). Usa los mismos prefijos desde la línea de comandos. El etiquetador también reconoce `[Tarea]`, `[Error]`, `[Mejora]` y `[Pregunta]`. No uses GitHub para denuncias, expedientes privados ni solicitudes personales de rectificación; consulta la [política de transparencia](docs/transparencia.md). Para informar una vulnerabilidad del proyecto, sigue la [política de seguridad](SECURITY.md).

En la descripción del PR, escribe `Closes` seguido de `#` y el número de cada tarea cuyos criterios se cumplan. Para un avance parcial usa `Refs`. Completar una subtarea no implica que se haya resuelto la tarea principal.

El [etiquetador](docs/repositorio.md#etiquetado-de-pr) agrega etiquetas según la rama de origen y los archivos modificados, sin quitar las que asigne el equipo.

## Commits y versiones

Usa [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), por ejemplo `fix(home): preserve heading order` o `feat!: change the public API`. La CI valida el título del PR. Al integrar con **Squash and merge**, usa ese título como primera línea del commit en `main`.

Después de verificar `main`, release-please usa los commits para proponer cambios en `package.json`, el manifiesto de versiones y `CHANGELOG.md`. `fix` incrementa el parche y `feat` la versión menor. Antes de `1.0.0`, un cambio incompatible (`!`) también incrementa la versión menor.

## Automatización y privacidad

- GitHub conserva por un día `demo` para cada PR, `site` para `main` y `stable-site-<intento>` para la actualización editorial de producción. Cualquier persona con acceso de lectura puede descargar estos archivos. La [vista previa de `main`](docs/vista-previa.md#vistas-previas-de-ci) es pública. La autenticación del equipo protege la demo del PR, no el archivo ni el comentario. No incluyas información privada. Revisa el código de contribuciones externas antes de autorizar la CI y usa un perfil de navegador aislado para abrirlas.
- Dependabot revisa las dependencias de pnpm y GitHub Actions semanalmente. Revisa los cambios en el archivo de bloqueo y los SHA de las acciones antes de integrarlos. El período de espera de las versiones nuevas no retrasa las actualizaciones de seguridad.
- La CI genera `coverage/lcov.info` al ejecutar las pruebas. GitHub conserva el informe por un día. Un trabajo separado envía a Codecov las rutas, funciones y líneas ejecutadas de `src/` y metadatos del repositorio, commit y ejecución. Usa OIDC en `main` y en PR internos, y el modo sin token para PR de forks y de Dependabot. Las pruebas locales no envían informes.
- Consulta el informe de Codecov desde el resumen de **CI** en GitHub Actions. Por compatibilidad con Codecov, la CI envía solo los primeros 40 caracteres del identificador SHA-256 del commit de `main` o del último commit del PR. GitHub no reconoce ese prefijo como el commit del PR, por lo que pueden faltar los comentarios y estados de cobertura.
- Las insignias del README muestran datos públicos de GitHub Actions, Codecov y GitHub Releases (a través de Shields.io). Solo se incluyen en el README, sin agregar solicitudes externas ni seguimiento al sitio.
