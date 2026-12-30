# Validación de enlaces internos

Desde la raíz del proyecto, con Node.js 24 y las dependencias instaladas:

```sh
pnpm build
pnpm check:links
```

El segundo comando revisa la última compilación en `dist/`. Vuelve a compilar después de cambiar una página. En CI se ejecuta después de `pnpm build`. La [vista previa con datos ficticios](vista-previa.md) también revisa su propia compilación antes de iniciar el servidor. Así se comprueban las páginas que solo existen en la demo.

El validador lee los enlaces `href` de `a` y `area` en el HTML generado. Resuelve las rutas relativas desde cada página, respeta el primer `base` con `href` y reconoce las URL absolutas del origen `https://brechas.cl`. Acepta archivos, descargas y directorios con `index.html`, con o sin barra final. Distingue mayúsculas y minúsculas.

Para destinos HTML, comprueba que el fragmento corresponda a un `id` o al atributo `name` de un enlace. Admite `#top` y los fragmentos de búsqueda `#q=` en `/brechas/`. Los parámetros de consulta no cambian el archivo que se busca. No ejecuta JavaScript ni hace solicitudes de red.

## Interpretar un error

Ejemplo ficticio:

```text
/guias/index.html:4:12 Missing fragment
```

Abre `dist/guias/index.html` en la línea 4, columna 12. Comprueba el `href` y busca el identificador en la página de destino. Corrige la plantilla o el contenido de origen. El diagnóstico omite el valor del enlace para evitar registrar consultas o fragmentos.

`Missing local destination` indica que falta el archivo o índice de destino. `Invalid URL` e `Invalid URL encoding` indican problemas de formato o codificación. Si falta la compilación, no contiene HTML o hay errores, el proceso termina con código 1.

Las pruebas usan archivos ficticios y se ejecutan con `pnpm exec vitest run tests/check-links.test.ts`. Esta parte de [#129](https://github.com/brechas-cl/brechas.cl/issues/129) no comprueba destinos externos, redirecciones del servidor, fechas de revisión ni avisos de mantenimiento.
