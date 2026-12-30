# Presupuesto de carga móvil y búsqueda local

Esta es la línea base local de [#114](https://github.com/brechas-cl/brechas.cl/issues/114). Usa las guías y dos fichas ficticias de la demo de [#144](https://github.com/brechas-cl/brechas.cl/issues/144). La búsqueda usa el filtro real de `/brechas/`: no descarga un índice aparte, sino que filtra las fichas incluidas en el HTML.

## Repetir la medición

Desde la raíz del repositorio, instala las dependencias sin modificar `pnpm-lock.yaml`. Usa una versión actual de Google Chrome que admita `Network.setBlockedURLs` con `urlPatterns` y `Network.emulateNetworkConditionsByRule`. La prueba busca `google-chrome`; si el ejecutable está en otra ruta, indica `CHROME_BIN`.

```sh
pnpm install --frozen-lockfile
pnpm test:performance
```

El comando completo recorre los tres tamaños en orden. Si quieres medirlos por separado, ejecuta los siguientes comandos en serie. El de 3.000 puede tardar varios minutos: compila y valida el sitio dos veces y después de cada compilación mide en Chrome. Evita ejecutar otras compilaciones, pruebas o cargas intensas en paralelo.

```sh
pnpm test:performance --size 2
pnpm test:performance --size 300
pnpm test:performance --size 3000
```

La prueba genera los lotes en una carpeta temporal y reutiliza la compilación estática de la demo, que valida el registro y comprueba la salida pública. Fija la fecha de compilación con `SOURCE_DATE_EPOCH=1782864000`. No ejecuta `checkLinks`, la revisión adicional de enlaces de `pnpm dev:demo`. Desactiva la telemetría de Astro tanto en la compilación como en el proceso que inicia la vista previa. La vista previa y la conexión de depuración de Chrome están limitadas a `127.0.0.1`, con puertos asignados por el sistema. Se bloquean solicitudes de la página fuera del origen de la demo; si la página intenta hacer una, la medición falla. Los enlaces a fuentes oficiales se pueden ver, pero la prueba no los sigue. Se eliminan el sitio temporal y el perfil de Chrome al terminar; el informe contiene solo metadatos técnicos y agregados, sin trazas, URL de solicitudes ni consultas.

### Perfil y comparación

- **Pantalla y CPU:** 390 × 844 píxeles CSS, DPR 3 y entrada táctil emulada. Chrome sin interfaz gráfica, con la CPU del navegador ralentizada 4 veces. No representa un modelo de teléfono.
- **Red y caché:** latencia añadida de 150 ms, 200.000 B/s de bajada y 93.750 B/s de subida (1,6 y 0,75 Mbit/s). Caché HTTP desactivada, sin intervención del service worker y con un perfil temporal nuevo por compilación. Las muestras en una compilación pueden reutilizar conexiones; no simulan DNS ni TLS del despliegue.
- **Lectura:** tres recorridos desde la portada por cada destino, con y sin JS. Se abre cada enlace de la portada y se comprueba que el destino sea legible. En cada guía se verifica la primera acción y se despliega su fuente; en el registro se comprueba que estén visibles los enlaces a las dos fichas en ambos modos y que el buscador se oculte sin JS. Las 18 cargas de portada por modo se agrupan; cada destino se mide por separado, sin sumar las medianas para estimar el recorrido.
- **Búsqueda:** tres cargas directas del registro y dos consultas por carga, antes y después de retirar una ficha. En cada repetición, la consulta principal debe mostrar exactamente la ficha buscada; tras el retiro debe mostrar cero coincidencias, el estado vacío y ningún enlace a esa ficha, ni siquiera oculto. La consulta de control debe seguir encontrando la otra ficha de la demo. El retiro se simula con una decisión editorial y una nueva compilación, no ocultando una fila en el navegador.
- **Métricas:** los bytes transferidos y las solicitudes de carga corresponden a las respuestas HTTP observadas por Chrome (`Network.loadingFinished.encodedDataLength` para los bytes); incluyen el favicon si Chrome lo solicita durante la carga. JS cuenta UTF-8 incrustado más cuerpos decodificados de archivos JS. Sin JS puede seguir habiendo código incrustado dentro del HTML transferido, pero no se ejecuta ni se descargan archivos JS. El tamaño del índice es el HTML decodificado que ya contiene las fichas, no bytes adicionales. Carga es `loadEventEnd`; el tiempo a resultados se mide desde el evento `input` de la consulta principal hasta el segundo `requestAnimationFrame`, para dar oportunidad de pintar el resultado o el estado vacío. Se cuentan las solicitudes adicionales de ambas consultas hasta 600 ms de silencio en la red; si el favicon automático se pide tarde, no se atribuye a la búsqueda.
- **Criterio:** se informa mínimo, mediana y máximo. Para comparar versiones, repite en el mismo equipo con las mismas versiones de Chrome y Node, perfil, caché y tamaños; usa el máximo de bytes y solicitudes y la mediana de tiempos para decidir si se excedió el presupuesto. Si los tiempos varían mucho, revisa el rango y repite la serie completa en condiciones equivalentes. No son tiempos de interacción humana ni métricas de experiencia de un teléfono real.

## Límites por escenario

`B` significa bytes; los tiempos se indican en milisegundos. Se usa el mismo límite para los dos modos de lectura y para ambos estados de cada lote.

| Escenario | Transferencia máx. (B) | Solicitudes máx. | JS máx. (B) | HTML del índice máx. (B) | Carga mediana máx. (ms) | Resultado mediano máx. (ms) | Solicitudes adicionales máx. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Portada y cada destino de lectura | 80.000 | 8 | 8.000 | — | 2.000 | — | — |
| Búsqueda, lote de 2 | 80.000 | 8 | 8.000 | 40.000 | 2.000 | 250 | 0 |
| Búsqueda, lote de 300 | 100.000 | 8 | 8.000 | 800.000 | 3.500 | 500 | 0 |
| Búsqueda, lote de 3.000 | 200.000 | 8 | 8.000 | 7.500.000 | 12.000 | 2.000 | 0 |

La ayuda inmediata tiene el límite más bajo: 80.000 B permiten un margen sobre los cerca de 70.000 B observados sin normalizar un salto de peso. Se mantienen los mismos topes de solicitudes y JS para todos los tamaños porque más fichas no requieren agregar scripts ni servicios. Se permite que crezcan el HTML, su transferencia y el tiempo de procesarlo, con topes separados para que la compresión no oculte un crecimiento del DOM. En lotes pequeños el filtro debe responder en una fracción de segundo. Dos segundos para los resultados del lote de 3.000 es un máximo de aceptación, no un objetivo de fluidez ni un valor ajustado al atraso observado. Ninguna consulta necesita enviar datos por red.

### Comprobar que detecta un exceso

```sh
pnpm test:performance --demonstrate-excess
```

El control negativo mide una carga real de portada y compara contra un límite temporal de cero solicitudes. En esta corrida detectó `portada (control negativo): requests 5.00 > 0` y salió con código `1`. La comprobación habitual sale con `0` si todos los escenarios cumplen, `1` si se excede un presupuesto y `2` si no logra completar la medición o falla una comprobación funcional. El control negativo no cambia los límites guardados.

Para comprobar la generación, el retiro, las reglas de red, que la vista previa no intente enviar telemetría de Astro y el cálculo del presupuesto sin depender de tiempos de Chrome, ejecuta `pnpm exec vitest run tests/performance.test.ts`.

## Línea base medida

Mediciones locales del 30 de diciembre de 2026. Sitio `0.6.0`, revisión de [la demo integrada](https://github.com/brechas-cl/brechas.cl/commit/34ab27901f4e01eb27d071caf55c9be356adfca5d1ec717af9b65152e2077548), con la instrumentación local de este cambio y sin cambios de producción. Google Chrome `159.0.8154.58`, Node `24.24.0`, pnpm `11.25.0`; Linux `7.0.0-48-generic` x64, VM KVM con Intel Broadwell y 24 CPU lógicas, con el perfil anterior. Los ensayos se ejecutaron en serie.

La lectura, la búsqueda de dos fichas y el control negativo de presupuesto se repitieron con la telemetría desactivada también en el proceso de vista previa. Los resultados de 300 y 3.000 fichas corresponden a la primera corrida: la compilación tenía la telemetría desactivada, pero el proceso de vista previa aún podía intentar enviarla. Los contadores de esas corridas corresponden a Chrome, no al proceso de vista previa. El perfil, los presupuestos y el método de medición de búsqueda no cambiaron.

### Lectura desde la portada

Bytes y solicitudes: máximos. Tiempo: mediana y rango, redondeados al milisegundo. Las dos fichas son las de acceso a cuentas y de pagos, en ese orden.

| Página | Con JS: B / solicitudes / B JS | Con JS: carga ms [mín.–máx.] | Sin JS: B / solicitudes / B JS | Sin JS: carga ms [mín.–máx.] |
| --- | ---: | ---: | ---: | ---: |
| Portada | 66.264 / 5 / 3.306 | 642 [602–958] | 66.264 / 5 / 3.306 | 488 [431–650] |
| Guía: filtración | 68.833 / 4 / 2.632 | 473 [458–490] | 68.833 / 4 / 2.632 | 493 [467–578] |
| Guía: cuentas | 67.260 / 4 / 2.632 | 467 [463–481] | 67.260 / 4 / 2.632 | 490 [480–501] |
| Guía: fraude | 64.531 / 4 / 2.632 | 463 [462–638] | 64.531 / 4 / 2.632 | 493 [467–499] |
| Registro de dos fichas | 66.873 / 6 / 5.321 | 961 [717–1.116] | 64.803 / 4 / 3.045 | 470 [464–507] |
| Ficha 1 | 69.541 / 5 / 2.632 | 484 [479–657] | 69.541 / 5 / 2.632 | 501 [471–528] |
| Ficha 2 | 66.506 / 5 / 2.632 | 498 [496–676] | 66.506 / 5 / 2.632 | 475 [472–516] |

Todos los recorridos cumplieron el presupuesto y en ambos modos se pudo consultar la primera acción y abrir la fuente de las tres guías. Sin JS, el registro quedó legible y se ahorraron dos solicitudes y 2.276 B de JS de archivos externos. Como control de lectura, se ocultó con CSS primero el listado y luego un solo enlace, en la página temporal abierta en Chrome. En ambos modos la comprobación rechazó los dos casos, aunque el HTML seguía teniendo las dos filas.

### Búsqueda con JS y retiro

El conteo indica cuántas filas del registro no tienen el atributo `hidden` antes de consultar; no comprueba si cada fila del lote se ve en pantalla. Bytes y solicitudes: máximos. Tiempos: medianas y rangos redondeados al milisegundo.

| Lote inicial → fichas sin `hidden` | Transferencia (B) | Solicitudes carga + consultas | JS (B) | HTML decodificado (B) | Carga ms [mín.–máx.] | Resultado ms [mín.–máx.] |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 → 2 | 66.873 | 6 + 0 | 5.321 | 31.812 | 603 [589–930] | 27 [18–34] |
| 2 → 1 | 67.947 | 7 + 0 | 5.321 | 29.327 | 1.030 [1.028–1.114] | 51 [36–57] |
| 300 → 300 | 79.805 | 7 + 0 | 5.321 | 689.759 | 2.062 [1.867–3.197] | 270 [226–309] |
| 300 → 299 | 78.216 | 6 + 0 | 5.321 | 687.347 | 2.119 [1.411–2.178] | 63 [58–81] |
| 3.000 → 3.000 | 151.430 | 6 + 0 | 5.321 | 6.650.460 | 10.620 [8.331–15.447] | **14.463 [11.863–22.829]** |
| 3.000 → 2.999 | 151.176 | 6 + 0 | 5.321 | 6.648.048 | 8.607 [8.050–10.929] | 680 [668–1.202] |

En los tres tamaños se verificó el paso de una coincidencia a ninguna para la ficha retirada y el resultado de control se mantuvo en una coincidencia. Las consultas no agregaron solicitudes. Los lotes de 2 y 300 cumplieron. En 3.000, el caso con coincidencia excedió el límite de resultado: `resultMs 14462.70 > 2000`, con salida `1`. La respuesta sin coincidencias después del retiro no demuestra que la búsqueda con resultados se haya acelerado: son estados visuales distintos. El HTML de 6,65 MB pese a una transferencia de hasta 151.430 B y la demora observada justifican revisar el costo de filtrar y renderizar el DOM antes de contar con ese volumen.

## Qué comparar en #34

En la [evaluación de la versión candidata](https://github.com/brechas-cl/brechas.cl/issues/34), repite el ensayo con la revisión exacta y compara por ruta y modo los máximos de bytes transferidos, solicitudes y JS; comprueba además que no haya solicitudes externas. Para búsqueda compara los mismos tamaños, estado del retiro, HTML del índice, solicitudes de las consultas y medianas de carga y resultados. Si cambia el equipo, la configuración del despliegue o el perfil, registra una línea base en ese entorno antes de atribuir diferencias a la revisión. En el despliegue, comprueba además compresión, cachés y metadatos, el retiro y la recuperación de la ficha y los recorridos con personas, teclado y tecnologías de asistencia. La demo local no mide esas condiciones ni sustituye esa evaluación.
