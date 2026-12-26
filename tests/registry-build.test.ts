import { spawnSync } from "node:child_process";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, onTestFinished, test } from "vitest";
import { loadRegistry } from "../src/registry/load";
import {
	incident,
	organization,
	original,
	registry,
} from "./fixtures/registry";

const empty = { organizations: [], sources: [], incidents: [] };
const pending = { ...incident, editorialReview: "pending" };

function temporaryRoot() {
	const root = mkdtempSync(join(tmpdir(), "brechas-build-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	return root;
}

test("the loader reports only the schema path, even for an unknown key", () => {
	const file = pathToFileURL(join(temporaryRoot(), "missing-marker.json"));
	expect(() => loadRegistry(file)).toThrow(
		/^Cannot read or parse registry\.json$/,
	);
	writeFileSync(
		file,
		JSON.stringify({
			...empty,
			organizations: [{ ...organization, "unknown-marker": "value-marker" }],
		}),
	);
	expect(() => loadRegistry(file)).toThrow(
		/^Invalid registry fields: registry\.organizations\[0\]$/,
	);
});

test("the loader checks for reserved imports after normalizing text", () => {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	function load(name: string) {
		writeFileSync(
			file,
			JSON.stringify({
				...empty,
				organizations: [{ ...organization, name }],
			}),
		);
		return loadRegistry(file);
	}
	expect(load(` ${organization.name} `).organizations).toEqual([organization]);
	expect(() => load(" __ASTRO_IMAGE_rejected-marker")).toThrow(
		/^Reserved asset prefix at registry\.organizations\[0\]\.name$/,
	);
});

function build(input: string, probe = false) {
	const root = temporaryRoot();
	for (const path of [
		"astro.config.mjs",
		"package.json",
		"tsconfig.json",
		"src",
	]) {
		cpSync(path, join(root, path), {
			recursive: true,
			filter: (path) => resolve(path) !== resolve("src/content"),
		});
	}
	// Keep Astro's content cache local to this disposable build.
	mkdirSync(join(root, "node_modules"));
	symlinkSync(
		resolve("node_modules/astro"),
		join(root, "node_modules/astro"),
		"junction",
	);
	mkdirSync(join(root, "src/content"));
	writeFileSync(join(root, "src/content/registry.json"), input);
	if (probe) {
		cpSync("tests/fixtures/probe.ts", join(root, "src/pages/probe.txt.ts"));
	} else {
		// A production build must ignore even broken fixtures.
		mkdirSync(join(root, "tests/fixtures"), { recursive: true });
		writeFileSync(
			join(root, "tests/fixtures/registry.ts"),
			'throw new Error("fixture-loaded");',
		);
		writeFileSync(join(root, "tests/fixtures/registry.json"), "fixture-loaded");
	}

	const result = spawnSync(
		process.execPath,
		[resolve("node_modules/astro/bin/astro.mjs"), "build"],
		{
			cwd: root,
			encoding: "utf8",
		},
	);
	if (result.error) throw result.error;
	return {
		status: result.status,
		log: result.stdout + result.stderr,
		dist: join(root, "dist"),
	};
}

test.each([
	{
		issue: "duplicate IDs before indexing",
		input: JSON.stringify({
			organizations: [organization, organization],
			sources: [...registry.sources, original],
			incidents: [pending, pending],
		}),
		fields: ["organizations[1].id", "sources[4].id", "incidents[1].id"],
	},
	{
		issue: "missing references",
		input: JSON.stringify({ ...empty, incidents: [pending] }),
		fields: [
			"incidents[0].organizationIds[0]",
			"incidents[0].evidence[0].sourceId",
			"incidents[0].risk.harm.sourceId",
		],
	},
	{
		issue: "different kinds for the same document",
		input: JSON.stringify({
			...empty,
			sources: [
				original,
				{
					...original,
					id: "another-link",
					url: `${original.url}#page=1`,
					kind: "secondary",
				},
			],
		}),
		fields: ["sources[1].kind"],
	},
	{
		issue: "malformed entries and unknown keys",
		input: JSON.stringify({
			...empty,
			sources: [
				{ ...original, url: "rejected-marker", "unrecognized-marker": true },
			],
		}),
		fields: ["sources[0].url"],
	},
	{
		issue: "reserved asset imports in text",
		input: JSON.stringify({
			...registry,
			incidents: [{ ...pending, summary: "__ASTRO_IMAGE_rejected-marker" }],
		}),
		fields: ["incidents[0].summary"],
	},
	{
		issue: "invalid JSON",
		input: "invalid-marker",
		fields: ["registry.json"],
	},
])(
	"the static build rejects $issue without consumers or data in logs",
	({ input, fields }) => {
		const { status, log } = build(input);
		expect(status).toBe(1);
		for (const field of fields) expect(log).toContain(field);
		expect(log).not.toMatch(
			/synthetic|notice|another-link|-marker|fixture-loaded/i,
		);
	},
	30_000,
);

test("an empty production registry builds without loading fixtures", () => {
	const { status, log } = build(JSON.stringify(empty));
	expect(status, log).toBe(0);
	expect(log).not.toContain("fixture-loaded");
}, 30_000);

test("two incidents use one source without publishing editorial data", () => {
	const { status, log, dist } = build(
		JSON.stringify({
			...registry,
			incidents: [pending, { ...pending, id: "another-incident" }],
		}),
		true,
	);
	expect(status, log).toBe(0);
	expect(readFileSync(join(dist, "probe.txt"), "utf8")).toBe("ok");
	for (const file of readdirSync(dist, {
		recursive: true,
		withFileTypes: true,
	})) {
		if (!file.isFile()) continue;
		const content = readFileSync(join(file.parentPath, file.name), "utf8");
		for (const marker of [
			incident.summary,
			incident.id,
			original.url,
			organization.name,
			"editorialReview",
		]) {
			expect(content).not.toContain(marker);
		}
	}
}, 30_000);
