# Diseño de brechas.cl

El **Registro público de brechas de seguridad en Chile** se lee como una publicación de consulta. Las fichas se recorren de arriba abajo, con títulos alineados, separadores finos y fuentes junto a las afirmaciones. En pantallas angostas, los estados pasan debajo del texto. Siempre explicamos qué se sabe y qué falta por confirmar.

## Ver la muestra

Con las [dependencias instaladas](../README.md), ejecuta `pnpm dev --host 127.0.0.1 --port 4424` y abre [la muestra local](http://127.0.0.1:4424/dev/diseno/). Incluye dos ejercicios ficticios, una cita interna, los controles, una tabla de riesgo, los estados de verificación y una búsqueda sin resultados. Puedes cambiar y limpiar los filtros. La muestra no hace búsquedas ni envía datos.

El [archivo de la muestra](../src/components/dev/DesignPreview.astro) también sirve de ejemplo de integración. La [ruta](../src/pages/dev/%5Bpreview%5D.astro) se genera e importa la muestra solo en desarrollo para evitar que se publiquen sus estilos. Después de `pnpm build`, revisa que `dist/` no contenga la muestra, sus textos ni recursos exclusivos de ella. No la enlaces desde páginas públicas.

## Cambiar la identidad

Consulta la [guía de Huella de alerta](identidad/README.md) para elegir los archivos de marca y revisar los contrastes. Edita las variables de `:root` en [theme.css](../src/styles/theme.css). [base.css](../src/styles/base.css) importa ese archivo y aplica la tipografía, los enlaces y el foco a través de `SiteLayout`. Usa variables semánticas en los componentes, sin repetir códigos de color.

| Elemento | Decisión y ajuste |
| --- | --- |
| Marca | [Wordmark.astro](../src/components/Wordmark.astro) importa el SVG horizontal y le da el nombre accesible «brechas.cl». Usa `compact` en el pie. `SiteLayout` declara el favicon para todas las páginas. |
| Paleta | Marfil `--background` y tinta `--foreground`. Reserva `--alert` para gráficos y texto grande. Usa `--accent` para interacción y foco. Para superficies y texto secundario usa `--surface`, `--muted` y `--muted-foreground`. |
| Interacción | Usa `--primary-foreground` sobre `--primary`, `--primary-hover` al pasar el puntero y `--focus` al navegar con teclado. `--input` delimita los campos; reserva `--border` para separadores decorativos. |
| Riesgo | `--risk-low`, `--risk-medium`, `--risk-high` y `--risk-critical` acompañan al nivel escrito. `--risk-undetermined` es neutro y lleva una línea discontinua. Indeterminado queda fuera de la escala. |
| Tipografía | DM Sans Variable para cuerpo y títulos (`--font-body`, `--font-heading`) y rótulos monoespaciados del sistema (`--font-label`). La escala va de `--text-label` a `--text-display`. La fuente se sirve desde el sitio con su [licencia](../public/dm-sans-OFL.txt), sin servicios externos. |
| Espacio | `--space-1` a `--space-7` equivalen a 4, 8, 12, 16, 24, 32 y 48 px con una base de 16 px. `--space-section` separa los bloques y `--gutter` regula los márgenes. `--page-width` limita el contenido a 76 rem y `--reading-width`, los párrafos a 65 caracteres aproximadamente. `--control-height` fija el mínimo de los controles. |

El rojo de la marca no comunica gravedad. Sobre marfil, el contraste de las etiquetas es de 7,39:1 para bajo, 7,23:1 para medio, 6,64:1 para alto, 8,99:1 para crítico y 8,64:1 para indeterminado. Si cambias el tema, vuelve a medir los contrastes y revisa los cinco estados con [datos ficticios](vista-previa.md).

## Estabilidad durante la carga

`SiteLayout` precarga solo el archivo latino de DM Sans. Si demora, `font-display: optional` permite mantener la fuente del sistema durante esa visita para que no cambien los saltos de línea. Al actualizar Fontsource, revisa que los archivos, pesos y rangos Unicode de [fonts.css](../src/styles/fonts.css) coincidan con `@fontsource-variable/dm-sans/wght.css`.

Con JavaScript, el buscador y los filtros ocupan su espacio desde el inicio, pero solo reciben foco cuando están listos. Si la dirección incluye una búsqueda, primero se aplica el filtro y luego se muestran el total y las fichas. Sin JavaScript, los controles no ocupan espacio y se puede recorrer la lista completa.

## Componer una página

Importa [SiteLayout](../src/layouts/SiteLayout.astro) y los componentes que necesites desde [src/components/ui/](../src/components/ui/). La página entrega solo datos autorizados para publicación, con enlaces y fechas ya validados. Los componentes no cargan casos, no calculan el riesgo ni deciden qué se publica. El `id` del registro es su identificador de ruta; la página construye el `href` y solo lo pasa si hay destino.

- `SiteLayout` recibe `title`, `description`, `links?` y `active?`. Incluye el enlace para saltar al contenido, la marca y el área principal. Si omites `links`, muestra Brechas, Organizaciones, Metodología y Proyecto. Usa `links={[]}` para ocultar la navegación. Dentro coloca un solo `h1` y el contenido; `slot="footer"` agrega enlaces al pie. Las clases opcionales `kicker` y `lead` distinguen el rótulo y la bajada.
- [SiteNav](../src/components/SiteNav.astro) recibe enlaces `{ href, label }` con destinos únicos y habilitados. Por defecto, `active` es la ruta actual con barra final. Si coincide con el `href`, el enlace lleva `aria-current="page"`. En una ficha, el enlace a la sección que la contiene lleva `aria-current="location"`, por ejemplo, Brechas en `/brechas/demo-acceso/`.
- `Link` requiere `href` y texto descriptivo. `variant="forward"` añade una flecha al enlace de texto predeterminado. Usa `Button` para acciones: `variant="primary"` o `"secondary"`, `type="button"` por defecto. Ambos aceptan atributos nativos.
- `SearchField` y `FilterSelect` requieren `id` único y `label` visible. Aceptan atributos nativos del control, como `aria-describedby`; dentro de `FilterSelect` van los `option`. Para otro campo de texto, coloca el control dentro de `Field` con el mismo `id` que el componente y pasa `label` a `Field`. La página se encarga del comportamiento del formulario.
- `EditorialList` recibe elementos `li`. Cada `EditorialCard` representa un artículo con `title`, `href?` y `heading?` (`h2`, `h3` por defecto o `h4`, según la jerarquía). Usa el contenido principal para la explicación y las fuentes, y `slot="meta"` para los estados.
- `RiskBadge` recibe `level` (`low`, `medium`, `high`, `critical` o `undetermined`). `VerificationStatus` recibe `status` (`excluded`, `in_review`, `unverified` o `verified`). **Verificado no implica autorización para publicar.** Explica la incertidumbre con texto, distingue personas de registros e indica el alcance de cada cifra según la [metodología](metodologia.md).
- `SourceCitation` recibe `title`, `publisher`, `url`, `kind` (`original`, `secondary` o `information_request`) y `publishedOn` (`AAAA-MM-DD`). La fecha se presenta en español de Chile sin cambiar el día.
- `EditorialTable` requiere `caption`. Pasa `thead` y `tbody` con encabezados `th` y `scope="col"` o `"row"`. Si no cabe, la tabla se desplaza dentro de su propia región, accesible con teclado.
- `EmptyState` recibe `title` y contenido para explicar qué hacer a continuación. Distingue una búsqueda sin coincidencias de un registro sin casos publicados.

## Revisión con el equipo

La propuesta queda pendiente de revisión visual humana con la muestra sintética. Usa [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) como referencia:

1. Con Tab y Enter, salta al contenido. Recorre la búsqueda y los filtros, cambia las opciones con las flechas y limpia el formulario. Revisa el orden, el foco visible y los destinos de las citas sin usar el mouse.
2. Comprueba la lectura a 320 y 390 px de ancho y con zoom de 200 % y 400 %. Ningún texto o control debe quedar oculto. Revisa con un lector de pantalla los títulos, las etiquetas y la asociación de filas y columnas.
3. Mide el contraste sobre cada fondo: al menos 4,5:1 para texto normal y 3:1 para texto grande, límites necesarios de controles e indicadores de foco. Comprueba también los estados al pasar el puntero.
4. Lee las fichas sin depender del color. ¿Se entiende por qué un caso verificado puede tener riesgo indeterminado? ¿Queda claro que una cantidad desconocida no equivale a cero? Registra las observaciones del equipo antes de cerrar la propuesta.
5. Con la caché desactivada y una conexión lenta, recarga la portada y `/brechas/` en la [vista previa](vista-previa.md). Revisa que los títulos mantengan sus líneas y que la imagen y el contador no se desplacen al activarse los controles. En `/brechas/#q=NUBULA` deben aparecer solo las dos coincidencias. Sin JavaScript deben verse las cinco fichas.
