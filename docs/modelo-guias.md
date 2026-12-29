# Modelo de las guías

Este borrador de [G02](https://github.com/brechas-cl/brechas.cl/issues/122) aplica la [política editorial](politica-guias.md). El [modelo](../src/domain/guides.ts) trabaja con texto plano. No se deben ingresar nombres de responsables, decisiones privadas ni antecedentes de personas. Para ensayarlo, usa solo el [ejemplo sintético](../tests/fixtures/guides.ts).

## Qué se valida

- `title` y `scope` indican qué problema resuelve la guía y para quién. `path` es una ruta única con la forma `/guias/nombre-breve/`, en minúsculas, números y guiones. Al cambiar el título se mantiene la ruta. `relatedPaths` identifica otras guías de la misma colección: no acepta duplicados, referencias a sí misma ni destinos inexistentes. Una guía publicada solo puede enlazar otras publicadas.
- `situations` conserva el orden de lectura elegido por Edición. Cada situación tiene un título y al menos un paso. Cada paso indica una acción, a quién se aplica y al menos una fuente primaria, con entidad responsable, título, dirección HTTPS y sección. Se rechaza la repetición de un mismo documento en un paso. Edición contrasta el destino, la autoridad y la vigencia de cada recomendación. La validación de una dirección no acredita esos hechos.
- `status` distingue `draft` (borrador), `published` (versión autorizada para difusión) y `withdrawn` (retirada). Solo las dos últimas tienen fecha inicial de publicación, última revisión e historial de cambios. Las fechas son días `AAAA-MM-DD`. Los cambios, del más antiguo al más reciente, incluyen fecha, motivo y alcance entre la publicación inicial y la última revisión. La lista puede estar vacía.
- Cada fuente tiene una fecha interna de comprobación (`checkedOn`). La ficha de mantenimiento `review` contiene dos códigos de rol distintos y la próxima revisión. La asignación de personas se hace en privado. La comprobación debe preceder a la próxima revisión. Para una guía con historial, la comprobación tampoco puede ser posterior a la última revisión. La próxima revisión debe ocurrir después de la última y a más tardar tres meses después, ajustando al último día del mes si hace falta.

## Qué se puede mostrar

`projectPublicGuides(colección, díaDeCorte)` valida la colección completa y usa el día UTC de la compilación. Rechaza una guía publicada con una revisión o publicación futura. Una fecha de mantenimiento vencida requiere atención del equipo; no renueva fechas ni cambia el estado. El seguimiento de enlaces y vencimientos corresponde a [G09](https://github.com/brechas-cl/brechas.cl/issues/129).

Solo se devuelve la lista de guías publicadas, con sus campos de lectura, fechas visibles y cambios, sin `status`, `review` ni `checkedOn`. Los consumidores deben usar esta proyección, no la entrada de mantenimiento. `published` presupone la autorización humana para la versión exacta; ni escribir ese valor ni compilar concede autorización. Para retirar una guía, quitar sus referencias desde otras guías vigentes en la misma entrega. Si una referencia queda rota, se rechaza la colección. Ante un retiro urgente, retirar de inmediato la salida afectada sin esperar una nueva compilación.

## Lectura y navegación

`getPublicGuides()` aplica la proyección a `src/registry/guide-data.json`. Mientras la colección pública esté vacía, no se generan páginas ni accesos a guías. Si hay guías publicadas, la navegación enlaza a `/guias/` y la portada ofrece accesos directos incluso si no hay fichas. El índice permite saltar a una situación específica. Cada guía presenta los pasos en orden, sus fuentes desplegables, los temas relacionados y la fecha de revisión. Tanto la navegación como la lectura funcionan sin JavaScript.

El filtro opcional de `/guias/` busca en los títulos, descripciones y situaciones ya visibles en el índice, sin distinguir mayúsculas ni tildes. No consulta el registro de incidentes ni incorpora los textos de las fichas. No hay envío del formulario, parámetros en la dirección ni almacenamiento de la consulta. El campo se limpia al volver a la página. Los enlaces a autoridades y proveedores abren sitios de terceros solo si la persona los sigue.

En cada ficha se mantienen sus propias recomendaciones. `suggestedGuides()` usa solo las categorías de datos documentadas en esa ficha: primero enlaza a fraude si hay datos financieros y a recuperación si hay datos de cuentas. Con alguna categoría conocida, añade primeros pasos. Sin categorías, no propone guías. Solo se enlazan las que estén publicadas. Una sugerencia no acredita que el incidente haya afectado a quien consulta ni que se haya producido un fraude.

## Cómo comprobarlo

`pnpm exec vitest run tests/guides.test.ts tests/guide-build.test.ts` valida el modelo y compila copias temporales de Astro con y sin incidentes. Al recompilar con la misma caché, se comprueba que las páginas, los enlaces y las recomendaciones respeten los retiros, que no se filtren campos de mantenimiento ni borradores y que cada ficha conserve sus propias acciones. La [demo](vista-previa.md) simula la publicación de las tres guías para las [pruebas de navegador](pruebas-visuales.md). Los textos requieren revisión humana antes de publicarse.
