# Hoja de ruta

- **0.0.1 · Fundación.** Portada, carta fundacional, integración continua y reglas de colaboración.
- **0.1 · [Metodología](metodologia.md).** Definir esquemas de organizaciones, incidentes y fuentes. Probar las reglas de verificación y riesgo con casos sintéticos.
- **0.2 · Registro.** Implementar fichas, búsqueda y filtros con revisión humana.
- **0.3 · Transparencia.** Distinguir fechas, respuestas y actuaciones regulatorias. Registrar correcciones.
- **0.4 · Datos abiertos.** Publicar estadísticas, límites de cobertura, JSON, CSV y RSS tras revisar la posibilidad de reidentificación.
- **0.5 · Comunidad.** Evaluar un buzón privado con eliminación automática y acceso restringido.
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
