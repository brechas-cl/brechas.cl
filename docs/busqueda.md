# Búsqueda en el registro

En `/brechas/` puedes revisar las fichas publicadas, de la más reciente a la más antigua. Sin JavaScript se mantiene la lista completa con los enlaces a las fichas. Si el registro está vacío, no se ofrecen filtros. La ausencia de resultados no descarta que haya ocurrido un incidente.

## Qué se busca

- Abre «Filtros» para elegir sector, riesgo o categoría. Puedes cerrar el panel sin perder las selecciones. El botón indica cuántos filtros hay activos. Al cerrar el panel, sus nombres aparecen debajo y también se incluyen en la descripción accesible del botón.
- Escribe parte del nombre de una organización, del título o del resumen de un incidente. Se busca el texto seguido dentro de cada campo, sin distinguir mayúsculas ni tildes. Varios espacios seguidos cuentan como uno solo. La puntuación se interpreta como texto. No se busca en fechas, estados de verificación ni fuentes.
- Puedes combinar la búsqueda con un sector, un nivel de riesgo para las personas y una categoría de datos. Se deben cumplir todos los criterios que elijas. Si hay varias organizaciones vinculadas, basta que una pertenezca al sector elegido. Cada incidente se cuenta una sola vez.
- El riesgo indeterminado se puede seleccionar igual que los demás niveles. Si una ficha no detalla categorías de datos, solo aparece cuando dejas ese filtro en «Todas». Los filtros reflejan las fichas publicadas; no calculan el riesgo ni atribuyen responsabilidad.

La lista se genera con `getPublicRegistry()` al construir el sitio. El navegador filtra el contenido de esa lista. No hay un segundo archivo con los incidentes ni un servicio de búsqueda. Las publicaciones, correcciones y retiros se reflejan al volver a generar y desplegar las páginas.

## Privacidad y navegación

La consulta se procesa en tu navegador. El sitio no la envía al servidor, a herramientas de medición ni a terceros. Tampoco la guarda en cookies o almacenamiento local. Al abrir el listado o una ficha, el servidor sí recibe la solicitud habitual de esa página y podría registrarla.

Para iniciar una búsqueda desde la portada, usa el fragmento de la dirección: `/brechas/#q=N%C3%BAbula`. Codifica el texto con `URLSearchParams`, siempre después de `#`, nunca como parámetro después de `?`. El fragmento no forma parte de la solicitud HTTP, pero puede quedar en el historial del navegador, en marcadores o en un enlace que compartas. Evita incluir datos personales.

Si retrocedes o avanzas entre direcciones con distintas búsquedas, el listado lee la consulta de cada fragmento y restablece los demás filtros. Si la consulta está vacía o tiene errores de codificación, se muestran todas las fichas.

Al editar la consulta en el listado o usar «Limpiar filtros», se quita el fragmento de búsqueda de la dirección actual. No se agrega una entrada al historial por cada cambio. Limpiar no borra otras entradas del historial ni copias del enlace. Una recarga no conserva los filtros locales.

## Prueba con teclado en la vista previa

1. Abre la [vista previa con datos ficticios](vista-previa.md). En el panel Red del navegador, activa la opción para conservar el registro al cambiar de página.
2. En la portada, usa Tab para llegar a «Organización o incidente». Escribe `Núbula & +#%` y presiona Enter. La dirección debe terminar en `/brechas/#q=N%C3%BAbula+%26+%2B%23%25`. El campo del listado debe conservar el texto original y no debe haber coincidencias.
3. Comprueba que la solicitud del listado sea para `/brechas/`, sin parámetros ni fragmento, y que ninguna solicitud incluya el texto de la búsqueda.
4. Con Tab, llega a «Limpiar filtros» y presiona Enter. Deben volver las cinco fichas y el foco debe quedar en el campo vacío, sin el fragmento en la dirección.
5. Repite a 320 px en tema claro y oscuro. Comprueba que los controles, los títulos y el resumen se ajusten sin desplazamiento horizontal. Asegúrate de que cada enlace muestre el foco al recorrerlo con Tab.
6. Desactiva JavaScript y recarga. Debes poder recorrer todas las fichas y abrirlas desde sus títulos. Visita `/organizaciones/`, abre un perfil y sigue uno de sus enlaces a un incidente. En la compilación habitual con el registro vacío, ambos listados deben explicar la falta de fichas y no mostrar controles de búsqueda.
