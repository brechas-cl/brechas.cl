import {
	appendFileSync,
	cpSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { encodeExchange } from "../scripts/editorial/exchange";
import {
	createInspection,
	measureArtifact,
} from "../scripts/editorial/observe";
import { createRenderer } from "../scripts/editorial/render";
import { projectPublicRegistry } from "../src/domain/publication";
import { downloadFiles } from "../src/registry/downloads";
import { feedFiles } from "../src/registry/feeds";
import { loadRegistry } from "../src/registry/load";

const registry = projectPublicRegistry(
	loadRegistry(new URL("./fixtures/demo.json", import.meta.url)),
);
const text = encodeExchange(registry, {
	notices: [{ kind: "publication", month: "2024-03" }],
	indicator: { period: "2022", total: 5 },
});
const downloads = downloadFiles(registry);
const sessionTime = "2026-03-01T00:00:00Z";
const feeds = feedFiles(registry, sessionTime);
const first = `brechas/${registry.incidents[0].id}/index.html`;
const second = `brechas/${registry.incidents[1].id}/index.html`;
const profile = `organizaciones/${registry.organizations[0].id}/index.html`;
const failure = /^Invalid artifact$/;
const stats = "estadisticas/index.html";
let original: string;
let verify: ReturnType<typeof createInspection>;
let generatedAt: string;
let root: string;
let dist: string;

function write(path: string, body: string) {
	const file = join(dist, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, body);
}

function inspect() {
	return measureArtifact(dist, text, generatedAt);
}

beforeAll(() => {
	const renderer = createRenderer();
	try {
		({ dist: original, generatedAt } = renderer.render(text, sessionTime));
		verify = createInspection(text, generatedAt);
		expect(verify(original)).toHaveLength(64);
		return renderer.dispose;
	} catch (error) {
		renderer.dispose();
		throw error;
	}
}, 60_000);

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "observer-"));
	dist = join(root, "dist");
	cpSync(original, dist, { recursive: true });
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test("rejects missing or altered delivery headers", () => {
	write("_headers", "/*\n  Cache-Control: public\n");
	expect(inspect).toThrow(failure);
	rmSync(join(dist, "_headers"));
	expect(inspect).toThrow(failure);
});

const { recommendedActions, changes } = registry.incidents[0];
test.each([
	[first, recommendedActions[0]],
	[first, changes[0].reason],
	[first, changes[0].scope],
	[first, changes[1].scope],
	[stats, "5 fichas publicadas"],
	[stats, "Año 2026"],
	[stats, "5 fichas</td>"],
	[stats, "Tabla omitida por privacidad."],
	[stats, "No hay suficientes datos"],
])("rejects stale original %s despite decoys for %s", (path, expected) => {
	const file = join(original, path);
	const html = readFileSync(file, "utf8");
	expect(html).toContain(expected);
	const visible = expected.split("<")[0];
	const stale = html.replace(
		expected,
		expected.replace(visible, `<span title="${visible}">Obsoleto</span>`),
	);
	try {
		writeFileSync(file, stale.replace("</main>", `<p>${visible}</p></main>`));
		expect(() => verify(original)).toThrow(failure);
	} finally {
		writeFileSync(file, html);
	}
});

test("rejects a stale total on the original after withdrawal", () => {
	const renderer = createRenderer();
	try {
		const empty = encodeExchange(
			{ incidents: [], sources: [], organizations: [] },
			{ notices: [], indicator: null },
		);
		const original = renderer.render(empty);
		const check = createInspection(empty, original.generatedAt);
		expect(check(original.dist)).toHaveLength(64);
		const path = join(original.dist, stats);
		const html = readFileSync(path, "utf8");
		writeFileSync(
			path,
			html.replace("0 fichas publicadas", "1 ficha publicada"),
		);
		expect(() => check(original.dist)).toThrow(failure);
	} finally {
		renderer.dispose();
	}
}, 60_000);

test("digest covers relative names and binary contents across copies", () => {
	write("_astro/a.css", "fixture");
	const digest = inspect();
	expect(digest).toMatch(/^[0-9a-f]{64}$/);
	const copy = join(root, "copy");
	cpSync(dist, copy, { recursive: true });
	dist = copy;
	expect(inspect()).toBe(digest);
	renameSync(join(dist, "_astro/a.css"), join(dist, "_astro/b.css"));
	const renamed = inspect();
	expect(renamed).not.toBe(digest);
	appendFileSync(join(dist, "_astro/b.css"), Buffer.from([0, 255]));
	expect(inspect()).not.toBe(renamed);
});

test("rejects noncanonical exchanges, stale feeds and inconsistent history", () => {
	expect(() => measureArtifact(dist, `${text}\n`, generatedAt)).toThrow(
		failure,
	);
	expect(() => measureArtifact(dist, text, "2026-03-01T00:00:01Z")).toThrow(
		failure,
	);
	expect(() =>
		measureArtifact(dist, text.replace('"total":5', '"total":6'), generatedAt),
	).toThrow(failure);
});

test.each([
	...Object.keys(feeds),
	...Object.keys(downloads).map((name) => `data/v1/${name}`),
])("requires exact bytes for %s", (path) => {
	appendFileSync(join(dist, path), "\n");
	expect(inspect).toThrow(failure);
	rmSync(join(dist, path));
	expect(inspect).toThrow(failure);
});

test.each([first, profile, "brechas/index.html", "transparencia/index.html"])(
	"requires page %s",
	(path) => {
		rmSync(join(dist, path));
		expect(inspect).toThrow(failure);
	},
);

test.each([
	"data/v2/extra.json",
	"data/v1/extra.csv",
	"brechas/extra/index.html",
	"organizaciones/extra.html",
	"extra.xml",
])("rejects unexpected route %s", (path) => {
	write(path, "extra");
	expect(inspect).toThrow(failure);
});

test("rejects a duplicate incident at another valid route", () => {
	cpSync(join(dist, first), join(dist, second));
	expect(inspect).toThrow(failure);
});

test("requires referenced styles and fonts", () => {
	appendFileSync(join(dist, "index.html"), '<link href="/_astro/site.css">');
	expect(inspect).toThrow(failure);
	write("_astro/site.css", "@font-face{src:url(/_astro/font.woff2)}");
	expect(inspect).toThrow(failure);
	write("_astro/font.woff2", "fixture");
	expect(inspect()).toHaveLength(64);
});

test("rejects duplicate links in listings", () => {
	appendFileSync(
		join(dist, "brechas/index.html"),
		`<a href="/brechas/${registry.incidents[0].id}/">Ficha</a>`,
	);
	expect(inspect).toThrow(failure);
});

test.each(["root", "directory", "file", "hard link"])(
	"rejects links: %s",
	(kind) => {
		const target =
			kind === "root"
				? dist
				: join(dist, kind === "directory" ? "data" : first);
		const original = join(root, "original");
		renameSync(target, original);
		if (kind === "hard link") linkSync(original, target);
		else symlinkSync(original, target);
		expect(inspect).toThrow(failure);
	},
);
