import { readFileSync } from "node:fs";
import { z } from "astro/zod";
import { visit } from "jsonc-parser";
import { registrySchema } from "../domain/validation.ts";

class RegistrySyntaxError extends Error {}

// JSON.parse enforces strict syntax but can overwrite keys and round numbers.
// Check the original tokens before trusting the parsed data.
function checkRegistryTokens(text: string) {
	const objects: Set<string>[] = [];
	visit(text, {
		onObjectBegin() {
			objects.push(new Set());
		},
		onObjectProperty(key, _offset, _length, line, column) {
			const keys = objects[objects.length - 1];
			if (keys.has(key)) {
				throw new RegistrySyntaxError(
					`Duplicate JSON key at line ${line + 1}, column ${column + 1}`,
				);
			}
			keys.add(key);
		},
		onObjectEnd() {
			objects.pop();
		},
		onLiteralValue(value, offset, length, line, column) {
			// Leave ordinary fractions to the schema for a more useful field path.
			if (
				Number.isSafeInteger(value) &&
				/[.eE]/.test(text.slice(offset, offset + length))
			) {
				throw new RegistrySyntaxError(
					`Expected a plain integer at line ${line + 1}, column ${column + 1}`,
				);
			}
		},
	});
}

function parseRegistry(file: URL) {
	try {
		// Keep a leading BOM in the text so strict JSON parsing rejects it.
		const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
		const text = decoder.decode(readFileSync(file));
		const input: unknown = JSON.parse(text);
		checkRegistryTokens(text);
		return registrySchema.parse(input);
	} catch (error) {
		if (error instanceof RegistrySyntaxError) throw error;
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
