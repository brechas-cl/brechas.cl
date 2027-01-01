# Diseño de brechas.cl

El **Registro público de brechas de seguridad en Chile** prioriza la consulta. Con fichas públicas, la portada muestra el buscador local, los totales del registro y las tres publicaciones más recientes. Las filas se apilan en pantallas angostas. Sin fichas, la portada ofrece enlaces al proyecto y la metodología.

En los estados vacíos indica qué información falta y qué puede consultar la persona. Evita anuncios de desarrollo y promesas de disponibilidad. Explica en Proyecto los límites de los canales de contacto.

La interfaz toma de [brechas.es](https://github.com/midudev/brechas.es) el énfasis en la marca y las filas separadas por líneas finas. Usa DM Sans, superficies neutras, el azul de la huella para las acciones e íconos de Lucide en SVG. Los componentes de Astro generan controles HTML nativos.

La [portada «En preparación»](../landing/src/pages/index.astro) centra la marca entre dos tramas de líneas. En el registro, la cabecera, los títulos y las filas comparten el margen izquierdo. Cuando hay espacio para dos columnas, la misma huella con estrella de la portada acompaña al título del inicio. Las guías disponibles se muestran incluso si no hay fichas.

## Ver la muestra

Con las [dependencias instaladas](../README.md), ejecuta `pnpm dev --host 127.0.0.1 --port 4424` y abre `/dev/diseno/` en la dirección que indique Astro. Incluye la paleta de cada tema, dos ejercicios ficticios, una cita interna, los controles, una tabla de riesgo, los estados de verificación y una búsqueda sin resultados. Puedes cambiar y limpiar los filtros. La muestra no hace búsquedas ni envía datos.

El [archivo de la muestra](../src/components/dev/DesignPreview.astro) también sirve de ejemplo de integración. La [ruta](../src/pages/dev/%5Bpreview%5D.astro) se genera e importa la muestra solo en desarrollo para evitar que se publiquen sus estilos. Después de `pnpm build`, revisa que `dist/` no contenga la muestra, sus textos ni recursos exclusivos de ella. No la enlaces desde páginas públicas.

## Cambiar la identidad

Consulta la [guía de Huella de alerta](identidad/README.md) para elegir los archivos de marca y revisar los contrastes. Edita las variables de `:root` en [theme.css](../src/styles/theme.css). [base.css](../src/styles/base.css) importa ese archivo y aplica la tipografía, los enlaces y el foco a través de `SiteLayout`. Usa variables semánticas en los componentes, sin repetir códigos de color.

| Elemento | Decisión y ajuste |
| --- | --- |
| Marca | [Wordmark.astro](../src/components/Wordmark.astro) combina la huella animada con las letras del SVG horizontal y le da el nombre accesible «brechas.cl». Usa `stacked` para situar la huella sobre el nombre en la portada «En preparación». `SiteLayout` declara el favicon del registro. |
| Paleta | `--background` y `--foreground` definen fondo y texto. Las superficies usan `--card`, `--surface` o `--muted`, y el texto secundario, `--muted-foreground`. Reserva `--alert` para gráficos. |
| Interacción | Usa `--primary-foreground` sobre `--primary`, `--primary-hover` al pasar el puntero y `--focus` al navegar con teclado. `--link` destaca enlaces, `--accent` resalta una superficie y `--input` delimita los campos. Reserva `--border` para separadores decorativos. |
| Estados | Junto al nivel escrito, destaca una de cuatro barras ascendentes para riesgo bajo, dos para medio, tres para alto y cuatro para crítico. Usa `--risk-low`, `--risk-medium`, `--risk-high` y `--risk-critical`, respectivamente. Indeterminado queda fuera de la escala: usa un signo de interrogación neutro (`--risk-undetermined`). La verificación usa `--verified` y `--in-review`. |
| Tipografía | DM Sans Variable para cuerpo y títulos (`--font-body`, `--font-heading`) y rótulos monoespaciados del sistema (`--font-label`). La escala va de `--text-label` a `--text-display`. La fuente se sirve desde el sitio con su [licencia](../public/dm-sans-OFL.txt), sin servicios externos. |
| Espacio | `--space-1` a `--space-7` equivalen a 4, 8, 12, 16, 24, 32 y 48 px con una base de 16 px. `--space-section` separa los bloques entre 32 y 56 px. `--gutter` regula los márgenes. `--page-width` limita el contenido a 68 rem y `--reading-width`, los párrafos a unos 65 caracteres. `--control-height` pasa de 40 a 48 px en pantallas táctiles. |

El rojo de la marca no comunica gravedad. Si cambias la paleta, comprueba el contraste de las barras activas (al menos 3:1) y del texto (4,5:1) sobre el fondo en ambos temas. Revisa los cinco estados con [datos ficticios](vista-previa.md). El filtro muestra los íconos junto al texto en navegadores compatibles con `base-select` y solo el texto en los demás.

## Apariencia

El sol o la luna en la cabecera indican el tema visible. Al activar el ícono, [ThemeSwitcher](../src/components/ThemeSwitcher.astro) despliega «Tema» con las opciones «Claro», «Oscuro» y «Sistema». Una marca y `aria-pressed` identifican la preferencia activa. Puedes recorrer las opciones con Tab o las flechas. Al elegir una opción o presionar Escape, el selector se cierra y el foco vuelve al ícono.

`SiteLayout` restaura la preferencia antes de mostrar la página. Solo se guarda `light` o `dark` bajo la clave local `brechas:theme`. Elegir «Sistema» borra esa clave y deja que `color-scheme` y `light-dark()` sigan el tema del dispositivo. Si el navegador bloquea el almacenamiento, se puede cambiar la apariencia en la página actual. Sin JavaScript, se oculta el selector y se sigue el tema del dispositivo.

## Estabilidad durante la carga

`SiteLayout` precarga solo el archivo latino de DM Sans. Si demora, `font-display: optional` permite mantener la fuente del sistema durante esa visita para que no cambien los saltos de línea. Al actualizar Fontsource, revisa que los archivos, pesos y rangos Unicode de [fonts.css](../src/styles/fonts.css) coincidan con `@fontsource-variable/dm-sans/wght.css`.

Con JavaScript, el buscador y el botón «Filtros» ocupan su espacio desde el inicio, pero solo reciben foco cuando están listos. Los campos comparten una línea inferior y una etiqueta visible en el inicio, las guías y el registro. Al cerrar «Filtros», se conservan las selecciones y se muestran su cantidad y sus nombres. Si la dirección incluye una búsqueda, primero se aplica el filtro y luego se muestran el total y las fichas. Sin JavaScript, los controles no ocupan espacio y se puede recorrer la lista completa.

## Componer una página

Usa [PageLayout](../src/layouts/PageLayout.astro) para todas las páginas. [SiteLayout](../src/layouts/SiteLayout.astro) se encarga del documento, la navegación, el enlace de salto y el pie. La marca, el contenido y el pie comparten el ancho de `--page-width` y los márgenes de `--gutter`. Limita el ancho de lectura de los textos largos sin volver a centrar la página.

- `PageLayout` recibe `title` y `description`. El título se usa también como `h1` salvo que pases `heading` o el `h1` del documento en `slot="heading"`. Usa `kicker` para el rótulo, `lead` para la bajada y `as="article"` para una ficha o un artículo. Los espacios `before`, `meta` y `aside` admiten, respectivamente, una ruta de navegación, información bajo el título y un bloque junto a él. `slot="footer"` agrega enlaces al pie. `links` y `active` configuran la navegación; `links={[]}` la oculta.
- [PageColumns](../src/layouts/PageColumns.astro) distribuye un bloque principal y otro en `slot="sidebar"`. Desde 60 rem se muestran lado a lado. Usa `sidebar="start"` si el segundo bloque debe leerse primero, como el índice de la metodología. En pantallas angostas se apilan en el mismo orden de lectura.
- Usa `class="sectionStack"` para separar secciones verticalmente y `class="prose"` para el contenido de documentos en Markdown. Las listas y los párrafos respetan el ancho de lectura sin limitar las tablas ni los paneles.

La página entrega a los [componentes](../src/components/ui/) solo datos autorizados para publicación, con enlaces y fechas ya validados. Los componentes no cargan casos, no calculan el riesgo ni deciden qué se publica. El `id` del registro es su identificador de ruta; la página construye el `href` y solo lo pasa si hay destino.

- [SiteNav](../src/components/SiteNav.astro) recibe enlaces `{ href, label }` con destinos únicos y habilitados. Por defecto, `active` es la ruta actual con barra final. Si coincide con el `href`, el enlace lleva `aria-current="page"`. En una ficha, el enlace a la sección que la contiene lleva `aria-current="location"`, por ejemplo, Brechas en `/brechas/demo-acceso/`.
- `Link` requiere `href` y texto descriptivo. `variant="forward"` añade una flecha al enlace de texto predeterminado. Usa `Button` para acciones: `variant="primary"` o `"secondary"`, `type="button"` por defecto. Ambos aceptan atributos nativos.
- `SearchField` y `FilterSelect` requieren `id` único y `label` visible. Aceptan atributos nativos del control, como `aria-describedby`; dentro de `FilterSelect` van los `option`. Para otro campo de texto, coloca el control dentro de `Field` con el mismo `id` que el componente y pasa `label` a `Field`. La página se encarga del comportamiento del formulario.
- `IncidentTable` muestra las tres últimas fichas en el inicio y todas en `/brechas/`. Las columnas son fecha de edición, organización, datos afectados y riesgo. Bajo el nombre de la organización aparece el título completo del incidente para distinguir las fichas de una misma entidad. Ambos textos forman un solo enlace. Se puede ordenar por fecha, organización o riesgo. El riesgo indeterminado queda al final en ambos sentidos. Sin JavaScript se conserva el orden editorial, con la última edición primero.
- Para mostrar el logo de una organización, agrega una imagen cuadrada en `src/assets/logos/<id>.webp` con el identificador público de la organización. Se muestra a 28 px. Si falta el archivo o la ficha reúne varias organizaciones, se usa un ícono de edificio. La demo usa ese ícono.
- `EditorialList` recibe elementos `li`. Los perfiles de organizaciones usan `IncidentRow` con el título y el resumen de la ficha. Cada `EditorialCard` representa un artículo con `title`, `href?` y `heading?` (`h2`, `h3` por defecto o `h4`, según la jerarquía). Usa el contenido principal para la explicación y las fuentes, y `slot="meta"` para los estados.
- `Disclosure` recibe `title`, `open?` e ícono opcional en `slot="icon"`. Usa `details` y `summary` para los antecedentes que se consultan a pedido. En las fichas deja a la vista el resumen, las dudas, las recomendaciones y los datos sobre el alcance.
- `RiskBadge` recibe `level` (`low`, `medium`, `high`, `critical` o `undetermined`). `VerificationStatus` recibe `status` (`excluded`, `in_review`, `unverified` o `verified`). **Verificado no implica autorización para publicar.** Explica la incertidumbre con texto, distingue personas de registros e indica el alcance de cada cifra según la [metodología](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#alcance-de-las-cifras).
- `SourceCitation` recibe `title`, `publisher`, `url`, `kind` (`original`, `secondary` o `information_request`) y `publishedOn` (`AAAA-MM-DD`). La fecha se presenta en español de Chile sin cambiar el día.
- `EditorialTable` requiere `caption`. Pasa `thead` y `tbody` con encabezados `th` y `scope="col"` o `"row"`. Si no cabe, la tabla se desplaza dentro de su propia región, accesible con teclado.
- `EmptyState` recibe `title` y contenido para explicar qué hacer a continuación. Distingue una búsqueda sin coincidencias de un registro sin casos publicados.

## Comprobación del zoom

Abre la portada «En preparación», las páginas de `pnpm dev:demo` y `/dev/diseno/` en una ventana de 1280 px de ancho. Aplica el zoom nativo del navegador al 200 % y al 400 % para comprobar la lectura a 640 y 320 píxeles CSS, respectivamente. La página no debe desplazarse horizontalmente. Las tablas pueden desplazarse dentro de su propia región.

## Revisión con el equipo

La propuesta queda pendiente de revisión visual humana con la muestra sintética. Usa [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) como referencia:

1. Con Tab y Enter, salta al contenido. Abre «Filtros», cambia las opciones con las flechas y comprueba el resumen al cerrar el panel. Al volver a abrirlo, activa «Limpiar filtros» y verifica que el foco vuelva a la búsqueda. Revisa el orden, el foco visible y los destinos de las citas sin usar el mouse.
2. Comprueba la lectura a 320 y 390 px de ancho y con zoom de 200 % y 400 %. Ningún texto o control debe quedar oculto. Revisa con un lector de pantalla los títulos, las etiquetas y la asociación de filas y columnas.
3. Mide el contraste sobre cada fondo: al menos 4,5:1 para texto normal y 3:1 para texto grande, límites necesarios de controles e indicadores de foco. Comprueba también los estados al pasar el puntero.
4. Lee las fichas sin depender del color. ¿Se entiende por qué un caso verificado puede tener riesgo indeterminado? ¿Queda claro que una cantidad desconocida no equivale a cero? Registra las observaciones del equipo antes de cerrar la propuesta.
5. Con la caché desactivada y una conexión lenta, recarga la portada y `/brechas/` en la [vista previa](vista-previa.md). Revisa que los títulos mantengan sus líneas y el listado no se desplace al activarse los controles. En `/brechas/#q=NUBULA` deben aparecer solo las dos coincidencias. Sin JavaScript deben verse las cinco fichas en el listado.
6. En la [vista previa](vista-previa.md), sigue las citas de dos fechas en disputa. Comprueba que se identifique a qué organización corresponde cada respuesta y que el estado de un oficio se distinga de la verificación de la brecha. Revisa la lectura del historial y de `/proyecto/` a los mismos anchos y niveles de zoom nativo.
7. Elige un tema distinto al del dispositivo, abre una ficha y vuelve a la portada. El tema elegido debe mantenerse. Vuelve a «Sistema» y cambia el tema del dispositivo. Repite el cambio con el almacenamiento local bloqueado y comprueba que la página siga respondiendo.
