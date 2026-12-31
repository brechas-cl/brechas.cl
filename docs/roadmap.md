# Hoja de ruta

La meta para 1.0 es reunir **tres guías prácticas y al menos dos fichas de incidentes distintos**. La [apertura anticipada](#condiciones-de-apertura) permite mostrar el sitio con menos contenido, incluso si el registro está vacío. Una persona afectada debe poder entender qué ocurrió, qué se sabe en Chile y qué hacer a continuación.

## Prioridades actuales

La preparación del contenido avanza en paralelo con el [desarrollo del software](#versiones-de-software). Las prioridades son investigar incidentes junto a la comunidad, acordar los criterios de selección de la colección y redactar las tres guías.

## Desarrollo editorial

### Guías prácticas

La primera edición cubrirá los primeros pasos ante una filtración, la recuperación y protección de cuentas y la respuesta al fraude financiero y a cargos desconocidos. La [política editorial](politica-guias.md) define las situaciones y el respaldo exigido para cada acción. El [modelo de las guías](modelo-guias.md) permite consultarlas desde la portada, la búsqueda y las fichas.

La prueba de utilidad consiste en que una persona pueda identificar sin ayuda el primer paso seguro y el canal oficial que corresponde a su situación, incluso sin JavaScript.

### Colección inicial · 2025–2026

La [colección inicial](coleccion-inicial.md) prioriza incidentes ocurridos en 2025 y 2026. Las fuentes públicas originales deben acreditar por separado la brecha de datos personales y el impacto en personas en Chile.

### Investigación abierta

Busca la organización en [Discussions del registro](https://github.com/brechas-cl/registro/discussions). Si ya se investiga el mismo hecho, comenta con tu fuente. Si es nuevo, [abre una conversación en General](https://github.com/brechas-cl/registro/discussions/new?category=general) con la organización, un enlace público seguro y el indicio de que pudo afectar a personas en Chile. Una noticia puede bastar. No incluyas datos personales, archivos ni enlaces a filtraciones.

Buscar los originales, comprobar el impacto local y redactar una ficha son tareas compartidas. Para aportar una fuente basta con el comentario. Aunque una guía anterior mencione las Issues para iniciar una investigación, usa Discussions. Reserva las Issues para errores concretos o mejoras.

Según el [ADR 0011](architecture/decisions/0011-open-editorial-research.md), la discusión requiere reglas públicas, moderación y un procedimiento de retiro. La revisión jurídica acompaña ese trabajo en paralelo. La validación oficial y la apertura del sitio tienen sus propias [condiciones](#condiciones-de-apertura).

### Registro público

Para proponer una ficha, busca **Crear una ficha desde GitHub** en la [portada de la rama principal de registro](https://github.com/brechas-cl/registro/tree/main). Mientras no aparezca esa opción, comparte la fuente en [Discussions](https://github.com/brechas-cl/registro/discussions).

El [contrato de producción v3](architecture/decisions/0012-production-cards.md) permite proponer un archivo por incidente mediante una solicitud de cambio (PR), sin conversación ni tarea previa. El primer envío ya es público, incluso como borrador: revisa que los campos, enlaces e historial puedan conservarse permanentemente. La versión histórica v1 sigue vacía y el intercambio v2 se limita al ensayo con datos ficticios.

Una vez habilitada la validación privada, se puede integrar cada ficha autorizada a `main` de registro desde el primer incidente, independientemente del lanzamiento. La [selección para el sitio](adquisicion.md) requiere autorización para todas las salidas públicas, incluida la vista previa de `main`.

La validación incluye probar la migración en copias aisladas, comprobar fechas y cifras en todas las salidas y ensayar en un entorno restringido la apertura con dos incidentes ficticios y el retiro hasta dejar una ficha o ninguna. Las comprobaciones por HTTP deben repetirse después de restaurar un respaldo anterior.

## Versiones de software

| Versión | Objetivo |
| --- | --- |
| 0.0.1 · Fundación | Establecer la [carta fundacional](fundamentos.md), la portada, la integración continua y las reglas de colaboración. |
| 0.1 · Metodología | Definir el modelo de datos y probar las [reglas de verificación y riesgo](metodologia.md). |
| 0.2 · Registro | Implementar [fichas](ficha.md), búsqueda y filtros con revisión de cada versión. |
| 0.3 · Transparencia | Incorporar cronología, respuestas, actuaciones oficiales e historial editorial. Explicar las responsabilidades del proyecto y el procedimiento de rectificación. |
| 0.4 · Datos abiertos | Publicar [estadísticas](estadisticas.md), [JSON y CSV](contrato-datos.md) y [RSS y Atom](suscripciones.md) con sus [límites de cobertura y reutilización](datos-abiertos.md). |
| 0.5 · Transparencia y confianza | Separar el software, el registro público y el expediente privado. Validar los [cambios y retiros](transparencia.md) respecto de la última publicación confirmada. |
| 0.5.1 · Consolidación | Mejorar textos y estados vacíos, proteger el [repositorio](repositorio.md) y automatizar las [pruebas de navegador](pruebas-visuales.md) y la [política de código](politica-codigo.md). |
| 0.6 · Operación editorial | [Ensayar la custodia y recuperación](ensayo-editorial.md) con datos ficticios. Comprobar que ningún reinicio o respaldo anterior reactive una ficha retirada. |
| 0.7 · Infraestructura y producción | Probar [despliegue y recuperación](repositorio.md#entrega-del-sitio) en Cloudflare Workers Static Assets sin costo mensual adicional. Exigir autenticación para las demos de PR y mantener aislados los ensayos editoriales. Solo la vista previa de `main` puede ser pública, con material autorizado y exclusión de buscadores. Verificar cabeceras, metadatos, rendimiento y purga de cachés. Completar el ensayo editorial antes del despliegue del sitio completo. |
| 0.8 · Comunidad | Orientar la participación y documentar si conviene ofrecer un buzón privado después de 1.0. La decisión requiere revisión jurídica, editorial y de privacidad. Antes de activarlo, comprobar el acceso restringido y la eliminación automática de los antecedentes. |
| 0.9 · Candidata | Acordar con el equipo cómo atender en privado los avisos de exposición de datos y las solicitudes de rectificación. [Ensayar la respuesta](revision-equipo.md#revisión-editorial-y-de-privacidad) con ejemplos ficticios. Validar el procedimiento antes de recibir solicitudes y completar la revisión jurídica, que avanza en paralelo. [Evaluar con personas](revision-equipo.md) la utilidad y accesibilidad del sitio con casos ficticios. Verificar privacidad, seguridad y rendimiento, corregir los problemas y repetir las pruebas. |
| 1.0 · Lanzamiento | Verificar la colección inicial, la vigencia de las tres guías y la versión que recibe el público. |

## Condiciones de apertura

**Antes de abrir un expediente real**, se requiere autorización expresa tras comprobar las [condiciones de operación privada](investigacion-privada.md#antes-de-abrir-un-expediente-real). El ensayo de 0.9 no habilita la recepción de solicitudes. Para iniciar la validación privada hay que activar y probar por separado los canales de seguridad del software, privacidad y rectificación.

**Antes de abrir**, completar la revisión jurídica y el ensayo de publicación y retiro, y poner en marcha el [seguimiento de fuentes](catalogo-fuentes.md#frecuencia-de-revisión). Validar en privado la colección, la vigencia de las guías y los canales, las salidas públicas y los resultados de la evaluación con personas.

Cada versión de una ficha requiere, en orden, confirmación de Edición, aprobación de Privacidad y autorización de Publicación. Si cambia una fuente o una autorización, volver a comprobar la colección completa y sus salidas antes de integrar el cambio en registro. La [apertura anticipada](architecture/decisions/0013-registry-refresh.md) solo adelanta la entrega del sitio: si falta una guía vigente o hay menos de dos incidentes distintos autorizados, se aplaza el lanzamiento de 1.0.

La decisión de apertura se aplica al sitio completo. **La versión 1.0 se lanza sin buzón privado de sugerencias de terceros**, con la decisión sobre su futuro documentada. No se exigen desgloses estadísticos que puedan identificar a personas.

## Mantenimiento y continuidad

Hasta la apertura, `brechas.cl` solo muestra la portada «En preparación». La decisión de apertura debe quedar documentada antes de integrar el PR de Release Please de la primera versión estable compatible desde `v0.8.0`. Quien integre ese PR autoriza la [entrega automática del sitio completo](repositorio.md#entrega-del-sitio).

Cada integración validada en `main` de registro actualiza la vista previa con el código de `main` del sitio y producción con la última versión estable compatible. Antes de cada despliegue se comprueba la vigencia del registro y después se verifica la versión servida.

Las [guías se revisan cada trimestre](politica-guias.md#publicar-corregir-o-retirar). Si una fuente cambia, se revisan todas las fichas que dependen de ella.

Un [retiro urgente](registro.md#cómo-retirar-la-autorización) se ejecuta de inmediato, aunque el registro quede vacío. No requiere esperar una nueva versión del software. Una reposición exige tres decisiones nuevas.
