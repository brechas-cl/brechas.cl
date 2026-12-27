import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { createServer, type Socket } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "vitest";

const browserCi = fileURLToPath(
	new URL("../scripts/browser-ci.ts", import.meta.url),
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
			expect(await exit).toMatchObject({ code: 7, signal: null });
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
