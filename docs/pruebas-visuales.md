# Pruebas visuales de la demo

Usa Node.js 24 y Google Chrome instalado en el equipo. El script busca `google-chrome` en `PATH`. Si el ejecutable tiene otro nombre o ruta, define `CHROME_BIN`. Inicia la [demo sintética](vista-previa.md) con `pnpm dev:demo`. En otra terminal, usa la dirección que indique el servidor:

```sh
pnpm test:visual http://127.0.0.1:4322/
```

Usa solo la demo de confianza, con los datos de `tests/fixtures/demo.json`. La dirección debe ser la raíz HTTP local. La prueba inicia Chrome sin interfaz, crea un perfil temporal y controla una pestaña nueva por WebSocket local en un puerto aleatorio. Al terminar, cierra Chrome y elimina el perfil. No necesita conectarse al navegador de uso personal.

## Integración continua

Después de `pnpm build`, el trabajo `verify` usa Chrome preinstalado en `ubuntu-latest`. Para repetir ese paso desde la raíz en Linux, ejecuta `node scripts/browser-ci.ts` sin iniciar la demo por separado.

El script inicia la demo con `--port 0`, espera que anuncie la dirección en `127.0.0.1` con el puerto asignado por el sistema y ejecuta `pnpm test:visual` con esa URL. Si la demo se detiene antes de tiempo, falla la prueba o se superan cuatro minutos, el paso falla. Al terminar, el script cierra los procesos y elimina los archivos temporales.

Solo en PR, CI define `BRECHAS_DEMO_DIR` con una ruta nueva fuera del proyecto. Allí se copia la misma compilación que se prueba en Chrome. Si las pruebas pasan, CI la conserva como `demo` para la revisión del PR. El `dist/` del proyecto sigue siendo la compilación habitual.

En Linux, si la ruta temporal heredada no deja espacio para el socket Unix de Chrome, el script crea un directorio privado corto en `/tmp` y lo usa como `TMPDIR` para la demo y la prueba visual. Esto permite ejecutar el paso aunque `TMPDIR` apunte a una ruta absoluta larga.

Si falla el navegador, CI muestra la última etapa reconocida y cuántas vistas comenzaron. El contador sigue el orden de anchos, temas y rutas de la prueba. No se reenvían mensajes de Chrome, rutas, consultas ni capturas. Para investigar un fallo, ejecuta la demo y la prueba por separado como se indica arriba.

Antes de la primera vista se distingue el inicio de Chrome (`chrome`), la conexión local (`socket`), la creación de la pestaña (`create-target`) y la conexión a ella (`attach-target`). Se espera la línea completa con la dirección local de DevTools, aunque llegue en varios fragmentos. El anuncio y las dos operaciones de pestaña disponen de hasta 30 segundos cada una y la conexión WebSocket de 10 segundos, dentro del límite total de cuatro minutos.

Al navegar, la prueba espera la dirección de destino, la carga completa del documento y el título principal. Durante esa espera admite que Chrome reemplace el contexto de la página anterior. Al saltar al contenido, elegir una situación en una guía o volver al menú de situaciones, espera que el destino del fragmento reciba el foco. Chrome puede mover el foco después de completar la carga. Cada espera tiene un límite de cinco segundos; no se repiten las pulsaciones ni se reinicia la batería ante un fallo.

## Qué se comprueba

La prueba recorre la portada, el índice y las tres guías, los dos listados del registro, una ficha, un perfil con nombre largo, la metodología, el proyecto, `/datos/`, `/estadisticas/`, `/transparencia/` y `/404.html`. Se esperan 90 resultados.

En cada página se simulan los temas claro y oscuro del sistema, con anchos de 320, 768 y 1280 píxeles CSS, altura de 800, escala 1 y movimiento reducido. La prueba falla si detecta alguno de estos problemas:

