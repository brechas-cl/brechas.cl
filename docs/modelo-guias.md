# Modelo de las guías

El [modelo](../src/domain/guides.ts) aplica la [política editorial](politica-guias.md) y trabaja con texto plano. No se deben ingresar nombres de responsables, decisiones privadas ni antecedentes de personas. Para ensayarlo, usa solo el [ejemplo sintético](../tests/fixtures/guides.ts).

## Qué se valida

- `v1/guide.schema.json` de registro define el contrato. Una guía por dato (`kind: "data"`) requiere un nombre breve (`label`) y al menos un elemento en `dataCategories`. Una guía por situación (`kind: "situation"`) no lleva `label`. Si es general, usa `dataCategories: []`.
- `title` y `scope` indican qué problema resuelve la guía y para quién. `path` es una ruta única con la forma `/guias/nombre-breve/`, en minúsculas, números y guiones. Al cambiar el título se mantiene la ruta. `relatedPaths` identifica otras guías de la misma colección: no acepta duplicados, referencias a sí misma ni destinos inexistentes. Una guía publicada solo puede enlazar otras publicadas.
- `situations` conserva el orden de lectura elegido por Edición. Cada situación tiene un `id` único dentro de la guía, un título y al menos un paso. El `id` describe la situación con palabras en minúsculas separadas por guiones, por ejemplo `tarjeta-bloqueada`. El enlace `#situacionGuia-tarjeta-bloqueada` se conserva al cambiar el título o reordenar los pasos y las situaciones. No reutilizar el identificador de una situación retirada para otro tema.
- Cada paso indica una acción, a quién se aplica y al menos una fuente primaria, con entidad responsable, título, dirección HTTPS y sección. Se rechaza la repetición de un mismo documento en un paso. Edición contrasta el destino, la autoridad y la vigencia de cada recomendación. La validación de una dirección no acredita esos hechos.
- Para enlazar una fuente en la explicación del paso, agrega `inlineLabel` a esa fuente. La frase debe aparecer exactamente una vez en `appliesTo`. Se admite una sola cita en línea por paso y se reutiliza la misma dirección en el desplegable «Fuente oficial».
- `status` distingue `draft` (borrador), `published` (versión autorizada para difusión) y `withdrawn` (retirada). Solo las dos últimas tienen fecha inicial de publicación, última revisión e historial de cambios. Las fechas son días `AAAA-MM-DD`. Los cambios, del más antiguo al más reciente, incluyen fecha, motivo y alcance entre la publicación inicial y la última revisión. La lista puede estar vacía.
- Cada fuente tiene una fecha interna de comprobación (`checkedOn`). La ficha de mantenimiento `review` contiene dos códigos de rol distintos y la próxima revisión. La asignación de personas se hace en privado. La comprobación debe preceder a la próxima revisión. Para una guía con historial, la comprobación tampoco puede ser posterior a la última revisión. La próxima revisión debe ocurrir después de la última y a más tardar tres meses después, ajustando al último día del mes si hace falta.

## Qué se puede mostrar

