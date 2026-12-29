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

Iniciativa independiente, gratuita y de código abierto. El registro no contiene incidentes publicados ni recibe denuncias.

Desde la portada puedes consultar la metodología, conocer el proyecto y recorrer los listados de brechas y organizaciones, incluso sin JavaScript. La portada destaca hasta tres fichas según su fecha de publicación, no la fecha del incidente.

La [vista previa local](docs/vista-previa.md) incluye tres [guías prácticas](docs/modelo-guias.md) para orientarse ante una filtración, recuperar cuentas y actuar ante un cargo desconocido. Los textos se pueden recorrer sin JavaScript. Con JavaScript, el índice de guías permite filtrar por tema o situación en el navegador, sin guardar ni enviar la consulta. La colección de producción está vacía.

El sitio sigue el tema de tu dispositivo. Si eliges claro u oscuro en la cabecera, se guarda solo esa preferencia en el almacenamiento local del navegador. Al volver al modo del sistema se borra. No se envía al servidor. Sin JavaScript se respeta el tema del dispositivo.

Las [fichas](docs/ficha.md) distinguen los hechos documentados, las respuestas de cada organización, las actuaciones oficiales y los cambios editoriales. En `/proyecto/` puedes consultar la [carta fundacional](docs/fundamentos.md), las responsabilidades del equipo y el procedimiento de rectificación.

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

## Desarrollo

Usa Node.js 24 LTS, Git y pnpm 11.25.0. La primera lectura del [registro público](https://github.com/brechas-cl/registro) requiere acceso HTTPS a GitHub. La [adquisición por revisión exacta](docs/adquisicion.md) se valida también al reutilizar la caché local. Desde la raíz del repositorio ejecuta

```sh
pnpm install --frozen-lockfile
pnpm dev
```

- `pnpm check` verifica la [política de código sin comentarios](docs/politica-codigo.md), formato, lint y tipos.
- `pnpm test` comprueba la portada, los esquemas y las reglas de verificación y riesgo con casos sintéticos. `pnpm test:coverage` también genera `coverage/lcov.info` para Codecov.
- `pnpm build` genera el sitio estático en `dist/`.
- `pnpm preview` sirve la compilación localmente.
- `pnpm dev:demo` genera y sirve una [vista previa con datos ficticios](docs/vista-previa.md) en una carpeta temporal. A diferencia de `pnpm preview`, no usa el `dist/` del proyecto.
- `pnpm editorial:rehearse` ejecuta el [ensayo de recuperación editorial](docs/ensayo-editorial.md) en Linux. Comprueba con fichas ficticias que restaurar una copia antigua no revierta un retiro.
- `pnpm test:visual http://127.0.0.1:4322/` ejecuta las [pruebas de navegador](docs/pruebas-visuales.md) con la dirección de esa demo.
- `node scripts/browser-ci.ts` inicia la demo en un puerto local disponible, ejecuta las pruebas en Chrome y detiene la demo, igual que en CI.

Consulta la [decisión de arquitectura](docs/architecture/decisions/0001-static.md), la [hoja de ruta](docs/roadmap.md), la [guía de contribución](CONTRIBUTING.md), los [controles de GitHub](docs/repositorio.md) y el [recorrido de revisión del equipo](docs/revision-equipo.md).

**No adjuntes filtraciones, credenciales ni datos personales en GitHub.** Revisa la [política de seguridad](SECURITY.md).

## Créditos

Proyecto chileno independiente inspirado en [brechas.es](https://github.com/midudev/brechas.es), de Miguel Ángel Durán (midudev). Código bajo [licencia MIT](LICENSE).

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es) se aplica solo a los derechos del proyecto sobre la selección y organización de metadatos propios. No incluye textos editoriales, identidad visual ni material de terceros.

El sitio sirve localmente [DM Sans](https://github.com/googlefonts/dm-fonts), de The DM Sans Project Authors, bajo la [SIL Open Font License 1.1](public/dm-sans-OFL.txt).

Los íconos de [Lucide](https://lucide.dev/) se integran como SVG estáticos con sus [licencias ISC y MIT](public/lucide-LICENSE.txt).
