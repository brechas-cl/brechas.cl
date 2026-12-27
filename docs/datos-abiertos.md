# Política de datos abiertos · v1

Política y licencia aprobadas por la persona responsable del proyecto para la versión 0.4.0 (seguimiento en [#23](https://github.com/brechas-cl/brechas.cl/issues/23)). La aprobación abarca descargas, estadísticas y suscripciones. No autoriza ningún caso ni reemplaza la revisión jurídica previa a incorporar casos. El registro de producción sigue vacío.

## Qué se puede difundir

Solo se consideran las versiones vigentes de fichas autorizadas. La revisión de privacidad debe cubrir expresamente todas las salidas y su combinación con otras bases y descargas previas. Si la combinación permite identificar a alguien, se omite el detalle de la ficha y se repite su revisión o se retira la versión completa. Ni un umbral ni el hecho de que una fuente sea pública bastan para descartar ese riesgo.

- **Incidentes JSON y CSV:** identificador, fecha de publicación de la versión, nivel de riesgo, identificadores de organizaciones y fuentes, categorías de datos y cifras con su unidad, precisión, ámbito y referencia. Para reducir el riesgo en grupos pequeños se omiten las cifras menores de cinco y los nombres de territorios específicos. Una lista vacía no significa cero.
- **Organizaciones JSON:** identificador, nombre institucional y sector de entidades vinculadas. **Fuentes JSON:** identificador, tipo y fecha de publicación de documentos citados. Las referencias se consultan en la ficha. **Metadatos:** versión del contrato y de la metodología, enlaces, condiciones de uso y recuentos.
- **Estadísticas:** recuentos de fichas por año de publicación de la versión, sector, categoría y riesgo; tiempos solo entre hechos comparables. Se omite el desglose completo si una celda representa de una a cuatro fichas, para evitar que se reconstruya por diferencia. No se ofrecen cruces ni filtros de grupos pequeños. No se suman cifras de personas.
- **RSS y Atom:** identificador, enlace a la ficha, título editorial, fecha de la versión y tipo de cambio cuando consta. Se omiten el texto de la corrección y la versión anterior. No se guardan suscriptores.

Se excluyen los demás campos. En particular, no se distribuyen datos de víctimas, documentos de terceros, solicitudes privadas, notas, fundamentos de las decisiones, nombres de revisores ni huellas internas. No se admiten identificadores que codifiquen datos personales.

## Condiciones de reutilización

El código está bajo [MIT](../LICENSE). Se aplica [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es) solo a los derechos que el proyecto tenga sobre la selección y organización de los metadatos propios. Al reutilizarlos, indicar «brechas.cl», enlazar el registro y la licencia e identificar las modificaciones. Los textos editoriales, la identidad visual y el material de terceros quedan fuera de esta licencia. No se presupone titularidad sobre hechos, nombres, fuentes o documentos citados. Consultar las condiciones de cada titular.

## Revisión y retiro

1. Comprobar, con la versión exacta a publicar, si una fecha, territorio, entidad, categoría, cifra o su combinación permite individualizar personas. Comparar también con fichas relacionadas, fuentes externas, totales y versiones anteriores. Ante dudas, detener la publicación. No guardar el análisis privado en Git.
2. Ante una solicitud de corrección, aplicar el [retiro preventivo](registro.md), revisar las dependencias y renovar las tres decisiones sobre la versión corregida. No publicar el dato retirado en el historial ni en los avisos.
3. Recompilar desde el registro vigente, comprobar fichas, búsquedas, tablas, archivos y ambos canales de suscripción, reemplazar la salida completa y purgar las cachés controladas por el proyecto. Las copias descargadas por terceros pueden persistir. Se recomienda reemplazar cada conjunto anterior en vez de acumular registros.
4. Probar el retiro y la regeneración con marcadores ficticios. Cualquier ampliación de campos, cambio de licencia o nuevo tratamiento requiere volver a evaluar la política.
