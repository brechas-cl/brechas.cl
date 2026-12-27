import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const [, , address] = process.argv;
assert(address && process.argv.length === 3, "Uso: pnpm test:visual URL");
const base = new URL(address);
assert(
	["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) &&
		base.href === `${base.origin}/` &&
		base.protocol === "http:",
	"Usa la raíz HTTP de la demo local",
);
const response = await fetch(base, {
	redirect: "error",
	signal: AbortSignal.timeout(5000),
});
assert(
	response.ok && (await response.text()).includes("/brechas/demo-"),
	"Se requiere la demo sintética",
);

async function connect(endpoint: string) {
	const socket = new WebSocket(endpoint);
	await once(socket, "open", { signal: AbortSignal.timeout(5000) });
	let sequence = 0;
	let sessionId: string | undefined;
	async function send<T = unknown>(
		method: string,
		params: object = {},
	): Promise<T> {
		const id = ++sequence;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(
				() => finish(new Error(`Tiempo agotado: ${method}`)),
				10000,
			);
			function finish(error?: Error) {
				clearTimeout(timer);
				socket.removeEventListener("message", receive);
				if (error) reject(error);
			}
			function receive(event: MessageEvent) {
				const packet = JSON.parse(event.data);
				if (packet.id !== id) return;
				if (packet.error)
					return finish(new Error(`${method}: ${packet.error.message}`));
				finish();
				resolve(packet.result);
			}
			socket.addEventListener("message", receive);
			socket.send(JSON.stringify({ id, sessionId, method, params }));
		});
	}
	const { targetId } = await send<{ targetId: string }>("Target.createTarget", {
		url: "about:blank",
	});
	sessionId = (
		await send<{ sessionId: string }>("Target.attachToTarget", {
			targetId,
			flatten: true,
		})
	).sessionId;
	async function evaluate<T>(expression: string) {
		const { result, exceptionDetails } = await send<{
			result: { value: T };
			exceptionDetails?: unknown;
		}>("Runtime.evaluate", {
			expression,
			awaitPromise: true,
			returnByValue: true,
		});
		assert(!exceptionDetails, "Falló la evaluación en Chrome");
		return result.value;
	}
	async function press(key: "Tab" | "Enter") {
		for (const type of ["rawKeyDown", "keyUp"])
			await send("Input.dispatchKeyEvent", {
				type,
				key,
				code: key,
				windowsVirtualKeyCode: key === "Tab" ? 9 : 13,
			});
	}
	return { send, evaluate, press, socket };
}

