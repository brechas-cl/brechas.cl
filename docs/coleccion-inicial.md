# Cómo seleccionar la colección inicial

**Borrador para revisión de Edición.** Cuenta incidentes distintos, no documentos ni organizaciones. La selección depende de la evidencia pública disponible y del período elegido. No mide la incidencia nacional ni permite comparar la seguridad de distintos sectores.

## De la propuesta a la selección

Para iniciar una [investigación abierta](roadmap.md#investigación-abierta), basta con que una noticia o un antecedente histórico aporte indicios de un posible impacto en personas en Chile. Para incorporar una ficha a la colección, los mantenedores deben comprobar ese impacto en fuentes públicas originales y aplicar los criterios de esta guía.

La [propuesta pública de una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr) puede preceder a la validación oficial. Para integrar cada versión en registro se requiere [habilitación para abrir expedientes](investigacion-privada.md#antes-de-abrir-un-expediente-real) y cumplir el [contrato v3](architecture/decisions/0012-production-cards.md). Mantén los expedientes y deliberaciones internas fuera de Git y GitHub. Usa únicamente datos sintéticos en los ensayos del software.

### Qué normativa contrastar

Verifica la versión de cada norma aplicable al momento de los hechos y la que rige al tratar y publicar información. Revisa las modificaciones, las disposiciones transitorias y las reglas sectoriales. Estas referencias, comprobadas al 29 de diciembre de 2026, orientan la revisión jurídica:

- **Datos personales.** La [Ley 19.628](https://www.bcn.cl/leychile/navegar?idNorma=141599), publicada el 28 de agosto de 1999, sigue vigente con sus modificaciones. Su artículo primero transitorio estableció un plazo general de 60 días y uno de un año para el artículo 22.
- **Reforma de protección de datos.** El artículo único, número 2, de la [Ley 21.855](https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf) fijó para el **15 de octubre de 2027** la entrada en vigencia de las modificaciones de los artículos primero, segundo y tercero permanentes de la [Ley 21.719](https://www.bcn.cl/leychile/navegar?idNorma=1209272). Comprueba por separado las disposiciones de implementación institucional.
- **Ciberseguridad.** La [Ley 21.663](https://www.bcn.cl/leychile/navegar?idNorma=1202434) rige en general desde el 1 de enero de 2025. Sus artículos 5, 8 y 9 y su título VII rigen desde el 1 de marzo de 2025, según el artículo 2 del [DFL 1-21.663](https://www.diariooficial.interior.gob.cl/publicaciones/2024/12/24/44032/01/2588834.pdf). Antes de describir un deber de reporte, verifica a quiénes alcanza y qué hechos cubre. La vigencia de una norma no prueba un incumplimiento.

## Qué cuenta para la colección

1. **Identifica el incidente.** Compara el período, el origen de la exposición y los sistemas afectados. Si varias organizaciones participan en el mismo hecho, prepara una sola ficha y documenta el vínculo y la respuesta de cada una. Una republicación, un oficio, una demanda o una actualización no suman otro incidente. Abre otra ficha solo si las fuentes originales acreditan un hecho independiente. Si hay dudas, no lo cuentes por separado.
2. **Selecciona por ocurrencia.** Prioriza 2025 y 2026. No sustituyas la fecha del hecho por la detección, la divulgación, la incorporación al registro ni una actualización. Para 2024, la única excepción, exige evidencia sólida de ambos hechos indicados abajo y seguimiento posterior documentado. Justifica por escrito qué aporta ese seguimiento para entender el impacto en Chile o las medidas que pueden tomar las personas. Una nueva mención no basta.
3. **Conserva la precisión.** Basta el año si permite decidir. No completes días ni meses. Señala las aproximaciones y conserva las fechas incompatibles con sus fuentes según las [reglas de cronología](registro.md#fechas-respuestas-y-actuaciones). Si todas las fechas posibles caen en 2025–2026, puedes seguir sin elegir una. Si se desconoce el año o la discrepancia cambia la admisión o la exigencia de una excepción, deja la selección pendiente.

## Qué debe acreditar la evidencia

Identifica al menos una organización y comprueba **dos hechos por separado**: ocurrió una brecha de datos personales y afectó a personas en Chile. Usa el [catálogo de fuentes](catalogo-fuentes.md) para localizar los documentos. Vincula a cada hecho una fuente pública original que lo acredite de primera mano. Un mismo documento puede respaldar ambos. La sede de la organización y las cifras mundiales no prueban el impacto local.

- **Verificación.** Registra también las refutaciones. Aplica en orden la [metodología de verificación](metodologia.md#verificación-y-revisión-humana). No cuentes una ficha sin verificar, en revisión o excluida. Separa las hipótesis de los hechos. Sustenta las categorías de datos, el daño y la exposición con fuentes originales. Si el riesgo es indeterminado, explica por qué; eso por sí solo no excluye la ficha.
- **Actuaciones.** Distingue anuncios, medidas ejecutadas y resultados acreditados. Un oficio de solicitud solo acredita que se pidieron antecedentes. Una demanda o investigación no establece responsabilidad. Cita la fuente original de cada resolución, recurso o sanción y comprueba su estado antes de atribuir responsabilidad o afirmar que una sanción está firme.
- **Cifras.** Cita el original e indica unidad, territorio y grado de certeza. Distingue personas de registros y estimaciones de cifras confirmadas. No sumes grupos superpuestos ni extrapoles un total para Chile. Omite cantidades desconocidas; no equivalen a cero. Si hay discrepancias, coteja población, período y territorio antes de decidir.

## Cómo ensayar la selección

Aplica los criterios a los [ejemplos ficticios](../tests/fixtures/demo.json). En `demo-acceso`, comprueba si la discrepancia sobre la detección impide determinar el año de ocurrencia. En `demo-respaldo`, comprueba si se conoce ese año sin recurrir a la fecha del oficio ni a la de la ficha. Una brecha puede estar verificada y seguir pendiente de admisión.

Edición debe acordar los criterios de admisión. Para preparar el texto, consulta la [pauta de redacción del registro](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#pauta-de-redacción).

## Cuándo contar una ficha para abrir

Revisa los enlaces completos y el riesgo de identificar a alguien al cruzar fichas, fuentes y descargas. Omite datos personales, muestras, credenciales y enlaces a filtraciones. Si persiste el riesgo, detén la publicación.

Exige para la misma versión las [tres decisiones humanas](registro.md#cómo-registrar-o-renovar-la-revisión-editorial), en orden: confirmación editorial, aprobación de privacidad y autorización de publicación. La conservación permanente en el registro público requiere permiso adicional. Si cambia una fuente compartida, revisa todas las fichas que la citan. Renueva las tres decisiones por cada versión nueva.

**Aplaza la apertura** si falta alguna de las [tres guías](politica-guias.md) vigentes y autorizadas o si hay menos de dos fichas autorizadas de incidentes distintos. Antes de decidir, vuelve a comprobar fuentes, permisos y salidas públicas. Cumplir el mínimo no sustituye la decisión humana de apertura.

Después de abrir, [retira de inmediato](registro.md#cómo-retirar-la-autorización) ante una exposición personal o pérdida de autorización, aunque no quede ninguna ficha. No esperes reemplazos. Para reponer una ficha, exige tres decisiones nuevas, incluso si el contenido no cambió.
