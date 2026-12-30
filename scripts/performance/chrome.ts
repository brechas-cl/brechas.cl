import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { waitForDevTools } from "../browser-startup.ts";
import type { LoadSample } from "./budget.ts";
import { type NetworkEvent, networkSample } from "./network.ts";

export const profile = {
	width: 390,
	height: 844,
	deviceScaleFactor: 3,
	cpuSlowdown: 4,
	latencyMs: 150,
	downloadBytesPerSecond: 200_000,
	uploadBytesPerSecond: 93_750,
};

async function withConnection(
	endpoint: string,
	origin: string,
	measure: (browser: Browser, version: string) => Promise<void>,
) {
	const socket = new WebSocket(endpoint);
	try {
		await once(socket, "open", { signal: AbortSignal.timeout(10_000) });
		let sequence = 0;
		let sessionId: string | undefined;
		let network: ReturnType<typeof networkSample> | undefined;
		let onLoad: (() => void) | undefined;
		socket.addEventListener("message", ({ data }) => {
			const packet = JSON.parse(data);
			if (!sessionId || packet.sessionId !== sessionId) return;
			if (packet.method?.startsWith("Network."))
				network?.record(packet as NetworkEvent);
			if (packet.method === "Page.loadEventFired") onLoad?.();
		});
		function send<T = unknown>(
			method: string,
			params: object = {},
		): Promise<T> {
			const id = ++sequence;
			return new Promise((resolve, reject) => {
				const timer = setTimeout(() => {
					socket.removeEventListener("message", receive);
					reject(new Error(`CDP timeout: ${method}`));
				}, 90_000);
				function receive({ data }: MessageEvent) {
					const packet = JSON.parse(data);
					if (packet.id !== id) return;
					clearTimeout(timer);
					socket.removeEventListener("message", receive);
					if (packet.error) reject(new Error(`CDP command failed: ${method}`));
					else resolve(packet.result);
				}
				socket.addEventListener("message", receive);
				socket.send(JSON.stringify({ id, sessionId, method, params }));
			});
		}
		const { product } = await send<{ product: string }>("Browser.getVersion");
		assert(/^Chrome\/[\d.]+$/.test(product), "Chrome required");
		const { targetId } = await send<{ targetId: string }>(
			"Target.createTarget",
			{ url: "about:blank" },
		);
		await send("Target.activateTarget", { targetId });
		({ sessionId } = await send<{ sessionId: string }>(
			"Target.attachToTarget",
			{ targetId, flatten: true },
		));
		await send("Network.enable");
		await send("Page.enable");
		await send("Network.setCacheDisabled", { cacheDisabled: true });
		await send("Network.setBypassServiceWorker", { bypass: true });
		await send("Network.setBlockedURLs", {
			urlPatterns: [
				{ urlPattern: `${origin}/*`, block: false },
				{ urlPattern: "*://*:*/*", block: true },
			],
		});
		await send("Emulation.setDeviceMetricsOverride", {
			width: profile.width,
			height: profile.height,
			deviceScaleFactor: profile.deviceScaleFactor,
			mobile: true,
		});
		await send("Emulation.setTouchEmulationEnabled", { enabled: true });
		await send("Emulation.setCPUThrottlingRate", { rate: profile.cpuSlowdown });
		await send("Network.emulateNetworkConditionsByRule", {
			offline: false,
			matchedNetworkConditions: [
				{
					urlPattern: "",
					latency: profile.latencyMs,
					downloadThroughput: profile.downloadBytesPerSecond,
					uploadThroughput: profile.uploadBytesPerSecond,
				},
			],
		});
		async function evaluate<T>(expression: string) {
			const { result, exceptionDetails } = await send<{
				result: { value: T };
				exceptionDetails?: unknown;
			}>("Runtime.evaluate", {
				expression,
				awaitPromise: true,
				returnByValue: true,
			});
			assert(!exceptionDetails, "Chrome measurement script failed");
			return result.value;
		}
		async function navigate(path: string, click: boolean) {
			network = networkSample(origin);
			const loaded = new Promise<void>((resolve) => {
				onLoad = resolve;
			});
			let timer: ReturnType<typeof setTimeout> | undefined;
			try {
				await Promise.all([
					Promise.race([
						loaded,
						new Promise<never>((_, reject) => {
							timer = setTimeout(
								() => reject(new Error("Navigation timed out")),
								90_000,
							);
						}),
					]),
					click
						? evaluate(`(() => {
							const link = document.querySelector(${JSON.stringify(`main a[href="${path}"]`)});
							if (!link?.checkVisibility()) throw new Error();
							link.click();
						})()`)
						: send("Page.navigate", { url: origin + path }),
				]);
				await network.settle(performance.now());
			} finally {
				clearTimeout(timer);
				onLoad = undefined;
			}
			const page = await evaluate<{
				path: string;
				readable: boolean;
				loadMs: number;
				inlineBytes: number;
			}>(`({
				path: location.pathname,
				readable: !!document.querySelector('main h1')?.checkVisibility(),
				loadMs: performance.getEntriesByType('navigation')[0].loadEventEnd,
				inlineBytes: [...document.scripts].filter((script) => !script.src && ['', 'module', 'text/javascript', 'application/javascript', 'importmap'].includes(script.type)).reduce((bytes, script) => bytes + new TextEncoder().encode(script.text).length, 0)
			})`);
			assert(
				page.path === path && page.readable && page.loadMs > 0,
				"Unexpected destination or incomplete load timing",
			);
			const {
				transferBytes,
				requests,
				faviconRequests,
				scriptBytes,
				indexBytes,
			} = network.snapshot();
			assert(indexBytes > 0, "Missing document bytes");
			return {
				sample: {
					transferBytes,
					requests,
					jsBytes: page.inlineBytes + scriptBytes,
					loadMs: page.loadMs,
				},
				scriptBytes,
				indexBytes,
				faviconRequests,
			};
		}
		await measure(
			{
				setScripts: (enabled) =>
					send("Emulation.setScriptExecutionDisabled", { value: !enabled }),
				evaluate,
				navigate,
				async searchRequests(from) {
					assert(network);
					await network.settle(performance.now());
					const after = network.snapshot();
					return after.requests - after.faviconRequests - from;
				},
			},
			product,
		);
	} finally {
		socket.close();
	}
}

