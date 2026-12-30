import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkLinks } from "./check-links.ts";
import { prepareIsolatedSite } from "./isolated-site.ts";

const { values } = parseArgs({
	options: { port: { type: "string", default: "4322" } },
});
const port = Number(values.port);
if (!/^\d{1,5}$/.test(values.port) || port > 65535) {
	throw new Error("El puerto debe ser un número entre 0 y 65535.");
}

const project = resolve(import.meta.dirname, "..");
const root = mkdtempSync(join(tmpdir(), "brechas-demo-"));
process.once("exit", () => {
	process.chdir(project);
	rmSync(root, { recursive: true, force: true });
});
for (const signal of ["SIGINT", "SIGTERM"]) {
	process.once(signal, () => process.exit(0));
}

prepareIsolatedSite(root);
const { demoGuides } = await import("../tests/fixtures/demo-guides.ts");
writeFileSync(
	join(root, "src/registry/guide-data.json"),
	JSON.stringify(demoGuides),
);
cpSync(
	join(project, "tests/fixtures/demo.json"),
	join(root, "src/content/registry.json"),
);

process.chdir(root);
process.env.ASTRO_TELEMETRY_DISABLED = "1";
const build = spawnSync(process.execPath, ["src/registry/build-site.ts"], {
	stdio: "inherit",
});
if (build.status !== 0) process.exit(1);

const { errors } = checkLinks(join(root, "dist"));
if (errors.length) {
	for (const error of errors) console.error(error);
	process.exit(1);
}

const output = process.env.BRECHAS_DEMO_DIR;
if (output) {
	mkdirSync(output);
	cpSync(join(root, "dist"), output, { recursive: true });
}

const { preview } = await import("astro");
const server = await preview({
	logLevel: "error",
	server: { host: "127.0.0.1", port },
	vite: { preview: { strictPort: true } },
});
console.log(
	`Vista previa local con datos ficticios: http://127.0.0.1:${server.port}/`,
);
