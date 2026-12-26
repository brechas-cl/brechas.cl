# Cómo contribuir

Lee la [carta fundacional](docs/fundamentos.md) y el [código de conducta](CODE_OF_CONDUCT.md). Aceptamos cambios técnicos y documentales. El registro aún no recibe casos.

Crea una rama desde `main`. Usa español de Chile en contenido público e inglés en código, commits y títulos de pull requests (PR). Ejecuta `pnpm format`, `pnpm check`, `pnpm test:coverage` y `pnpm build`. Describe el motivo, las pruebas y el impacto en privacidad y accesibilidad en tu PR.

Usa únicamente ejemplos sintéticos. GitHub es público, incluso en el historial de cambios. No incluyas reportes privados ni muestras reales. Consulta [Seguridad](SECURITY.md).

## Reglas editoriales

Si cambias una regla, actualiza la [metodología](docs/metodologia.md), su implementación en `src/domain/` y las pruebas del caso que motiva el cambio. Mantén los ejemplos en `tests/fixtures/`, fuera del sitio generado.

Valida el conjunto con `registrySchema.parse` antes de usar `verifyIncident(ficha, registro)` y `assessRisk`. El esquema comprueba las referencias. Usa `verification.review.decision` para consultar la decisión vigente y sigue las [instrucciones de revisión editorial](docs/registro.md#cómo-registrar-o-renovar-la-revisión-editorial) para renovarla. Un editor debe comprobar qué dicen las fuentes, justificar los dos ejes del riesgo y revisar la privacidad antes de autorizar una publicación.

## Issues y pull requests

Elige el formulario de error, pregunta, mejora o tarea. Conserva el prefijo del título para que GitHub pueda clasificar el issue incluso si lo creas desde la línea de comandos. Para informar una vulnerabilidad del proyecto, sigue la [política de seguridad](SECURITY.md).

El etiquetador usa el título de los issues y las rutas modificadas y el nombre de la rama de los PR. Agrega etiquetas sin quitar las que asigne el equipo. Todo se procesa en GitHub, sin ejecutar código del PR. Si corresponde, vincula el issue desde la plantilla del PR con `Closes #123`.

## Commits y versiones

Usa [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), por ejemplo `fix(home): preserve heading order` o `feat!: change the public API`. La CI valida el título del PR. Al integrar con **Squash and merge**, usa ese título como primera línea del commit en `main`.

Después de verificar `main`, release-please usa los commits para proponer cambios en `package.json`, el manifiesto de versiones y `CHANGELOG.md`. `fix` incrementa el parche y `feat` la versión menor. Antes de `1.0.0`, un cambio incompatible (`!`) también incrementa la versión menor. Revisa el PR de versión antes de integrarlo: al hacerlo se crean la etiqueta `vX.Y.Z` y la versión en GitHub. Esto no publica el paquete en npm ni despliega el sitio.

## Automatización y privacidad

- Dependabot revisa las dependencias de pnpm y GitHub Actions semanalmente. Revisa los cambios en el archivo de bloqueo y los SHA de las acciones antes de integrarlos. El período de espera de las versiones nuevas no retrasa las actualizaciones de seguridad.
- La CI genera `coverage/lcov.info` al ejecutar las pruebas. GitHub conserva el informe por un día. Un trabajo separado envía a Codecov las rutas, funciones y líneas ejecutadas de `src/` y metadatos del repositorio, commit y ejecución. Usa OIDC en `main` y en PR internos, y el modo sin token para PR de forks y de Dependabot. Codecov actualiza un solo comentario por PR, incluso si la cobertura no cambia. Las pruebas locales no envían informes.
- Las insignias del README muestran datos públicos de GitHub Actions, Codecov y GitHub Releases (a través de Shields.io). Solo se incluyen en el README, sin agregar solicitudes externas ni seguimiento al sitio.
