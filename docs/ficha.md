# Ficha de una brecha

Astro genera `/brechas/{id}/` por cada incidente que entrega `getPublicRegistry()` al compilar. El identificador es estable aunque cambie el título. La ficha reúne las organizaciones y fuentes vinculadas por sus identificadores. Si el incidente deja de aparecer en la [proyección pública](registro.md), la siguiente compilación ya no genera esa página.

Para preparar el contenido, consulta la [pauta de redacción del registro](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#pauta-de-redacción).

## Cómo leerla

Al inicio puedes ver el resumen, las dudas pendientes, las recomendaciones y los antecedentes sobre el alcance. Despliega las secciones siguientes para consultar el fundamento del riesgo, el historial o las fuentes. Estos controles funcionan también sin JavaScript.

- La fecha del encabezado corresponde a la versión de la ficha, no al incidente. En la portada, los listados y la ficha se indica si ese día se publicó, se corrigió, se actualizó o se hicieron ambos cambios. Cada fuente lleva su propia fecha.
- Los enlaces numerados junto a los hechos, las categorías de datos y las cifras llevan a las fuentes originales que respaldan cada afirmación. Una solicitud de antecedentes solo acredita que se pidió información.
- Cada cifra conserva su unidad, territorio y precisión. Las cifras pueden superponerse. La falta de cifras no equivale a cero personas afectadas.
- La [evaluación editorial](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#cómo-asignamos-el-nivel) considera el posible daño para una persona y el grado de exposición. Una brecha verificada puede tener un riesgo indeterminado. En ese caso, la ficha explica qué falta aclarar.

### Fechas y cambios

La [demo](vista-previa.md) también permite explorar la cronología, las respuestas y las actuaciones oficiales. El [contrato de fichas v1](campos-registro.md) admite esos datos, pero el sitio todavía no los muestra en fichas de producción. La cronología de la demo muestra solo actos documentados. Cada fecha lleva su referencia. Si distintos documentos discrepan, puedes comparar las versiones. Para ordenar los actos se usan solo las fechas conocidas; los actos sin fecha conocida, con fechas en disputa o sin un período común se agrupan aparte. Dos actos en un mismo día no tienen un orden conocido por el solo hecho de aparecer uno antes que otro en la lista.

En las respuestas, identifica a la organización y distingue lo que anunció, lo que ejecutó y los resultados acreditados. Las actuaciones oficiales llevan su propio estado y respaldo. Desde un recurso puedes volver a la resolución impugnada en la misma ficha.

Antes del resumen se destaca la fecha, el tipo y el alcance del último cambio editorial incluido en la versión pública vigente. Si varios cambios comparten la fecha más reciente, se muestran juntos. Una corrección enmienda un error y una actualización incorpora nuevos antecedentes. Estas fechas corresponden a la edición de la ficha, no a los hechos.

Desde el destacado puedes abrir el historial editorial para consultar los motivos, del cambio más reciente al más antiguo, o visitar `/transparencia/` para conocer la [política editorial](transparencia.md). Si la versión pública no incluye cambios, se omiten el destacado y el historial.

## Revisión local

En la [vista previa aislada](vista-previa.md), abre `/brechas/demo-acceso/` para contrastar las cifras de Chile y del mundo. Usa el teclado para seguir una referencia hasta su fuente. En `/brechas/demo-respaldo/`, revisa el nombre largo de la organización, la falta de cifras y los motivos del riesgo indeterminado. Comprueba ambas fichas en pantallas angostas y anchas. `/brechas/demo-pendiente/` debe devolver 404.
