# Experimento de integridad del manifiesto

La prueba aislada firma y verifica con Ed25519 un manifiesto sintético de dos campos: una versión correlativa y una referencia opaca. Usa `node:crypto` con claves efímeras generadas en memoria. Firma los bytes UTF-8 de un JSON con ambos campos en orden fijo. El experimento no lee ni escribe archivos, no usa servicios externos y no registra ni guarda las claves en Git. No incorpora firmas al sitio ni al proceso de publicación.

## Qué comprueba y qué queda fuera

- Una firma válida vincula esos bytes a la clave privada correspondiente a la clave pública usada para verificar. Si cambia la versión o la referencia, o si se usa otra clave pública, la verificación falla. Esto presupone obtener la clave pública por una vía confiable. La referencia por sí sola no acredita los bytes de un artefacto externo.
- Una versión anterior puede seguir teniendo una firma válida. Para determinar si corresponde a la versión vigente, la prueba compara con una versión conocida por separado. La firma no acredita una fecha ni el estado actual del sitio. En producción, ese estado confiable tendría que mantenerse fuera del manifiesto recibido y sobrevivir a restauraciones.
- La integridad no acredita la veracidad de una ficha, su revisión editorial o de privacidad, su autorización ni su publicación efectiva. Esas decisiones y comprobaciones siguen siendo independientes.

## Decisión y costos

Postergamos la firma en producción y cualquier anclaje externo. No se usará blockchain. Antes de reconsiderar la firma habría que definir el formato exacto de los bytes, qué artefactos cubrir y cómo distribuir la clave pública de confianza. La clave privada requeriría custodia externa al sitio, al repositorio y a la compilación, con acceso restringido, rotación, revocación y recuperación ensayada. Esos controles implican tiempo de operación, responsables y costo de servicio o infraestructura; la prueba no estima esos costos ni valida una custodia real.
