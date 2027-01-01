# Metodología de brechas.cl · 0.1

## Qué entendemos por riesgo

El **riesgo para las personas** es la posibilidad de que una brecha cause un perjuicio a una persona afectada, considerando la gravedad de ese perjuicio y la evidencia de exposición. Evaluamos el daño razonablemente previsible con los antecedentes públicos disponibles al momento de la revisión.

El nivel es una evaluación editorial. No expresa una probabilidad numérica, la cantidad de personas afectadas, la certeza de que ocurrió la brecha ni la responsabilidad de una organización. Una brecha verificada puede tener riesgo **indeterminado**.

## Cómo asignamos el nivel

Primero identificamos las categorías de datos comprometidas. Para cada escenario describimos qué daño podría sufrir una persona y cómo podría ocurrir. Justificamos cada eje con fuentes públicas originales. Usamos la intersección de la fila y la columna en esta matriz:

| Gravedad del daño | Exposición contenida | Exposición posible | Exposición confirmada |
| --- | --- | --- | --- |
| Limitada | Bajo | Medio | Medio |
| Considerable | Medio | Medio | Alto |
| Grave | Medio | Alto | Crítico |

**Indeterminado** queda fuera de la escala. Lo usamos si desconocemos las categorías de datos o no podemos justificar alguno de los dos ejes, incluso por contradicciones pendientes de resolver. Indicamos qué falta. No reemplazamos un antecedente desconocido por el valor más bajo.

- **Bajo:** daño limitado y contención demostrada.
- **Medio:** daño limitado con exposición posible o confirmada, daño considerable con exposición contenida o posible, o daño grave con exposición contenida.
- **Alto:** daño grave con exposición posible o daño considerable con exposición confirmada.
- **Crítico:** daño grave con exposición confirmada, aunque todavía no haya denuncias de perjuicios.

### 1. Gravedad del daño

Consideramos la sensibilidad de los datos, la posibilidad de identificar a alguien al combinarlos, las circunstancias de las personas afectadas y lo difícil que sería reparar el daño. Elegimos la consecuencia más grave que tenga sustento, sin suponer el peor desenlace imaginable.

- **Limitada:** molestia pasajera que no requiere medidas importantes para remediarla, como recibir comunicaciones no solicitadas.
- **Considerable:** perjuicio que exige tiempo, dinero o gestiones para revertirlo, como recuperar el acceso a una cuenta o disputar un cobro.
- **Grave:** peligro para la integridad física, discriminación, pérdida de medios de subsistencia o daño duradero o difícil de revertir, como la pérdida de confidencialidad de antecedentes íntimos identificables.

### 2. Evidencia de exposición

Un editor identifica cada vía de exposición documentada para el mismo escenario. Registra su evaluación vigente, la justifica y cita una fuente original. Si acredita que una vía quedó contenida, actualiza esa evaluación en vez de agregar una medida aislada. Aplicamos la primera condición que se cumpla, sin importar el orden de los antecedentes:

1. **Confirmada:** se acreditó que un tercero no autorizado accedió a datos utilizables, que estos se difundieron públicamente o que hubo uso indebido o daño efectivo. Una medida posterior no borra lo ocurrido.
2. **Posible:** queda al menos una vía concreta por la que un tercero pudo acceder a los datos o causar el daño, sin acreditar que ocurrió ni que se impidió. Contener otras vías no reduce el nivel. La mera falta de información no demuestra esa posibilidad.
3. **Contenida:** hay al menos una vía documentada y se acreditó la contención de **todas**. Para cada una, una protección efectiva impidió el acceso a datos utilizables o interrumpió la vía de daño antes de que se concretara. No basta anunciar medidas ni señalar que no se han recibido denuncias.

Si ninguna condición tiene sustento, la exposición se desconoce. Si las fuentes se contradicen sobre una misma vía y la diferencia puede cambiar el nivel, el editor debe registrar la contradicción pendiente para dejar el riesgo indeterminado. La evaluación automática no distingue entre vías a partir de sus descripciones.

### 3. Decisión editorial

