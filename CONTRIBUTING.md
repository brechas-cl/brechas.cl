# Cómo contribuir

Lee la [carta fundacional](docs/fundamentos.md) y el [código de conducta](CODE_OF_CONDUCT.md). Aceptamos cambios técnicos y documentales. El registro aún no recibe casos.

Crea una rama desde `main`. Usa español de Chile en contenido público e inglés en código, commits y títulos de pull requests (PR). Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. Describe el motivo, las pruebas y el impacto en privacidad y accesibilidad en tu PR.

Mantén el código, las pruebas y la configuración sin comentarios. Usa nombres descriptivos y documenta las decisiones en las guías del proyecto o en un ADR.

Usa únicamente ejemplos sintéticos. GitHub es público, incluso en el historial de cambios. No incluyas reportes privados ni muestras reales. Consulta [Seguridad](SECURITY.md).

## Reglas editoriales

Si cambias una regla, actualiza la [metodología](docs/metodologia.md), su implementación en `src/domain/` y las pruebas del caso que motiva el cambio. Mantén los ejemplos en `tests/fixtures/`, fuera del sitio generado.

Valida el conjunto con `registrySchema.parse` antes de usar `verifyIncident(ficha, registro)` y `assessRisk`. El esquema comprueba las referencias. Usa `verification.review.decision` para consultar la decisión vigente y sigue las [instrucciones de revisión editorial](docs/registro.md#cómo-registrar-o-renovar-la-revisión-editorial) para renovarla. Un editor debe comprobar qué dicen las fuentes, justificar los dos ejes del riesgo y revisar la privacidad antes de autorizar una publicación.

## Issues y pull requests

Elige el formulario que corresponda y conserva el prefijo del título: `[Task]` para tareas, `[Bug]` para errores, `[Enhancement]` para mejoras y `[Question]` para preguntas. Los formularios de tareas, errores y mejoras asignan además el tipo de issue de GitHub correspondiente (`Task`, `Bug` o `Feature`). Usa los mismos prefijos desde la línea de comandos. El etiquetador también reconoce `[Tarea]`, `[Error]`, `[Mejora]` y `[Pregunta]`. GitHub no recibe denuncias de incidentes, expedientes reales ni solicitudes de rectificación editorial; consulta la [política de transparencia](docs/transparencia.md). Para informar una vulnerabilidad del proyecto, sigue la [política de seguridad](SECURITY.md).

Si corresponde, vincula el issue desde la plantilla del PR con `Closes #123`. El etiquetador agrega etiquetas según la rama de origen y las rutas modificadas, sin quitar las que asigne el equipo.

GitHub [bloqueó `pull_request_target` antes de iniciar los trabajos](https://github.com/brechas-cl/brechas.cl/actions/runs/51863447072). Por eso, cuando GitHub solicita la ejecución de `CI` para un PR, `Labeler` usa `workflow_run` (`requested`). Aplica las reglas de `main` a los PR abiertos hacia esa rama. Consulta solo metadatos del repositorio base, sin ejecutar código del PR ni descargar artefactos. Si no puede identificar un único PR o el commit ya cambió, no agrega etiquetas.

El trabajo de PR solo necesita `pull-requests: write` para consultar el PR y agregar etiquetas. Los trabajos que clasifican issues o crean etiquetas en `main` solo necesitan `issues: write`.

Para comprobar un cambio del etiquetador, espera a que se integre en `main`. En un PR posterior, por ejemplo desde `fix/enlaces` con cambios en `docs/`, agrega una etiqueta manual y sube un nuevo commit. Revisa en **Actions** que se ejecute el trabajo `pull-requests` de `Labeler`. Confirma en el PR que aparezcan `bug` y `documentation` y se conserve la etiqueta manual. Volver a ejecutar la CI anterior no genera el evento `requested`.

## Commits y versiones

Usa [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), por ejemplo `fix(home): preserve heading order` o `feat!: change the public API`. La CI valida el título del PR. Al integrar con **Squash and merge**, usa ese título como primera línea del commit en `main`.

Después de verificar `main`, release-please usa los commits para proponer cambios en `package.json`, el manifiesto de versiones y `CHANGELOG.md`. `fix` incrementa el parche y `feat` la versión menor. Antes de `1.0.0`, un cambio incompatible (`!`) también incrementa la versión menor. Revisa el PR de versión antes de integrarlo: al hacerlo se crean la etiqueta `vX.Y.Z` y la versión en GitHub. Esto no publica el paquete en npm ni despliega el sitio.

## Automatización y privacidad

- Dependabot revisa las dependencias de pnpm y GitHub Actions semanalmente. Revisa los cambios en el archivo de bloqueo y los SHA de las acciones antes de integrarlos. El período de espera de las versiones nuevas no retrasa las actualizaciones de seguridad.
- La CI genera `coverage/lcov.info` al ejecutar las pruebas. GitHub conserva el informe por un día. Un trabajo separado envía a Codecov las rutas, funciones y líneas ejecutadas de `src/` y metadatos del repositorio, commit y ejecución. Usa OIDC en `main` y en PR internos, y el modo sin token para PR de forks y de Dependabot. Las pruebas locales no envían informes.
- Consulta el informe de Codecov desde el resumen de la ejecución de **CI** en GitHub Actions. Mientras [Codecov no procese los identificadores SHA-256 completos](https://github.com/codecov/feedback/issues/1004), la CI le envía los primeros 40 caracteres del commit de `main` o del último commit del PR. GitHub no reconoce ese prefijo como el commit del PR, por lo que pueden faltar los comentarios y estados de cobertura.
- Las insignias del README muestran datos públicos de GitHub Actions, Codecov y GitHub Releases (a través de Shields.io). Solo se incluyen en el README, sin agregar solicitudes externas ni seguimiento al sitio.
