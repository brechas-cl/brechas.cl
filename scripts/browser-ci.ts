import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { browserProgress } from "./browser-progress.ts";

function createTempRoot() {
	const prefix = "brechas-browser-ci-";
	const inherited = resolve(tmpdir(), prefix);
	const unixSocketPathBytes = 107;
	const mkdtempSuffixBytes = 6;
	const chromeSocketSuffixBytes = 48;
	const needsShortPath =
		process.platform === "linux" &&
		Buffer.byteLength(inherited) +
			mkdtempSuffixBytes +
			chromeSocketSuffixBytes >
			unixSocketPathBytes;
	try {
		return mkdtempSync(needsShortPath ? join("/tmp", prefix) : inherited);
	} catch {
		console.error("Could not create the browser checks temporary directory.");
		process.exit(1);
	}
}

const root = createTempRoot();
const options = {
	detached: true,
	env: { ...process.env, TMPDIR: root },
};
const demo = spawn(process.execPath, ["scripts/demo.ts", "--port", "0"], {
	...options,
	stdio: ["ignore", "pipe", "ignore"],
});
const lines = createInterface({ input: demo.stdout });
const progress = browserProgress();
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
	console.log(code && visual ? `${message} ${progress.describe()}` : message);
	clearTimeout(timeout);
	lines.close();
	stop(visual?.pid, "SIGTERM");
	stop(demo.pid, "SIGTERM");
	setTimeout(() => {
		stop(visual?.pid, "SIGKILL");
		stop(demo.pid, "SIGKILL");
	}, 3000);
}

const timeout = setTimeout(
	() => finish(1, "Browser checks timed out."),
	240_000,
);
process.on("SIGINT", () => finish(130, "Browser checks interrupted."));
process.on("SIGTERM", () => finish(143, "Browser checks terminated."));
process.once("exit", () => {
	try {
		rmSync(root, { recursive: true, force: true });
	} catch {
		console.error("Could not clean up the browser checks temporary directory.");
		process.exitCode ||= 1;
	}
});
demo.once("error", () => finish(1, "Could not start the demo."));
demo.once("exit", (code) => finish(code || 1, "Demo stopped unexpectedly."));

lines.on("line", (line) => {
	if (finished || visual) return;
	const match = line.match(
		/^Vista previa local con datos ficticios: (http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/)$/,
	);
	if (!match) return;
	console.log("Demo ready. Running pnpm test:visual.");
	const checks = spawn("pnpm", ["test:visual", match[1]], {
		...options,
		env: { ...options.env, BRECHAS_BROWSER_PROGRESS: "1" },
		stdio: ["ignore", "pipe", "ignore"],
	});
	visual = checks;
	createInterface({ input: checks.stdout }).on("line", progress.record);
	visual.once("error", () => finish(1, "Could not start browser checks."));
	visual.once("exit", (code) => {
		finish(
			code ?? 1,
			code === 0 ? "Browser checks passed." : "Browser checks failed.",
		);
	});
});
