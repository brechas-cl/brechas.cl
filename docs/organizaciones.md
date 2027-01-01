# Directorio e historial de organizaciones

En `/organizaciones/` puedes consultar las entidades vinculadas a [brechas publicadas](ficha.md). El directorio se ordena por nombre y muestra el sector, el tipo de entidad y el país de la sede. Cuando se desconoce alguno de esos datos, se indica «Sin información». Incluye organizaciones con sede en otros países cuando hay impacto documentado en personas en Chile.

Si dos o más organizaciones del directorio tienen el mismo nombre, junto al nombre verás el país de la sede. Si aún coinciden, verás también el sector y, de ser necesario, el identificador de la dirección pública del perfil. Si el nombre con esas aclaraciones coincide con el de otra organización del directorio, verás el identificador de cada una. Estas referencias aparecen en los enlaces, las fichas y los resúmenes, incluso si solo una de esas organizaciones está vinculada al incidente. Cada organización conserva su propia dirección y su historial.

Cada nombre lleva a `/organizaciones/{id}/`. El historial presenta cada caso una sola vez, desde la ficha publicada más recientemente. La fecha corresponde a la publicación de esa versión, no necesariamente al día del incidente. Una brecha verificada puede tener un [riesgo indeterminado](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#cómo-asignamos-el-nivel) para las personas. Abre el título para consultar la evidencia y las recomendaciones. Si hay varias organizaciones vinculadas, puedes ir a cada una desde la ficha de la brecha.

La inclusión no atribuye responsabilidad. La ausencia de una organización tampoco descarta que haya tenido incidentes. Al compilar, Astro usa solo la [vista pública del registro](registro.md). Si se retira una ficha, el caso desaparece de todos los historiales en la próxima compilación. Si era el único caso publicado de una organización, también desaparecen su perfil y su entrada en el directorio.

## Revisión local

En la [vista previa con datos ficticios](vista-previa.md), usa el teclado para ir del directorio a Núbula, luego a `demo-acceso` y de ahí a Órbita. El primer perfil tiene dos casos y el segundo, solo el compartido. En una pantalla angosta, comprueba el nombre largo y los dos niveles de riesgo en `/organizaciones/demo-red/`. En la compilación habitual con el registro vacío, el directorio explica que aún no hay fichas y no se generan perfiles.
