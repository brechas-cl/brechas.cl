# Ensayo de canales privados y rectificación

Usa solo solicitudes y fichas ficticias en la [revisión con el equipo](revision-equipo.md). Las pruebas simulan los recorridos en memoria y compilan copias desechables. No envíes formularios ni uses cuentas, datos o antecedentes reales. Las decisiones de prueba no autorizan la publicación.

## Ejecutar las pruebas

Desde la raíz del repositorio, con las dependencias instaladas:

```sh
pnpm editorial:rehearse
pnpm test tests/private-channel-rehearsal.test.ts tests/editorial-rehearsal.test.ts tests/editorial-history.test.ts
```

El primer comando ejecuta el ensayo editorial. El segundo comprueba los recorridos, las copias generadas y el historial de decisiones.

## Simular la recepción y el relevo

Contrasta las [instrucciones de contacto](instrucciones-contacto.md) con [SECURITY.md](../SECURITY.md) y las reglas de [colaboración documental](canales-privados.md#elegir-el-recorrido). Solo los problemas del software se comunican por GitHub Security. No derives solicitudes personales a un issue ni copies su contenido al cambiar de canal.

| Recorrido | Solicitud ficticia | Respuesta del suplente en la prueba |
| --- | --- | --- |
| Software | Versión y descripción del impacto | Mitigado |
| Privacidad | Sección del sitio y propósito de la revisión | Restringido |
| Rectificación | Afirmación y referencia documental | Corregido |

En cada recorrido, asigna las [funciones del canal](canales-privados.md) y comprueba estos pasos:

1. Pide al titular que explique el acuse, la revisión, la respuesta y el vencimiento. Comprueba que una visita, Custodia, los titulares de otros canales y el suplente sin asignar no puedan leer la solicitud.
2. Simula la ausencia del titular. Revoca su acceso y comprueba que el suplente solo pueda responder después de que Custodia le asigne el caso. Repite sin suplente y con una solicitud recibida por una vía incorrecta.
3. Pide a Custodia que elimine la entrada, las respuestas y el acceso. Comprueba que el suplente no pueda borrarlos por su cuenta.
4. Intenta recuperar una copia anterior. Rechaza la restauración si falta el control de supresión o si su generación no coincide con la constancia independiente de vigencia. Pide a Custodia que indique cómo obtiene esa constancia. Con el control vigente, excluye expedientes vencidos o suprimidos, publicaciones retiradas y permisos revocados. Verifica que se conserve lo vigente y elimina la copia de prueba.

## Contener una exposición personal

Usa un marcador ficticio. Pide a Privacidad y Operación que bloqueen el acceso a la página, las descargas, los índices y los canales antes de avisar o purgar. Retira el origen, pero conserva una copia en la caché de prueba. La comprobación debe fallar y el acceso debe seguir bloqueado. Purga la copia y verifica la ausencia. En el seguimiento privado incluye solo la referencia y el estado del retiro, sin repetir el marcador.

## Retirar una ficha ante una solicitud sin exposición personal

1. Parte de dos fichas publicadas en el ensayo. Al recibir la solicitud, pide a Edición y Operación que retiren la ficha antes de evaluar la corrección. Comprueba que ya no aparezca en el intercambio.
2. Sustituye el RSS de la copia de retiro por el anterior. La verificación debe rechazar esa copia y conservar el retiro y el comprobante anterior. Repite con el RSS vigente. Exige la ausencia de la ficha en nombres y contenido, y comprueba que la otra siga disponible.
3. Identifica las fichas que citan la fuente con `citedSourceIds`. Incluye las referencias de la cronología. No inicies otro ciclo hasta cerrar el anterior y confirmar la ausencia.
4. Ensaya una reposición sin modificar la ficha. Aunque la huella sea idéntica, rechaza las decisiones anteriores. Comprueba que solo reaparezca tras la confirmación de Edición, la revisión de Privacidad y la autorización de Publicación. Revisa el motivo y la fecha de reposición.

## Corregir una fuente compartida

1. Aumenta `documentVersion` de la fuente común sin cambiar su URL. Pide a Edición que identifique las dos fichas afectadas. Exige que ambas salgan del intercambio y queden en revisión. Una entrega sin decisiones vigentes debe fallar antes de inspeccionar la copia y conservar el comprobante anterior.
2. Abre un ciclo por ficha. Comprueba las tres decisiones para la versión corregida y el evento de corrección posterior a la autorización.
3. Verifica la fuente y el aviso en las fichas, el resumen en el buscador, la fecha en el mapa del sitio, el título en RSS y Atom y la cifra en el JSON de incidentes. Contrasta las seis descargas JSON y CSV, los índices y la copia completa con una compilación independiente. Busca los títulos anteriores en nombres y contenido. Comprueba la supresión también al recompilar en el mismo espacio de trabajo.
4. Reinicia el proceso con un retiro preventivo activo. Comprueba que una copia anterior del estado no reactive la ficha.

## Registrar la revisión

Registra en el PR o issue del ensayo la versión, el entorno, la fecha, las funciones, los fallos por paso, las correcciones, los resultados de la repetición y la próxima revisión. Usa solo ejemplos ficticios. Mantén las observaciones privadas fuera del repositorio.

El modelo no acredita plazos, permisos efectivos, cachés externas ni borrado de respaldos reales. Tras la [revisión jurídica](https://github.com/brechas-cl/brechas.cl/issues/31), comprueba con el equipo la [operación de los canales](https://github.com/brechas-cl/brechas.cl/issues/141) y revalida las instrucciones antes de la [apertura](https://github.com/brechas-cl/brechas.cl/issues/35).
