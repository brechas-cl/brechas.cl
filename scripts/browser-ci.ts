import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const root = mkdtempSync(join(tmpdir(), "brechas-browser-ci-"));
const options = {
	detached: true,
	env: { ...process.env, TMPDIR: root },
};
const demo = spawn(process.execPath, ["scripts/demo.ts", "--port", "0"], {
	...options,
	stdio: ["ignore", "pipe", "ignore"],
});
const lines = createInterface({ input: demo.stdout });
let visual: ReturnType<typeof spawn> | undefined;
let finished = false;

function stop(pid: number | undefined, signal: NodeJS.Signals) {
	if (!pid) return;
	try {
		process.kill(-pid, signal);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
	}
}

function finish(code: number, message: string) {
	if (finished) return;
	finished = true;
	process.exitCode = code;
	console.log(message);
	clearTimeout(timeout);
	lines.close();
	stop(visual?.pid, "SIGTERM");
	stop(demo.pid, "SIGTERM");
	setTimeout(() => {
		stop(visual?.pid, "SIGKILL");
		stop(demo.pid, "SIGKILL");
	}, 3000).unref();
}

const timeout = setTimeout(
	() => finish(1, "Browser checks timed out."),
	240_000,
);
process.on("SIGINT", () => finish(130, "Browser checks interrupted."));
process.on("SIGTERM", () => finish(143, "Browser checks terminated."));
process.once("exit", () => rmSync(root, { recursive: true, force: true }));
demo.once("error", () => finish(1, "Could not start the demo."));
demo.once("exit", (code) => finish(code || 1, "Demo stopped unexpectedly."));

lines.on("line", (line) => {
	if (finished || visual) return;
	const match = line.match(
		/^Vista previa local con datos ficticios: (http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/)$/,
	);
	if (!match) return;
	console.log("Demo ready. Running pnpm test:visual.");
	visual = spawn("pnpm", ["test:visual", match[1]], {
		...options,
		stdio: "ignore",
	});
	visual.once("error", () => finish(1, "Could not start browser checks."));
	visual.once("exit", (code) => {
		finish(
			code ?? 1,
			code === 0 ? "Browser checks passed." : "Browser checks failed.",
		);
	});
});
