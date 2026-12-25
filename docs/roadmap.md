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

Para la versión 0.2 recomendamos:

- Registrar la fecha de revisión y una justificación pública de la decisión sobre la versión revisada. Usar el historial de Git para atribuir los cambios y reconstruir qué se revisó, sin guardar antecedentes privados. La autoría de un cambio no acredita por sí sola la revisión.
- Dejar la revisión pendiente ante cambios sustantivos en las fuentes citadas, la evidencia de la brecha o del impacto en Chile, las cifras o los factores de riesgo. Volver a revisar todas las fichas afectadas si cambia una fuente compartida. Una corrección ortográfica que no cambia el sentido no invalida la revisión.
- Exigir una autorización de publicación independiente y específica para la versión revisada, después de evaluar la privacidad. Ni la verificación del caso ni el nivel de riesgo autorizan su publicación.