Si hay varios escenarios, un editor evalúa cada uno por separado y registra el que da el nivel más alto sustentado. No combinamos la gravedad para un grupo con la exposición de otro. Indicamos solo las categorías de datos del escenario elegido. Si solo conocemos las de otro grupo, dejamos la lista vacía y el riesgo indeterminado. También lo dejamos indeterminado si una duda pendiente puede cambiar el nivel y no podemos resolverla. Reevaluamos cuando cambian los antecedentes.

Conservamos también la evidencia de exposición de otros escenarios del incidente. El editor indica a qué escenario corresponde cada observación y explica a qué grupo o datos se refiere, sin identificar a las personas. Si la exposición está confirmada, cuenta al contrastar una negación de la brecha. No la usamos para calcular el nivel del escenario elegido.

Si el escenario elegido da riesgo bajo y hay otro con exposición posible o confirmada, el riesgo queda **indeterminado** hasta revisar la selección: incluso con daño limitado, ese otro escenario daría al menos riesgo medio. Para comparar los demás niveles hay que conocer la gravedad del daño en cada escenario. Esa evaluación le corresponde al editor.

**Ejemplo sintético: recuperación de una cuenta.** Tener que recuperar el acceso a una cuenta es un daño considerable. Si la exposición es posible, el riesgo es medio. Si se acredita que un tercero accedió sin autorización a datos utilizables, sube a alto. Si sabemos qué datos se comprometieron, pero seguimos sin antecedentes sobre la vía de acceso, el riesgo queda indeterminado.

**Ejemplo sintético: dos versiones sobre un mismo enlace.** Un informe señala que se bloqueó el único enlace al archivo antes de que alguien pudiera usarlo. Otro indica que un tercero sin autorización descargó el archivo por ese mismo enlace. Si el daño previsto es tener que disputar un cobro, el riesgo sería medio con la exposición contenida y alto con la exposición confirmada. Hasta aclarar la contradicción, el riesgo queda indeterminado.

## Qué casos consideramos en Chile

Consideramos brecha de datos personales la pérdida, destrucción, alteración, divulgación o acceso no autorizado a esos datos a raíz de un incidente de seguridad. Exigimos evidencia de dos hechos distintos: que ocurrió la brecha y que afectó a personas en Chile. La sede de la organización no prueba ni descarta el vínculo. Aplicamos la misma regla a entidades públicas y privadas.

### Identidad de las fuentes

Asignamos un identificador y un solo tipo a cada documento. Si lo citamos varias veces, reutilizamos su identificador. Registramos emisor, título, enlace público y fecha de publicación.

- **Original:** documenta hechos de primera mano, por ejemplo, un comunicado de la entidad afectada o conclusiones de una investigación. Solo acredita lo que establece expresamente.
- **Secundaria:** reproduce o interpreta antecedentes de otra fuente. Puede advertir una contradicción, pero no reemplaza la fuente original.
- **Solicitud de antecedentes:** un oficio de este tipo solo acredita la solicitud. No demuestra la brecha, su impacto ni una sanción. Una sanción requiere una fuente propia.

El equipo editorial comprueba qué hechos documenta la fuente de primera mano. Si un comunicado confirma la brecha pero solo cita una noticia sobre su impacto en Chile, registramos el comunicado para la brecha y la noticia como fuente secundaria para el impacto. Si no podemos consultar la noticia, omitimos esa referencia. En ambos casos falta una fuente original para el impacto local.

El equipo comprueba que cada documento esté disponible al momento de la revisión. El esquema solo comprueba que la fecha de publicación sea una fecha válida.

La identidad del documento la establece el equipo editorial, no la dirección web. Conservamos el enlace citado. Comparamos las direcciones con el analizador de URL del navegador, sin consultar la red. Si la misma dirección aparece con identificadores distintos, comprobamos si se declararon tipos de fuente incompatibles o versiones distintas del documento. En esa comparación omitimos:

