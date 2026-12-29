import { spawnSync } from "node:child_process";

if (process.argv.length !== 2) {
	console.error("El ensayo no acepta argumentos.");
	process.exitCode = 2;
} else {
	const result = spawnSync(
		process.execPath,
		[
			"node_modules/vitest/vitest.mjs",
			"run",
			"tests/editorial-rehearsal.test.ts",
		],
		{
			cwd: new URL("../../", import.meta.url),
			env: { ASTRO_TELEMETRY_DISABLED: "1" },
			stdio: "ignore",
		},
	);
	if (result.status === 0) {
		console.log("Ensayo editorial completado con datos ficticios.");
	} else {
		console.error("Falló el ensayo editorial. Revisa la guía de recuperación.");
		process.exitCode = 1;
	}
}
