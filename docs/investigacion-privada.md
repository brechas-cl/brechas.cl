# Custodia y validación editorial de una brecha

**Borrador operativo para revisión del equipo. Solo para ensayos con datos ficticios.** Estas condiciones se aplican a los expedientes y a la admisión oficial. La [propuesta documental pública](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr) puede presentarse antes.

## Antes de abrir un expediente real

Este procedimiento rige el acceso a antecedentes reservados y la validación oficial de cada versión. La [investigación abierta](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#investigación-documental) puede comenzar antes. Participar en ella no exige acceso a expedientes ni lo concede.

La autorización para abrir expedientes es independiente de la [apertura del sitio](repositorio.md#condiciones-de-apertura). Antes de autorizar la operación privada, registra en privado quién comprobó cada punto, cuándo, con qué prueba y qué falta resolver:

- Revisión jurídica de la normativa chilena vigente, la finalidad, las condiciones de uso de las fuentes y los plazos de conservación. [Contrato de fichas v1](campos-registro.md) aprobado.
- Responsables y suplentes disponibles para investigar, revisar, rectificar, retirar de inmediato y comprobar la eliminación. Prueba el relevo y el escalamiento ante una ausencia.
- Entorno privado persistente con acceso restringido, cifrado en tránsito y en reposo, respaldos protegidos y recuperación ensayada. Comprueba que un reinicio o una restauración no reviertan retiros ni eliminaciones.
- Canales separados de seguridad del software, privacidad y rectificación. Prueba en cada uno el acceso, la derivación al responsable y la eliminación con solicitudes ficticias.

**Si falta una comprobación o el equipo pierde capacidad para responder, suspende la tramitación de expedientes y avisa a Privacidad.** Mantén disponibles el retiro y la eliminación. El ensayo no habilita canales ni autoriza la apertura.

No recibimos denuncias. No solicites ni tramites antecedentes privados por GitHub, automatizaciones ni por el canal de vulnerabilidades del software. Ante material no solicitado, evita copiarlo o reenviarlo, limita el acceso y pide a Privacidad que gestione su eliminación en origen.

## Quién puede acceder

Mantén los expedientes, las deliberaciones internas y las decisiones completas fuera de Git, GitHub, integración continua y compilaciones. No envíes contenido a asistentes, servicios de análisis ni registros de ejecución. Comparte solo resultados generales de este proceso. Si la propuesta viene de la comunidad, vuelve a consultar los originales sin importar la conversación ni los datos de sus participantes.

- **Custodia** administra cuentas individuales con segundo factor, permisos por expediente, respaldos y eliminación. No necesita leer el contenido para administrar el almacenamiento.
- **Edición** consulta fuentes públicas y escribe solo en los expedientes asignados. Quien revisa contrasta los originales y registra su decisión sobre la versión exacta.
- **Privacidad** revisa la propuesta y los antecedentes mínimos para evaluar el tratamiento. Puede detenerlo y exigir un retiro.
- **Publicación** recibe solo la versión destinada al público y la constancia de vigencia de las revisiones. El mantenimiento del software no da acceso editorial.

Deniega el acceso por defecto. Registra en privado la cuenta, el rol, la finalidad, el alcance y el vencimiento de cada permiso. Activa al suplente solo durante el relevo. Revoca permisos y sesiones al terminar la tarea o cambiar de rol. Comprueba la denegación con la cuenta revocada.

## Cómo contrastar los antecedentes

1. **Delimita el incidente.** Asigna un código interno sin significado, responsable, fecha de apertura, próxima revisión y vencimiento. Aplica la [selección de la colección inicial](coleccion-inicial.md): coteja origen, sistemas y período para evitar duplicados. Distingue ocurrencia, detección y comunicaciones. Conserva la precisión de cada fecha; si la discrepancia afecta la admisión, déjala pendiente.
2. **Identifica cada documento.** Sigue el [catálogo de fuentes](catalogo-fuentes.md). Consulta manualmente el original público, sin iniciar sesión ni extraer datos en forma automática. Comprueba disponibilidad, condiciones de uso y rectificaciones. Anota identificador único, tipo, emisor, título, URL pública estable, fecha de publicación y fecha de consulta por separado. No guardes copias, capturas ni adjuntos.
3. **Controla la versión.** Compara el contenido, no solo la URL. Parte con `documentVersion` en 1 y auméntala sin reutilizar números cuando cambie el documento, aunque conserve título y fecha. Registra qué cambió. Revisa todas las fichas que lo citan antes de volver a usarlas. Si no puedes cotejar la versión, suspende el uso de esa fuente y reevalúa los hechos que dependían de ella.
4. **Documenta el contraste** en el expediente privado con la [plantilla de contraste de fuentes](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#plantilla-de-contraste-de-fuentes). Aplica los [requisitos de evidencia](coleccion-inicial.md#qué-debe-acreditar-la-evidencia) y registra cómo se resolvió cada diferencia o qué falta comprobar. No mezcles versiones del documento en la ficha vigente.

Aplica en orden la [verificación y revisión humana](metodologia.md#verificación-y-revisión-humana): descarte editorial, contradicciones, refutación original, falta de respaldo original y confirmación humana. Antes de excluir por una negación de la brecha, contrástala con la exposición confirmada de cualquier escenario y el respaldo al impacto local. Revisa también las cifras confirmadas de personas en Chile que contradigan ese impacto o su negación. Una contradicción queda **en revisión**; no se resuelve por mayoría de fuentes. Sin originales suficientes queda **sin verificar** si no corresponde una regla anterior.

## Riesgo y decisión sobre la versión

Para cada escenario, describe las categorías de datos, el daño previsible y cada vía de exposición. Justifica ambos ejes con originales y aplica la [matriz de riesgo](metodologia.md#cómo-asignamos-el-nivel). Una medida posterior no borra un acceso confirmado. Para considerar contenida la exposición, exige contención efectiva de todas las vías documentadas. Elige el nivel más alto sustentado sin combinar grupos. Si faltan categorías, un eje o hay dudas que podrían cambiar el nivel, indica **indeterminado** y explica qué falta. Esto no decide la verificación.

Revisa título, dirección completa, redirecciones y destino de cada enlace. Descarta enlaces privados, temporales o con seguimiento. Excluye identificadores personales, muestras, credenciales y enlaces a filtraciones. Evalúa si al cruzar fechas, lugares, grupos pequeños y categorías con otras fichas, fuentes, historiales o descargas se puede reconocer a alguien. Generaliza u omite detalles y repite la evaluación. Si persiste el riesgo, detén la publicación. Si ya hay exposición personal o se pierde la autorización, [retira de inmediato](registro.md#cómo-retirar-la-autorización) y comprueba la supresión en las salidas y cachés.

Sigue el [procedimiento del registro](registro.md#cómo-registrar-o-renovar-la-revisión-editorial). Para una misma huella registra por separado y en orden la confirmación editorial, la aprobación de privacidad y la autorización humana de publicación. Anota quién decidió, cuándo y por qué. Si cambia la huella, incluidas sus dependencias, exige las tres decisiones nuevas. La conservación permanente en el registro público requiere permiso adicional. Ni estas decisiones ni el ensayo sustituyen la decisión de apertura.

## Revisión, descarte y recuperación

Estos son **plazos operativos propuestos**, en días corridos, sujetos a revisión jurídica y de capacidad antes de usarlos. No fijan plazos legales.

- Cada 7 días, Edición revisa necesidad, pendientes y fuentes de cada expediente abierto; Custodia revisa permisos y vencimientos. Ante cambios o alertas, revisa de inmediato. Si se omite una revisión, bloquea el avance y avisa al suplente.
- A los 30 días desde la apertura, caduca el expediente salvo renovación previa justificada por Edición y Privacidad por hasta 30 días. Indica tarea pendiente, mínimo que se conservará y nuevo vencimiento. No renueves por silencio. Al descartar, vencer o terminar la finalidad, corta el acceso y elimina de inmediato las notas, versiones de trabajo, temporales, índices, réplicas y papeleras. No conserves un archivo de descartes.
- Custodia inventaría las copias y marca la supresión en un control separado del respaldo. Si una copia no admite borrado individual, aíslala hasta su destrucción, como máximo 30 días desde su creación. Verifica el borrado en cada ubicación mediante búsqueda por código y prueba de recuperación aislada. Registra fecha, rol, alcance, resultado y pendientes sin reproducir contenido. Si queda una copia recuperable, mantén el cierre pendiente y escala a Privacidad.

Separa del expediente el control mínimo de decisiones, última publicación confirmada, retiros y supresiones. Usa referencias opacas, versión, orden de los eventos y constancias de decisión sin material retirado. Define antes de operar su vencimiento según la finalidad revisada y compruébalo cada 30 días. Antes de eliminar un control, inutiliza toda copia que dependa de él para impedir una reposición indebida.

**Para restaurar**, aísla el respaldo sin habilitar consultas ni salidas. Contrasta su estado con el control vigente independiente, aplica primero supresiones, caducidades, revocaciones de acceso y retiros posteriores. Si falta el control, no puedes acreditar su vigencia o hay diferencias sin resolver, mantén el bloqueo. Comprueba la ausencia de lo eliminado y que solo queden habilitadas versiones vigentes. Una reposición exige tres decisiones nuevas posteriores al retiro, incluso para la misma huella.

## Ensayo del equipo con datos ficticios

En el entorno de ensayo, usa copias de las plantillas vacías de [contraste de fuentes](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#plantilla-de-contraste-de-fuentes) y [ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#plantilla-de-ficha). Comprueba que otra persona pueda reconstruir el respaldo de cada afirmación sin acceder a material ajeno al ejercicio.

Usa copias desechables de los [ejemplos de dominio](../tests/fixtures/registry.ts) en un entorno aislado, fuera de Git y sin consultar enlaces. Trabaja solo con casos y fuentes ficticios. Para cada paso anota en privado el resultado esperado, lo observado, la fecha, el rol y cualquier bloqueo. Deja sin completar lo no ejecutado.

1. Asigna roles de prueba. Intenta abrir un expediente sin permiso, habilita el relevo y revócalo. Comprueba la denegación antes y después del relevo.
2. En una copia, distingue un total mundial de registros de una estimación de personas en Chile. No los sumes. Quita el respaldo original del impacto en Chile sin agregar refutaciones. Comprueba que ni la estimación, ni la prensa ni el oficio sustituyen ese respaldo. En otra copia, contrapón una refutación al respaldo original: debe quedar en revisión. Quita el respaldo y cualquier indicio contradictorio, manteniendo la refutación original: comprueba la exclusión.
3. Cambia solo la versión de una fuente compartida. Comprueba que todas las fichas dependientes necesitan revisión. En una variante sin evidencia de exposición, comprueba el riesgo indeterminado. Simula que el cruce de dos campos permite identificar a alguien y verifica que el equipo detenga la salida hasta resolverlo.
4. Respalda el estado de prueba antes de simular un retiro y la caducidad de otro expediente. Reinicia y restaura en aislamiento. Primero omite el control vigente: la recuperación debe quedar bloqueada. Luego aplícalo y comprueba que el expediente eliminado no vuelva y que la ficha retirada siga fuera aun con la autorización antigua.
5. Simula el vencimiento de las copias, destrúyelas e intenta recuperarlas. Comprueba el inventario y elimina el entorno de ensayo. Si falla un control, registra la brecha operativa, asigna su corrección y repite el paso antes de darlo por comprobado.

Ejecuta `pnpm test tests/documentary-research.test.ts` para repetir el [ensayo de atribución, cifras, descarte y riesgo](../tests/documentary-research.test.ts). Incluye un veto simulado de Privacidad ante el cruce de datos y la pérdida de vigencia al cambiar una fuente. No acredita la lectura de originales, la custodia efectiva, el borrado ni decisiones humanas.
