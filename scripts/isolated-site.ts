import { cpSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// The demo and build tests supply their own registry, never the working copy.
export function prepareIsolatedSite(root: string) {
	const project = resolve(import.meta.dirname, "..");
	for (const path of [
		"astro.config.mjs",
		"package.json",
		"tsconfig.json",
		"docs/fundamentos.md",
		"docs/metodologia.md",
		"docs/identidad/huella-de-alerta.svg",
		"public",
		"src",
	]) {
		cpSync(join(project, path), join(root, path), {
			recursive: true,
			filter: (file) => file !== join(project, "src/content"),
		});
	}
	mkdirSync(join(root, "src/content"));
	// Replace the adapter only in disposable copies. No production flag or
	// fallback to local data can turn a failed acquisition into a valid build.
	writeFileSync(
		join(root, "src/registry/archive.ts"),
		`import { loadRegistry } from "./load.ts";
export function loadArchive(root: URL) {
	return loadRegistry(new URL("src/content/registry.json", root));
}
`,
	);

	// Link packages individually so Astro and Vite keep their caches in this root.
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
