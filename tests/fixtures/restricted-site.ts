import { randomUUID } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, onTestFinished, vi } from "vitest";
import type { TestHarnessOptions } from "wrangler";
import { assets, compatibility_date } from "../../wrangler.json";

export async function restrictedSite() {
	const { html_handling, not_found_handling } = assets;
	if (
		html_handling !== "force-trailing-slash" ||
		not_found_handling !== "404-page"
	)
		throw new Error("Unexpected asset routing");
	const routing = { html_handling, not_found_handling } as const;
	vi.stubEnv("WRANGLER_SEND_METRICS", "false");
	vi.stubEnv("CLOUDFLARE_CF_FETCH_ENABLED", "false");
	onTestFinished(() => {
		vi.unstubAllEnvs();
	});
	const { createTestHarness } = await import("wrangler");
	const root = mkdtempSync(join(tmpdir(), "restricted-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	const pass = `Bearer ${randomUUID()}`;
	function options(directory?: string): TestHarnessOptions {
		const config = {
			name: "restricted-test",
			compatibility_date,
			main: resolve("tests/fixtures/restricted-worker.js"),
			vars: { PASS: pass },
			assets: directory
				? { ...routing, directory, binding: "ASSETS", run_worker_first: true }
				: undefined,
		};
		return { root, workers: [{ config }] };
	}
	const server = createTestHarness(options());
	onTestFinished(() => server.close());
	async function request(path: string, method = "GET", authorized = true) {
		const { url } = await server.listen();
		const target = new URL(path, url);
		expect(target.hostname).toBe("127.0.0.1");
		expect(target.origin).toBe(url.origin);
		const response = await fetch(target, {
			method,
			headers: authorized ? { Authorization: pass } : {},
			redirect: "error",
			signal: AbortSignal.timeout(15_000),
		});
		expect(response.headers.get("X-Robots-Tag")).toBe(
			"noindex, nofollow, noarchive, nosnippet, noimageindex",
		);
		expect(response.headers.get("Cache-Control")).toContain(
			"no-store, no-transform",
		);
		return response;
	}
	async function denied(path: string) {
		const response = await request(path, "GET", false);
		expect(response.status).toBe(403);
		expect(await response.text()).toBe("");
	}
	return {
		async standby(paths: string[]) {
			await server.update(options());
			for (const path of ["/", "/sitemap.xml", ...paths]) {
				await denied(path);
				const response = await request(path);
				expect(response.status).toBe(503);
				expect(await response.text()).toBe("");
			}
		},
		async seed(path: string) {
			expect((await request(path, "PUT")).status).toBe(204);
		},
		async purge(path: string) {
			expect((await request(path, "DELETE")).status).toBe(204);
		},
		serve: (directory: string) => server.update(options(directory)),
		async verify(directory: string, removed: string[] = [], cached?: string) {
			const headers = readFileSync("public/_headers", "utf8")
				.trim()
				.split("\n")
				.slice(1);
			async function check(path: string, file: string, status: number) {
				await denied(path);
				const response = await request(path);
				expect(response.status, path).toBe(status);
				expect(response.headers.get("X-Test-Cache"), path).toBe(
					path === cached ? "HIT" : null,
				);
				for (const line of headers) {
					const [name, value] = line.trim().split(": ");
					expect(response.headers.get(name), path).toBe(value);
				}
				const served = Buffer.from(await response.arrayBuffer());
				if (!readFileSync(file).equals(served))
					throw new Error(`Unexpected bytes: ${path}`, { cause: served });
			}
			for (const entry of readdirSync(directory, {
				recursive: true,
				withFileTypes: true,
			})) {
				if (!entry.isFile() || entry.name === "_headers") continue;
				const file = join(entry.parentPath, entry.name);
				if (entry.name === "404.html") await check("/missing/", file, 404);
				else
					await check(
						file.slice(directory.length).replace(/index\.html$/, ""),
						file,
						200,
					);
			}
			for (const path of removed)
				await check(path, join(directory, "404.html"), 404);
		},
	};
}
