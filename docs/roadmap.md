# Hoja de ruta

La primera apertura pública reunirá **tres guías prácticas y al menos dos fichas de incidentes distintos**. La prioridad es que una persona afectada pueda entender qué ocurrió, qué se sabe en Chile y qué hacer a continuación. Si falta una guía o una autorización, se aplaza la apertura. Una vez abierto el sitio, el mínimo nunca impide retirar una ficha.

## Versiones de software

- **0.0.1 · Fundación.** Portada, carta fundacional, integración continua y reglas de colaboración.
- **0.1 · [Metodología](metodologia.md).** Definir esquemas de organizaciones, incidentes y fuentes. Probar las reglas de verificación y riesgo con casos sintéticos.
- **0.2 · Registro.** Implementar fichas, búsqueda y filtros con revisión humana.
- **0.3 · Transparencia.** Incorporar cronología, respuestas por organización, actuaciones de autoridades y tribunales e historial editorial en las [fichas](ficha.md). Explicar en `/proyecto/` las responsabilidades y cómo se tratarán las solicitudes de rectificación.
- **0.4 · [Datos abiertos](datos-abiertos.md).** Publicar [estadísticas](estadisticas.md), límites de cobertura, [JSON y CSV con contrato v1](contrato-datos.md) y [RSS y Atom](suscripciones.md). Revisar los riesgos de reidentificación y probar la regeneración tras una corrección o retiro. Aplicar el diseño accesible a la consulta y [probarlo en un navegador](pruebas-visuales.md).
- **0.5 · [Transparencia y confianza](transparencia.md).** Separar el software, el [registro público](https://github.com/brechas-cl/registro) y el trabajo editorial privado. Comparar cambios con la última publicación confirmada, ensayar retiros y recuperaciones y explicar qué puede quedar en un historial público. Validar el ciclo con casos sintéticos.
- **[0.5.1 · Consolidación](https://github.com/brechas-cl/brechas.cl/milestone/8).** Mejorar textos y estados vacíos. Proteger el [repositorio](repositorio.md), automatizar las pruebas de navegador y la [política de código](politica-codigo.md) y preparar la [revisión del equipo](revision-equipo.md).
- **[0.6 · Operación editorial](https://github.com/brechas-cl/brechas.cl/milestone/9).** Ensayar en un entorno aislado la custodia persistente, el intercambio mínimo y la confirmación de cada publicación con datos ficticios. Tras un retiro, comprobar que ni un reinicio ni un respaldo antiguo puedan reactivar una ficha. Una reposición exige tres decisiones nuevas. El registro público conserva el contrato v1 vacío.
- **[0.7 · Infraestructura y producción](https://github.com/brechas-cl/brechas.cl/milestone/10).** Diseñar y ensayar los [canales privados](https://github.com/brechas-cl/brechas.cl/issues/32) con solicitudes ficticias. Probar [despliegue y recuperación](https://github.com/brechas-cl/brechas.cl/issues/33) en Cloudflare Workers Static Assets sin costo mensual adicional. Mantener autenticadas las demos de PR y los ensayos editoriales aislados. Solo la vista previa de `main` puede ser pública, con material autorizado y [exclusión de buscadores](https://github.com/brechas-cl/brechas.cl/issues/113). Verificar cabeceras, metadatos, rendimiento y purga de cachés. Completar el [ensayo editorial](https://github.com/brechas-cl/brechas.cl/issues/112) antes de confirmar el despliegue del sitio completo.
- **[0.8 · Comunidad](https://github.com/brechas-cl/brechas.cl/milestone/5).** Orientar la participación y evaluar un buzón privado con eliminación automática y acceso restringido. La decisión requiere revisión jurídica, editorial y de privacidad, luego de validar las declaraciones del proyecto. Si se aprueba, probar el descarte antes de activarlo. Descartarlo o aplazarlo no impide llegar a 1.0.
- **[0.9 · Candidata](https://github.com/brechas-cl/brechas.cl/milestone/11).** Completar la [revisión jurídica](https://github.com/brechas-cl/brechas.cl/issues/31), que puede iniciarse en paralelo. [Evaluar con personas](https://github.com/brechas-cl/brechas.cl/issues/34) la accesibilidad y la utilidad de las guías y el registro con casos ficticios. Verificar privacidad, seguridad y rendimiento, corregir los bloqueos y repetir los recorridos.
- **[1.0 · Lanzamiento](https://github.com/brechas-cl/brechas.cl/milestone/6).** Comprobar la vigencia de las guías, la colección y los canales privados. Documentar la [decisión humana de apertura](https://github.com/brechas-cl/brechas.cl/issues/35) y confirmar qué versión recibe el público.

## Hitos editoriales en paralelo

### [Guías · Primera edición](https://github.com/brechas-cl/brechas.cl/milestone/12)

Acordar con Edición la [política de las guías](politica-guias.md) ([#121](https://github.com/brechas-cl/brechas.cl/issues/121)) y validar el [modelo de contenido](modelo-guias.md) ([#122](https://github.com/brechas-cl/brechas.cl/issues/122)). En `/guias/`, mostrar primero la acción segura según la situación, con fuentes oficiales verificadas, fecha de revisión e historial de cambios. La [plantilla](https://github.com/brechas-cl/brechas.cl/issues/123) debe funcionar sin JavaScript.

| Guía | Situaciones que debe resolver |
| --- | --- |
| [Primeros pasos ante una filtración](https://github.com/brechas-cl/brechas.cl/issues/124) | Identificar qué pudo quedar expuesto y cómo actuar si se recibió un mensaje, se abrió un enlace o se entregaron datos. |
| [Recuperar y proteger cuentas](https://github.com/brechas-cl/brechas.cl/issues/125) | Distinguir si se conserva o se perdió el acceso. Priorizar el correo, revisar sesiones y verificar las rutas oficiales de recuperación. |
| [Fraude financiero y cargos desconocidos](https://github.com/brechas-cl/brechas.cl/issues/126) | Contactar al emisor, bloquear el medio de pago y conservar antecedentes. Revisar jurídicamente los derechos y plazos aplicables en Chile. |

Relacionar las guías con las [recomendaciones de cada ficha](https://github.com/brechas-cl/brechas.cl/issues/127) y darles acceso directo desde [portada, navegación y búsqueda local](https://github.com/brechas-cl/brechas.cl/issues/128). [Probar con personas](https://github.com/brechas-cl/brechas.cl/issues/130) que puedan identificar el primer paso y el canal oficial sin ayuda.

Asignar responsable y reemplazo por guía. [Revisar cada trimestre](https://github.com/brechas-cl/brechas.cl/issues/131) y ante cambios normativos, de proveedores o de recomendaciones. [Automatizar los avisos](https://github.com/brechas-cl/brechas.cl/issues/129) de enlaces rotos y revisiones vencidas. Solo una comprobación humana renueva la fecha de revisión.

### [Colección inicial · 2025–2026](https://github.com/brechas-cl/brechas.cl/milestone/13)

1. **Seleccionar por evidencia.** Acordar los [criterios de admisión](coleccion-inicial.md) para [priorizar incidentes de 2025 y 2026](https://github.com/brechas-cl/brechas.cl/issues/132). Admitir excepciones de 2024 solo con justificación, evidencia sólida y seguimiento posterior relevante. Exigir fuentes originales que acrediten tanto la brecha de datos personales como el impacto en personas en Chile. Una actuación posterior o una nueva versión de una ficha no constituye otro incidente.
2. **Preparar la investigación privada.** Validar el [catálogo de fuentes](catalogo-fuentes.md) y sus [condiciones de uso](https://github.com/brechas-cl/brechas.cl/issues/133). Ensayar el [procedimiento privado](investigacion-privada.md) con ejemplos ficticios ([#134](https://github.com/brechas-cl/brechas.cl/issues/134)). Mantener candidatos, expedientes y deliberaciones fuera de GitHub. [Revisar las novedades](https://github.com/brechas-cl/brechas.cl/issues/140) de ANCI/CSIRT, CMF y SERNAC cada semana, las del Consejo para la Transparencia cada dos semanas y los informes institucionales cada trimestre.
3. **Validar la publicación.** Acordar un [contrato de producción](https://github.com/brechas-cl/brechas.cl/issues/135) y [probarlo en copias aisladas](https://github.com/brechas-cl/brechas.cl/issues/136). El contrato v1 solo admite un registro vacío y el intercambio v2 del ensayo solo usa datos sintéticos. [Distinguir ocurrencia, divulgación, incorporación y actualización](https://github.com/brechas-cl/brechas.cl/issues/137) para no presentar un incidente histórico como una alerta nueva. [Verificar cifras y estadísticas](https://github.com/brechas-cl/brechas.cl/issues/138) sin confundir personas con registros ni inferir cifras chilenas a partir de totales internacionales.
4. **Ensayar y autorizar.** [Probar en un entorno restringido](https://github.com/brechas-cl/brechas.cl/issues/139) la apertura con dos incidentes ficticios y el retiro hasta dejar una ficha o ninguna. Verificar por HTTP las rutas y los archivos derivados, incluso tras restaurar un respaldo anterior. [Validar en privado la colección real](https://github.com/brechas-cl/brechas.cl/issues/141) solo cuando se cumplan los requisitos de operación.

## Condiciones de apertura

Antes de tratar casos reales, verificar la normativa chilena vigente, los responsables y suplentes, la custodia privada y el contrato de producción aprobado. Comprobar que los canales de seguridad del software, privacidad y rectificación funcionan por separado, con acceso restringido, escalamiento y eliminación. El ensayo de 0.7 no los habilita.

Cada versión de una ficha requiere, en orden, revisión editorial, revisión de privacidad y autorización humana de publicación. Volver a comprobar la colección y sus salidas si cambia una fuente o una autorización. Para abrir no se exige un buzón ciudadano ni desgloses estadísticos que puedan identificar a personas.

Hasta la apertura, `brechas.cl` solo puede servir la portada «En preparación». Tras su [primera entrega](repositorio.md#entrega-del-sitio), las versiones estables `v0.x.y` actualizan esa portada. Documentar la [decisión de apertura](https://github.com/brechas-cl/brechas.cl/issues/35) antes de integrar el PR de Release Please de la primera versión estable desde `v1.0.0`. Al integrarlo, una persona autoriza el cambio automático al sitio completo que verificó CI para el commit etiquetado. Comprobar antes la vigencia del registro y después la versión servida. Un retiro urgente debe poder ejecutarse sin esperar otra versión de software.

## Vigencia de la revisión editorial

En 0.1, `editorialReview` solo indica si la revisión está pendiente, si se confirmó el caso o si se descartó. No identifica la versión revisada. Si se reemplaza una fuente y se mantiene su identificador y su tipo, el caso puede seguir verificado sin que un editor haya leído el nuevo documento. Lo mismo puede ocurrir si cambian los antecedentes o la evaluación del riesgo y ambos hechos siguen teniendo respaldo en el registro.

### Criterios de aceptación de la versión 0.2

- Todo cambio sustantivo en las fuentes, la evidencia de la brecha o del impacto en Chile, las cifras o los factores de riesgo debe dejar la revisión pendiente y exigir una nueva revisión editorial completa. Si un editor comprueba que una corrección ortográfica no cambia el sentido, puede mantener el criterio editorial. Si cambia la huella, la revisión queda pendiente hasta que el editor registre esa comprobación y la decisión sobre la nueva versión.
- Si cambia una fuente compartida, se debe evaluar el cambio en **todas** las fichas que la citan y volver a revisarlas si es sustantivo, aunque se mantenga el identificador.
- Cada decisión debe permitir reconstruir quién revisó qué versión, cuándo y por qué, sin guardar antecedentes privados. La autoría de un cambio en Git no acredita por sí sola la revisión.
- La revisión de privacidad es obligatoria antes de publicar, incluido el riesgo de identificar a personas al combinar los datos.
- La publicación requiere una autorización independiente para la versión revisada. Ni la verificación del caso ni el nivel de riesgo autorizan su publicación.

### Criterios de aceptación de la versión 0.3

- Conservar la fuente y la precisión de cada fecha. Distinguir un anuncio, una medida ejecutada y un resultado acreditado. Documentar el estado de cada actuación oficial sin inferir responsabilidad.
- Incluir todos los cambios y dependencias en la [revisión de la ficha](registro.md). Comprobar la supresión en dos compilaciones sucesivas sin repetir información retirada en el historial.
- Revisar con el equipo la [accesibilidad](diseno.md#revisión-con-el-equipo), el lenguaje sobre actuaciones oficiales y el procedimiento de rectificación. Validar las declaraciones de financiamiento y conflictos de interés antes de publicarlas.
