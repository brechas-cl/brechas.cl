# Identidad visual de brechas.cl

<img src="logotipo-horizontal.svg" width="320" alt="brechas.cl">

**Huella de alerta** reúne los trazos de una huella digital, que representa la identidad de las personas, con una estrella. Usa azul, blanco y rojo; en fondos claros el blanco pasa a gris para que los trazos se distingan.

Escribe **brechas.cl** en minúsculas y con el dominio completo. Cuando haga falta explicar el propósito del proyecto, usa el descriptor **Registro público de brechas de seguridad en Chile**.

## Qué archivo usar

| Recurso | Uso | Ancho mínimo |
| --- | --- | ---: |
| [Logotipo horizontal](logotipo-horizontal.svg) | Versión estática de la huella con el nombre «brechas.cl», con colores para fondos claros y oscuros. Es la versión que se muestra en GitHub. | 160 px |
| [Huella animada](huella-animada.svg) | Símbolo del logotipo en la cabecera y el pie del sitio. Sus originales son [el oscuro](huella.svg) y [el claro](huella_clara.svg). | 28 px |
| [Favicon](../../public/favicon.svg) | Huella estática de la pestaña del navegador. Usa un gris más oscuro en modo claro para que los trazos se distingan a tamaño chico. | 16 px |

Deja libre alrededor de la marca al menos un cuarto de la altura del símbolo. Por ejemplo, para un símbolo de 32 px, reserva 8 px por lado. Conserva la proporción, la distancia entre las partes y el punto antes de «cl». Las letras son trazados: no vuelvas a escribirlas con una fuente ni apliques sombras, contornos o degradados. Para impresión a una tinta, usa el conjunto completo en negro o en blanco, según el fondo.

En la portada y el inicio del registro, usa [la huella oficial con estrella](../../src/components/Fingerprint.astro) completa, sin fragmentar los trazos ni añadir tramas o píxeles. Evita huellas reales, datos personales o capturas de filtraciones.

## Color y contraste

El sitio alterna entre fondo claro y fondo oscuro. La huella animada adapta sus colores al tema y las letras cambian entre tinta y marfil. Para WCAG 2.2 AA, el texto normal requiere 4,5:1 y el texto grande, 3:1 (desde 24 px o 18,67 px en negrita). Los límites necesarios de controles y el foco requieren al menos 3:1 sobre las superficies contiguas.

Contrastes calculados con los colores de [theme.css](../../src/styles/theme.css) que usa la [muestra de diseño](../diseno.md):

| Elemento | Colores | Claro | Oscuro |
| --- | --- | ---: | ---: |
| Texto | `--foreground` sobre `--background` | 17,18:1 | 18,60:1 |
| Descripciones | `--muted-foreground` sobre `--muted` | 6,20:1 | 7,81:1 |
| Acción principal | `--primary-foreground` sobre `--primary` | 9,83:1 | 9,27:1 |
| Enlace destacado | `--link` sobre `--card` | 9,83:1 | 9,39:1 |
| Campo | `--input` sobre `--muted` | 3,45:1 | 4,49:1 |
| Foco | `--ring` sobre `--muted` | 6,22:1 | 8,23:1 |

Mantén visible el contorno de foco al navegar con teclado. Identifica cada estado con palabras, como «Sin resultados». En las fichas, distingue la verificación del incidente del riesgo para las personas con texto, íconos y colores diferentes. El rojo de marca no indica un nivel de riesgo.

## Tipografía y composición

Usa **DM Sans Variable** con `system-ui, sans-serif` como alternativa. Los tamaños de referencia corresponden a una raíz de 16 px. En el sitio se adaptan al espacio disponible y a las preferencias de lectura.

| Elemento | Tamaño | Peso |
| --- | ---: | ---: |
| Titular principal | 32–52 px | 750 |
| Título de sección | 22–28 px | 700 |
| Subtítulo | 18 px | 700 |
| Introducción | 16–18 px | 400 |
| Cuerpo | 16 px | 400 |
| Texto secundario | 14 px | 400 |
| Navegación y acciones | 13–14 px | 600–620 |
| Estado de verificación | 13 px | 650 |
| Nivel de riesgo | 14 px | 500 |
| Rótulo de portada, con la fuente monoespaciada del sistema | 13 px | 600 |

En el registro, alinea el texto a la izquierda y deja un interlineado de 1,5 en los párrafos. En la portada «En preparación», centra el descriptor bajo la marca. Separa las secciones con espacio y líneas finas. Usa íconos de Lucide junto a títulos visibles. En pantallas pequeñas, organiza el contenido en una columna y conserva los rótulos necesarios para entender cada fila.

## Integración y mantenimiento

- [SiteLayout](../../src/layouts/SiteLayout.astro) incluye [Wordmark](../../src/components/Wordmark.astro) en la cabecera y el pie de todas las páginas. El componente combina la huella animada con las letras trazadas, que aportan el nombre accesible «brechas.cl». Para documentación en GitHub, usa el logotipo horizontal estático como en el [README](../../README.md), con `alt="brechas.cl"`.
- La huella se dibuja por anillos una vez al cargar y se expande al pasar el cursor por el logotipo, inspirada en brechas.es. Con movimiento reducido queda quieta y completa. En modo claro muestra los trazos grises y la estrella de esa versión; en modo oscuro muestra los trazos blancos, la otra estrella y un azul más luminoso.
- Si cambia la huella, actualiza `huella-animada.svg`, `logotipo-horizontal.svg` y `public/favicon.svg`. El logotipo estático y el favicon se adaptan al tema del navegador y funcionan sin CSS externo. La [versión PNG](huella.png) se conserva como original.
- Tras un cambio, revisa ambas variantes sobre sus fondos y el favicon a 16, 32 y 48 px. Con `pnpm build` y `pnpm preview`, comprueba el ajuste desde 320 px, la lectura con ampliación y el foco de cada enlace usando Tab. Repite la revisión con [fichas ficticias](../vista-previa.md) y la [muestra de componentes](../diseno.md).
- Al actualizar `@fontsource-variable/dm-sans`, comprueba que el [aviso de autoría y la licencia](../../public/dm-sans-OFL.txt) coincidan con el archivo `LICENSE` del paquete.

## Licencias

- Los SVG de la identidad forman parte del proyecto bajo [licencia MIT](../../LICENSE).
- La tipografía [DM Sans](https://github.com/googlefonts/dm-fonts), de The DM Sans Project Authors, se sirve localmente bajo la [SIL Open Font License 1.1](../../public/dm-sans-OFL.txt).
- Los íconos de [Lucide](https://lucide.dev/) se integran como SVG estáticos bajo las [licencias ISC y MIT](../../public/lucide-LICENSE.txt).
