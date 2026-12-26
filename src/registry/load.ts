import { readFileSync } from "node:fs";
import { z } from "astro/zod";
import { registrySchema } from "../domain/validation.ts";

function parseRegistry(file: URL) {
	try {
		const input: unknown = JSON.parse(readFileSync(file, "utf8"));
		return registrySchema.parse(input);
	} catch (error) {
		// Parser messages and unknown keys can quote the input. Only the strict
		// schema's field names and array indices are safe to report.
		if (error instanceof z.ZodError) {
			const paths = error.issues.map(({ path }) =>
				path.reduce<string>(
					(field, part) =>
						typeof part === "number"
							? `${field}[${part}]`
							: `${field}.${String(part)}`,
					"registry",
				),
			);
			throw new Error(`Invalid registry fields: ${paths.join(", ")}`);
		}
		throw new Error("Cannot read or parse registry.json");
	}
}

// Astro treats this prefix as an asset import, even for plain text. Inspect
// only parsed data so the path cannot contain keys from an unknown object.
function rejectAssetImports(value: unknown, path: string): void {
	if (typeof value === "string" && value.startsWith("__ASTRO_IMAGE_")) {
		throw new Error(`Reserved asset prefix at ${path}`);
	}
	if (Array.isArray(value)) {
		for (const [index, item] of value.entries()) {
			rejectAssetImports(item, `${path}[${index}]`);
		}
	} else if (value && typeof value === "object") {
		for (const [key, item] of Object.entries(value)) {
			rejectAssetImports(item, `${path}.${key}`);
		}
	}
}

export function loadRegistry(file: URL) {
	const registry = parseRegistry(file);
	rejectAssetImports(registry, "registry");
	return registry;
}
