# Avisos y balance anual

`projectTransparency(input: DisclosureInput): PublicTransparency` ensaya una proyección en memoria. Es independiente de `PublicRegistry`, los datos v1, las descargas y las suscripciones. Solo el resultado tiene formato público.

El equipo editorial y el de privacidad deben aprobar por separado la misma revisión, la modalidad y la conservación permanente. Un aviso puede seguir circulando después de retirar una ficha. Antes de autorizarlo hay que evaluar si su fecha, tipo o combinación con otros antecedentes permite identificar a alguien.

- **Avisos (`notice`).** Se compara el evento exacto, su tipo y el mes (`YYYY-MM`) con ambas decisiones. Solo se muestra el tipo de cambio y el mes, hasta `currentMonth`. Se excluyen los eventos duplicados, pendientes, restringidos y preventivos. Un retiro exige un evento definitivo explícito. La ausencia de una ficha no basta.
- **Balance (`indicator`).** Se acepta un solo año calendario cerrado, a partir de febrero del año siguiente. Se cuenta una vez cada ficha del conjunto anual autorizado, sin desgloses. Se exige la misma lista ordenada en ambas decisiones y se suprime el balance si hay duplicados o menos de cinco fichas. `null` significa que no se divulga una cifra, nunca que el total sea cero.

El umbral por sí solo no protege la privacidad. Se suprime el balance si hay avisos del mismo año, si ya se divulgó otro balance o si se desconoce el historial. La revisión humana debe descartar cruces con otras publicaciones, comparaciones por diferencia y solapamientos antes de marcar `inferenceRisk` como `cleared`.

La función no mantiene historial ni autentica a quienes revisan. Quien la invoca debe aportar el mes vigente, decisiones independientes e inmutables, identificadores canónicos, el conjunto anual completo de fichas habilitadas y el historial de divulgación (`priorBalances`). Si cambia el conjunto o el contexto de riesgo, corresponde una nueva revisión. Los antecedentes privados no se envían al sitio.
