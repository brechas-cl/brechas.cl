# Avisos y balance anual

`projectTransparency(input: DisclosureInput): PublicTransparency` ensaya una proyección en memoria. Es independiente de `PublicRegistry`, los datos v1, las descargas y las suscripciones. Solo el resultado tiene formato público.

El equipo editorial y el de privacidad deben aprobar por separado la misma revisión, la modalidad y la conservación permanente. Un aviso puede seguir circulando después de retirar una ficha. Antes de autorizarlo hay que evaluar si su fecha, tipo o combinación con otros antecedentes permite identificar a alguien.

- **Avisos (`notice`).** Se compara el evento exacto, su tipo y el mes (`YYYY-MM`) con ambas decisiones. Solo se muestra el tipo de cambio y el mes, hasta `currentMonth`. Se excluyen los eventos duplicados, pendientes, restringidos y preventivos. Un retiro exige un evento definitivo explícito. La ausencia de una ficha no basta.
- **Balance (`indicator`).** Se acepta un solo año calendario cerrado, a partir de febrero del año siguiente. Se cuenta una vez cada ficha del conjunto anual autorizado, sin desgloses. Se exige la misma lista ordenada en ambas decisiones y se suprime el balance si hay duplicados o menos de cinco fichas. `null` significa que no se divulga una cifra, nunca que el total sea cero.

## Historial entre lotes

Antes de cada lote, quien invoca la función debe actualizar `historyByPeriod` con las divulgaciones permanentes de los lotes anteriores. Para cada año (`YYYY`) basta un estado, sin identificadores, fechas exactas ni cantidades. Se usa el año del mes del aviso o el período del balance, aunque se publiquen más tarde.

- `none`: se confirmó que no hubo avisos ni balance. Si el lote contiene avisos autorizados de ese año, se publican los avisos y se omite el balance.
- `notices`: solo hubo avisos. Se admiten más avisos, pero se omite el balance aunque el lote actual no incluya avisos.
- `balance`: ya se publicó el balance. Se omiten tanto los avisos posteriores de ese año como un nuevo balance del período.
- `unknown`: no se puede confirmar el historial. Se omiten ambas modalidades para ese año. Lo mismo ocurre si falta el historial, falta el año o su estado no es válido.

El umbral por sí solo no protege la privacidad. Para divulgar un balance, el año candidato debe figurar como `none` y todas las entradas del mapa deben tener un año válido (`YYYY`) y un estado confirmado (`none` o `notices`). Si el mapa registra un balance en cualquier año, un estado desconocido o una entrada inválida, se omite el indicador, aunque `priorBalances` sea `none`. Los avisos siguen sujetos al historial de su propio año.

Además, `priorBalances: "none"` debe confirmar que no se divulgó ningún balance, incluso en años que no figuren en el mapa. La revisión humana debe descartar cruces con otras publicaciones, comparaciones por diferencia y solapamientos antes de marcar `inferenceRisk` como `cleared`.

La función no mantiene historial ni autentica a quienes revisan. Quien la invoca debe aportar también el mes vigente, decisiones independientes e inmutables, identificadores canónicos y el conjunto anual completo de fichas habilitadas. Si cambia el conjunto o el contexto de riesgo, corresponde una nueva revisión. Los antecedentes privados no se envían al sitio.
