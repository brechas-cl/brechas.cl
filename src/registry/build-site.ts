import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Archive, loadArchive } from "./archive.ts";
import { productionRevision } from "./contract.ts";
import { generationTime } from "./feeds.ts";
import { getPublicGuides } from "./guides.ts";
import { assertPublicOutput } from "./output.ts";

const root = new URL("../../", import.meta.url);

function build() {
	let registry: Archive;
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
		if (registry.production)
			writeFileSync(
				new URL("dist/registro.txt", root),
				`${productionRevision()}\n`,
				{ flag: "wx" },
			);
	} catch {
		return "Unsafe static output";
	}
}

const failure = build();
if (failure) {
	console.error(failure);
	process.exitCode = 1;
}