`projectPublicGuides(colección, díaDeCorte)` valida la colección completa y usa el día UTC de la compilación. Rechaza una guía publicada con una revisión o publicación futura. Una fecha de mantenimiento vencida requiere atención del equipo; no renueva fechas ni cambia el estado. El seguimiento de enlaces y vencimientos forma parte de la [revisión periódica de las guías](politica-guias.md#publicar-corregir-o-retirar).

Solo se devuelve la lista de guías publicadas, con sus campos de lectura, fechas visibles y cambios, sin `status`, `review` ni `checkedOn`. Los consumidores deben usar esta proyección, no la entrada de mantenimiento. `published` presupone que ya se autorizó esa versión exacta. Ni escribir ese valor ni compilar la guía autoriza su publicación. Para retirar una guía, quitar sus referencias desde otras guías vigentes en la misma entrega. Si una referencia queda rota, se rechaza la colección. Ante un retiro urgente, retirar de inmediato la salida afectada sin esperar una nueva compilación.

## Lectura y navegación

En producción, `getPublicGuides()` lee la proyección de `guias/<id>.json` de la [misma edición que las fichas](adquisicion.md). El nombre debe corresponder a `path`. Solo un borrador puede omitir `review` mientras se asignan los roles. El repositorio de origen es público, incluso para los borradores y los campos que no se muestran en el sitio. Los ejemplos locales solo se cargan en copias aisladas de la demo y las pruebas.

Mientras la colección pública esté vacía, no se generan páginas ni accesos a guías. Si hay guías publicadas, la navegación enlaza a `/guias/` y la portada ofrece accesos directos incluso si no hay fichas. El índice permite saltar a una situación específica. Cada guía presenta los pasos en orden, sus fuentes desplegables, los temas relacionados y la fecha de revisión. Tanto la navegación como la lectura funcionan sin JavaScript.

El índice separa las guías por dato de las guías por situación. En las guías por dato, `scope` explica el riesgo y la primera situación indica qué hacer ahora. Las siguientes distinguen qué hacer si ya pasó algo y qué evitar. En teléfonos, los pasos aparecen antes del índice de la guía. Si se publica la situación `aviso-de-filtracion` de primeros pasos, el índice ofrece sus indicaciones a quien desconoce los datos afectados.

El filtro opcional de `/guias/` busca en los títulos, descripciones y situaciones del índice sin distinguir mayúsculas ni tildes. No incorpora los textos de las fichas. No hay envío del formulario, parámetros en la dirección ni almacenamiento de la consulta. El campo se limpia al volver a la página. Los enlaces a autoridades y proveedores abren sitios de terceros solo si la persona los sigue. El texto de consulta se puede seleccionar sin JavaScript. «Copiar texto» escribe solo ese ejemplo en el portapapeles al pulsar el botón, sin leerlo ni enviar información.

Cada ficha conserva sus propias recomendaciones. Para [sugerir una guía](../src/registry/guides.ts) se compara `dataCategories` con las categorías documentadas en la ficha. Si la guía indica un subtipo (`type`), también debe coincidir. Por ejemplo, `financial` por sí sola no permite sugerir una guía de tarjeta (`payment_card`) ni de cuenta bancaria (`bank_account`). Las guías generales se sugieren al final y solo si hay alguna categoría. Se excluyen los datos descartados (`ruled_out`).

El índice cuenta cada ficha pública una vez por guía. Distingue exposición confirmada, posible y sin estado informado. Si hay varias coincidencias para la misma guía, prevalece la confirmada. Cada guía por dato muestra hasta cinco fichas relacionadas, de la más reciente a la más antigua. Sin coincidencias se omiten el conteo y la lista. Una sugerencia no acredita que el incidente haya afectado a quien consulta ni que se haya producido un fraude.

## Revisión de la guía de fraude

El borrador distingue el aviso al emisor y su identificador con fecha y hora, el bloqueo, el reclamo formal, la denuncia y la entrega de su comprobante. Los pasos 2 y 3 del [especial del SERNAC](https://www.sernac.cl/portal/604/w3-propertyname-791.html) orientan sobre dos plazos distintos. Al revisar la guía, cotejar los artículos 2 y 4 de la [Ley 20.009](https://www.bcn.cl/leychile/navegar?idNorma=236736) vigentes a la fecha de la revisión: respaldo del aviso, días hábiles frente a corridos, hecho que inicia cada cómputo, declaración jurada cuando corresponda y consecuencias de no entregar el comprobante a tiempo. Documentar la revisión jurídica de la versión exacta antes de incluir plazos, derechos u obligaciones. No prometer restitución.

## Cómo comprobarlo

`pnpm exec vitest run tests/guides.test.ts tests/guide-build.test.ts` valida el modelo y compila copias temporales de Astro con y sin incidentes. Al recompilar con la misma caché, se comprueba que las páginas, los enlaces y las recomendaciones respeten los retiros, que no se filtren campos de mantenimiento ni borradores y que cada ficha conserve sus propias acciones. La [demo](vista-previa.md) simula la publicación de las tres guías para las [pruebas de navegador](pruebas-visuales.md). Los textos requieren revisión editorial antes de publicarse.
