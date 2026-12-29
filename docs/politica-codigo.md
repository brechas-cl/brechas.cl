# Código sin comentarios

El código, las pruebas y la configuración propios deben quedar sin comentarios. Explica las decisiones en las guías del proyecto o en un registro de decisión de arquitectura. Esto también vale para las directivas de herramientas escritas como comentarios.

Con Node.js 24 y las dependencias instaladas, ejecuta desde la raíz:

```sh
node scripts/no-comments.ts
pnpm test tests/no-comments.test.ts
```

El primer comando termina en silencio con código 0 si pasa. Ante un comentario, informa la ruta y la línea de un hallazgo por archivo, sin copiar el contenido, y termina con código 1. Si falla la lectura o el análisis, revisa el archivo indicado. Corrige y vuelve a ejecutar el control.

## Alcance y límites

El control recorre la copia local sin consultar Git. Así incluye archivos nuevos antes de versionarlos. No sigue enlaces simbólicos. Omite `.git`, `node_modules`, `vendor`, `.astro`, `.cache`, `coverage`, `dist` y `pnpm-lock.yaml`. Markdown, licencias de texto y recursos gráficos quedan fuera por formato.

- TypeScript identifica comentarios entre tokens de JS y TS, incluidas las variantes de módulos y JSX. Los patrones de búsqueda, expresiones regulares, URL y cadenas literales no son comentarios.
- El compilador de Astro reconoce comentarios de plantilla, frontmatter, expresiones y scripts. El tokenizador de CSS revisa tanto los bloques `style` como los archivos `.css`.
- Para el contenido de `is:raw` en elementos de marcado, parse5 analiza un fragmento en el contexto del elemento contenedor con JavaScript desactivado. Distingue, por ejemplo, el texto literal de `title` en HTML de los comentarios dentro de `title` en SVG. Reconoce `svg` como contenedor y los cambios de contexto dentro del fragmento, pero no reconstruye los ancestros externos ni el HTML generado por componentes.
- El detector reconoce comentarios HTML y CSS dentro de `noscript` y respeta el texto literal de `textarea`. Para `<noscript is:raw>` usa `div` como contexto porque parse5 trata el fragmento como texto si el contenedor es `noscript`, incluso con JavaScript desactivado.
- Dentro del fragmento se revisan `style` como CSS y `script` como JavaScript. Los scripts clásicos y los archivos `.cjs` admiten comentarios heredados con `<!--` o con `-->` al inicio de línea; el control los rechaza. En `type="module"` esos operadores no indican comentarios. Para otros tipos de `script` se aplica la regla de script clásico; los bloques de datos requieren revisión manual. Los scripts que Astro analiza directamente siguen las reglas de su compilador.
- Para informar la línea, CRLF cuenta como un salto, al igual que CR o LF por separado. U+2028 y U+2029 cuentan solo en JS y TS, incluidos los intervalos de frontmatter, expresiones y scripts identificados en Astro. El cálculo toma cada expresión completa como código, incluso si contiene marcado anidado.
- Se revisan JSON, JSONC y `.prettierrc` en formato JSON. En YAML (`.yml` y `.yaml`), incluidos los flujos de GitHub Actions, se revisan los comentarios de la sintaxis YAML. Los valores de `run` y `script` son texto: revisa manualmente los lenguajes incrustados.

El control no valida toda la sintaxis ni interpreta código generado desde cadenas. Al incorporar otro formato, preprocesador o directorio de salida, revisa el alcance y agrega casos sintéticos a las pruebas.
