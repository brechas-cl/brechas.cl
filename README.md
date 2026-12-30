<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/identidad/huella-de-alerta-negativo.svg">
    <img src="docs/identidad/huella-de-alerta.svg" width="320" alt="brechas.cl">
  </picture>
</h1>

<p align="center"><strong>Registro público de brechas de seguridad en Chile</strong></p>

<p align="center">
  <a href="https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml"><img src="https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml/badge.svg?branch=main&amp;event=push" alt="Integración continua"></a>
  <a href="https://app.codecov.io/gh/brechas-cl/brechas.cl"><img src="https://codecov.io/gh/brechas-cl/brechas.cl/branch/main/graph/badge.svg" alt="Cobertura de pruebas en Codecov"></a>
  <a href="https://github.com/brechas-cl/brechas.cl/releases"><img src="https://img.shields.io/github/v/release/brechas-cl/brechas.cl?label=versi%C3%B3n" alt="Última versión publicada"></a>
</p>

brechas.cl es una iniciativa independiente, gratuita y de código abierto inspirada en [brechas.es](https://github.com/midudev/brechas.es), de Miguel Ángel Durán (midudev).

## Qué puedes consultar

Desde la portada puedes consultar la metodología, conocer el proyecto y recorrer los listados de brechas y organizaciones, incluso sin JavaScript. La portada destaca hasta tres fichas según su fecha de publicación, no la fecha del incidente.

La [vista previa local](docs/vista-previa.md) incluye tres [guías prácticas](docs/modelo-guias.md) para orientarse ante una filtración, recuperar cuentas y actuar ante un cargo desconocido. Los textos se pueden recorrer sin JavaScript. Con JavaScript, el índice de guías permite filtrar por tema o situación en el navegador, sin guardar ni enviar la consulta. La colección de producción está vacía.

El sitio sigue el tema de tu dispositivo. Si eliges claro u oscuro en la cabecera, se guarda solo esa preferencia en el almacenamiento local del navegador. Al volver al modo del sistema se borra. No se envía al servidor. Sin JavaScript se respeta el tema del dispositivo.

Las [fichas](docs/ficha.md) distinguen los hechos documentados, las respuestas de cada organización, las actuaciones oficiales y los cambios editoriales. En `/proyecto/` puedes consultar la [carta fundacional](docs/fundamentos.md), las responsabilidades del equipo, la declaración de financiamiento y conflictos de interés y el procedimiento de rectificación.

Con fichas disponibles y JavaScript activo, puedes buscar una organización o un incidente. La [búsqueda](docs/busqueda.md) se realiza en tu navegador. Al pasar de la portada al listado, la consulta viaja después de `#` en la dirección. El servidor recibe la solicitud del listado sin ese texto. El sitio no registra ni guarda la consulta, pero puede quedar en el historial del navegador, los marcadores o un enlace compartido. No ingreses datos personales.

En `/datos/` puedes descargar [metadatos en JSON y CSV](docs/contrato-datos.md), consultar las [estadísticas del registro](docs/estadisticas.md) y suscribirte por [RSS o Atom](docs/suscripciones.md). Las descargas se regeneran con las fichas autorizadas. Consulta la [política de datos abiertos](docs/datos-abiertos.md) antes de reutilizarlas.

En `/transparencia/` puedes consultar la [política de cambios y retiros](docs/transparencia.md) y el estado del historial. El [registro público](https://github.com/brechas-cl/registro) está separado del software. Su primer contrato admite solo un registro vacío. La ausencia de una ficha no confirma un retiro.

## Visión

Contribuir a un Chile donde las personas puedan conocer cómo se protege su información personal y las organizaciones rindan cuentas sobre su gestión y seguridad.

## Misión

Documentar, verificar y divulgar brechas de seguridad que comprometan datos personales en Chile, mediante información pública, accesible y sustentada en evidencia.

## Valores

Transparencia, independencia, rigor, privacidad, imparcialidad, responsabilidad, accesibilidad y colaboración. La [carta fundacional](docs/fundamentos.md) explica cómo los aplicamos.

## Metodología

La [metodología editorial](docs/metodologia.md) explica cómo verificamos una brecha y evaluamos el riesgo para las personas. Cruzamos la gravedad del daño con la evidencia de exposición. Si faltan antecedentes esenciales, el riesgo queda indeterminado, incluso cuando la brecha está verificada.

## Identidad visual

**Huella de alerta** combina una huella digital y un signo de exclamación. La [guía de identidad visual](docs/identidad/README.md) reúne los archivos de la marca y explica cómo usar el logotipo, el color y la tipografía. Consulta el [sistema de diseño](docs/diseno.md) para usar los componentes de Astro y revisar la muestra local.

## Colaborar

Aceptamos correcciones y mejoras al código, la documentación y la accesibilidad del sitio. Consulta la [hoja de ruta](docs/roadmap.md) y las [tareas disponibles](https://github.com/brechas-cl/brechas.cl/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22%20no%3Aassignee).

La [guía de contribución](CONTRIBUTING.md) explica cómo instalar el proyecto, ejecutar las pruebas y enviar una propuesta de cambio.

## Licencias

El código se distribuye bajo la [licencia MIT](LICENSE).

La licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es) se aplica solo a los derechos del proyecto sobre la selección y organización de metadatos propios. Quedan fuera los textos editoriales, la identidad visual y el material de terceros.
