import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Registry } from "../domain/validation.ts";
import { loadArchive } from "./archive.ts";
import { generationTime } from "./feeds.ts";
import { getPublicGuides } from "./guides.ts";
import { assertPublicOutput } from "./output.ts";

const root = new URL("../../", import.meta.url);

function build() {
	let registry: Registry;
	try {
		registry = loadArchive(root);
	} catch (error) {
		return error instanceof Error ? error.message : "Invalid registry";
	}

	const generatedAt = generationTime();
	const result = spawnSync(
		process.execPath,
		["node_modules/astro/bin/astro.mjs", "build"],
		{
			cwd: root,
			env: { ...process.env, BRECHAS_FEED_GENERATED_AT: generatedAt },
			stdio: "ignore",
		},
	);
	if (result.status !== 0) return "Astro build failed";
	try {
		assertPublicOutput(registry, fileURLToPath(new URL("dist", root)), {
			requireOpenData: true,
			generatedAt,
			guides: getPublicGuides(generatedAt),
		});
	} catch {
		return "Unsafe static output";
	}
}

const failure = build();
if (failure) {
	console.error(failure);
	process.exitCode = 1;
}
