import { cpSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function prepareIsolatedSite(root: string) {
	const project = resolve(import.meta.dirname, "..");
	for (const path of [
		"astro.config.mjs",
		"package.json",
		"tsconfig.json",
		"docs/fundamentos.md",
		"docs/metodologia.md",
		"docs/identidad/huella-de-alerta.svg",
		"docs/identidad/huella-animada.svg",
		"public",
		"src",
	]) {
		cpSync(join(project, path), join(root, path), {
			recursive: true,
			filter: (file) => file !== join(project, "src/content"),
		});
	}
	mkdirSync(join(root, "src/content"));
	writeFileSync(join(root, "src/registry/guide-data.json"), "[]");
	writeFileSync(
		join(root, "src/registry/archive.ts"),
		`import { loadRegistry } from "./load.ts";
import { projectPublicGuides } from "../domain/guides.ts";
import collection from "./guide-data.json" with { type: "json" };
export function loadArchive(root: URL, generatedAt = process.env.BRECHAS_FEED_GENERATED_AT ?? new Date().toISOString()) {
	return { ...loadRegistry(new URL("src/content/registry.json", root)), guides: projectPublicGuides(collection, generatedAt.slice(0, 10)) };
}
`,
	);

	for (const name of [
		"astro",
		"jsonc-parser",
		"@fontsource-variable/dm-sans",
		"@lucide/astro",
	]) {
		const target = join(root, "node_modules", name);
		mkdirSync(dirname(target), { recursive: true });
		symlinkSync(join(project, "node_modules", name), target, "junction");
	}
}
