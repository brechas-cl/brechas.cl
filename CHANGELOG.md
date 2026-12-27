# Historial de cambios

## [0.3.0](https://github.com/brechas-cl/brechas.cl/compare/v0.2.1...v0.3.0) (2026-12-27)


### Features

* **domain:** bind transparency records to the reviewed incident version ([64b090e](https://github.com/brechas-cl/brechas.cl/commit/64b090ef584630759cde9aa798dd574bfb871e782b74795a791ed2baff04710d))
* **domain:** bind transparency records to the reviewed incident version ([d88ad13](https://github.com/brechas-cl/brechas.cl/commit/d88ad137fcdd634f1db6be382431978b99a4c85c705215ebe01ccbee9b76fe03))
* **incidents:** attribute documented responses to each organization ([df67ba3](https://github.com/brechas-cl/brechas.cl/commit/df67ba3761bc0cd5da7aa0c145286ef98fac1cef33d39dc10118f76e7d1d153f))
* **incidents:** attribute documented responses to each organization ([4d35a5b](https://github.com/brechas-cl/brechas.cl/commit/4d35a5b3d93cfe1158ff26dcf93e47be6eb9dad2549ed6d5d4b98b988b769101))
* **incidents:** distinguish official proceedings and their documented status ([6a79109](https://github.com/brechas-cl/brechas.cl/commit/6a79109ca0e486ce8fb88edc6647895d2bbddeed8ad314ec859073720d53bb1a))
* **incidents:** distinguish official proceedings and their documented status ([1abe177](https://github.com/brechas-cl/brechas.cl/commit/1abe177f6ca391749f6769aedc622d9396334e06e74953ecf8c17b13227a5cee))
* **incidents:** explain editorial changes and verify removal after rebuilds ([966ee38](https://github.com/brechas-cl/brechas.cl/commit/966ee381316265ffa5d1838bdb5339e17ce5551a800ade0309ba81efce05b6c7))
* **incidents:** explain editorial changes and verify removal after rebuilds ([f0c8e54](https://github.com/brechas-cl/brechas.cl/commit/f0c8e542de2dcae09c46877cb2ba68afcce47be306d57242d27fab714300db41))
* **incidents:** show sourced events and disputed dates in a timeline ([0e6b970](https://github.com/brechas-cl/brechas.cl/commit/0e6b970e31b3b85172172c83e98f19022e7ef7deb0ba9f7ef335018c3e09e72e))
* **incidents:** show sourced events and disputed dates in a timeline ([fa36415](https://github.com/brechas-cl/brechas.cl/commit/fa3641525892ba3ec69cd855ceba1336212258462905d4c8f18da0d6fff4007b))
* **project:** publish the charter and explain the correction process ([1ce369f](https://github.com/brechas-cl/brechas.cl/commit/1ce369fb5ab39f98894098aabaf186409ff8d92f8ef42e4bbfd7b0aabab28900))
* **project:** publish the charter and explain the correction process ([32c8a80](https://github.com/brechas-cl/brechas.cl/commit/32c8a8086f6d30e7128885ece2f449aa093be21c089e89c41f2bb8066f70c77c))


### Bug Fixes

* **incidents:** keep dated events in order alongside undated claims ([4809d6b](https://github.com/brechas-cl/brechas.cl/commit/4809d6bf03addee1841be142d8aa494a0f2e8c690e864f711089f044313853d1))
* **incidents:** order compatible dates by their shared interval ([f200cb4](https://github.com/brechas-cl/brechas.cl/commit/f200cb4a80084434e7235c79196896691ba34dcd56fe5e41ab302935c6938306))
* **registry:** detect omitted authority names in public prose ([b1e434d](https://github.com/brechas-cl/brechas.cl/commit/b1e434d843b9f177d398e0b6fd48b02e5b70e8c201de7d064869c628e22fe505))
* **registry:** distinguish response labels from omitted organization names ([2d19a00](https://github.com/brechas-cl/brechas.cl/commit/2d19a0075ae6ebfbda922cb7605b5ade5227fa26daa80e3a0475c164df6bd6ae))
* **registry:** recognize published proceeding labels in static output ([d001ef0](https://github.com/brechas-cl/brechas.cl/commit/d001ef0e20eafbe0a55a521e1922926b9fd31948ff22d7b1c297e9682dd7e108))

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
