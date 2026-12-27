import Ajv from "ajv/dist/2020";
import { expect, test } from "vitest";
import { digest, registryFiles } from "../src/registry/contract";

test("the permanence contract rejects even a valid-looking editorial archive", () => {
	const files = registryFiles();
	const validate = new Ajv().compile(JSON.parse(files["schema.json"]));
	const snapshot = JSON.parse(files["registry.json"]);
	expect(validate(snapshot)).toBe(true);
	for (const patch of [
		{ incidents: [{}] },
		{ history: [{ kind: "correction" }] },
		{ rationale: "Synthetic" },
		{ version: 2 },
	]) {
		expect(validate({ ...snapshot, ...patch })).toBe(false);
	}
	expect(JSON.parse(files["manifest.json"])).toEqual({
		version: 1,
		files: {
			"registry.json": digest(files["registry.json"]),
			"schema.json": digest(files["schema.json"]),
		},
	});
});
