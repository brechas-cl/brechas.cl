import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, onTestFinished, test } from "vitest";
import {
	readingBudget,
	summarize,
	violations,
} from "../scripts/performance/budget.ts";
import {
	control,
	performanceRegistry,
	sizes,
	target,
} from "../scripts/performance/fixtures.ts";
import {
	type NetworkEvent,
	networkSample,
} from "../scripts/performance/network.ts";
import { projectPublicRegistry } from "../src/domain/publication.ts";

test("the isolated preview does not attempt telemetry with a clean Astro config", () => {
	const root = mkdtempSync(join(tmpdir(), "brechas-perf-test-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	const result = spawnSync(
		process.execPath,
		[
			"--input-type=module",
			"--eval",
			`import assert from 'node:assert/strict';
			delete process.env.ASTRO_TELEMETRY_DISABLED;
			let requests = 0;
			globalThis.fetch = async () => {
				requests++;
				return new Response(null, { status: 204 });
			};
			const { withSite } = await import('./scripts/performance/site.ts');
			await withSite(process.env.XDG_CONFIG_HOME, 2, false, async (origin) => {
				assert.match(origin, /^http:\\/\\/127\\.0\\.0\\.1:\\d+$/);
			});
			assert.equal(requests, 0, 'Unexpected fetch attempts during preview');`,
		],
		{
			env: { ...process.env, XDG_CONFIG_HOME: root },
			encoding: "utf8",
			timeout: 45_000,
		},
	);
	expect(result.status, result.stderr).toBe(0);
}, 60_000);

test("the budgets reject one excessive transfer and use the median for time", () => {
	const under = {
		transferBytes: 70_000,
		requests: 7,
		jsBytes: 5000,
		loadMs: 1500,
	};
	const summary = summarize([under, { ...under, loadMs: 9000 }, under]);
	expect(violations("reading", summary, readingBudget)).toEqual([]);
	const over = { ...under, transferBytes: readingBudget.transferBytes + 1 };
	expect(
		violations("reading", summarize([under, over, under]), readingBudget),
	).toEqual(["reading: transferBytes 80001.00 > 80000"]);
	expect(
		violations(
			"reading",
			summarize([
				under,
				{ ...under, loadMs: 3000 },
				{ ...under, loadMs: 3000 },
			]),
			readingBudget,
		),
	).toEqual(["reading: loadMs 3000.00 > 2000"]);
	expect(() => summarize([{ ...under, loadMs: Number.NaN }])).toThrow(
		"Invalid sample",
	);
});

test.each(sizes)(
	"withdrawal removes exactly one public entry from the %i synthetic batch",
	(size) => {
		const before = projectPublicRegistry(
			performanceRegistry(size, false),
		).incidents;
		const after = projectPublicRegistry(
			performanceRegistry(size, true),
		).incidents;
		expect(before).toHaveLength(size);
		expect(new Set(before.map(({ id }) => id)).size).toBe(size);
		expect(before.some(({ id }) => `/brechas/${id}/` === target.path)).toBe(
			true,
		);
		expect(after).toEqual(
			before.filter(({ id }) => `/brechas/${id}/` !== target.path),
		);
		expect(after.some(({ id }) => `/brechas/${id}/` === control.path)).toBe(
			true,
		);
	},
);

const origin = "http://127.0.0.1:8000";

describe("Chrome network accounting", () => {
	test("keeps transferred bytes separate from decoded HTML and scripts", () => {
		const network = networkSample(origin);
		for (const [requestId, path, type, decoded, transferred] of [
			["1", "/", "Document", 800, 300],
			["2", "/local.js", "Script", 220, 190],
			["3", "/favicon.svg", "Other", 50, 100],
			["4", "/favicon.svg", "Fetch", 50, 100],
		] as const) {
			network.record({
				method: "Network.requestWillBeSent",
				params: {
					requestId,
					type,
					request: { url: origin + path },
					initiator: { type: requestId === "3" ? "other" : "script" },
				},
			});
			network.record({
				method: "Network.responseReceived",
				params: { requestId, type, response: { status: 200 } },
			});
			network.record({
				method: "Network.dataReceived",
				params: { requestId, dataLength: decoded },
			});
			network.record({
				method: "Network.loadingFinished",
				params: { requestId, encodedDataLength: transferred },
			});
		}
		expect(network.snapshot()).toEqual({
			requests: 4,
			faviconRequests: 1,
			transferBytes: 690,
			indexBytes: 800,
			scriptBytes: 220,
		});
	});

	test.each<[string, NetworkEvent]>([
		[
			"external request",
			{
				method: "Network.requestWillBeSent",
				params: { requestId: "2", request: { url: "https://reserved.test/" } },
			},
		],
		[
			"URL parameters",
			{
				method: "Network.requestWillBeSent",
				params: { requestId: "2", request: { url: `${origin}/?synthetic=1` } },
			},
		],
		[
			"cached request",
			{ method: "Network.requestServedFromCache", params: { requestId: "1" } },
		],
		[
			"failed request",
			{ method: "Network.loadingFailed", params: { requestId: "1" } },
		],
		[
			"WebSocket",
			{ method: "Network.webSocketCreated", params: { requestId: "3" } },
		],
	])("rejects a sample containing a %s", (_, event) => {
		const network = networkSample(origin);
		network.record({
			method: "Network.requestWillBeSent",
			params: { requestId: "1", request: { url: origin } },
		});
		network.record(event);
		expect(() => network.snapshot()).toThrow(
			"Network policy or response failed",
		);
	});
});
