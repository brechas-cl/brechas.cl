import { createInterface } from "node:readline";
import type { Readable } from "node:stream";

export function waitForDevTools(stderr: Readable) {
	const lines = createInterface({
		input: stderr,
		crlfDelay: Number.POSITIVE_INFINITY,
	});
	return new Promise<string>((resolve, reject) => {
		const deadline = setTimeout(() => {
			reject(new Error("Chrome no inició"));
			lines.close();
		}, 30000);
		lines.on("line", (line) => {
			const match = line.match(
				/^DevTools listening on (ws:\/\/127\.0\.0\.1:\d{1,5}\/devtools\/browser\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/,
			);
			if (!match) return;
			clearTimeout(deadline);
			resolve(match[1]);
		});
		lines.once("error", () => {
			clearTimeout(deadline);
			reject(new Error("No se pudo leer el inicio de Chrome"));
		});
		lines.once("close", () => {
			clearTimeout(deadline);
			reject(new Error("Chrome terminó antes de iniciar CDP"));
		});
	});
}
