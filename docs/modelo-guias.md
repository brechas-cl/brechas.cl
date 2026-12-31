# Modelo de las guías

El [modelo](../src/domain/guides.ts) aplica la [política editorial](politica-guias.md) y trabaja con texto plano. No se deben ingresar nombres de responsables, decisiones privadas ni antecedentes de personas. Para ensayarlo, usa solo el [ejemplo sintético](../tests/fixtures/guides.ts).

## Qué se valida

- `title` y `scope` indican qué problema resuelve la guía y para quién. `path` es una ruta única con la forma `/guias/nombre-breve/`, en minúsculas, números y guiones. Al cambiar el título se mantiene la ruta. `relatedPaths` identifica otras guías de la misma colección: no acepta duplicados, referencias a sí misma ni destinos inexistentes. Una guía publicada solo puede enlazar otras publicadas.
- `situations` conserva el orden de lectura elegido por Edición. Cada situación tiene un `id` único dentro de la guía, un título y al menos un paso. El `id` describe la situación con palabras en minúsculas separadas por guiones, por ejemplo `tarjeta-bloqueada`. El enlace `#situacionGuia-tarjeta-bloqueada` se conserva al cambiar el título o reordenar los pasos y las situaciones. No reutilizar el identificador de una situación retirada para otro tema.
- Cada paso indica una acción, a quién se aplica y al menos una fuente primaria, con entidad responsable, título, dirección HTTPS y sección. Se rechaza la repetición de un mismo documento en un paso. Edición contrasta el destino, la autoridad y la vigencia de cada recomendación. La validación de una dirección no acredita esos hechos.
- Para enlazar una fuente en la explicación del paso, agrega `inlineLabel` a esa fuente. La frase debe aparecer exactamente una vez en `appliesTo`. Se admite una sola cita en línea por paso y se reutiliza la misma dirección en el desplegable «Fuente oficial».
- `status` distingue `draft` (borrador), `published` (versión autorizada para difusión) y `withdrawn` (retirada). Solo las dos últimas tienen fecha inicial de publicación, última revisión e historial de cambios. Las fechas son días `AAAA-MM-DD`. Los cambios, del más antiguo al más reciente, incluyen fecha, motivo y alcance entre la publicación inicial y la última revisión. La lista puede estar vacía.
- Cada fuente tiene una fecha interna de comprobación (`checkedOn`). La ficha de mantenimiento `review` contiene dos códigos de rol distintos y la próxima revisión. La asignación de personas se hace en privado. La comprobación debe preceder a la próxima revisión. Para una guía con historial, la comprobación tampoco puede ser posterior a la última revisión. La próxima revisión debe ocurrir después de la última y a más tardar tres meses después, ajustando al último día del mes si hace falta.

## Plazos de revisión

Ejecuta `pnpm check:guide-reviews` para consultar el estado de las revisiones de las guías publicadas en `src/registry/guide-data.json`. El informe usa el día actual en UTC. Si la colección está vacía o solo hay borradores y retiros, lo indica sin mostrar sus rutas.

Se propone avisar con **siete días corridos** de anticipación para que Edición tenga una semana para coordinar la revisión trimestral con quien deba reemplazarla. Si faltan más de siete días, la revisión está vigente. Desde el séptimo día previo hasta la fecha límite se considera próxima. El informe distingue «Vence hoy» y marca el atraso desde el día siguiente.

Si el plazo se acerca o ya pasó, la persona responsable o su suplente debe comprobar las recomendaciones y fuentes según la [pauta de revisión](politica-guias.md#publicar-corregir-o-retirar). El comando solo informa: no consulta enlaces, envía mensajes, modifica el historial ni renueva las fechas. Un plazo vencido no bloquea la compilación.

Para reproducir los límites con fechas ficticias, ejecuta `pnpm exec vitest run tests/guide-review-deadlines.test.ts`.

## Qué se puede mostrar

`projectPublicGuides(colección, díaDeCorte)` valida la colección completa y usa el día UTC de la compilación. Rechaza una guía publicada con una revisión o publicación futura. Una fecha de mantenimiento vencida requiere atención del equipo; no renueva fechas ni cambia el estado. El seguimiento de enlaces y vencimientos forma parte de la [revisión periódica de las guías](politica-guias.md#publicar-corregir-o-retirar).

Solo se devuelve la lista de guías publicadas, con sus campos de lectura, fechas visibles y cambios, sin `status`, `review` ni `checkedOn`. Los consumidores deben usar esta proyección, no la entrada de mantenimiento. `published` presupone la autorización humana para la versión exacta; ni escribir ese valor ni compilar concede autorización. Para retirar una guía, quitar sus referencias desde otras guías vigentes en la misma entrega. Si una referencia queda rota, se rechaza la colección. Ante un retiro urgente, retirar de inmediato la salida afectada sin esperar una nueva compilación.

## Lectura y navegación

`getPublicGuides()` aplica la proyección a `src/registry/guide-data.json`. Mientras la colección pública esté vacía, no se generan páginas ni accesos a guías. Si hay guías publicadas, la navegación enlaza a `/guias/` y la portada ofrece accesos directos incluso si no hay fichas. El índice permite saltar a una situación específica. Cada guía presenta los pasos en orden, sus fuentes desplegables, los temas relacionados y la fecha de revisión. Tanto la navegación como la lectura funcionan sin JavaScript.

El filtro opcional de `/guias/` busca en los títulos, descripciones y situaciones ya visibles en el índice, sin distinguir mayúsculas ni tildes. No consulta el registro de incidentes ni incorpora los textos de las fichas. No hay envío del formulario, parámetros en la dirección ni almacenamiento de la consulta. El campo se limpia al volver a la página. Los enlaces a autoridades y proveedores abren sitios de terceros solo si la persona los sigue.

En cada ficha se mantienen sus propias recomendaciones. `suggestedGuides()` usa solo las categorías de datos documentadas en esa ficha: primero enlaza a fraude si hay datos financieros y a recuperación si hay datos de cuentas. Con alguna categoría conocida, añade primeros pasos. Sin categorías, no propone guías. Solo se enlazan las que estén publicadas. Una sugerencia no acredita que el incidente haya afectado a quien consulta ni que se haya producido un fraude.

## Revisión de la guía de fraude

El borrador distingue el aviso al emisor y su identificador con fecha y hora, el bloqueo, el reclamo formal, la denuncia y la entrega de su comprobante. Los pasos 2 y 3 del [especial del SERNAC](https://www.sernac.cl/portal/604/w3-propertyname-791.html) orientan sobre dos plazos distintos. Al revisar la guía, cotejar los artículos 2 y 4 de la [Ley 20.009](https://www.bcn.cl/leychile/navegar?idNorma=236736) vigentes a la fecha de la revisión: respaldo del aviso, días hábiles frente a corridos, hecho que inicia cada cómputo, declaración jurada cuando corresponda y consecuencias de no entregar el comprobante a tiempo. Documentar la revisión jurídica de la versión exacta antes de incluir plazos, derechos u obligaciones. No prometer restitución.

## Cómo comprobarlo

`pnpm exec vitest run tests/guides.test.ts tests/guide-build.test.ts` valida el modelo y compila copias temporales de Astro con y sin incidentes. Al recompilar con la misma caché, se comprueba que las páginas, los enlaces y las recomendaciones respeten los retiros, que no se filtren campos de mantenimiento ni borradores y que cada ficha conserve sus propias acciones. La [demo](vista-previa.md) simula la publicación de las tres guías para las [pruebas de navegador](pruebas-visuales.md). Los textos requieren revisión humana antes de publicarse.
