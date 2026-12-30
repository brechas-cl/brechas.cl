# Ensayo de recuperación editorial

El objetivo es comprobar que una ficha retirada sigue fuera de la consulta después de un reinicio, una verificación fallida o un intento de restaurar un respaldo antiguo. El ejercicio utiliza dos fichas ficticias vinculadas a una misma fuente y un reloj simulado. Todo ocurre localmente, sin recepción de antecedentes ni publicación en internet.

## Cómo repetirlo

Usa Linux con `/proc`, un directorio `/tmp` local, Node.js 24 y pnpm 11.25.0. Desde la raíz del software ejecuta:

```sh
pnpm install --frozen-lockfile
pnpm editorial:rehearse
```

El comando solo admite el escenario incluido en `tests/editorial-rehearsal.test.ts`. No acepta rutas, documentos, claves ni decisiones externas. Descarta la salida de los procesos de prueba. El código de salida `0` indica que el ensayo terminó correctamente, `2` que se pasaron argumentos al programa y `1` que el ensayo falló. Ante un fallo, comprueba los requisitos y el espacio temporal disponible. Repite el ensayo desde cero. No copies archivos privados en el repositorio, en informes de errores ni en GitHub.

## Qué se comprueba

1. Edición abre un ciclo y confirma el material. Privacidad revisa esa misma versión y Publicación la autoriza. Solo Auditoría consulta el historial privado. Los roles son simulados; no hay autenticación de personas.
2. El [intercambio v2](intercambio.md) incluye las fichas vigentes y las constancias e indicadores que pasan su propia revisión. El ejercicio compila esa proyección con Astro y la contrasta con otra compilación desde cero, sin compartir caché. Usa el mismo instante de sesión para el intercambio y los canales de ambas compilaciones. Verifica todas las rutas y los bytes del resultado y de la copia que representa el sitio servido. Solo entonces confirma la referencia y los períodos divulgados.
3. Otro proceso vuelve a leer los archivos. El cambio de una fuente compartida invalida ambas autorizaciones. Se rechaza la desaparición sin explicación y se comprueba la corrección tras dos ciclos completos.
4. Privacidad suspende una ficha y se altera la copia simulada. El control conserva el bloqueo y el recibo anterior. Tras el retiro definitivo se comprueba que la otra ficha sigue disponible y que la retirada desaparece de rutas, páginas, descargas y canales.
5. Se intenta restaurar una copia anterior del expediente. Al detectar la discrepancia con el control, el programa rechaza la operación. La reposición solo puede iniciarse tras confirmar la ausencia y exige otras tres decisiones, incluso si el contenido coincide. Se prueba también el vencimiento del expediente antes y después de una suspensión. Una vez vencido, Edición o Privacidad pueden suspender preventivamente un ciclo confirmado mediante la referencia de control, sin recuperar el expediente.
6. Para suspender preventivamente una ficha, Edición o Privacidad pueden usar el identificador y el ciclo que constan juntos en la última publicación confirmada. Esa referencia basta antes de iniciar una renovación, durante una corrección y después de vencer el expediente. La suspensión invalida también el ciclo en preparación, aunque ya tenga las tres decisiones. Ninguno de los dos ciclos puede reactivar la ficha tras reiniciar. Las demás decisiones siguen requiriendo la revisión del material.
7. Si el permiso de otra ficha vence justo al suspender una ficha publicada, se comprueba una copia sin ninguna de las dos. El [control de retiros](recuperacion.md) distingue el retiro preventivo del vencimiento acreditado por la custodia. La segunda ficha queda pendiente de revisión.

`pnpm editorial:rehearse` no sirve un sitio. El [ensayo HTTP local](entrega.md#repetir-sin-desplegar) se ejecuta por separado para comprobar que un mapa del sitio antiguo en caché impide confirmar la nueva copia.

## Conservación y fallos

La carpeta temporal de custodia permite acceso solo a la cuenta local (`0700`); sus archivos usan `0600`. `vault.json` contiene el estado editorial, las decisiones y las versiones de fuentes. El plazo simulado es de dos días, con autorizaciones de hasta un día. Al consultar tras el vencimiento se eliminan los antecedentes de custodia. `control.json` conserva por separado las revocaciones, la referencia confirmada y el control de integridad del expediente. **La restauración del ensayo abarca solo `vault.json`**. Restituir también el control eliminaría la referencia independiente para detectar el retroceso.

Cada proyección usa una sola lectura del reloj para verificar autorizaciones y determinar qué avisos e indicadores se pueden mostrar. Antes de preparar la copia y después de inspeccionarla se vuelve a comprobar la vigencia. Si el reloj retrocede, entrega una hora inválida o cambia el contenido autorizado, se descarta el intento. Se conservan el recibo anterior y los períodos ya divulgados. Si solo transcurre tiempo, RSS y Atom mantienen la fecha de generación original.

La custodia acepta instantes y plazos en milisegundos enteros desde el inicio de 1970 hasta el último milisegundo de 9999, en UTC. Al guardar el instante inicial, `-0` y `0` se representan como `0` para poder volver a leer las decisiones en JSON. Una lectura fuera de rango no permite declarar vencido el expediente ni impide una suspensión preventiva. El ensayo reinicia el proceso con una hora válida y comprueba que la ficha sigue excluida y que no se puede iniciar su reposición hasta confirmar su ausencia en la copia.

La operación sincroniza ambos archivos y el directorio antes de quitar la marca `pending`. Si falla la sincronización, la marca impide reabrir el almacén. Tras una interrupción del sistema, la marca podría reaparecer incluso con archivos completos. Si falta el control, hay diferencias, el almacenamiento está ocupado o los permisos son incorrectos, la operación falla. No borres la marca para forzar una reapertura. Al terminar se descartan los directorios temporales. Ante una interrupción externa, retira solo los residuos identificados como propios del ensayo.

Los roles, plazos, el control local y la copia simulada sirven para probar el procedimiento. Antes de usar expedientes reales se requieren cuentas y permisos separados, custodia independiente del control, plazos y respaldos aprobados, verificación del sitio efectivamente servido y canales privados operativos. Consulta el [ADR 0009](architecture/decisions/0009-editorial-rehearsal.md). El ensayo es independiente del [contrato de producción v3](architecture/decisions/0012-production-cards.md).