- El documento requiere desplazamiento horizontal o el fondo del cuerpo no cambia entre temas.
- La marca, el título y el pie empiezan en posiciones distintas, el encabezado no ocupa el ancho del contenido o los márgenes cambian respecto de la portada al cambiar de página o tema.
- El contraste de texto en la muestra es inferior a 4,5:1, o a 3:1 para texto de al menos 24 px o de 18,67 px en negrita. Se calcula la luminancia relativa a partir del color y los fondos sólidos de los antecesores, incluidas sus transparencias. La muestra incluye texto directo en títulos, párrafos, enlaces, etiquetas, listas, tablas, resúmenes y botones visibles.
- Al presionar Tab, el enlace de salto no recibe foco visible con contorno, su centro queda cubierto o Enter no lleva el foco al contenido principal. En la portada también se usa Tab y Enter para abrir una ficha.
- Falta el idioma, el título o un encabezado principal único, hay identificadores repetidos, referencias ARIA sin destino o avisos de desarrollo visibles.
- La captura de la vista inicial no se estabiliza: se exigen dos PNG consecutivos idénticos en un máximo de cinco intentos, después de cargar las fuentes y antes de usar el teclado. La comparación visual cubre solo los primeros 800 píxeles de alto. El reflujo y la muestra de contraste se revisan en todo el documento.

Además de las 90 vistas, se revisan enlaces y fragmentos locales y se consulta el árbol de accesibilidad de Chrome para comprobar las regiones, los nombres de controles y la descripción de «Filtros» al cerrar el panel con una selección activa. Se prueban las flechas, Escape y el retorno del foco en el selector de tema, la persistencia de la preferencia, el traspaso local de una búsqueda, los filtros, la ausencia de coincidencias y la recuperación de resultados.

En el listado se ordenan las fichas con el teclado por fecha, organización y riesgo en ambos sentidos. Se comprueba el foco, la columna que indica el orden y la posición del riesgo indeterminado al final. Al filtrar por datos de contacto, se verifica que ordenar por organización o riesgo conserve las mismas dos fichas visibles.

También se comprueba que la huella de la cabecera y del pie cambie con el tema y que solo se anime si no se pidió reducir el movimiento. En las guías se comprueba que filtrar no agregue recursos, consultas a la URL ni entradas al almacenamiento local o de sesión.

Sin JavaScript se navega por teclado hasta una ficha y se abren y cierran sus detalles (`details`). En la etapa `guide-navigation` se sigue una sugerencia de la ficha. Luego, a 320 y 1280 px, se accede desde la portada a una guía, se elige una situación en el índice, se comprueba el foco del destino, se abre una fuente y se vuelve al menú. El estado del registro sin fichas se verifica aparte en las pruebas de compilación y en el [recorrido del equipo](revision-equipo.md).

## Comparar dos versiones

Mantén el mismo equipo, versión de Chrome, fuentes, configuración regional y datos sintéticos. Guarda las huellas SHA-256 de los PNG en una variable de Bash. Después de los cambios, reinicia la demo en su terminal para recompilarla y compara desde la misma sesión de Bash:

```bash
url=http://127.0.0.1:4322/
base=$(node scripts/visual.ts "$url")
# Tras reiniciar la demo en el mismo puerto:
actual=$(node scripts/visual.ts "$url")
diff -u <(printf '%s\n' "$base") <(printf '%s\n' "$actual")
```

Comprueba que ambas ejecuciones terminen con código 0 antes de comparar. Sin diferencias, `diff` no imprime nada. Cada línea identifica ancho, tema y ruta. Si cambia una huella, abre esa página en ambas versiones con el mismo ancho y tema para revisar el cambio. La comparación es exacta, no mide la magnitud ni la causa del cambio y no conserva imágenes. Una actualización del navegador o de las fuentes puede cambiar las huellas.

Estas pruebas no certifican conformidad WCAG 2.2 AA. Revisa manualmente el orden de navegación completo, los estados desplegados, los filtros, el foco y su contraste, los íconos, las imágenes de fondo y los degradados. Comprueba también con lector de pantalla y con zoom al 400 % desde 1280 px: medir el ancho del documento a 320 px no detecta todos los recortes internos ni las superposiciones.
