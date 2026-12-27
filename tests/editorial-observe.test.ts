import {
	appendFileSync,
	cpSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { encodeExchange } from "../scripts/editorial/exchange";
import { inspectArtifact } from "../scripts/editorial/observe";
import { projectPublicRegistry } from "../src/domain/publication";
import { downloadFiles } from "../src/registry/downloads";
import { feedFiles } from "../src/registry/feeds";
import { loadRegistry } from "../src/registry/load";
import { labelOrganizations } from "../src/registry/presentation";

const registry = projectPublicRegistry(
	loadRegistry(new URL("./fixtures/demo.json", import.meta.url)),
);
const text = encodeExchange(registry, {
	notices: [{ kind: "publication", month: "2024-03" }],
	indicator: { period: "2022", total: 5 },
});
const generatedAt = "2026-01-01T00:00:00Z";
const downloads = downloadFiles(registry);
const feeds = feedFiles(registry, generatedAt);
const first = `brechas/${registry.incidents[0].id}/index.html`;
const second = `brechas/${registry.incidents[1].id}/index.html`;
const profile = `organizaciones/${registry.organizations[0].id}/index.html`;
const failure = /^Invalid artifact$/;
let root: string;
let dist: string;

function write(path: string, body: string) {
	const file = join(dist, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, body);
}

function inspect() {
	return inspectArtifact(dist, text, generatedAt);
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "observer-"));
	dist = join(root, "dist");
	for (const [file, body] of Object.entries(downloads))
		write(`data/v1/${file}`, body);
	for (const [file, body] of Object.entries(feeds)) write(file, body);
	for (const name of [
		"favicon.svg",
		"huella-digital.svg",
		"dm-sans-OFL.txt",
		"lucide-LICENSE.txt",
		"_astro/a.css",
	])
		write(name, "fixture");
	const heading = "<h1>Ejemplo</h1>";
	write("404.html", heading);
	for (const section of ["datos", "estadisticas", "metodologia", "proyecto"])
		write(`${section}/index.html`, heading);
	write(
		"transparencia/index.html",
		`${heading}<section aria-labelledby="publicHistory"><h2>Historial público</h2><ul><li>Publicación · <time datetime="2024-03">marzo de 2024</time></li></ul><p>Balance de 2022: 5 fichas con cambios editoriales.</p></section>`,
	);
	const incident = ({ id }: { id: string }) =>
		`<a href="/brechas/${id}/">Ficha</a>`;
	const organization = (id: string) =>
		`<a href="/organizaciones/${id}/">Perfil</a>`;
	write(
		"index.html",
		heading + registry.incidents.slice(0, 3).map(incident).join(""),
	);
	write(
		"brechas/index.html",
		heading + registry.incidents.map(incident).join(""),
	);
	write(
		"organizaciones/index.html",
		heading + registry.organizations.map(({ id }) => organization(id)).join(""),
	);
	for (const { id, title, summary, organizationIds } of registry.incidents) {
		write(
			`brechas/${id}/index.html`,
			`<h1>${title}</h1><p class="lead">${summary}</p>${organizationIds.map(organization).join("")}`,
		);
	}
	for (const { id, displayName } of labelOrganizations(
		registry.organizations,
	)) {
		const related = registry.incidents.filter((item) =>
			item.organizationIds.includes(id),
		);
		write(
			`organizaciones/${id}/index.html`,
			`<h1>${displayName}</h1>${related.map(incident).join("")}`,
		);
	}
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test("digest covers relative names and binary contents across copies", () => {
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
	expect(() => inspectArtifact(dist, `${text}\n`, generatedAt)).toThrow(
		failure,
	);
	expect(() => inspectArtifact(dist, text, "2026-01-01T00:00:01Z")).toThrow(
		failure,
	);
	expect(() =>
		inspectArtifact(dist, text.replace('"total":5', '"total":6'), generatedAt),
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
