<h1 align="center">
  <img src="docs/identidad/logotipo-horizontal.svg" width="320" alt="brechas.cl">
</h1>

<p align="center"><strong>Registro público de brechas de seguridad en Chile</strong></p>

<p align="center">
  <a href="https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml"><img src="https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml/badge.svg?branch=main&amp;event=push" alt="Integración continua"></a>
  <a href="https://app.codecov.io/gh/brechas-cl/brechas.cl"><img src="https://codecov.io/gh/brechas-cl/brechas.cl/branch/main/graph/badge.svg" alt="Cobertura de pruebas en Codecov"></a>
  <a href="https://github.com/brechas-cl/brechas.cl/releases"><img src="https://img.shields.io/github/v/release/brechas-cl/brechas.cl?label=versi%C3%B3n" alt="Última versión publicada"></a>
</p>

**brechas.cl** es una iniciativa ciudadana independiente y de código abierto dedicada a documentar y divulgar brechas de seguridad que afectan a personas en Chile.

A partir de fuentes públicas, explicamos qué ocurrió, qué datos personales podrían estar en riesgo y qué medidas puedes tomar para protegerte.

**[Registro público de brechas](https://github.com/brechas-cl/registro)** · [Metodología](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md) · [Hoja de ruta](https://github.com/brechas-cl/brechas.cl/milestones)

Estamos preparando guías prácticas y la primera colección de fichas. Para aportar una noticia o ayudar a investigar un incidente, [busca la organización en Discussions del registro](https://github.com/brechas-cl/registro/discussions). Comparte solo fuentes públicas seguras, sin datos personales ni enlaces a filtraciones.

Puedes explorar la vista previa en **[preview.brechas.cl](https://preview.brechas.cl)**

## Qué incluye el sitio completo

- **[Brechas de seguridad](docs/ficha.md).** Hechos documentados, datos comprometidos, riesgos para las personas, recomendaciones y fuentes originales.
- **[Organizaciones](docs/organizaciones.md).** Directorio de entidades públicas y privadas y su historial de incidentes documentados.
- **[Guías prácticas](docs/modelo-guias.md).** Orientación para actuar ante una filtración de datos, recuperar el acceso a tus cuentas o responder a un cargo desconocido.
- **[Estadísticas](docs/estadisticas.md).** Distribución de las brechas registradas por año de publicación, sector, categoría de datos y nivel de riesgo.
- **[Datos abiertos](docs/datos-abiertos.md).** Descargas en JSON y CSV para consultar y reutilizar los metadatos del registro.
- **[Transparencia](docs/transparencia.md).** Criterios de publicación, correcciones, actualizaciones y retiros de fichas.

Puedes [buscar](docs/busqueda.md) incidentes y organizaciones sin enviar tu consulta al servidor y seguir las publicaciones mediante [RSS o Atom](docs/suscripciones.md).

## Visión

Contribuir a un Chile donde las personas puedan conocer cómo se protege su información personal y las organizaciones rindan cuentas sobre su gestión y seguridad.

## Misión

Documentar, verificar y divulgar brechas de seguridad que comprometan datos personales en Chile, mediante información pública, accesible y sustentada en evidencia.

## Valores

Transparencia, independencia, rigor, privacidad, imparcialidad, responsabilidad, accesibilidad y colaboración. La [carta fundacional](docs/fundamentos.md) explica cómo los aplicamos.

## Metodología

La [metodología editorial](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md) explica cómo verificamos una brecha y evaluamos el riesgo para las personas. Cruzamos la gravedad del daño con la evidencia de exposición. Si faltan antecedentes esenciales, el riesgo queda indeterminado, incluso cuando la brecha está verificada.

## Identidad visual

**Huella de alerta** es el símbolo de brechas.cl. La huella digital representa la identidad de las personas, mientras que la estrella y los colores azul, blanco y rojo evocan la bandera de Chile.

La [guía de identidad visual](docs/identidad/README.md) reúne los recursos de la marca y establece los criterios de uso del logotipo, la paleta de colores y la tipografía.

## Colaborar

- **[Desarrollo y diseño](CONTRIBUTING.md).** Código, documentación, pruebas y accesibilidad de la plataforma.
- **[Contenido e investigación](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md).** Dónde compartir fuentes, contrastar antecedentes y proponer una ficha en el repositorio del registro.

## Agradecimientos

Este proyecto nace inspirado en [brechas.es](https://github.com/midudev/brechas.es), iniciativa de Miguel Ángel Durán (midudev).

## Licencias

Los [logos y escudos de instituciones](src/assets/logos/LICENSE.md) tienen licencias propias. Solo se publica la imagen local y su crédito cuando una ficha visible identifica a una única organización pública con logo disponible. En los demás casos se muestra un ícono genérico. La compilación no descarga imágenes ni consulta Wikimedia Commons.

Antes de agregar un recurso, verifica en Commons la identidad, la autoría y el permiso para adaptarlo. En `src/assets/logos/`, guarda `<id>.webp` sin pérdida, centrado y sin deformar sobre fondo transparente de 256 × 256 px. Registra en `<id>.license.json` el título, la atribución completa, el enlace a la página del archivo, la licencia elegida, los cambios y el SHA-256 del WebP. Conserva la licencia de origen en la adaptación. Ejecuta `node scripts/logos.ts --write` para regenerar los créditos y `pnpm check` para comprobar los pares de archivos, sus metadatos y el listado.

El código se distribuye bajo la [licencia MIT](LICENSE).

La licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es) se aplica solo a los derechos del proyecto sobre la selección y organización de metadatos propios. Quedan fuera los textos editoriales, la identidad visual y el material de terceros.
