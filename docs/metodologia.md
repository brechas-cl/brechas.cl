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

Si ninguna condición tiene sustento, la exposición se desconoce. Si las fuentes se contradicen sobre la eficacia de una medida y la diferencia puede cambiar el nivel, dejamos el riesgo indeterminado hasta resolverla.

### 3. Decisión editorial

Si hay varios escenarios, un editor evalúa cada uno por separado y registra el que da el nivel más alto sustentado. No combinamos la gravedad para un grupo con la exposición de otro. Si una duda pendiente puede cambiar el nivel y no podemos resolverla, lo dejamos indeterminado. Reevaluamos cuando cambian los antecedentes.

**Ejemplo sintético:** si la consecuencia previsible es tener que recuperar una cuenta, la gravedad es considerable. Con una vía de acceso documentada, el riesgo es medio. Si se acredita acceso no autorizado a los datos utilizables, sube a alto. Si solo se sabe que hubo una brecha, sin antecedentes sobre la vía de acceso, es indeterminado.

## Qué casos consideramos

Consideramos brecha de datos personales la pérdida, destrucción, alteración, divulgación o acceso no autorizado a esos datos a raíz de un incidente de seguridad. Exigimos evidencia de dos hechos distintos: que ocurrió la brecha y que afectó a personas en Chile. La sede de la organización no prueba ni descarta el vínculo. Aplicamos la misma regla a entidades públicas y privadas.

### Identidad de las fuentes

Asignamos un identificador y un solo tipo a cada documento. Si lo citamos varias veces, reutilizamos su identificador. Registramos emisor, título, enlace público y fecha de publicación.

- **Original:** documenta hechos de primera mano, por ejemplo, un comunicado de la entidad afectada o conclusiones de una investigación. Solo acredita lo que establece expresamente.
- **Secundaria:** reproduce o interpreta antecedentes de otra fuente. Puede advertir una contradicción, pero no reemplaza la fuente original.
- **Solicitud de antecedentes:** un oficio de este tipo solo acredita la solicitud. No demuestra la brecha, su impacto ni una sanción. Una sanción requiere una fuente propia.

Conservamos el enlace citado. Solo para detectar tipos incompatibles entre identificadores distintos, comparamos las direcciones sin parámetros de seguimiento habituales (`utm_*`, `gclid`, `fbclid`, `msclkid`) ni referencias a páginas, secciones simples o texto destacado. Así, citar otra página de un oficio no lo convierte en evidencia original. Mantenemos la ruta, los demás parámetros en su orden original y los fragmentos que parecen rutas o parámetros, porque pueden identificar documentos distintos.

Esta comparación local no sigue redirecciones ni reconoce todas las copias o versiones. Incluso un ancla simple podría seleccionar otro documento. Un editor debe cotejar el contenido, resolver coincidencias dudosas e identificar copias aunque cambie el enlace. También debe indicar qué hecho respalda o contradice cada fuente y revisar que el enlace completo no exponga información privada. El esquema solo detecta credenciales de usuario y algunos parámetros habituales de acceso.

Para las categorías de datos, las cifras y cada eje de riesgo citamos fuentes originales.

### Alcance de las cifras

Distinguimos personas de registros y cifras confirmadas de estimaciones. Para cada cifra indicamos si corresponde a **Chile**, al **mundo**, a **otro territorio** (con el nombre que usa la fuente) o a un **ámbito desconocido**. Si conocemos la cantidad pero no su alcance, la registramos con ámbito desconocido. Si desconocemos la cantidad, la omitimos; no equivale a cero.

Solo atribuimos a Chile una cifra que la fuente desglosa expresamente para el país. Una cifra mundial o regional no demuestra por sí sola que haya personas afectadas en Chile. El alcance y el volumen no cambian el riesgo individual.

**Ejemplo sintético:** si una fuente informa 12.000.000 de personas afectadas en el mundo, 850.000 en América Latina y 32.000 en Chile, presentamos las tres cifras por separado. No las sumamos: una misma persona puede estar incluida en las tres. Tampoco sumamos personas con registros ni estimaciones con cifras confirmadas.

## Verificación y revisión humana

Aplicamos estas reglas en orden:

1. **Excluido** si el equipo editorial descarta el caso.
2. **En revisión** si hay fuentes que se contradicen sobre alguno de los dos hechos. Una solicitud de antecedentes no cuenta a favor ni en contra.
3. **Excluido** si una fuente original descarta alguno de los hechos.
4. **Sin verificar** si falta una fuente original que respalde cada hecho. Los rumores quedan fuera del registro.
5. **En revisión** si ambos hechos tienen respaldo y falta la confirmación de un editor humano. Solo con esa confirmación queda **verificado**.

Si cambian antecedentes que pueden afectar la decisión, el equipo debe volver a revisar el caso. El registro todavía no invalida por sí solo una confirmación anterior.

La verificación no autoriza la publicación. Antes de publicar, un editor debe revisar las fuentes, la evaluación de riesgo y la posibilidad de identificar personas incluso por combinación de datos. Omitimos identidades, muestras, credenciales y enlaces a filtraciones. Si no podemos proteger a las personas, detenemos la publicación.

En esta etapa solo usamos casos sintéticos en las pruebas. Siguen vigentes los requisitos previos a la primera publicación de la [hoja de ruta](roadmap.md) y la [carta fundacional](fundamentos.md).
