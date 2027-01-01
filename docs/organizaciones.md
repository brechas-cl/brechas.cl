# Directorio e historial de organizaciones

En `/organizaciones/` puedes consultar las entidades vinculadas a [brechas publicadas](ficha.md). El directorio se ordena por nombre y muestra el sector, el tipo de entidad y el país de la sede. Cuando se desconoce alguno de esos datos, se indica «Sin información». Incluye organizaciones con sede en otros países cuando hay impacto documentado en personas en Chile.

Si dos o más organizaciones del directorio tienen el mismo nombre, junto al nombre verás el país de la sede. Si aún coinciden, verás también el sector y, de ser necesario, el identificador de la dirección pública del perfil. Si el nombre con esas aclaraciones coincide con el de otra organización del directorio, verás el identificador de cada una. Estas referencias aparecen en los enlaces, las fichas y los resúmenes, incluso si solo una de esas organizaciones está vinculada al incidente. Cada organización conserva su propia dirección y su historial.

Cada nombre lleva a `/organizaciones/{id}/`. El historial presenta cada caso una sola vez, desde la ficha publicada más recientemente. La fecha corresponde a la publicación de esa versión, no necesariamente al día del incidente. Una brecha verificada puede tener un [riesgo indeterminado](https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md#cómo-asignamos-el-nivel) para las personas. Abre el título para consultar la evidencia y las recomendaciones. Si hay varias organizaciones vinculadas, puedes ir a cada una desde la ficha de la brecha.

La inclusión no atribuye responsabilidad. La ausencia de una organización tampoco descarta que haya tenido incidentes. Al compilar, Astro usa solo la [vista pública del registro](registro.md). Si se retira una ficha, el caso desaparece de todos los historiales en la próxima compilación. Si era el único caso publicado de una organización, también desaparecen su perfil y su entrada en el directorio.

Puedes combinar los filtros de sector y titularidad. El contador indica cuántas organizaciones cumplen ambos criterios. Usa «Limpiar filtros» para volver al listado completo. La selección se procesa en tu navegador, sin enviar consultas al servidor. Sin JavaScript se muestra el directorio completo, sin controles de filtrado.

En cada entrada y en su perfil verás la cantidad de incidentes publicados y la fecha de publicación más reciente de sus fichas vigentes. Un incidente compartido cuenta una vez por organización, así que sumar los contadores no da necesariamente el total de incidentes. El perfil también enlaza hasta tres organizaciones del mismo sector, en el orden del directorio. Si se desconoce el sector o no hay otras organizaciones en él, esa sección no aparece.

Cuando hay un logo o escudo disponible para una institución pública con al menos una ficha individual publicada, lo verás junto al nombre y podrás consultar los créditos de las imágenes en la página de brechas. En los demás casos se muestra un ícono de edificio. Si se retira la última ficha individual, el sitio deja de publicar la imagen y su crédito, aunque el perfil siga visible por un incidente compartido.

## Revisión local

Con la demo, selecciona «Cultura» y «Privada»: no debería haber resultados. Al cambiar a «Pública» debería quedar una organización. `node scripts/browser-ci.ts` comprueba los filtros en Chrome. `pnpm exec vitest run tests/organization-pages.test.ts tests/directory.test.ts` comprueba los retiros y los índices de presentación, incluida una colección de miles de homónimos. En cada ficha, las organizaciones aparecen en el orden definido en ella y las fuentes se ordenan por identificador. El directorio mantiene su propio orden alfabético.

En la [vista previa con datos ficticios](vista-previa.md), usa el teclado para ir del directorio a Núbula, luego a `demo-acceso` y de ahí a Órbita. El primer perfil tiene dos casos y el segundo, solo el compartido. En una pantalla angosta, comprueba el nombre largo y los dos niveles de riesgo en `/organizaciones/demo-red/`. En la compilación habitual con el registro vacío, el directorio explica que aún no hay fichas y no se generan perfiles.
