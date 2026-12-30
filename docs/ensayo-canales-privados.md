# Ensayo sintético de canales privados y rectificación

Esta es la evidencia local para [#32](https://github.com/brechas-cl/brechas.cl/issues/32) y el guion pendiente de la [revisión con el equipo](revision-equipo.md). Reutiliza el ensayo editorial de [#21](https://github.com/brechas-cl/brechas.cl/issues/21) y el recorrido de retiro de [#86](https://github.com/brechas-cl/brechas.cl/issues/86). Nada se envió: los recorridos de solicitud son un modelo en memoria y el ensayo editorial compila copias desechables con fichas ficticias. Los eventos de decisión son entradas de prueba, no decisiones del equipo.

## Cómo repetirlo

Desde la raíz del repositorio, con las dependencias instaladas:

```sh
pnpm editorial:rehearse
pnpm test tests/private-channel-rehearsal.test.ts tests/editorial-rehearsal.test.ts tests/editorial-history.test.ts
```

El primer comando ejecuta el ensayo editorial existente; el segundo muestra el detalle de las pruebas de recorridos, artefactos e historial. No uses formularios, cuentas, datos, URLs de incidentes ni evidencias reales al seguir el guion.

## Resultados locales

| Caso ficticio | Qué se hizo y qué se observó |
| --- | --- |
| Software | El modelo recibió una versión ficticia y una descripción de impacto. El titular registró acuse y revisión; el suplente terminó con «mitigado». La observación no describe una falla explotable ni se creó un reporte en GitHub. |
| Privacidad | El modelo recibió una sección ficticia y el propósito de la revisión, sin datos de una persona. El titular registró acuse y revisión; el suplente terminó con «restringido». La exposición se ensayó aparte según el recorrido de abajo. |
| Rectificación | El modelo recibió una afirmación ficticia y una referencia documental. El titular registró acuse y revisión; el suplente terminó con «corregido». La corrección de la fuente se comprobó aparte en la compilación editorial. |
| Permisos, ausencia y borrado en las tres rutas | Se denegó la lectura a una visita, Custodia, los titulares de las otras rutas y el suplente sin asignar. Al faltar el titular, se denegaron su lectura y la respuesta del suplente hasta que Custodia asignó el relevo. El titular revocado tampoco pudo responder. El suplente no pudo borrar; Custodia quitó la entrada, las respuestas y el acceso. Una instantánea todavía conservaba la entrada: se denegó recuperar sin control de supresión, se filtró la entrada al recuperar con ese control y se vació la copia ficticia. |
| Exposición personal y retiro inmediato | Un marcador representó material que no debe difundirse. El bloqueo cortó la lectura de página, descarga, índice y canal en el modelo antes del aviso y de la purga. Tras retirar el origen, se dejó deliberadamente una copia en la caché en memoria: la verificación falló y las lecturas siguieron bloqueadas. Se limpió la caché, se repitió la comprobación y pasó. El seguimiento privado solo contuvo la referencia y los estados de bloqueo, purga pendiente y retiro comprobado; no incluyó el marcador. |
| Instrucciones de contacto | Se contrastó el [borrador](instrucciones-contacto.md) con [SECURITY.md](../SECURITY.md): GitHub Security solo para software, sin issues como alternativa; privacidad y rectificación sin destino en GitHub. La [colaboración documental](canales-privados.md#elegir-el-recorrido) solo admite información pública segura y no da trámite a una solicitud personal. Esta comprobación fue de lectura, sin abrir ni enviar formularios. |

### Rectificación de una fuente compartida y retiro en las salidas

1. Partiendo de dos fichas ficticias publicadas en el ensayo, se aumentó `documentVersion` de la fuente común sin cambiar su URL. La búsqueda con `citedSourceIds` encontró las dos fichas. El intercambio dejó de incluirlas y sus historiales marcaron revisión requerida. La entrega sin decisiones vigentes se rechazó antes de inspeccionar una copia y conservó el comprobante anterior.
2. Se probó un ciclo nuevo por ficha para la versión corregida. El historial registró, en orden, confirmación de Edición, revisión de Privacidad y autorización de Publicación, seguidas del evento técnico de corrección. La compilación incluyó las dos fichas corregidas. Se verificaron la fuente y el aviso de corrección en las fichas, el resumen nuevo en el listado del buscador, la fecha nueva en el sitemap, el título nuevo en RSS y Atom y la cifra corregida en el JSON de incidentes. Los títulos y el título de fuente anteriores no aparecieron en nombres ni contenido. El inspector existente cotejó las seis descargas JSON/CSV, los dos canales y los índices, y comparó el artefacto completo con una compilación independiente. Las pruebas de historial comprueban además la supresión de un marcador ficticio tras recompilar en el mismo espacio de trabajo.
3. Se ordenó el retiro preventivo de una ficha. Dejó de figurar entre las fichas activas incluso tras reiniciar el proceso. Para probar una copia obsoleta, se sustituyó el RSS del artefacto de retiro por el RSS anterior, guardado mientras ambas fichas estaban visibles. Se rechazó esa entrega y se mantuvo el retiro y el comprobante anterior. Tras registrar el retiro definitivo en el ensayo, se repitió la comprobación sin el RSS obsoleto: la ficha retirada ya no aparecía en nombres ni contenido y la otra siguió disponible. Una copia anterior del estado no pudo reactivar la ficha. En un paso separado, el ensayo comprobó que no bastaba reutilizar una decisión anterior y que la republicación ficticia requería tres decisiones nuevas, aun con la misma huella. Ese paso no autoriza reponer material que identifique a alguien.

### Fallo observado al preparar la prueba

En la primera ejecución de las pruebas específicas pasaron 13 de 14. La comprobación nueva del historial omitía el evento técnico `correction` que aparece después de `authorize`. Se corrigió la expectativa para exigir ese evento aparte de las tres decisiones; la repetición pasó las 14 pruebas. Los rechazos por falta de decisiones, por RSS anterior y por recuperación sin control de supresión se provocaron deliberadamente; no fueron hallazgos en un sitio desplegado.

También se completaron `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test:coverage` (821 pruebas en 53 archivos) y `pnpm build`.

## Lo que falta ensayar con el equipo

- Recorrer los tres ejemplos con los roles de [canales privados](canales-privados.md). En cada uno, pedir al titular que explique el acuse, la revisión, la respuesta y el vencimiento; a Custodia y al suplente, comprobar denegación inicial, ausencia, relevo, revocación y borrado. Ensayar también la ausencia sin suplente y la llegada por una ruta incorrecta, sin copiar el contenido ni recurrir a un issue.
- Para la exposición, pedir a Privacidad y Operación que indiquen quién bloquea al detectar el problema, qué se pausa, cómo se retiran las copias y qué se comunica en privado. Repetir con el RSS obsoleto y acordar qué resultados impedirían reabrir el acceso. Para la corrección, pedir a Edición que identifique las fichas que citan la fuente, incluidas citas que podrían estar solo en la cronología. Revisar con Privacidad y Publicación la versión exacta que necesitaría las tres decisiones. Verificar las salidas antes de levantar el retiro en el guion.
- Registrar fecha, entorno, versión exacta, función, paso, resultado, fallos, cambios, repetición y siguiente revisión. Registrar por separado cualquier observación editorial o de privacidad y los pendientes. Usar solo referencias ficticias en lo que se comparta.

El ejercicio no midió plazos de atención ni comprobó permisos, notificaciones o borrado de proveedores, copias de terceros, restauración real, CDN, caché de navegador, vistas previas, CI remoto ni el repositorio `brechas-cl/registro`. Antes de iniciar [#141](https://github.com/brechas-cl/brechas.cl/issues/141) se requiere la revisión de [#31](https://github.com/brechas-cl/brechas.cl/issues/31) para la operación privada. En #141 se deben nombrar titulares y suplentes, comprobar con ficción sintética las vías privadas reales, permisos, urgencias, revocación, cifrado, restauración y eliminación de respaldos, y registrar la decisión humana. En [#35](https://github.com/brechas-cl/brechas.cl/issues/35) se vuelven a comprobar los canales habilitados, el alcance del artefacto y las instrucciones del sitio y de seguridad antes de abrir recepción. No se abren canales ni expedientes como resultado de este ensayo.
