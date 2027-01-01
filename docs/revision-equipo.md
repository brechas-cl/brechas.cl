# Recorrido de revisión del equipo

Para comprobar la accesibilidad y la comprensión del sitio, revisar actuaciones oficiales y ensayar una rectificación, usa la [vista previa con datos ficticios](vista-previa.md) y la compilación local vacía. Toma [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) como referencia. El [recorrido público de colaboración](#recorrido-público-de-colaboración) se hace por separado en GitHub y no requiere instalar el sitio.

## Preparación

1. Instala dependencias y levanta `pnpm dev:demo`; abre la dirección local indicada. Usa una ventana limpia, sin extensiones que alteren la página. La demo usa exclusivamente `tests/fixtures/demo.json`; todas sus organizaciones, fuentes, cantidades y actuaciones son ficticias. Sus enlaces `demo.example` son ilustrativos: no los abras.
2. Recorre primero a 320 px y 390 px CSS. Después, con ancho de ventana de 1280 px, aplica zoom nativo de 200 % y 400 %. Repite lo pertinente con JavaScript desactivado y con preferencias de tema claro y oscuro.
3. Anota navegador y versión, sistema operativo, ancho o zoom, ruta y pasos exactos. Cada persona que revise el sitio debe registrar su propio resultado.

## Recorrido

### Navegación y tecnología de asistencia

En `/`, sin mouse, usa Tab y Enter para activar «Saltar al contenido», recorrer la navegación y llegar a las fichas. Confirma que el foco se vea, mantenga contraste y no quede tapado. Continúa por `/brechas/`, abre los filtros, cambia cada opción, limpia la búsqueda y verifica que el foco y el resultado anunciado tengan sentido. En `/proyecto/`, llega a las secciones mediante enlaces y encabezados.

Repite el recorrido con un lector de pantalla disponible en el equipo (por ejemplo, NVDA o VoiceOver). Escucha el nombre y estado de los controles, el orden de encabezados, la relación de cada campo con su etiqueta, los cambios del total de resultados y la navegación por filas y columnas de la tabla de `/dev/diseno/` solo si se está revisando la muestra de diseño en modo desarrollo. En la vista pública de la demo revisa la tabla de riesgo de una ficha. No dependas del color para distinguir riesgo, verificación o enlaces.

### Reflujo, lectura y contenido extenso

En `/organizaciones/demo-red/`, comprueba que el nombre largo se lea completo y que no tape ni empuje fuera de pantalla controles o contenido. Repite en `/brechas/demo-acceso/` y `/brechas/demo-respaldo/`: párrafos, citas, cronología, tabla y acciones deben poder leerse sin desplazamiento horizontal de toda la página; una tabla puede desplazarse dentro de su propia región.

A 320 px, 390 px, y con zoom de 200 % y 400 %, confirma que el orden de lectura se conserva, no hay texto recortado ni controles inaccesibles y el foco permanece visible. Usa los controles nativos del navegador para zoom; no confundas el ancho de la ventana con el ancho CSS efectivo.

### Tema, contraste y foco

En la cabecera, abre «Cambiar tema». Recorre Claro, Oscuro y Sistema con Tab y las flechas; prueba Escape y selección, y verifica que el control se cierre, el foco vuelva al activador y la elección persista al abrir una ficha y regresar. Al elegir Sistema, cambia la preferencia de color del dispositivo y comprueba que la apariencia la siga. Repite con almacenamiento local bloqueado y sin JavaScript: la página debe seguir siendo legible y el tema debe seguir la preferencia del sistema.

Examina texto normal, texto grande, enlaces, controles, bordes necesarios para identificar controles e indicadores de foco en ambos temas y en estados normal, foco y puntero. Como referencia, el texto normal requiere 4,5:1 y el texto grande 3:1; revisa también los requisitos de contraste no textual aplicables a controles y foco. No des por aprobado un color solo porque el texto supera el umbral. Registra qué elemento y fondo comparaste.

### Comprensión, enlaces y estados vacíos

En `/brechas/demo-acceso/`, sigue las referencias de las fechas discrepantes y distingue detección, ocurrencia aproximada y comunicación sin fecha conocida. Compara la respuesta de Núbula con la medida ejecutada por Órbita y su actualización posterior. En `/brechas/demo-respaldo/`, confirma que la solicitud de antecedentes no se presenta como confirmación del contenido, la exposición ni el daño. En `/brechas/demo-pagos/`, comprueba que las secciones sin datos no se presenten como cero ni como hechos. Revisa las fuentes y enlaces internos de la demo; abre cada destino local y verifica que corresponda al texto que lo anuncia. No sigas enlaces externos.

Prueba explícitamente ambos estados vacíos, que no quedan cubiertos por revisar solo fichas con resultados:

1. En la demo, visita `/brechas/`, busca un texto que no coincida (por ejemplo `sin-coincidencias`) y confirma que el aviso explica que no hay resultados para esa búsqueda, ofrece una acción útil para recuperarlos y no sugiere que no haya ocurrido un incidente.
2. Comprueba el estado sin fichas con la copia histórica vacía. Sin definir `BRECHAS_REGISTRY_REVISION`, ejecuta `pnpm build` y sirve temporalmente `dist/` en loopback con `pnpm preview --host 127.0.0.1`. En `/brechas/` debe explicarse que no hay fichas publicadas y que esa ausencia no demuestra que no hayan ocurrido incidentes; no deben aparecer búsqueda ni filtros. En `/organizaciones/` debe explicarse la falta de fichas y no generarse perfiles. Detén el servidor al terminar. No uses datos reales para fabricar un caso vacío.

### Recorrido público de colaboración

Antes de integrar cambios en las guías, abre las portadas públicas de [brechas.cl](https://github.com/brechas-cl/brechas.cl/tree/main) y [registro](https://github.com/brechas-cl/registro/tree/main). Compáralas con las ramas propuestas. Sigue los enlaces como alguien que quiere compartir una noticia, sin publicar nada.

- Comprueba que se pueda llegar a Discussions, buscar una conversación y distinguir cuándo comentar y cuándo abrir una nueva en General.
- Verifica que los enlaces entre repositorios funcionen con la otra rama `main` tal como está publicada. Una sección que solo existe en la otra PR todavía no es un destino disponible.
- Comprueba que quede claro [cuándo se puede proponer una ficha](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#enviar-una-ficha-por-pr), cómo pedir ayuda y quién decide su incorporación. Repite el recorrido en las portadas públicas después de integrar.

### Revisión editorial y de privacidad

- **Verificación y riesgo:** después de consultar una ficha, pide distinguir la verificación del hecho y el nivel de riesgo. Registra dónde se confunden, incluso si no hay problemas de lectura o navegación.
- **Rectificación:** recorre con el equipo el [procedimiento de rectificación](registro.md). Simula una solicitud, un retiro preventivo y la corrección de una fuente compartida. Confirma responsabilidades, renovación de decisiones y verificación de las salidas, incluida la caché. No envíes solicitudes reales.
- **Transparencia:** contrasta la carta y las responsabilidades con `/proyecto/`. Comprueba que la declaración refleje cómo se financia el proyecto, los conflictos de interés informados por el equipo y la independencia frente a pagos por publicar, modificar o retirar fichas. Valida con el equipo cualquier cambio antes de publicarlo.
- **Actuaciones oficiales:** revisa con Edición el oficio de `/brechas/demo-respaldo/` y los ejemplos de [cierre sin sanción y resolución impugnada](../tests/editorial-history.test.ts). Comprueba que el oficio solo acredite una solicitud, que el cierre indique que no hubo sanción y que la resolución impugnada no se presente como definitiva. Verifica que el texto omita identidades innecesarias y no atribuya negligencia o responsabilidad sin respaldo. Registra el resultado y corrige los textos si corresponde.

## Registro de hallazgos y evidencia

Por cada observación, registra el recorrido, la ruta, el entorno, los pasos mínimos para reproducirla, el resultado esperado, el resultado observado y el criterio de accesibilidad o comprensión implicado. Describe el control por su texto y ubicación, no con datos de personas. Separa un defecto reproducible de una preferencia visual y anota si ocurre con teclado, lector de pantalla, zoom, tema o JavaScript desactivado.

Se puede conservar una descripción sintética o una captura recortada de la demo ficticia que permita reproducir el problema. Antes de compartirla, elimina identificadores personales, nombres de usuario, rutas del sistema, pestañas, direcciones, tokens y metadatos. No adjuntes grabaciones, árboles de accesibilidad sin revisar, perfiles de navegador, almacenamiento local, consultas de búsqueda, registros, informes automáticos completos ni evidencia real o privada.

Para vulnerabilidades del software, sigue la [política de seguridad](../SECURITY.md). Las propuestas documentales sobre incidentes se discuten en [Discussions del registro](https://github.com/brechas-cl/registro/discussions). No envíes antecedentes privados ni solicitudes personales de rectificación por GitHub.

## Cierre

Confirma que las pruebas del sitio usaron solo rutas locales y datos ficticios, y que la revisión de GitHub se limitó a consultar las guías y los canales públicos sin enviar contenido. Comprueba que los pasos permitan repetir el hallazgo y que la evidencia no exponga información. Completar el recorrido no sustituye la revisión del equipo ni acredita conformidad.
