import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { demoGuides } from "../../tests/fixtures/demo-guides.ts";
import { prepareIsolatedSite } from "../isolated-site.ts";
import { type BatchSize, performanceRegistry } from "./fixtures.ts";

export async function withSite(
	temp: string,
	size: BatchSize,
	withdrawn: boolean,
	measure: (origin: string) => Promise<void>,
) {
	process.env.ASTRO_TELEMETRY_DISABLED = "1";
	const root = mkdtempSync(join(temp, "site-"));
	try {
		prepareIsolatedSite(root);
		writeFileSync(
			join(root, "src/registry/guide-data.json"),
			JSON.stringify(demoGuides),
		);
		writeFileSync(
			join(root, "src/content/registry.json"),
			JSON.stringify(performanceRegistry(size, withdrawn)),
		);
		const build = spawnSync(process.execPath, ["src/registry/build-site.ts"], {
			cwd: root,
			env: {
				...process.env,
				ASTRO_TELEMETRY_DISABLED: "1",
				SOURCE_DATE_EPOCH: "1782864000",
			},
			stdio: "ignore",
			timeout: 480_000,
		});
		if (build.status !== 0) throw new Error("Synthetic build failed");
		const { preview } = await import("astro");
		const server = await preview({
			root,
			logLevel: "silent",
			server: { host: "127.0.0.1", port: 0 },
			vite: { preview: { strictPort: true } },
		});
		try {
			await measure(`http://127.0.0.1:${server.port}`);
		} finally {
			await server.stop();
		}
	} finally {
		rmSync(root, { force: true, recursive: true });
	}
}