- Solo en la consulta anterior al fragmento `#`, parámetros habituales de seguimiento (`gclid`, `fbclid`, `msclkid` y `utm_` seguido de letras ASCII, números, `-` o `_`) y campos vacíos entre separadores `&` o al final de la consulta. Un parámetro sin valor, como `id=`, sí se conserva.
- Anclas de sección que empiezan con una letra, con prefijo opcional de guion bajo o número y separador (`#resolución`, `#_Toc123`, `#2-resolucion`). Admiten letras, tildes, números, puntos, guiones y guiones bajos. Conservamos los fragmentos exclusivamente numéricos porque podrían identificar recursos.
- Controles numéricos de página y ampliación, solos o juntos en cualquier orden (`#page=2&zoom=100`, `#zoom=125,0,-10&page=2`). La ampliación puede incluir coordenadas de lectura. Para reconocer estos controles ignoramos los campos vacíos entre separadores `&` o al final. Conservamos los controles repetidos o acompañados de otros parámetros. También omitimos los destacados de texto (`:~:text=…`), incluso después de una sección.

Para reconocer nombres de parámetros de seguimiento, anclas simples y referencias de página, los decodificamos una sola vez. No interpretamos `=` ni `&` codificados como separadores. Conservamos los demás parámetros con su orden, repeticiones y codificación, y los fragmentos que seleccionan recursos, como `#/documentos/2` o `#id=2`. La aplicación define el significado de sus parámetros dentro del fragmento, por lo que el editor debe cotejar incluso los que parecen de seguimiento.

Así, citar otra página de un oficio no lo convierte en evidencia original. La comparación de direcciones no sigue redirecciones ni permite saber si dos documentos son copias o si su contenido corresponde a la versión declarada. Una aplicación incluso podría usar un ancla simple para seleccionar otro documento. Un editor debe cotejar el contenido, resolver las dudas de identidad y precisar qué hecho respalda o contradice cada fuente.

**Privacidad de los enlaces.** Antes de incorporar una fuente al repositorio, un editor debe obtener un enlace público sin identificadores de seguimiento. La comparación de direcciones no limpia la cita. Rechazamos credenciales en la dirección y nombres habituales de parámetros de autenticación, sesión o firma temporal, como `access_token`, `X-Access-Token`, `oauth_token_secret`, `sig` y `X-Amz-Signature`.

Revisamos la consulta, los parámetros de ruta como `;jsessionid=…` y los del fragmento, incluidas rutas como `#/documentos/2?…`. Para este control consideramos tanto `&` como `;` separadores de parámetros. Decodificamos los nombres una vez y no distinguimos mayúsculas de minúsculas. Este filtro no reconoce todos los formatos ni identifica datos personales en rutas o valores. Antes de guardar el enlace en Git, un editor debe inspeccionar la dirección completa y descartar cualquier enlace privado, sensible o de acceso temporal.

Para las categorías de datos, las cifras y cada eje de riesgo citamos fuentes originales.

### Alcance de las cifras

Distinguimos personas de registros y cifras confirmadas de estimaciones. Para cada cifra indicamos si corresponde a **Chile**, al **mundo**, a **otro territorio** (con el nombre que usa la fuente) o a un **ámbito desconocido**. Si conocemos la cantidad pero no su alcance, la registramos con ámbito desconocido. Si desconocemos la cantidad, la omitimos; no equivale a cero.

Solo atribuimos a Chile una cifra que la fuente desglosa expresamente para el país. En ese caso usamos la opción Chile, nunca «otro territorio». El registro rechaza los nombres Chile y República de Chile y los códigos CL y CHL en ese campo. Para esa comparación solo considera letras y números, sin distinguir mayúsculas ni tildes. El editor debe comprobar las demás denominaciones y los nombres con anotaciones o símbolos que puedan leerse como letras. Una cifra mundial o regional no demuestra por sí sola que haya personas afectadas en Chile. El alcance y el volumen no cambian el riesgo individual.

Una cifra no sustituye la evidencia de ninguno de los dos hechos. Si una fuente respalda el impacto en Chile y hay una cifra confirmada de **cero personas en Chile**, el caso queda **en revisión**. Lo mismo ocurre si una fuente niega ese impacto y la cifra confirmada de personas en Chile es positiva. Esta alerta no se aplica a registros, estimaciones ni otros ámbitos geográficos.

