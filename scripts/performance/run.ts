import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { arch, platform, release, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import project from "../../package.json" with { type: "json" };
import {
	type LoadSample,
	readingBudget,
	type SearchSample,
	searchBudgets,
	summarize,
	violations,
} from "./budget.ts";
import { type Browser, profile, withChrome } from "./chrome.ts";
import { type BatchSize, control, sizes, target } from "./fixtures.ts";
import { withSite } from "./site.ts";

const repetitions = 3;
const index = "/brechas/";
const destinations = [
	{
		label: "filtración",
		path: "/guias/que-hacer-ante-una-filtracion/",
		guide: true,
	},
	{ label: "cuentas", path: "/guias/recuperar-proteger-cuentas/", guide: true },
	{ label: "fraude", path: "/guias/fraude-financiero/", guide: true },
	{ label: "registro", path: index },
	{ label: "ficha 1", path: target.path },
	{ label: "ficha 2", path: control.path },
];

function readingSample(
	browserLoad: Awaited<ReturnType<Browser["navigate"]>>,
	scripts: boolean,
) {
	assert(
		scripts || browserLoad.scriptBytes === 0,
		"External JS loaded in no-JS mode",
	);
	return browserLoad.sample;
}

async function readings(browser: Browser) {
	const rows: { label: string; samples: LoadSample[] }[] = [];
	for (const scripts of [true, false]) {
		await browser.setScripts(scripts);
		const mode = scripts ? "con JS" : "sin JS";
		const homes: LoadSample[] = [];
		rows.push({ label: `portada (${mode})`, samples: homes });
		const byDestination = destinations.map(({ label }) => ({
			label: `${label} (${mode})`,
			samples: [] as LoadSample[],
		}));
		rows.push(...byDestination);
		for (let trial = 0; trial < repetitions; trial++) {
			for (const [position, { path, guide }] of destinations.entries()) {
				homes.push(readingSample(await browser.navigate("/", false), scripts));
				byDestination[position].samples.push(
					readingSample(await browser.navigate(path, true), scripts),
				);
				if (path === index) {
					assert(
						await browser.evaluate<boolean>(
							`document.querySelectorAll('#results li[data-sectors]').length === 2 && document.getElementById('filters').hidden === ${!scripts}`,
						),
						"Expected two readable registry entries",
					);
				}
				if (guide) {
					assert(
						await browser.evaluate<boolean>(`(() => {
						const step = document.querySelector('main .reading section ol > li');
						const source = step?.querySelector('details');
						source?.querySelector('summary')?.click();
						return !!step?.querySelector('strong')?.checkVisibility() && !!source?.querySelector('a[href^="https:"]')?.checkVisibility();
					})()`),
						"Expected a readable action and source",
					);
				}
			}
		}
	}
	return rows;
}

async function query(browser: Browser, entry: typeof target, present: boolean) {
	const result = await browser.evaluate<{
		correct: boolean;
		resultMs: number;
	}>(`(async () => {
		const input = document.querySelector('#filters:not([hidden]) #query');
		if (!input?.checkVisibility()) throw new Error();
		input.value = ${JSON.stringify(entry.term)};
		const start = performance.now();
		input.dispatchEvent(new InputEvent('input', { bubbles: true }));
		await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		const resultMs = performance.now() - start;
		const visible = [...document.querySelectorAll('#results li[data-sectors]:not([hidden])')];
		const anchor = '#results a[href=' + CSS.escape(${JSON.stringify(entry.path)}) + ']';
		const empty = document.querySelector('#no-matches');
		const count = document.querySelector('#count')?.textContent.trim();
		const correct = !location.search && !location.hash && (${present}
			? count === '1 incidente' && visible.length === 1 && !empty?.checkVisibility() && !!visible[0].querySelector('a[href=' + CSS.escape(${JSON.stringify(entry.path)}) + ']')?.checkVisibility()
			: count === '0 incidentes' && visible.length === 0 && !!empty?.checkVisibility() && !document.querySelector(anchor));
		return { correct, resultMs };
	})()`);
	assert(result.correct, "Unexpected result, empty state, or withdrawn entry");
	return result.resultMs;
}

async function search(browser: Browser, size: BatchSize, withdrawn: boolean) {
	await browser.setScripts(true);
	const samples: SearchSample[] = [];
	for (let trial = 0; trial < repetitions; trial++) {
		const { sample, indexBytes, faviconRequests } = await browser.navigate(
			index,
			false,
		);
		assert(
			await browser.evaluate<boolean>(
				`document.querySelectorAll('#results li[data-sectors]:not([hidden])').length === ${size - Number(withdrawn)}`,
			),
			"Unexpected number of searchable entries",
		);
		const resultMs = await query(browser, target, !withdrawn);
		await query(browser, control, true);
		const queryRequests = await browser.searchRequests(
			sample.requests - faviconRequests,
		);
		samples.push({ ...sample, indexBytes, queryRequests, resultMs });
	}
	return samples;
}

const temp = mkdtempSync(join(tmpdir(), "brechas-perf-"));
const failures: string[] = [];
let stage = "configuración";
function report(
	label: string,
	samples: LoadSample[] | SearchSample[],
	limits: LoadSample | SearchSample,
) {
	const summary = summarize(samples);
	console.log(
		JSON.stringify({ scenario: label, samples: samples.length, summary }),
	);
	failures.push(...violations(label, summary, limits));
}

try {
	const { values } = parseArgs({
		options: {
			"demonstrate-excess": { type: "boolean" },
			size: { type: "string" },
		},
	});
	const batches = sizes.filter(
		(size) => !values.size || values.size === String(size),
	);
	assert(
		batches.length && !(values.size && values["demonstrate-excess"]),
		"Use --size 2, 300 or 3000, or --demonstrate-excess",
	);
	const revision = execFileSync("git", ["rev-parse", "HEAD"], {
		encoding: "utf8",
	}).trim();
	const dirty = Boolean(
		execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim(),
	);
	console.log(
		JSON.stringify({
			version: project.version,
			revision,
			dirty,
			node: process.version,
			system: `${platform()} ${release()} ${arch()}`,
			profile,
			repetitions,
			cache: "disabled",
		}),
	);
	if (values["demonstrate-excess"]) {
		stage = "demostración de exceso";
		await withSite(temp, 2, false, (origin) =>
			withChrome(temp, origin, async (browser, chrome) => {
				console.log(JSON.stringify({ chrome }));
				const { sample } = await browser.navigate("/", false);
				report("portada (control negativo)", [sample], {
					...readingBudget,
					requests: 0,
				});
				assert(failures.length, "Expected a budget violation");
			}),
		);
	} else {
		let chromeVersion: string | undefined;
		for (const size of batches) {
			for (const withdrawn of [false, true]) {
				stage = `lote de ${size}, ${withdrawn ? "después" : "antes"} del retiro`;
				await withSite(temp, size, withdrawn, (origin) =>
					withChrome(temp, origin, async (browser, chrome) => {
						if (!chromeVersion) console.log(JSON.stringify({ chrome }));
						chromeVersion ??= chrome;
						assert(chrome === chromeVersion, "Chrome changed between batches");
						if (size === 2 && !withdrawn) {
							for (const { label, samples } of await readings(browser))
								report(label, samples, readingBudget);
						}
						report(
							stage,
							await search(browser, size, withdrawn),
							searchBudgets[size],
						);
					}),
				);
			}
		}
	}
	if (failures.length) {
		for (const failure of failures) console.error(failure);
		process.exitCode = 1;
	} else console.log("Presupuestos cumplidos.");
} catch (error) {
	const detail =
		error instanceof assert.AssertionError ||
		(error instanceof Error &&
			/^(?:CDP |Network |Navigation |Synthetic build failed)/.test(
				error.message,
			))
			? ` (${error.message})`
			: "";
	console.error(`Medición incompleta: ${stage}${detail}.`);
	process.exitCode = 2;
} finally {
	rmSync(temp, { force: true, recursive: true });
}
