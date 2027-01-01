# Política editorial de las guías

**Borrador para acordar con Edición.** La primera pantalla debe permitir que una persona en Chile, sin conocimientos técnicos, reconozca su situación y sepa qué hacer primero y dónde hacerlo. Si falta respaldo para ese paso o se puede confundir el canal oficial con uno fraudulento, detener la publicación.

## Qué debe resolver cada guía

Las [guías de registro](https://github.com/brechas-cl/registro/tree/main/guias) se organizan por tipo de dato y por situación. La primera edición debe orientar a quien recibe un aviso de filtración, necesita proteger o recuperar una cuenta o sospecha de un fraude.

Para cada situación, distinguir qué se sabe de los datos y qué le pasó a la persona. Una brecha en una organización no implica que la persona haya abierto un enlace, perdido el acceso a una cuenta o sufrido un fraude. Cada acción requiere comprobación antes de publicarse.

### Primeros pasos ante una filtración

- **Sin interacción previa.** Contrastar por separado la orientación para datos de contacto, identidad (RUT o cédula), salud y tipo de dato desconocido. Distinguir la exposición de información de la pérdida física de un documento. Si faltan detalles, explicar dónde consultar los avisos oficiales sin presuponer qué datos están involucrados. No confirmar una exposición individual ni ofrecer consultas de datos filtrados.
- **Ante un mensaje.** Si la persona solo recibió un aviso, verificarlo por una vía oficial independiente, sin abrir sus enlaces. Si abrió un enlace, distinguir qué hizo después. Cerrar la página puede ser insuficiente: diferenciar la descarga de un archivo de su ejecución, la instalación de una extensión y los permisos otorgados a una aplicación. Indicar la medida que corresponde al dispositivo y al servicio.
- **Si entregó información.** Ante una clave o un código de inicio de sesión, pasar a proteger la cuenta. Ante datos o un código de pago, priorizar el contacto con el emisor.

### Recuperar y proteger cuentas

Priorizar el correo que permite recuperar las demás cuentas. Comprobar las rutas por servicio, incluida ClaveÚnica. No trasladar a otro proveedor las opciones de un servicio ni sugerir que se omitan controles de identidad.

- **Sin acceso.** Indicar cómo iniciar la recuperación oficial del proveedor y qué opciones ofrece si tampoco se puede entrar al correo de recuperación. No ofrecer recuperación por cuenta de la persona.
- **Con acceso conservado o recuperado.** Explicar cómo cambiar la clave, revisar dispositivos y cerrar sesiones desconocidas, comprobar los métodos de recuperación, revisar las aplicaciones autorizadas y revocar permisos desconocidos. Incluir la activación de un segundo factor y el cambio de claves reutilizadas en otros servicios, según la ayuda oficial de cada proveedor.

### Fraude financiero y cargos desconocidos

Distinguir la exposición de datos financieros de la sospecha de fraude o de un cargo desconocido. Comprobar qué medida corresponde a cada situación y medio de pago. Identificar a la entidad emisora sin suponer que siempre es el banco de la persona.

Ante sospecha de fraude o un cargo desconocido, priorizar el contacto inmediato con el emisor desde su aplicación oficial o el número impreso en la tarjeta para avisar y solicitar el bloqueo. Si ya está bloqueada, informar el cargo y guardar el comprobante del aviso. Distinguir el aviso del reclamo. No retrasar el contacto para reunir antecedentes ni anticipar el resultado del reclamo.

## Cuándo admitir una recomendación

Por cada acción, registrar quién tiene autoridad sobre el tema, el enlace directo a la fuente primaria oficial, la sección que la respalda, la fecha de comprobación y a quiénes y en qué condiciones se aplica. Abrir el enlace desde el sitio oficial, comprobar el destino y confirmar que el contenido sigue vigente y respalda el paso exacto. Si las fuentes discrepan o falta respaldo, omitir el consejo hasta aclararlo.

- **Orientación general:** usar recomendaciones de la autoridad competente en la materia. Presentarlas como medidas de cuidado, no como exigencias.
- **Procedimiento de un proveedor:** comprobar en su ayuda oficial el servicio, la disponibilidad en Chile y la ruta indicada. No extender los pasos a otros proveedores.
- **Derechos y obligaciones en Chile:** contrastar el texto oficial de la norma, su entrada en vigencia y su alcance. Exigir revisión jurídica de la versión antes de indicar derechos, obligaciones o plazos. No dar asesoría individual ni prometer resultados.

Redactar con palabras propias, en español claro de Chile. Usar una acción por paso, explicar los términos técnicos y nombrar el destino de cada enlace. No solicitar ni recopilar datos personales, claves, códigos o comprobantes.

## Cómo comprobar la cobertura

Cruzar cada situación con el tipo de dato involucrado. Registrar una fila por acción con su respaldo y sus límites de aplicación. Si una situación carece de respaldo, anotar el vacío y qué falta verificar. Una fuente que respalda un cambio de clave tras entregarla a un tercero no justifica indicarlo ante cualquier exposición de datos de contacto.

Antes de convocar participantes, preparar [recorridos desde la portada, la búsqueda y las fichas](modelo-guias.md#lectura-y-navegación) con situaciones ficticias, una pregunta neutral, el primer paso y el canal esperados. Comparar «tu banco» en [la ficha de pago de la demo](../tests/fixtures/demo.json) con «la entidad que emitió tu tarjeta» en [la guía de la demo](../tests/fixtures/guide-fraud.ts). Si pueden llevar a destinos distintos, aclarar quién debe recibir el aviso.

En la evaluación con personas, comprobar que la ficha y la guía orienten hacia el mismo paso y canal para la misma situación. Probar también una ficha sin categorías conocidas ni guía sugerida y una búsqueda sin coincidencias. Comprobar que la persona sepa dónde buscar orientación y entienda que la ausencia de una ficha no descarta una brecha.

## Publicar, corregir o retirar

1. **Antes de publicar**, probar con personas y situaciones ficticias que puedan identificar sin ayuda el primer paso y el canal oficial, incluso sin JavaScript. Si hay confusión, corregir y repetir la prueba. Exigir para cada versión revisión editorial y de privacidad, revisión jurídica cuando corresponda y autorización para publicar. Registrar por separado versión, rol, fecha, decisión y motivo según la [metodología](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#privacidad-y-autorización-para-publicar). Un cambio exige una nueva decisión.
2. **Cada trimestre**, revisar todas las recomendaciones. Edición asigna internamente a una persona responsable y a su reemplazo por guía, con fecha de última comprobación y próxima revisión. Adelantarla ante cambios normativos, de proveedores o de orientación oficial, enlaces rotos o solicitudes de rectificación. Revisar también las demás guías y fichas que usen la misma fuente. Actualizar la fecha visible de revisión solo cuando la persona responsable o su reemplazo haya comprobado las recomendaciones.
3. **Ante un aviso de error**, contrastarlo con la fuente original. Si el consejo puede causar daño, retirarlo de inmediato, sin esperar la rectificación ni otra versión del software. Si el resto pierde sentido, retirar la guía completa. Quitar también las referencias y copias en portada, navegación, índices, búsqueda, fichas y archivos derivados. Purgar cachés y comprobar cada ruta pública, incluida la dirección directa.
4. **Para rectificar**, publicar la fecha, el cambio y su motivo sin repetir el consejo inseguro, conforme a la [carta fundacional](fundamentos.md). Tras restaurar un respaldo, aplicar los retiros y verificar todas las rutas antes de volver a servir el sitio. Reponer el contenido solo después de corregirlo, repetir las pruebas y obtener nuevas decisiones sobre esa versión.