Solo hay contradicción si coinciden la población, el alcance y el período. Por ejemplo, cero personas afectadas en una sucursal no descarta afectados en el resto del país. Como el esquema no identifica grupos ni períodos, la alerta obliga a cotejar las fuentes, incluso si ya hubo una confirmación editorial. El editor también debe revisar si los subtotales son compatibles con el total: que aparezcan en un mismo documento no garantiza que sean comparables. Si una cifra parcial no se puede representar sin perder ese contexto, la omitimos y explicamos su alcance en el resumen. No inventamos un total ni una fecha para resolver la diferencia.

**Ejemplo sintético:** si una fuente informa 12.000.000 de personas afectadas en el mundo, 850.000 en América Latina y 32.000 en Chile, presentamos las tres cifras por separado. No las sumamos: una misma persona puede estar incluida en las tres. Tampoco sumamos personas con registros ni estimaciones con cifras confirmadas.

## Verificación y revisión humana

Aplicamos estas reglas en orden:

1. **Excluido** si el equipo editorial descarta el caso.
2. **En revisión** si las fuentes se contradicen sobre alguno de los dos hechos o si una cifra alerta de una posible contradicción sobre el impacto en Chile. Si una fuente niega la brecha, tanto la exposición confirmada como el respaldo al impacto local son motivos para revisar esa negación. Una solicitud de antecedentes no cuenta a favor ni en contra.
3. **Excluido** si una fuente original descarta alguno de los hechos.
4. **Sin verificar** si falta una fuente original que respalde cada hecho. Los rumores quedan fuera del registro.
5. **En revisión** si ambos hechos tienen respaldo y falta la confirmación de un editor humano. Solo con esa confirmación queda **verificado**.

Ni la exposición confirmada ni una afirmación de impacto local reemplazan la evidencia de la brecha. El nivel de riesgo no determina la verificación.

La decisión editorial solo rige para la versión revisada. Si cambia la huella de la ficha, que incluye las organizaciones vinculadas y las fuentes citadas, la revisión queda pendiente. El equipo debe [comprobar los cambios y registrar la decisión sobre la nueva versión](registro.md#cómo-registrar-o-renovar-la-revisión-editorial).

## Cronología, respuestas y actuaciones oficiales

Distinguimos cuándo ocurrió la brecha, cuándo se detectó y cuándo se informó a la autoridad, a las personas afectadas o al público. Conservamos la precisión de cada fuente. Si dos documentos dan fechas incompatibles para un mismo hecho, mostramos ambas con sus referencias. El tiempo transcurrido entre publicaciones no demuestra por sí solo un incumplimiento.

Atribuimos cada respuesta a la organización que la dio. Un anuncio no prueba que se haya ejecutado una medida ni que haya dado resultado. La falta de un comunicado público tampoco demuestra que la organización no haya actuado.

Registramos por separado las actuaciones de autoridades y tribunales. Un oficio de solicitud de antecedentes no demuestra una infracción. Una investigación puede cerrarse sin sanción. Solo presentamos una sanción como firme si una fuente original acredita su firmeza. Para cambiar la verificación o el riesgo, revisamos la evidencia de cada hecho y los factores de daño y exposición.

La fecha de publicación de la ficha corresponde a la versión que estás leyendo. Su historial distingue los errores que corregimos de los cambios por nuevos antecedentes. Explicamos cuándo, qué y por qué cambió sin repetir información retirada.

## Privacidad y autorización para publicar

Ni la verificación del caso ni el nivel de riesgo autorizan la publicación. Una vez confirmados los hechos, un editor debe aprobar la revisión de privacidad. Luego, quien se encarga de publicar debe comprobar ambas revisiones y autorizar expresamente la publicación de esa misma versión de la ficha. Registramos las tres decisiones humanas por separado, aunque las tome la misma persona.

Antes de publicar, un editor debe revisar las fuentes, la evaluación de riesgo y la posibilidad de identificar personas incluso por combinación de datos. Omitimos identidades, muestras, credenciales y enlaces a filtraciones. Si no podemos proteger a las personas, detenemos la publicación.

El riesgo indeterminado no impide por sí solo publicar la ficha. En ese caso, explicamos los motivos de la incertidumbre.

La [carta fundacional](fundamentos.md) define las responsabilidades del equipo. La autorización de cada ficha y la [apertura del sitio](repositorio.md#condiciones-de-apertura) se deciden por separado.
