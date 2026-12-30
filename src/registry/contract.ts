import { createHash } from "node:crypto";

export function productionRevision() {
	const revision = process.env.BRECHAS_REGISTRY_REVISION;
	if (!revision) return undefined;
	if (!/^[a-f0-9]{40}$/.test(revision))
		throw new Error("Invalid editorial revision");
	return revision;
}

const serialize = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
export const digest = (bytes: string | Uint8Array) =>
	createHash("sha256").update(bytes).digest("hex");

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