// Serialized into the isolated test tab. Use Chrome's own CSS color parser.
function inspectPage() {
	const canvas = document
		.createElement("canvas")
		.getContext("2d", { willReadFrequently: true });
	if (!canvas) throw new Error("Canvas");
	function luminance() {
		if (!canvas) throw new Error("Canvas");
		const [r, g, b] = Array.from(
			canvas.getImageData(0, 0, 1, 1).data,
			(byte) => {
				const c = byte / 255;
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
			},
		);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	const failures: string[] = [];
	const root = document.documentElement;
	if (root.scrollWidth > root.clientWidth)
		failures.push(`Desborde: ${root.scrollWidth}px`);
	const main = document.querySelector("main");
	if (!main) throw new Error("Contenido principal");
	const box = main.getBoundingClientRect();
	const padding = getComputedStyle(main);
	const left = box.left + Number.parseFloat(padding.paddingLeft);
	const right = box.right - Number.parseFloat(padding.paddingRight);
	const top = box.top + Number.parseFloat(padding.paddingTop);
	for (const selector of [
		"body > header a[href='/']",
		"main h1",
		"body > footer svg",
	]) {
		const rect = document.querySelector(selector)?.getBoundingClientRect();
		if (!rect || Math.abs(rect.left - left) > 1)
			failures.push(`${selector}: margen izquierdo distinto al del contenido`);
	}
	const header = main
		.querySelector("h1")
		?.closest("header")
		?.getBoundingClientRect();
	if (
		!header ||
		Math.abs(header.right - right) > 1 ||
		Math.abs(header.top - top) > 1
	)
		failures.push("Encabezado fuera de los márgenes del contenido");
	let samples = 0;
	for (const element of document.querySelectorAll(
		"h1,h2,h3,p,a,li,label,td,th,summary,button,dt,dd",
	)) {
		if (
			!element.checkVisibility() ||
			!Array.from(element.childNodes).some(
				(node) => node.nodeType === 3 && node.textContent?.trim(),
			)
		)
			continue;
		const style = getComputedStyle(element);
		if (style.clipPath !== "none") continue;
		const backgrounds: string[] = [];
		for (
			let parent: Element | null = element;
			parent;
			parent = parent.parentElement
		)
			backgrounds.unshift(getComputedStyle(parent).backgroundColor);
		for (const color of ["white", ...backgrounds]) {
			canvas.fillStyle = color;
			canvas.fillRect(0, 0, 1, 1);
		}
		const background = luminance();
		canvas.fillStyle = style.color;
		canvas.fillRect(0, 0, 1, 1);
		const text = luminance();
		const ratio =
			(Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
		const size = Number.parseFloat(style.fontSize);
		const large =
			size >= 24 || (size >= 56 / 3 && Number(style.fontWeight) >= 700);
		if (ratio < (large ? 3 : 4.5))
			failures.push(`${element.tagName}: contraste ${ratio.toFixed(2)}:1`);
		samples++;
	}
	return {
		samples,
		failures,
		bounds: [left, right, top].map(Math.round),
		background: getComputedStyle(document.body).backgroundColor,
	};
}

async function run({
	send,
	evaluate,
	press,
}: Awaited<ReturnType<typeof connect>>) {
	const routes = [
		"/",
		"/brechas/",
		"/brechas/demo-acceso/",
		"/organizaciones/",
		"/organizaciones/demo-red/",
		"/metodologia/",
		"/proyecto/",
		"/datos/",
		"/estadisticas/",
		"/transparencia/",
		"/404.html",
	];
	for (const path of routes) {
		const page = await fetch(new URL(path, base), {
			method: "HEAD",
			redirect: "error",
			signal: AbortSignal.timeout(5000),
		});
		assert(page.ok, `${path}: HTTP ${page.status}`);
	}
	const backgrounds = new Map<string, string>();
	for (const width of [320, 768, 1280]) {
		let bounds: number[] | undefined;
		await send("Emulation.setDeviceMetricsOverride", {
			width,
			height: 800,
			deviceScaleFactor: 1,
			mobile: false,
		});
		for (const theme of ["light", "dark"]) {
			await send("Emulation.setEmulatedMedia", {
				features: [
					{ name: "prefers-color-scheme", value: theme },
					{ name: "prefers-reduced-motion", value: "reduce" },
				],
			});
			for (const path of routes) {
				const label = `${width} ${theme} ${path}`;
				const url = new URL(path, base).href;
				await send("Page.navigate", { url });
				const ready = `location.href===${JSON.stringify(url)} && document.readyState==='complete' && !!document.querySelector('main#contenido h1')`;
				for (let i = 0; !(await evaluate(ready)); i++) {
					assert(i < 100, `${label}: no cargó`);
					await wait(50);
				}
				await evaluate(
					"document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))",
				);
				const audit = await evaluate<ReturnType<typeof inspectPage>>(
					`(${inspectPage})()`,
				);
				assert(
					audit.samples > 0 && !audit.failures.length,
					`${label}: ${audit.failures.join(", ")}`,
				);
				bounds ??= audit.bounds;
				assert.deepEqual(
					audit.bounds,
					bounds,
					`${label}: márgenes distintos a la portada`,
				);
				if (theme === "light") backgrounds.set(path, audit.background);
				else
					assert.notEqual(
						audit.background,
						backgrounds.get(path),
						`${label}: fondo sin cambio`,
					);
				let hash = "";
				for (let i = 0; ; i++) {
					assert(i < 5, `${label}: captura inestable`);
					const { data } = await send<{ data: string }>(
						"Page.captureScreenshot",
						{ format: "png", captureBeyondViewport: false },
					);
					const next = createHash("sha256")
						.update(Buffer.from(data, "base64"))
						.digest("hex");
					if (next === hash) break;
					hash = next;
				}
				await press("Tab");
				assert(
					await evaluate(`(()=>{
      const link=document.activeElement;
      const rect=link.getBoundingClientRect();
      const style=getComputedStyle(link);
      return link.matches('a[href="#contenido"]:focus-visible') && parseFloat(style.outlineWidth)>0 && style.outlineColor!=='rgba(0, 0, 0, 0)' && link.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    })()`),
					`${label}: foco del enlace de salto`,
				);
				await press("Enter");
				assert(
					await evaluate(
						`document.activeElement===document.querySelector('main#contenido')`,
					),
					`${label}: salto al contenido`,
				);
				if (path === "/") {
					const target = new URL("/brechas/demo-acceso/", base).href;
					for (let i = 0; ; i++) {
						assert(i < 30, `${label}: ficha inaccesible con Tab`);
						await press("Tab");
						if ((await evaluate("document.activeElement.href")) === target)
							break;
					}
					await press("Enter");
					for (let i = 0; ; i++) {
						assert(i < 100, `${label}: no se abrió la ficha`);
						await wait(50);
						if ((await evaluate("document.URL")) === target) break;
					}
				}
				console.log(`${hash}  ${label}`);
			}
		}
	}
}

const profile = await mkdtemp(join(tmpdir(), "brechas-visual-"));
const chrome = spawn(
	process.env.CHROME_BIN || "google-chrome",
	[
		"--headless",
		"--disable-gpu",
		"--force-color-profile=srgb",
		"--disable-background-networking",
		"--disable-extensions",
		"--no-first-run",
		"--no-default-browser-check",
		"--remote-debugging-address=127.0.0.1",
		"--remote-debugging-port=0",
		`--user-data-dir=${profile}`,
		"about:blank",
	],
	{ stdio: ["ignore", "ignore", "pipe"] },
);
const closed = new Promise<void>((resolve) =>
	chrome.once("close", () => resolve()),
);
try {
	const endpoint = await new Promise<string>((resolve, reject) => {
		const timer = setTimeout(
			() => reject(new Error("Chrome no inició")),
			10000,
		);
		chrome.once("error", reject);
		chrome.once("close", () => {
			clearTimeout(timer);
			reject(new Error("Chrome terminó antes de iniciar CDP"));
		});
		chrome.stderr.on("data", (chunk) => {
			const match = String(chunk).match(
				/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\da-f-]+)/,
			);
			if (match) {
				clearTimeout(timer);
				resolve(match[1]);
			}
		});
	});
	const client = await connect(endpoint);
	try {
		await run(client);
	} finally {
		client.socket.close();
	}
} finally {
	chrome.kill();
	await closed;
	await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
