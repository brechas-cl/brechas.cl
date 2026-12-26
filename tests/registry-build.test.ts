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
import { registrySchema } from "../src/domain/validation";
import { loadRegistry } from "../src/registry/load";
import {
	incident,
	organization,
	original,
	registry,
	syntheticReview,
} from "./fixtures/registry";

const empty = { organizations: [], sources: [], incidents: [] };
const pendingJSON = JSON.stringify(registry);
const parsed = registrySchema.parse(registry);
const exclusion = syntheticReview(parsed.incidents[0], parsed, "excluded");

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

test.each([
	{
		issue: "a second incident list at the root",
		input: `{"incidents":[${JSON.stringify(incident)}],\n  "incidents":[],"organizations":[],"sources":[]}`,
	},
	{
		issue: "a pending review hiding an exclusion",
		input: pendingJSON.replace(
			'"editorialReview":',
			`"editorialReview":${JSON.stringify(exclusion)},\n  "editorialReview":`,
		),
	},
	{
		issue: "a repeated decision before validating the review envelope",
		input: pendingJSON.replace(
			'"decision":"pending"',
			'"decision":"pending",\n  "decision":"excluded"',
		),
	},
	{
		issue: "an unknown key repeated with an escape",
		input: '{"key-marker":true,\n  "key-\\u006darker":"value-marker"}',
	},
])("the loader reports only the location of $issue", ({ input }) => {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	writeFileSync(file, input);
	expect(() => loadRegistry(file)).toThrow(
		/^Duplicate JSON key at line 2, column 3$/,
	);
});

test("the loader accepts equivalent keys in separate objects", () => {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	writeFileSync(file, pendingJSON.replace('"sourceId"', '"source\\u0049d"'));
	expect(loadRegistry(file).incidents).toEqual([incident]);
});

test("the loader preserves accented source URLs in UTF-8 and rejects Latin-1", () => {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	const url = `${original.url}/resolución`;
	const input = pendingJSON.replace(original.url, url);
	writeFileSync(file, input, "utf8");
	expect(loadRegistry(file).sources[0].url).toBe(url);
	writeFileSync(file, input, "latin1");
	expect(() => loadRegistry(file)).toThrow(
		/^Cannot read or parse registry\.json$/,
	);
});

test.each([
	{ issue: "a comment", prefix: "/* comment-marker */ " },
	{ issue: "a UTF-8 BOM", prefix: "\uFEFF" },
])("the loader rejects $issue before valid JSON", ({ prefix }) => {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	writeFileSync(file, prefix + pendingJSON);
	expect(() => loadRegistry(file)).toThrow(
		/^Cannot read or parse registry\.json$/,
	);
});

function loadFigure(literal: string) {
	const file = pathToFileURL(join(temporaryRoot(), "registry.json"));
	writeFileSync(
		file,
		pendingJSON.replace('"value":100', `"value":\n  ${literal}`),
	);
	return loadRegistry(file).incidents[0].figures[0].value;
}

test.each([
	{ issue: "a rounded fraction", literal: "100.000000000000001" },
	{ issue: "underflow to zero", literal: "1e-400" },
	{ issue: "decimal notation", literal: "100.0" },
	{ issue: "exponent notation", literal: "1E2" },
])(
	"the loader reports only the location of $issue in a figure",
	({ literal }) => {
		expect(() => loadFigure(literal)).toThrow(
			/^Expected a plain integer at line 2, column 3$/,
		);
	},
);

test("the loader accepts literal zero and reports the field for a fraction", () => {
	expect(loadFigure("0")).toBe(0);
	expect(() => loadFigure("0.5")).toThrow(
		/^Invalid registry fields: registry\.incidents\[0\]\.figures\[0\]\.value$/,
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
	for (const dependency of ["astro", "jsonc-parser"]) {
		symlinkSync(
			resolve("node_modules", dependency),
			join(root, "node_modules", dependency),
			"junction",
		);
	}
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
		root,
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
			incidents: [incident, incident],
		}),
		fields: ["organizations[1].id", "sources[4].id", "incidents[1].id"],
	},
	{
		issue: "missing references",
		input: JSON.stringify({ ...empty, incidents: [incident] }),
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
			incidents: [
				{ ...incident, editorialReview: { decision: "rejected-marker" } },
			],
		}),
		fields: ["sources[0].url", "incidents[0].editorialReview.decision"],
	},
	{
		issue: "reserved asset imports in text",
		input: JSON.stringify({
			...registry,
			incidents: [{ ...incident, summary: "__ASTRO_IMAGE_rejected-marker" }],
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

function revisions(root: string) {
	return spawnSync(process.execPath, ["src/registry/revisions.ts"], {
		cwd: root,
		encoding: "utf8",
	});
}

test.each([
	{
		issue: "a duplicate key hiding a missing reference",
		input: pendingJSON.replace(
			'"sourceId":',
			'"source\\u0049d":"missing-marker",\n  "sourceId":',
		),
		error: "Duplicate JSON key",
	},
	{
		issue: "a rounded document version",
		input: pendingJSON.replace(
			'"documentVersion":1',
			'"documentVersion":\n  1.00000000000000001',
		),
		error: "Expected a plain integer",
	},
])(
	"the static build and revision lookup reject $issue",
	({ input, error }) => {
		const { status, log, root } = build(input);
		const lookup = revisions(root);
		expect([status, lookup.status]).toEqual([1, 1]);
		expect(lookup.stdout).toBe("");
		for (const message of [log, lookup.stderr]) {
			expect(message).toContain(`${error} at line 2, column 3`);
			expect(message).not.toMatch(
				/sourceId|source\\u0049d|missing-marker|1\.00000000000000001|notice|synthetic/i,
			);
		}
	},
	30_000,
);

test("an empty production registry builds without loading fixtures", () => {
	const { status, log } = build(JSON.stringify(empty));
	expect(status, log).toBe(0);
	expect(log).not.toContain("fixture-loaded");
}, 30_000);

test("the build distinguishes current and stale reviews without publishing editorial data", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [incident, { ...incident, id: "another-incident" }],
	});
	const [current, stale] = data.incidents.map((item) => ({
		...item,
		editorialReview: syntheticReview(item, data, "confirmed"),
	}));
	const { status, log, root, dist } = build(
		JSON.stringify({
			...registry,
			incidents: [current, { ...stale, summary: "New synthetic conclusion." }],
		}),
		true,
	);
	expect(status, log).toBe(0);
	expect(readFileSync(join(dist, "probe.txt"), "utf8")).toBe("ok");
	const lookup = revisions(root);
	expect(lookup.status, lookup.stderr).toBe(0);
	expect(lookup.stdout.trim().split(/\r?\n/)).toEqual([
		`registry.incidents[0] ${current.editorialReview.revision} confirmed verified`,
		expect.stringMatching(
			/^registry\.incidents\[1\] [a-f0-9]{64} pending in_review$/,
		),
	]);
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
			current.editorialReview.reviewer,
			current.editorialReview.rationale,
			current.editorialReview.revision,
			stale.editorialReview.revision,
		]) {
			expect(content).not.toContain(marker);
		}
	}
}, 30_000);
