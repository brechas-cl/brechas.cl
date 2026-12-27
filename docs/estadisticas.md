# Estadísticas del registro

`/estadisticas/` se genera con las fichas autorizadas que entrega `getPublicRegistry()` en cada compilación. El total público cuenta una ficha por identificador, incluso cuando hay menos de cinco. No representa todas las brechas ocurridas en Chile. No sumamos personas ni registros afectados.

La cobertura depende de la disponibilidad de evidencia pública y de la revisión editorial. Las diferencias en los recuentos entre sectores o años no miden la incidencia real de brechas.

## Cómo leer las tablas

- El año corresponde a la publicación de la versión vigente, no a la ocurrencia de la brecha. Una revisión puede cambiar el año de una ficha. Si se retira, deja de contar en la siguiente compilación.
- Una ficha cuenta una vez por sector de las organizaciones y por categoría de datos, aunque se repitan las organizaciones del mismo sector o haya varias fuentes para una categoría. Los grupos pueden superponerse: sus recuentos no se deben sumar.
- El riesgo es la evaluación editorial vigente, incluido el nivel indeterminado. Las categorías faltantes se cuentan como «Sin información».

## Tiempo hasta la detección

Para cada ficha exigimos una única fecha de ocurrencia y otra de detección. Todas las fuentes de cada hito deben coincidir en el día exacto. Excluimos hitos ausentes, disputados, aproximados, con fechas parciales, desconocidas o contradictorias, y detecciones anteriores a la ocurrencia.

Restamos días calendario en UTC. La detección el mismo día cuenta como cero. Ordenamos los intervalos y tomamos el central o el promedio de los dos centrales. La mediana describe solo las fichas comparables; no estima el tiempo de detección de las demás.

## Privacidad y verificación

Si un grupo o su complemento respecto del total tiene entre una y cuatro fichas, omitimos la tabla completa, incluidos los grupos sin información. Así evitamos revelar recuentos pequeños por resta. Si las fichas comparables son menos de cinco o quedan entre una y cuatro fuera del cálculo, omitimos tanto la mediana como la cantidad de fichas comparables.

La página no ofrece filtros ni envía valores omitidos al navegador. El umbral se aplica a esta vista, no anonimiza las fichas públicas. Consulta [Datos](/datos/) para conocer los archivos disponibles y sus condiciones.

Ejecuta `pnpm test tests/statistics.test.ts` para verificar los cálculos con datos sintéticos de `tests/fixtures/registry.ts`.
