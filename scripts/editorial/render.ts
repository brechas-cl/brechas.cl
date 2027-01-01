import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generationTime } from "../../src/registry/feeds.ts";
import { prepareIsolatedSite } from "../isolated-site.ts";
import { decodeExchange } from "./exchange.ts";

const adapter = `import { readFileSync } from "node:fs";
const { registry, transparency } = JSON.parse(readFileSync("exchange.json", "utf8"));
export async function getPublicRegistry() { return registry; }
export async function getPublicGuides() { return []; }
export function getPublicTransparency() { return transparency; }
`;

function remove(path: string) {
	try {
		rmSync(path, { recursive: true, force: true });
	} catch {
		throw new Error("Site cleanup failed");
	}
}

function prepare() {
	let root: string | undefined;
	try {
		root = mkdtempSync(join(tmpdir(), "editorial-"));
		prepareIsolatedSite(root);
		writeFileSync(
			join(root, "src/content.config.ts"),
			"export const collections = {};",
		);
		writeFileSync(join(root, "src/registry/public.ts"), adapter);
		return root;
	} catch {
		if (root) remove(root);
		throw new Error("Site preparation failed");
	}
}

export function createRenderer() {
	const root = prepare();
	const dist = join(root, "dist");
	const exchange = join(root, "exchange.json");
	let disposed = false;

	function render(text: string, generatedAt = generationTime()) {
		if (disposed) throw new Error("Renderer disposed");
		remove(dist);
		decodeExchange(text, generatedAt);
		try {
			writeFileSync(exchange, text, { flag: "wx", mode: 0o600 });
			const result = spawnSync(
				process.execPath,
				["node_modules/astro/bin/astro.mjs", "build"],
				{
					cwd: root,
					env: {
						ASTRO_TELEMETRY_DISABLED: "1",
						BRECHAS_FEED_GENERATED_AT: generatedAt,
					},
					stdio: "ignore",
				},
			);
			if (result.status !== 0) throw new Error("Astro build failed");
			return { dist, generatedAt };
		} catch {
			remove(dist);
			throw new Error("Site rendering failed");
		} finally {
			remove(exchange);
		}
	}

	function dispose() {
		if (!disposed) remove(root);
		disposed = true;
	}

	return { render, dispose };
}
