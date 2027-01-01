const schema = {
	$schema: "https://json-schema.org/draft/2020-12/schema",
	type: "object",
	additionalProperties: false,
	required: ["id", "name"],
	properties: {
		id: { type: "string", pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", maxLength: 100 },
		name: { type: "string", minLength: 1, maxLength: 2000 },
		sector: {
			enum: [
				"administracion-municipal",
				"comercio",
				"educacion",
				"justicia",
				"mineria",
				"salud",
				"servicios-financieros",
				"tecnologia",
				"telecomunicaciones",
				"transporte",
			],
		},
		ownership: { enum: ["public", "private"] },
		country: { type: "string", minLength: 1, maxLength: 2000 },
	},
};

export const marker = Buffer.from(`${JSON.stringify(schema, null, 2)}\n`);
export const entity = {
	id: "demo",
	name: "Entidad de prueba",
	sector: "mineria",
};
