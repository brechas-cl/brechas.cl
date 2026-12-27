# Hoja de ruta

- **0.0.1 · Fundación.** Portada, carta fundacional, integración continua y reglas de colaboración.
- **0.1 · [Metodología](metodologia.md).** Definir esquemas de organizaciones, incidentes y fuentes. Probar las reglas de verificación y riesgo con casos sintéticos.
- **0.2 · Registro.** Implementar fichas, búsqueda y filtros con revisión humana.
- **0.3 · Transparencia.** Incorporar cronología, respuestas por organización, actuaciones de autoridades y tribunales e historial editorial en las [fichas](ficha.md). Explicar en `/proyecto/` las responsabilidades y cómo se tratarán las solicitudes de rectificación.
- **0.4 · [Datos abiertos](datos-abiertos.md).** Publicar [estadísticas](estadisticas.md), límites de cobertura, [JSON y CSV con contrato v1](contrato-datos.md) y [RSS y Atom](suscripciones.md). Revisar los riesgos de reidentificación y probar la regeneración tras una corrección o retiro. Aplicar el diseño accesible a la consulta y [probarlo en un navegador](pruebas-visuales.md).
- **0.5 · [Transparencia y confianza](transparencia.md).** Separar el software, el [registro público](https://github.com/brechas-cl/registro) y el trabajo editorial privado. Comparar cambios con la última publicación confirmada, ensayar retiros y recuperaciones y explicar qué puede quedar en un historial público. Validar el ciclo con casos sintéticos.
- **0.6 · Comunidad.** Evaluar un buzón privado con eliminación automática y acceso restringido. La decisión requiere revisión jurídica, editorial y de privacidad. Descartarlo o aplazarlo no impide llegar a 1.0.
- **1.0 · Lanzamiento.** Completar revisión editorial, técnica, de accesibilidad y jurídica.

Antes de publicar el primer caso, verificar la normativa chilena vigente, las responsabilidades editoriales y los canales privados de seguridad y rectificación. El sitio seguirá en preparación hasta completar estas tareas.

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
