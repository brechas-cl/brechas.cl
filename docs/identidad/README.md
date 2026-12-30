# Identidad visual de brechas.cl

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="huella-de-alerta-negativo.svg">
  <img src="huella-de-alerta.svg" width="320" alt="brechas.cl">
</picture>

**Huella de alerta** une una huella digital, que representa la identidad de las personas, con un signo de exclamación que llama la atención sobre la exposición de sus datos. La alerta invita a informarse. La gravedad de cada caso depende de la [evaluación editorial](../metodologia.md).

Escribe **brechas.cl** en minúsculas y con el dominio completo. Cuando haga falta explicar el propósito del proyecto, usa el descriptor **Registro público de brechas de seguridad en Chile**.

## Qué archivo usar

| Recurso | Uso | Ancho mínimo |
| --- | --- | ---: |
| [Logotipo horizontal](huella-de-alerta.svg) | Símbolo rojo y nombre en tinta sobre blanco o marfil. Es la versión principal. | 160 px |
| [Logotipo negativo](huella-de-alerta-negativo.svg) | Símbolo rojo y nombre en marfil sobre fondo oscuro. | 160 px |
| [Símbolo rojo](huella-de-alerta-simbolo.svg) | Versión estática de la marca original para espacios reducidos donde el nombre ya se conoce. | 16 px |
| [Huella animada](huella-animada.svg) | Símbolo del logotipo en la cabecera y el pie del sitio. Sus originales son [el oscuro](huella.svg) y [el claro](huella_clara.svg). | 28 px |
| [Favicon](../../public/favicon.svg) | Huella estática de la pestaña del navegador. Usa un gris más oscuro en modo claro para que los trazos se distingan a tamaño chico. | 16 px |

Deja libre alrededor de la marca al menos un cuarto de la altura del símbolo. Por ejemplo, para un símbolo de 32 px, reserva 8 px por lado. Conserva la proporción, la distancia entre las partes y el punto antes de «cl». Las letras son trazados: no vuelvas a escribirlas con una fuente ni apliques sombras, contornos o degradados. Para impresión a una tinta, usa el conjunto completo en negro o en blanco, según el fondo.

La [huella fragmentada](../../public/huella-digital.svg) ilustra la pérdida de control sobre los datos. Úsala como decoración con `alt=""`. Reserva la trama de puntos y los píxeles para ilustraciones, lejos del texto. Usa dibujos esquemáticos y evita huellas reales, datos personales o capturas de filtraciones.

## Color y contraste

El sitio alterna entre fondo blanco y fondo oscuro. La huella animada adapta sus colores al tema y las letras cambian entre tinta y marfil. Para WCAG 2.2 AA, el texto normal requiere 4,5:1 y el texto grande, 3:1 (desde 24 px o 18,67 px en negrita). Los límites necesarios de controles y el foco requieren al menos 3:1 sobre las superficies contiguas.

Contrastes medidos en la [muestra de diseño](../diseno.md) con los colores de [theme.css](../../src/styles/theme.css):

| Elemento | Colores | Claro | Oscuro |
| --- | --- | ---: | ---: |
| Texto | `--foreground` sobre `--background` | 19,80:1 | 18,97:1 |
| Descripciones | `--muted-foreground` sobre `--muted` | 6,48:1 | 8,01:1 |
| Acción principal | `--primary-foreground` sobre `--primary` | 5,87:1 | 7,64:1 |
| Enlace destacado | `--link` sobre `--card` | 7,09:1 | 8,86:1 |
| Campo | `--input` sobre `--muted` | 3,50:1 | 4,08:1 |
| Foco | `--ring` sobre `--muted` | 5,70:1 | 6,79:1 |

Mantén visible el contorno de foco al navegar con teclado. Identifica cada estado con palabras, como «Sin resultados». En las fichas, distingue la verificación del incidente del riesgo para las personas con texto, íconos y colores diferentes. El rojo de marca no indica un nivel de riesgo.

## Tipografía y composición

Usa **DM Sans Variable** con `system-ui, sans-serif` como alternativa. Los tamaños de referencia corresponden a una raíz de 16 px. En el sitio se adaptan al espacio disponible y a las preferencias de lectura.

| Elemento | Tamaño | Peso |
| --- | ---: | ---: |
| Titular principal | 30–36 px | 700 |
| Título de sección | 20–24 px | 700 |
| Subtítulo | 16–17 px | 700 |
| Introducción y cuerpo | 16 px | 400 |
| Texto secundario | 14 px | 400 |
| Navegación y acciones | 13–14 px | 600–620 |
| Estado y nivel de riesgo | 13 px | 650 |
| Rótulo de portada, con la fuente monoespaciada del sistema | 13 px | 600 |

Alinea el texto a la izquierda y deja un interlineado de 1,5 en los párrafos. Separa las secciones con espacio y líneas finas. Usa íconos de Lucide junto a títulos visibles. En pantallas pequeñas, organiza el contenido en una columna y conserva los rótulos necesarios para entender cada fila.

## Integración y mantenimiento

- [SiteLayout](../../src/layouts/SiteLayout.astro) incluye [Wordmark](../../src/components/Wordmark.astro) en la cabecera y el pie de todas las páginas. El componente combina la huella animada con las letras del SVG horizontal, que aportan el nombre accesible «brechas.cl». En GitHub, usa `<picture>` como en el [README](../../README.md), con la versión negativa para `prefers-color-scheme: dark`.
- La huella se dibuja por anillos una vez al cargar y se expande al pasar el cursor por el logotipo, inspirada en brechas.es. Con movimiento reducido queda quieta y completa. En modo claro muestra los trazos grises y la estrella de esa versión; en modo oscuro muestra los trazos blancos, la otra estrella y un azul más luminoso.
- Si cambia la nueva huella, actualiza tanto `huella-animada.svg` como `public/favicon.svg`. El favicon usa el tema que informa el navegador y funciona sin CSS externo. La [versión PNG](huella.png) se conserva como original. Para regenerar el negativo del logotipo horizontal, copia el logotipo y cambia solo el relleno del grupo de letras de tinta a marfil.
- Tras un cambio, revisa ambas variantes sobre sus fondos y el favicon a 16, 32 y 48 px. Con `pnpm build` y `pnpm preview`, comprueba el ajuste desde 320 px, la lectura con ampliación y el foco de cada enlace usando Tab. Repite la revisión con [fichas ficticias](../vista-previa.md) y la [muestra de componentes](../diseno.md).
- Al actualizar `@fontsource-variable/dm-sans`, comprueba que el [aviso de autoría y la licencia](../../public/dm-sans-OFL.txt) coincidan con el archivo `LICENSE` del paquete.

## Licencias

- Los SVG de la identidad forman parte del proyecto bajo [licencia MIT](../../LICENSE).
- La tipografía [DM Sans](https://github.com/googlefonts/dm-fonts), de The DM Sans Project Authors, se sirve localmente bajo la [SIL Open Font License 1.1](../../public/dm-sans-OFL.txt).
- Los íconos de [Lucide](https://lucide.dev/) se integran como SVG estáticos bajo las [licencias ISC y MIT](../../public/lucide-LICENSE.txt).
