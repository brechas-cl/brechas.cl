import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished } from "vitest";
import { prepareIsolatedSite } from "../../scripts/isolated-site";
import type { Registry } from "../../src/domain/validation";

// Rebuild within one test's disposable site to exercise its Astro cache.
export function createAstroSite() {
	const root = mkdtempSync(join(tmpdir(), "brechas-pages-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	prepareIsolatedSite(root);

	function build(registry: Registry, generatedAt?: string) {
		writeFileSync(
			join(root, "src/content/registry.json"),
			JSON.stringify(registry),
		);
		// Freeze only the coordinator clock; Astro must receive the truncated instant.
		const args = generatedAt
			? [
					"--import",
					`data:text/javascript,Date.now=()=>${Date.parse(generatedAt) + 987}`,
				]
			: [];
		const result = spawnSync(
			process.execPath,
			[...args, "src/registry/build-site.ts"],
			{
				cwd: root,
				stdio: "ignore",
			},
		);
		expect(result.status).toBe(0);
	}

	return { dist: join(root, "dist"), build };
}
