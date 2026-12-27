import { readFileSync } from "node:fs";
import { z } from "astro/zod";
import { visit } from "jsonc-parser";
import { registrySchema } from "../domain/validation.ts";

class RegistrySyntaxError extends Error {}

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
		const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
		const text = decoder.decode(readFileSync(file));
		const input: unknown = JSON.parse(text);
		checkRegistryTokens(text);
		return registrySchema.parse(input);
	} catch (error) {
		if (error instanceof RegistrySyntaxError) throw error;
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
