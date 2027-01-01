# Qué puede recibir el sitio desde registro

Esta matriz describe la información del contrato de fichas v1 que el sitio puede leer desde `main` de registro. Para [compartir una noticia](https://github.com/brechas-cl/registro/discussions) o [proponer una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr) no se necesita una tarea previa. Las conversaciones, los borradores y las decisiones privadas quedan fuera de la compilación.

## Cómo leer la matriz

- **Sí**: obligatorio. **Opc.**: se omite si se desconoce. **Si se incluye**: obligatorio dentro del bloque opcional indicado. **No**: excluido de esa etapa. Los nombres con punto identifican campos de cada elemento de una lista.
- **Git**: divulgación permanente, incluso en una rama rechazada. Antes del primer envío, corrobora el indicio local y revisa campos, enlaces y destinos, nombres, mensajes e historial completo. Exige permiso expreso de permanencia para cada campo. Cada envío asistido por un agente requiere autorización humana para esa operación y ese contenido exacto. Nunca incluyas datos de víctimas ni enlaces a filtraciones.
- **Solo web**: visible mientras dure el permiso, sin copia permanente. El contrato de fichas no transporta esos campos. **Privado**: fuera de Git, GitHub, CI, asistentes y salidas. Si falta permiso para conservar un campo, omítelo; si es obligatorio, la versión no se integra.
- Para **cada versión** en `main`, comprobar requisitos jurídicos y rectificación privada operativa. Aplicar Edición → Privacidad → Publicación al mismo contenido, además del permiso de permanencia. Las columnas de revisión y vigencia indican qué comprobar en particular. La CI comprueba estructura, referencias e integridad; no determina si una fuente respalda el texto ni tiene acceso a permisos. La apertura del sitio se decide aparte.

## Matriz de la proyección de fichas v1

| Campo y finalidad | Propuesta pública en `fichas/` | Integración a `main` | Destino propuesto | Justificación y riesgo al cruzar datos | Reducción o exclusión | Revisión y permiso necesarios | Vigencia, corrección y retiro |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `id` del incidente | Nombre del archivo sin extensión | Igual que en la propuesta | Git | Une versiones y descargas | Sin nombres personales | Si figura en el JSON, debe coincidir | Conservar al corregir o reincorporar |
| `title` para listados | Opc. | Sí | Git | Se replica en suscripciones | Hasta 120 caracteres | Contexto sin imputaciones | Sustituir en todas las salidas |
| `summary` del hecho | Sí | Sí | Git | Texto libre, puede identificar | Solo hechos atribuidos | Contrastar con originales | Corregir y renovar revisión |
| `impactInChile` para alcance local | Sí | Sí | Git | Un grupo pequeño puede ser reconocible | Sin detalles individuales | Indicio al proponer, evidencia al integrar | Revisar si cambia el grupo |
| `publishedOn` de la versión | Opc. | Sí | Git | Determina orden y año estadístico | Fecha sin hora | Confirmar publicación, no ocurrencia | Renovar con la versión |
| `uncertainty` sobre límites | Opc. | Sí sin `risk`; opc. con él | Git | Puede revelar inferencias | Solo vacíos relevantes | Justificar riesgo indeterminado | Actualizar con los hechos |
| `recommendedActions` para orientar | Opc. | Sí | Git | Un consejo erróneo se replica | Acciones seguras con `action` y `sourceId` | Comprobar respaldo y vigencia | Sustituir o retirar al caducar |
| `organizations.id` para agrupar | Opc. | Sí | Git | Une fichas por entidad | ID estable y único | Distinguir entidades | Revisar dependientes |
| `organizations.name` para identificar | Sí | Sí | Git | Confusión con homónimos | Nombre institucional | Contrastar denominación | Rectificar en todas las fichas |
| `organizations.sector` para estadísticas | Opc. | Opc. | Git | Combinaciones pequeñas | Sector general | Revisar cruces con descargas | Recalcular grupos |
| `organizations.country` para sede | Opc. | Opc. | Git | No acredita impacto local | País, sin dirección | Confirmar sede | Revisar al cambiar |
| `organizations.ownership` para tipo | Opc. | Opc. | Git | Riesgo de atribución errónea | Pública o privada | Verificar titularidad | Corregir dependientes |
| `sources.id` para citar | Opc. | Sí | Git | Vincula afirmaciones | Una identidad por URL | Comprobar reutilización | Revisar todas las citas |
| `sources.url` para consultar | Sí | Sí | Git | Destino o redirección sensible | HTTPS canónica sin parámetros | Verificar enlace completo y destino | Retirar si deja de ser seguro |
| `sources.title` para reconocer | Opc. | Sí | Git | Puede incluir nombres | Descripción segura | Revisar texto y derechos | Renovar si cambia el original |
| `sources.publisher` para atribuir | Opc. | Sí | Git | Publicar no equivale a avalar | Emisor institucional | Distinguir autor y portal | Corregir todas las citas |
| `sources.publishedOn` del documento | Opc. | Sí | Git | Puede confundirse con la brecha | Solo día | Contrastar versión pública | Revisar incluso con igual URL |
| `sources.kind` para calidad | Opc. | Sí | Git | Una réplica no corrobora | Original, secundaria o solicitud de antecedentes | Solo un original puede acreditar los hechos | Revalidar hechos si cambia |
| `facts.fact` para verificar | Opc. | Ambos hechos | Git | Brecha e impacto son distintos | Sin inferencias | Acreditar ambos por separado | Retirar si falta respaldo |
| `facts.sourceId` para evidencia | Si se incluye | Sí | Git | Riesgo de referencia cruzada | Original de la ficha | Un original puede acreditar ambos | Revisar cada afirmación |
| `dataCategories.category` para clasificar | Opc. | Sí con riesgo evaluado | Git | Combinación sensible | Categoría, nunca valores | Revisar grupos pequeños | Recalcular riesgo |
| `dataCategories.status` para indicar certeza | Si se incluye | Si se incluye | Git | Una posibilidad puede leerse como certeza | La ficha del sitio muestra confirmadas y posibles | Contrastar el estatus y el colectivo | Revisar al cambiar la fuente |
| `dataCategories.sourceId` para sustento | Si se incluye | Si se incluye | Git | No generalizar una categoría | Citar original | Confirmar categoría | Revisar al cambiar la fuente |
| `figures.value` para cantidad | Si se incluye | Si se incluye | Git | Diferencias entre versiones | Desconocido se omite | Evaluar reidentificación | Corregir sin sumar versiones |
| `figures.unit` para interpretar | Si se incluye | Si se incluye | Git | Cuentas no son personas | Personas, registros o cuentas | Verificar unidad | Omitir si es ambigua |
| `figures.scope` para territorio | Si se incluye | Si se incluye | Git | No extrapolar cifras globales | Chile, global, desconocido u otro territorio identificado | Contrastar población | Corregir junto con cantidad |
| `figures.precision` para certeza | Si se incluye | Si se incluye | Git | Falsa exactitud | Estimada o confirmada | Respetar calificación | Renovar con la cifra |
| `figures.sourceId` para atribuir | Si se incluye | Si se incluye | Git | Poblaciones solapadas | Citar original | Verificar cantidad y unidad | Revisar si se rectifica |
| `risk.severity` para daño | Si se incluye | Si se incluye | Git | Puede exagerar consecuencias | Escala de la metodología | Justificar daño | Recalcular nivel |
| `risk.exposure` para exposición | Si se incluye | Si se incluye | Git | No acredita afectación individual | Escala de la metodología | Contrastar acceso | Recalcular nivel |
| `risk.explanation` para explicar | Si se incluye | Si se incluye | Git | Texto libre sensible | Explicación general | Justificar ambos ejes | Corregir o declarar incertidumbre |
| `risk.harmSourceId` para daño | Si se incluye | Si se incluye | Git | Atribución equivocada | Original citado | Revisar fundamento | Renovar con la fuente |
| `risk.exposureSourceIds` para exposición | Si se incluye | Si se incluye | Git | Fuentes contradictorias | Originales pertinentes | Resolver contradicciones | Revisar toda la lista |
| `changes.date` para cronología | Si se incluye | Al modificar | Git | Cruce con versiones anteriores | Día editorial | Cotejar nueva versión | Conservar secuencia |
| `changes.kind` para acción | Si se incluye | Al modificar | Git | Confundir novedad y error | Actualización o corrección | Distinguir el motivo | Agregar sin sobrescribir |
| `changes.reason` para explicar | Si se incluye | Al modificar | Git | Puede repetir lo retirado | Motivo público mínimo | Revisar texto libre | No reconstruir el anterior |
| `changes.scope` para alcance | Si se incluye | Al modificar | Git | Revela diferencias | Sección afectada | Contrastar cambios | Conservar solo con permiso |
| Nota con permiso temporal | No | No | Solo web | La descarga la haría persistente | Excluir del contrato | Canal separado, hoy no disponible | Retirar al vencer |
| Expediente, borradores internos y deliberaciones | No | No | Privado | Identificación por contexto | Custodia mínima | Acceso restringido | Aplicar plazos de eliminación |
| Decisiones completas y permisos por campo | No | No | Privado | Vinculan personas y versiones | Sin exportación | Revisar orden, alcance y fecha | Renovar si cambia la versión |
| Cuenta autorizante y correspondencia con alias | No | No | Privado | Identificación y cambios de cuenta | Sin usuarios en la ficha | Evaluación jurídica y de privacidad | Registrar reemplazos en privado |
| Última entrega confirmada y control de retiros | No | No | Privado | Riesgo de restaurar una copia obsoleta | Control independiente de Git | Comprobar vigencia | Impedir reposición automática |

## Contraste y decisiones pendientes

La cronología, las respuestas, las actuaciones, los contactos institucionales, los colectivos, la procedencia, los roles, los tipos de incidente, las fechas de consulta y los localizadores admitidos por el esquema quedan en registro. El [lector del sitio](adquisicion.md) todavía no los muestra como campos independientes.

En la [demo sintética](vista-previa.md), el título de `demo-acceso` ilustra un campo de Git si tiene permiso permanente. Si el alcance de una corrección solo se pudiera mostrar temporalmente en la web, se rechazaría la exportación: no se puede copiar en `changes.scope` ni agregar `webOnlyNote`. La decisión completa sobre esa corrección es privada. La [prueba de interoperabilidad](../tests/production-cards.test.ts) rechaza campos ajenos al contrato. Una persona debe detectar un texto sin permiso dentro de un campo permitido.

Para publicar, actualizar, corregir o retirar, registrar en privado la fecha, acción, versión exacta, alcance, motivo público seguro, fuentes pertinentes y quién autorizó. El usuario de GitHub que autorizó puede ser distinto del alias editorial y de quien hizo el commit. Incluso con permiso de permanencia, la ficha v1 no publica esa atribución. Preguntas antes de ampliarlo:

- **Edición:** ¿quién reemplaza a la persona autorizante ante un conflicto de interés? ¿Cómo se conserva la trazabilidad si cambia su cuenta?
- **Privacidad:** ¿qué se deduce al comparar versiones, descargas y grupos omitidos? ¿Puede abreviarse el motivo sin identificar a nadie?
- **Revisión jurídica:** ¿qué atribución puede divulgarse, por cuánto tiempo y con qué permiso adicional para conservarla en Git?

Ante una exposición o pérdida de permiso, [retirar de inmediato](registro.md#cómo-retirar-la-autorización) sin esperar la publicación de una constancia. Retirar de la web no borra el historial ni las copias externas. Para recuperar, comparar la última entrega confirmada con los retiros posteriores en el [control independiente](architecture/decisions/0007-editorial-accountability.md). Un commit antiguo no prueba vigencia. Sin control actualizado, suspender la entrega. Reponer exige tres decisiones nuevas posteriores al retiro.
