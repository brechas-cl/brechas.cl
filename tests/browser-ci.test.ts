import { execFile } from "node:child_process";
import { once } from "node:events";
import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	symlink,
	writeFile,
} from "node:fs/promises";
import { createServer, type Socket } from "node:net";
import { dirname, join } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "vitest";
import { waitForNavigation } from "../scripts/browser-navigation.ts";
import { waitForDevTools } from "../scripts/browser-startup.ts";

test("waits for the full local DevTools address across stderr chunks", async () => {
	const stderr = new PassThrough();
	const endpoint = waitForDevTools(stderr);
	const url =
		"ws://127.0.0.1:4242/devtools/browser/01234567-89ab-cdef-0123-456789abcdef";
	stderr.write(
		`DevTools listening on ${url.replace("127.0.0.1", "example.invalid")}\n`,
	);
	stderr.write(`DevTools listening on ${url.slice(0, -12)}`);
	stderr.end(`${url.slice(-12)}\r\n`);
	await expect(endpoint).resolves.toBe(url);
});

test("rejects truncated Chrome output at EOF without echoing it", async () => {
	const stderr = new PassThrough();
	const endpoint = waitForDevTools(stderr);
	stderr.end(
		"DevTools listening on ws://127.0.0.1:4242/devtools/browser/01234567",
	);
	await expect(endpoint).rejects.toThrow(
		/^Chrome terminó antes de iniciar CDP$/,
	);
});

test("waits for the new document when Chrome replaces the execution context", async () => {
	let reads = 0;
	await waitForNavigation(async () => {
		reads++;
		if (reads === 1)
			throw new Error("Runtime.evaluate: Execution context was destroyed.");
		return reads === 3;
	}, "fixture");
	expect(reads).toBe(3);
});

test("does not retry failed assertions or disconnected browser sessions", async () => {
	const failure = new Error("Runtime.evaluate: Session closed");
	let reads = 0;
	await expect(
		waitForNavigation(async () => {
			reads++;
			throw failure;
		}, "fixture"),
	).rejects.toBe(failure);
	expect(reads).toBe(1);
});

const browserCi = fileURLToPath(
	new URL("../scripts/browser-ci.ts", import.meta.url),
);

test.skipIf(process.platform !== "linux").each([false, true])(
	"uses a private socket-safe temporary directory (long TMPDIR: %s)",
	async (long) => {
		const root = await mkdtemp("/tmp/bci-");
		try {
			const cwd = long ? join(root, "界".repeat(24)) : root;
			await mkdir(join(cwd, "scripts"), { recursive: true });
			await symlink(process.execPath, join(cwd, "pnpm"));
			await writeFile(
				join(cwd, "scripts", "demo.ts"),
				`console.log("Vista previa local con datos ficticios: http://127.0.0.1:1/");
setTimeout(() => process.exit(1), 12000);`,
			);
			await writeFile(
				join(cwd, "test:visual"),
				`import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = tmpdir();
const dir = join(root, ".org.chromium.Chromium.XXXXXX");
const socket = join(dir, "SingletonSocket");
if (Buffer.byteLength(socket) > 107 || (statSync(root).mode & 0o777) !== 0o700) process.exit(1);
mkdirSync(dir);
createServer().listen(socket, function () {
	writeFileSync("temp-root", root);
	this.close();
});`,
			);
			const result = await promisify(execFile)(process.execPath, [browserCi], {
				cwd,
				env: { ...process.env, PATH: cwd, TMPDIR: cwd },
				timeout: 8000,
			}).catch(() => undefined);
			expect(result?.stdout).toBe(
				"Demo ready. Running pnpm test:visual.\nBrowser checks passed.\n",
			);
			expect(result?.stderr).toBe("");
			const selected = await readFile(join(cwd, "temp-root"), "utf8");
			expect(dirname(selected) === (long ? "/tmp" : cwd)).toBe(true);
			await expect(stat(selected)).rejects.toMatchObject({ code: "ENOENT" });
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	},
	10000,
);

test.skipIf(process.platform === "win32")(
	"kills a SIGTERM-resistant visual descendant after pnpm exits",
	async () => {
		const root = await mkdtemp(join(process.cwd(), ".browser-ci-test-"));
		let peer: Socket | undefined;
		const server = createServer((socket) => {
			peer = socket;
			socket.resume();
		});
		try {
			await mkdir(join(root, "scripts"));
			await symlink(process.execPath, join(root, "pnpm"));
			await writeFile(
				join(root, "scripts", "demo.ts"),
				`console.log("Vista previa local con datos ficticios: http://127.0.0.1:1/");
setTimeout(() => process.exit(1), 12000);`,
			);
			await writeFile(
				join(root, "test:visual"),
				`import { fork } from "node:child_process";
console.log("browser-step:navigation");
console.log("browser-step:screenshot");
console.log("browser-step:guide-navigation");
console.log("browser-step:theme?fixture=discard");
console.error("discard");
fork("descendant.cjs").once("message", () => process.exit(7));`,
			);
			await writeFile(
				join(root, "descendant.cjs"),
				`const { connect } = require("node:net");
process.on("SIGTERM", () => {});
const socket = connect(Number(process.env.FIXTURE_PORT), "127.0.0.1", () => process.send("ready"));
socket.once("close", () => process.exit(0));`,
			);
			server.listen(0, "127.0.0.1");
			await once(server, "listening");
			const address = server.address();
			if (!address || typeof address === "string")
				throw new Error("Missing fixture port");
			const connected = once(server, "connection", {
				signal: AbortSignal.timeout(5000),
			});
			const exit = promisify(execFile)(process.execPath, [browserCi], {
				cwd: root,
				env: {
					...process.env,
					PATH: root,
					TMPDIR: root,
					FIXTURE_PORT: String(address.port),
				},
				timeout: 8000,
				killSignal: "SIGKILL",
			}).catch((error: unknown) => error);
			const [descendant] = (await connected) as [Socket];
			expect(await exit).toMatchObject({
				code: 7,
				signal: null,
				stdout:
					"Demo ready. Running pnpm test:visual.\nBrowser checks failed. stage=guide-navigation, views started=1\n",
				stderr: "",
			});
			if (!descendant.destroyed) {
				await once(descendant, "close", { signal: AbortSignal.timeout(1000) });
			}
		} finally {
			peer?.destroy();
			server.close();
			await rm(root, { recursive: true, force: true });
		}
	},
	15000,
);
