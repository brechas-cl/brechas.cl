import { createHash } from "node:crypto";

const serialize = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
export const digest = (bytes: string | Uint8Array) =>
	createHash("sha256").update(bytes).digest("hex");

// The first permanence contract deliberately accepts only the initial state.
// A nonempty public archive needs a new contract and a separate human decision.
export function registryFiles() {
	const snapshot = {
		version: 1,
		organizations: [],
		sources: [],
		incidents: [],
		history: [],
	};
	const data = serialize(snapshot);
	const schema = serialize({
		$schema: "https://json-schema.org/draft/2020-12/schema",
		type: "object",
		const: snapshot,
	});
	const manifest = serialize({
		version: 1,
		files: { "registry.json": digest(data), "schema.json": digest(schema) },
	});
	return {
		"registry.json": data,
		"schema.json": schema,
		"manifest.json": manifest,
	};
}
