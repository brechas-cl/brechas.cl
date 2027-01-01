# Presupuesto de carga móvil y búsqueda local

La prueba mide la carga de las tres guías y las dos fichas ficticias de la [demo local](vista-previa.md), con y sin JavaScript. Para evaluar cómo cambia el tiempo de búsqueda al crecer el registro, genera lotes de hasta 3.000 fichas. El buscador de `/brechas/` filtra las fichas incluidas en el HTML sin descargar un índice aparte.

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
- **Criterio:** se informa mínimo, mediana y máximo. Para comparar versiones, repite en el mismo equipo con las mismas versiones de Chrome y Node, perfil, caché y tamaños; usa el máximo de bytes y solicitudes y la mediana de tiempos para decidir si se excedió el presupuesto. Si los tiempos varían mucho, revisa el rango y repite la serie completa en condiciones equivalentes. Estas pruebas no miden cuánto tarda alguien en interactuar con el sitio ni cómo funciona en un teléfono real.

## Límites por escenario

`B` significa bytes; los tiempos se indican en milisegundos. Se usa el mismo límite para los dos modos de lectura y para ambos estados de cada lote.

| Escenario | Transferencia máx. (B) | Solicitudes máx. | JS máx. (B) | HTML del índice máx. (B) | Carga mediana máx. (ms) | Resultado mediano máx. (ms) | Solicitudes adicionales máx. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Portada y cada destino de lectura | 80.000 | 8 | 8.000 | — | 2.000 | — | — |
| Búsqueda, lote de 2 | 80.000 | 8 | 8.000 | 40.000 | 2.000 | 250 | 0 |
| Búsqueda, lote de 300 | 100.000 | 8 | 8.000 | 800.000 | 3.500 | 500 | 0 |
| Búsqueda, lote de 3.000 | 200.000 | 8 | 8.000 | 7.500.000 | 12.000 | 2.000 | 0 |

En la red emulada, transferir 80.000 B requiere unos 400 ms. El resto de los dos segundos de carga de la ayuda queda disponible para la latencia y el procesamiento de la página. Los topes de solicitudes y JS son iguales para todos los tamaños porque más fichas no requieren agregar scripts ni servicios. Se permite que crezcan el HTML, su transferencia y el tiempo de procesarlo, con topes separados para que la compresión no oculte un crecimiento del DOM. En lotes pequeños el filtro debe responder en una fracción de segundo. Para 3.000 fichas se admite como máximo el mismo tiempo que para cargar una guía. Ninguna consulta necesita enviar datos por red.

### Comprobar que detecta un exceso

```sh
pnpm test:performance --demonstrate-excess
```

El control negativo mide una carga real de portada con un límite temporal de cero solicitudes. Comprueba que informe el exceso de `requests` y termine con código `1`. El control no cambia los límites guardados. La comprobación habitual termina con `0` si todos los escenarios cumplen, `1` si se excede un presupuesto y `2` si no logra completar la medición o falla una comprobación funcional.

Para comprobar la generación, el retiro, las reglas de red, que la vista previa no intente enviar telemetría de Astro y el cálculo del presupuesto sin depender de tiempos de Chrome, ejecuta `pnpm exec vitest run tests/performance.test.ts`.

## Comparar versiones

Registra en el PR la revisión exacta, las versiones del navegador y las herramientas, el equipo y el perfil de medición. Si cambia el equipo, el despliegue o el perfil, vuelve a medir la versión de referencia en las mismas condiciones que la candidata.

- **Lectura:** compara por ruta y modo la transferencia, las solicitudes, el tamaño del JS y la carga. Comprueba que no haya solicitudes externas.
- **Búsqueda:** compara lotes del mismo tamaño y en el mismo estado de retiro. Revisa también el HTML del índice, las solicitudes de las consultas y el tiempo hasta el resultado. El conteo inicial indica cuántas filas carecen del atributo `hidden`, no cuántas se ven en pantalla. Una consulta sin coincidencias y otra con resultados requieren mostrar contenido distinto.

En el despliegue, comprueba además la compresión, las cachés, los metadatos, el retiro y la recuperación de la ficha. Evalúa los recorridos con personas, teclado y tecnologías de asistencia.
