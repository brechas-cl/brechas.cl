# Vista previa local con datos ficticios

Después de instalar las dependencias con `pnpm install --frozen-lockfile`, ejecuta:

```sh
pnpm dev:demo
```

Abre `http://127.0.0.1:4322/` en el mismo equipo. Para usar otro puerto, ejecuta, por ejemplo, `pnpm dev:demo --port 45313`. Con `--port 0`, el sistema elige un puerto libre. La terminal muestra la dirección al terminar la compilación. Detén el servidor con `Ctrl+C`. Para ver cambios en el código, vuelve a ejecutar el comando.

**Las brechas, organizaciones, cifras y decisiones de la demo son ficticias.** Los enlaces de las fichas usan el dominio reservado `demo.example`. Las guías, en cambio, citan fuentes oficiales reales. Son borradores con fechas de revisión y publicación simuladas. La demo no representa una autorización editorial.

## Vistas previas de CI

- `preview.brechas.cl` muestra el archivo `site` de la CI de `main` del sitio. Se actualiza tras los cambios del sitio y las integraciones validadas de registro, incluso si no quedan fichas. Comprueba la revisión en `/registro.txt`. [Producción](repositorio.md#entrega-del-sitio) puede usar otra versión del software. Cualquier persona puede leer la vista previa y descargar los datos. Solo incorpora a `main` material autorizado para difusión pública.
- El enlace del comentario de cada PR lleva al equipo autenticado a su propia copia de la demo, con los ejemplos y borradores de esta guía. Comprueba ahí la revisión que se sirve. Si la CI falla puede seguir visible la última demo válida. Al cerrar el PR se retira el enlace y al reabrirlo cambia la dirección. El archivo de CI y el comentario son públicos.

Las vistas previas piden a los buscadores que no las indexen y a las cachés que no las guarden. Esas indicaciones no impiden que terceros guarden copias. No uses estas vistas para ensayos editoriales ni para compartir antecedentes privados.

## Probar las guías

En la portada hay tres accesos directos. También puedes entrar a `/guias/` y elegir una situación:

- `/guias/que-hacer-ante-una-filtracion/`: distingue recibir un aviso, abrir un enlace y entregar datos de pago o una clave.
- `/guias/recuperar-proteger-cuentas/`: compara qué hacer si aún tienes acceso a Gmail y si lo perdiste. En el caso de ClaveÚnica solo se indica el portal oficial.
- `/guias/fraude-financiero/`: distingue el aviso inmediato y bloqueo del reclamo posterior. Los pasos están pendientes de revisión jurídica.

Prueba `claveunica` sin tilde en el índice y borra la consulta. Sin JavaScript, usa los enlaces a cada situación, abre las fuentes y vuelve al menú de la guía. En `demo-acceso` y `demo-pagos` hay sugerencias distintas según la categoría de datos; `demo-respaldo` mantiene sus recomendaciones sin sugerir una guía.

## Comparar con el sitio habitual

En otra terminal, sin definir `BRECHAS_REGISTRY_REVISION`, ejecuta `pnpm dev` y abre la dirección que indique Astro. Compara la misma ruta en ambas ventanas. Sin esa variable, `pnpm dev` y `pnpm build` usan la [copia histórica vacía](adquisicion.md#compatibilidad-con-v1), aunque el registro oficial ya tenga fichas. Las páginas que no consultan el registro se verán iguales. La vista previa solo incluye las páginas que ya existen en tu copia del sitio.

El comando compila el sitio en una carpeta temporal con su propio registro, caché y salida. Antes de iniciar el servidor, aplica los [mismos controles del registro y de los archivos generados](registro.md#qué-comprueba-la-compilación) que `pnpm build`. Si la revisión falla, el servidor no se inicia. Si pasa, sirve únicamente los archivos estáticos generados, en `127.0.0.1`. Al detenerlo se elimina la carpeta temporal. El `dist/` del proyecto queda disponible para comprobar la compilación habitual con `pnpm build` y `pnpm preview`.

## Qué comprobar en el sitio

La proyección pública contiene **5 brechas, 4 organizaciones y 6 fuentes**. En la portada deben verse los tres totales y las tres fichas más recientes. En `/brechas/` deben aparecer las cinco en este orden, según su fecha de publicación editorial. Para cada ficha, agrega el identificador a `/brechas/`, por ejemplo, `/brechas/demo-acceso/`.

Cambia de tema en la cabecera y abre una ficha. Comprueba que se mantenga tu elección, que puedas distinguir la verificación del riesgo y que los enlaces a fuentes abran el detalle correspondiente. Sin JavaScript, el sitio sigue el tema del sistema y puedes desplegar los antecedentes con el teclado.

| Fecha | Identificador | Riesgo | Qué revisar |
| --- | --- | --- | --- |
| 10-02-2026 | `demo-acceso` | Alto | Núbula y Órbita; cuentas y contacto. 12 personas confirmadas en Chile y 1.500 registros estimados en el mundo. |
| 08-02-2026 | `demo-respaldo` | Indeterminado | Pérdida de un respaldo. Sin cifras ni antecedentes suficientes sobre categorías de datos, daño y exposición. |
| 06-02-2026 | `demo-pagos` | Crítico | Tómbola; datos financieros. 80 personas estimadas en el mundo y 60 registros confirmados en Uruguay. |
| 04-02-2026 | `demo-permisos` | Medio | Núbula; datos de contacto. 30 personas estimadas en Chile. |
| 16-01-2026 | `demo-envio` | Bajo | Envío de una lista de reservas; datos de identidad. 8 registros confirmados en Chile. |

En `demo-acceso`, compara las dos fechas de detección (28 y 29 de enero) y sigue sus referencias. Comprueba la fecha aproximada de ocurrencia y la comunicación sin fecha conocida. Contrasta el anuncio de Núbula con la medida de Órbita del mismo día, la actualización posterior y el historial editorial. En `demo-respaldo`, revisa qué acredita la solicitud de antecedentes. En `demo-pagos`, comprueba que no aparezcan secciones vacías.

En `/proyecto/`, comprueba que se pueda consultar la carta fundacional y el procedimiento de rectificación sin JavaScript. El canal privado sigue pendiente de habilitación.

En `/organizaciones` y `/organizaciones/{identificador}`, revisa estos perfiles:

- `demo-nubula`: Núbula Ficticia (Chile, Educación), dos brechas.
- `demo-orbita`: Órbita Ficticia (Argentina, Tecnología), una brecha compartida con Núbula.
- `demo-red`: Red Ficticia de Bibliotecas y Centros de Lectura de los Archipiélagos Imaginarios (Chile, Cultura), dos brechas. Prueba el nombre largo en una pantalla angosta.
- `demo-tombola`: Tómbola Ficticia (Uruguay, Comercio), una brecha.

En el buscador de `/brechas`, prueba `NUBULA` sin tilde: deberían aparecer dos resultados. Combina esa búsqueda con Educación, riesgo alto y datos de contacto: debería quedar solo `demo-acceso`. Quita los filtros y combina `NUBULA` con Comercio: no debería haber resultados.

## Reutilizar los datos en pruebas

Usa `tests/fixtures/demo.json` y `tests/fixtures/demo-guides.ts` como entradas solo en una copia temporal del sitio. Las páginas de Astro consultan `getPublicRegistry()` para las fichas y `getPublicGuides()` para las guías. Las decisiones ficticias del registro corresponden a revisiones específicas del material. Si cambia la versión de `demo-informe`, dejan de aparecer `demo-acceso` y `demo-permisos`; las otras tres brechas siguen disponibles.

Ejecuta `pnpm exec vitest run tests/demo.test.ts` para comprobar la proyección, el servidor local y la compilación habitual antes y después de la vista previa. Solo la prueba agrega una ruta temporal para consultar la proyección. El caso `demo-pendiente`, su organización y su fuente exclusiva, y las marcas internas `demo-interno` deben quedar fuera de la proyección. Ningún dato ficticio debe aparecer en la salida habitual.

Para medir carga móvil y búsqueda con distintos tamaños del registro ficticio, sigue el [procedimiento y presupuesto de rendimiento](rendimiento.md).
