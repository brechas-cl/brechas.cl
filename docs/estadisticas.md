# Estadísticas del registro

`/estadisticas/` se genera con las fichas autorizadas que entrega `getPublicRegistry()` en cada compilación. El total público cuenta una ficha por identificador, incluso cuando hay menos de cinco. No representa todas las brechas ocurridas en Chile. No sumamos personas ni registros afectados.

La cobertura depende de la disponibilidad de evidencia pública y de la revisión editorial. Las diferencias en los recuentos entre sectores o años no miden la incidencia real de brechas.

## Cómo leer las tablas

- El año corresponde a la publicación de la versión vigente, no a la ocurrencia de la brecha. Una revisión puede cambiar el año de una ficha. Si se retira, deja de contar en la siguiente compilación.
- Una ficha cuenta una vez por sector de las organizaciones y por categoría de datos, aunque se repitan las organizaciones del mismo sector o haya varias fuentes para una categoría. Los grupos pueden superponerse: sus recuentos no se deben sumar.
- El riesgo es la evaluación editorial vigente, incluido el nivel indeterminado. Las categorías faltantes se cuentan como «Sin información».

## Tiempo hasta la detección

Este cálculo se puede ensayar con la cronología de la demo. Las estadísticas de producción todavía no usan la cronología del [contrato de fichas v1](campos-registro.md). Tampoco usan la fecha editorial como sustituto.

Para cada ficha exigimos una única fecha de ocurrencia y otra de detección. Todas las fuentes de cada hito deben coincidir en el día exacto. Excluimos hitos ausentes, disputados, aproximados, con fechas parciales, desconocidas o contradictorias, y detecciones anteriores a la ocurrencia.

Restamos días calendario en UTC. La detección el mismo día cuenta como cero. Ordenamos los intervalos y tomamos el central o el promedio de los dos centrales. La mediana describe solo las fichas comparables; no estima el tiempo de detección de las demás.

## Privacidad y verificación

Si un grupo o su complemento respecto del total tiene entre una y cuatro fichas, omitimos la tabla completa, incluidos los grupos sin información. Así evitamos revelar recuentos pequeños por resta. Si las fichas comparables son menos de cinco o quedan entre una y cuatro fuera del cálculo, omitimos tanto la mediana como la cantidad de fichas comparables.

En sectores y categorías de datos también contamos cuántas fichas tienen exactamente el mismo conjunto de etiquetas, sin importar el orden ni las repeticiones. Si algún conjunto aparece en una a cuatro fichas, omitimos solo la tabla correspondiente. Por ejemplo, si de 11 fichas cinco tienen solo A, cinco solo B y una ambas etiquetas, publicar los recuentos de A y B revelaría la coincidencia: 6 + 6 − 11 = 1.

La página no ofrece filtros ni envía valores omitidos al navegador. Este umbral no anonimiza las fichas ni sustituye la revisión de cruces entre tablas, descargas, versiones anteriores y fuentes externas. Consulta el [contrato de datos](contrato-datos.md) para conocer los archivos disponibles y sus condiciones.

Ejecuta `pnpm test tests/statistics.test.ts` para verificar los cálculos con datos sintéticos de `tests/fixtures/registry.ts`.
