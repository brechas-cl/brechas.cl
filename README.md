# brechas.cl

[![Integración continua](https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/brechas-cl/brechas.cl/actions/workflows/ci.yml)
[![Cobertura de pruebas en Codecov](https://codecov.io/gh/brechas-cl/brechas.cl/branch/main/graph/badge.svg)](https://app.codecov.io/gh/brechas-cl/brechas.cl)
[![Última versión publicada](https://img.shields.io/github/v/release/brechas-cl/brechas.cl?label=versi%C3%B3n)](https://github.com/brechas-cl/brechas.cl/releases)

**Registro público de brechas de seguridad en Chile**

Iniciativa independiente, gratuita y de código abierto. Estamos preparando el registro. Todavía no publicamos incidentes ni recibimos denuncias.

## Visión

Contribuir a un Chile donde las personas puedan conocer cómo se protege su información personal y las organizaciones rindan cuentas sobre su gestión y seguridad.

## Misión

Documentar, verificar y divulgar brechas de seguridad que comprometan datos personales en Chile, mediante información pública, accesible y sustentada en evidencia.

## Valores

Transparencia, independencia, rigor, privacidad, imparcialidad, responsabilidad, accesibilidad y colaboración. La [carta fundacional](docs/fundamentos.md) explica cómo los aplicamos.

## Metodología

La [metodología editorial](docs/metodologia.md) explica cómo verificamos una brecha y evaluamos el riesgo para las personas. Cruzamos la gravedad del daño con la evidencia de exposición. Si faltan antecedentes esenciales, el riesgo queda indeterminado, incluso cuando la brecha está verificada.

## Desarrollo

Usa Node.js 24 LTS y pnpm 11.25.0. Desde la raíz del repositorio ejecuta

```sh
pnpm install --frozen-lockfile
pnpm dev
```

- `pnpm check` verifica formato, lint y tipos.
- `pnpm test` comprueba la portada, los esquemas y las reglas de verificación y riesgo con casos sintéticos. `pnpm test:coverage` también genera `coverage/lcov.info` para Codecov.
- `pnpm build` genera el sitio estático en `dist/`.
- `pnpm preview` sirve la compilación localmente.

Consulta la [decisión de arquitectura](docs/architecture/decisions/0001-static.md), la [hoja de ruta](docs/roadmap.md) y la [guía de contribución](CONTRIBUTING.md).

**No adjuntes filtraciones, credenciales ni datos personales en GitHub.** Revisa la [política de seguridad](SECURITY.md).

## Créditos

Proyecto chileno independiente inspirado en [brechas.es](https://github.com/midudev/brechas.es), de Miguel Ángel Durán (midudev). Código bajo [licencia MIT](LICENSE).