type Browser = {
	setScripts(enabled: boolean): Promise<unknown>;
	evaluate<T>(expression: string): Promise<T>;
	navigate(
		path: string,
		click: boolean,
	): Promise<{
		sample: LoadSample;
		scriptBytes: number;
		indexBytes: number;
		faviconRequests: number;
	}>;
	searchRequests(from: number): Promise<number>;
};

export async function withChrome(
	temp: string,
	origin: string,
	measure: (browser: Browser, version: string) => Promise<void>,
) {
	const directory = await mkdtemp(join(temp, "chrome-"));
	const chrome = spawn(
		process.env.CHROME_BIN || "google-chrome",
		[
			"--headless",
			"--disable-gpu",
			"--disable-background-networking",
			"--disable-background-timer-throttling",
			"--disable-renderer-backgrounding",
			"--disable-extensions",
			"--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
			"--no-proxy-server",
			"--no-first-run",
			"--no-default-browser-check",
			"--remote-debugging-address=127.0.0.1",
			"--remote-debugging-port=0",
			`--user-data-dir=${directory}`,
			"about:blank",
		],
		{ stdio: ["ignore", "ignore", "pipe"] },
	);
	const closed = new Promise<void>((resolve) =>
		chrome.once("close", () => resolve()),
	);
	const stop = () => chrome.kill();
	process.once("SIGINT", stop);
	process.once("SIGTERM", stop);
	try {
		const endpoint = await Promise.race([
			waitForDevTools(chrome.stderr),
			new Promise<never>((_, reject) => chrome.once("error", reject)),
		]);
		await withConnection(endpoint, origin, measure);
	} finally {
		process.removeListener("SIGINT", stop);
		process.removeListener("SIGTERM", stop);
		stop();
		await closed;
		await rm(directory, { recursive: true, force: true, maxRetries: 3 });
	}
}

export type { Browser };
