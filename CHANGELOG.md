# Historial de cambios

## [0.2.1](https://github.com/brechas-cl/brechas.cl/compare/v0.2.0...v0.2.1) (2026-12-27)


### Bug Fixes

* **ui:** prevent layout shifts while fonts and search controls load ([#51](https://github.com/brechas-cl/brechas.cl/issues/51)) ([6b3f435](https://github.com/brechas-cl/brechas.cl/commit/6b3f435618ebd713e3a7f8f8ca1efb4af92258881cd5261ee0f80c03705cf006))

## 0.2.0 (2026-12-27)

Primera versión del software de **brechas.cl**. Reúne la metodología editorial y el registro estático. El sitio sigue en preparación, sin incidentes publicados ni recepción de denuncias. Esta versión no despliega el sitio ni autoriza la publicación de casos.

### Consulta del registro

- La portada enlaza la metodología y los listados de brechas y organizaciones. Cuando hay fichas públicas, muestra las tres más recientes por fecha de publicación.
- Cada ficha distingue las cifras de personas y registros afectados, su alcance geográfico y sus fuentes. Los perfiles de las organizaciones reúnen las fichas vinculadas.
- La búsqueda y los filtros por sector, riesgo y categoría de datos funcionan en el navegador. Los listados se pueden recorrer sin JavaScript.

### Metodología y privacidad

- La verificación exige evidencia de la brecha y de su impacto en Chile. El riesgo para las personas se evalúa por separado y puede quedar indeterminado aunque la brecha esté verificada.
- Publicar una ficha requiere confirmación editorial, revisión de privacidad y autorización expresa para la misma versión. Si cambia una fuente compartida, cada ficha que la cita requiere una nueva revisión.
- La compilación comprueba que las fichas pendientes o retiradas y los datos internos de revisión queden fuera del sitio generado.

### Diseño y desarrollo

- La identidad «Huella de alerta» incorpora componentes adaptables, tipografía local y etiquetas de riesgo que se entienden sin depender del color.
- `pnpm dev:demo` permite explorar el registro con ejemplos ficticios en una copia local aislada.
- El código incluye un esquema para validar la cronología de los incidentes.
