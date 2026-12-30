# Intercambio v2 para el ensayo local

Usa solo datos ficticios en un espacio privado y temporal fuera de Git. El intercambio incluye textos y enlaces de la proyección pública. No subas el archivo a Git ni lo guardes en registros de ejecución o artefactos permanentes. Descártalo al terminar. El ensayo no exige retención indefinida ni habilita la difusión. La [adquisición del registro](adquisicion.md) usa un contrato separado.

En `scripts/editorial/exchange.ts`, `encodeExchange(registry, transparency, generatedAt?)` recibe las dos proyecciones públicas y devuelve un texto JSON compacto. Usa UTF-8 sin marca inicial ni salto de línea final. El esquema fija el orden de las claves y conserva el orden de las listas. `decodeExchange(text, generatedAt?)` valida la versión, la estructura y las relaciones, y exige que la nueva serialización coincida exactamente con el texto recibido. Rechaza incluso claves repetidas, espacios adicionales y escapes equivalentes.

Durante el ensayo, pasa el mismo `generatedAt` del reloj de sesión a ambas funciones y a `createRenderer().render(text, generatedAt?)`. Usa una cadena UTC con segundos y sin fracciones, por ejemplo `2025-02-01T00:00:00Z`. El instante determina el día de publicación permitido, el mes de validación y la fecha de generación de RSS y Atom. No se guarda en el JSON. Fuera de la sesión, si lo omites, cada llamada usa la hora actual de `generationTime()`.

Tanto al generar como al leer el intercambio se rechaza la propuesta completa si alguna ficha tiene una fecha editorial (`publishedOn`) posterior al día UTC de generación. Se puede volver a intentar desde las 00:00 UTC de la fecha indicada, siempre que las tres decisiones sigan vigentes.

Cada ficha incluye las afirmaciones públicas de `facts` con su fuente original, sin el expediente de evidencia, las decisiones ni los ciclos. Los avisos incluyen solo tipo y mes. Si dos eventos distintos y aprobados generan el mismo aviso, el codificador lo emite una sola vez. Un aviso no indica cuántos eventos hubo. Se rechazan los avisos futuros. El indicador anual requiere al menos cinco casos, se admite desde febrero del año siguiente según el reloj UTC y no puede coincidir con avisos del mismo año.

El codificador valida todos los campos antes de eliminar repeticiones en una copia de las proyecciones. Conserva la primera aparición de cada aviso y, dentro de cada ficha, de cada par de afirmación y fuente, cifra, categoría de datos, recomendación, hito completo, respuesta, cambio y motivo de riesgo indeterminado. Compara el contenido completo: conserva fuentes distintas para una misma afirmación y cifras discrepantes. No resuelve identificadores repetidos ni omite campos no permitidos. El decodificador rechaza las repeticiones en esas listas si ya vienen en el JSON v2.

Un intercambio válido no acredita su origen. Antes de usarlo en el sitio temporal, el coordinador debe comprobar la autorización vigente, el historial de divulgación y el riesgo de inferencia, y comparar los bytes recibidos con los que generan las proyecciones autorizadas. Si algo falla, descarta la propuesta.

Para probar el contrato con la demo ficticia y el registro vacío, ejecuta `pnpm exec vitest run tests/exchange.test.ts`.
