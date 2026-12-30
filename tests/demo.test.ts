import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
	cpSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { isDeepStrictEqual } from "node:util";
import { assert, expect, onTestFinished, test } from "vitest";
import { prepareIsolatedSite } from "../scripts/isolated-site";
import { projectPublicRegistry } from "../src/domain/publication";
import { loadRegistry } from "../src/registry/load";

const demo = new URL("./fixtures/demo.json", import.meta.url);

test("the demo publishes five fictional cases in editorial order, with only their public references", () => {
	const data = loadRegistry(demo);
	const view = projectPublicRegistry(data);
	expect(view.incidents.map(({ id, risk }) => [id, risk.level])).toEqual([
		["demo-acceso", "high"],
		["demo-respaldo", "undetermined"],
		["demo-pagos", "critical"],
		["demo-permisos", "medium"],
		["demo-envio", "low"],
	]);
	expect(view.incidents[0].organizationIds).toEqual([
		"demo-nubula",
		"demo-orbita",
	]);
	expect(view.incidents[1]).toMatchObject({
		figures: [],
		risk: { reasons: ["data_categories", "harm", "exposure"] },
	});
	expect(view.organizations.length).toBe(4);
	expect(view.sources.length).toBe(6);
	expect(/demo-pendiente|demo-interno/.test(JSON.stringify(view))).toBe(false);
});

test("changing the shared report invalidates only the two decisions that depend on it", () => {
	const data = loadRegistry(demo);
	for (const source of data.sources) {
		if (source.id === "demo-informe") source.documentVersion++;
	}
	expect(projectPublicRegistry(data).incidents.map(({ id }) => id)).toEqual([
		"demo-respaldo",
		"demo-pagos",
		"demo-envio",
	]);
});

function emptySite() {
	const root = mkdtempSync(join(tmpdir(), "brechas-demo-test-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	prepareIsolatedSite(root);
	symlinkSync(
		resolve("node_modules/parse5"),
		join(root, "node_modules/parse5"),
		"junction",
	);
	for (const path of [
		"scripts/check-links.ts",
		"scripts/demo.ts",
		"scripts/isolated-site.ts",
		"tests/fixtures/demo.json",
		"tests/fixtures/demo-guides.ts",
		"tests/fixtures/guide-exposure.ts",
		"tests/fixtures/guide-accounts.ts",
		"tests/fixtures/guide-fraud.ts",
	]) {
		cpSync(path, join(root, path));
	}
	writeFileSync(
		join(root, "src/content/registry.json"),
		'{"organizations":[],"incidents":[],"sources":[]}',
	);
	cpSync(
		"tests/fixtures/public-probe.ts",
		join(root, "src/pages/public-probe.json.ts"),
	);
	return root;
}

function expectFontLicense(license: string) {
	const original = readFileSync(
		"node_modules/@fontsource-variable/dm-sans/LICENSE",
		"utf8",
	);
	const normalize = (text: string) => text.replace(/[ \t\r]+$/gm, "").trim();
	expect(normalize(license)).toBe(normalize(original));
}

function expectFontLoading(dist: string) {
	const assets = readdirSync(join(dist, "_astro"));
	const latin = assets.find((name) =>
		/^dm-sans-latin-wght-normal\..+\.woff2$/.test(name),
	);
	assert(latin);
	const html = readFileSync(join(dist, "index.html"), "utf8");
	const preloads = (html.match(/<link\b[^>]+>/g) ?? []).filter(
		(link) => link.includes('rel="preload"') && link.includes('as="font"'),
	);
	expect(preloads).toHaveLength(1);
	expect(preloads[0]).toContain(`href="/_astro/${latin}"`);
	expect(preloads[0]).toContain("crossorigin");

	const css = assets
		.filter((name) => name.endsWith(".css"))
		.map((name) => readFileSync(join(dist, "_astro", name), "utf8"))
		.join("\n");
	const faces = (css.match(/@font-face\s*\{[^}]+\}/g) ?? []).filter((face) =>
		face.includes("dm-sans-"),
	);
	expect(faces.some((face) => face.includes(`/_astro/${latin}`))).toBe(true);
	for (const face of faces) expect(face).toMatch(/font-display:\s*optional/);
}

function expectEmptyBuild(root: string) {
	const result = spawnSync(process.execPath, ["src/registry/build-site.ts"], {
		cwd: root,
		stdio: "ignore",
	});
	expect(result.status).toBe(0);
	const dist = join(root, "dist");
	expectFontLoading(dist);
	expectFontLicense(readFileSync(join(dist, "dm-sans-OFL.txt"), "utf8"));
	const empty = { organizations: [], incidents: [], sources: [] };
	const probe = readFileSync(join(dist, "public-probe.json"), "utf8");
	expect(isDeepStrictEqual(JSON.parse(probe), empty)).toBe(true);
	const marker =
		/demo-|demo\.example|Caso ficticio|Núbula Ficticia|Órbita Ficticia|Red Ficticia|Tómbola Ficticia/;
	for (const entry of readdirSync(dist, {
		recursive: true,
		withFileTypes: true,
	})) {
		const file = join(entry.parentPath, entry.name);
		expect(marker.test(entry.name)).toBe(false);
		if (entry.isFile())
			expect(marker.test(readFileSync(file, "utf8"))).toBe(false);
	}
}

test("the demo rejects an unpublished case in a copied asset without logging its path or contents", () => {
	const root = emptySite();
	writeFileSync(join(root, "public/rejected-marker.txt"), "demo-pendiente");
	const result = spawnSync(
		process.execPath,
		["scripts/demo.ts", "--port", "0"],
		{
			cwd: root,
			encoding: "utf8",
			timeout: 30_000,
		},
	);
	expect(result.status).toBe(1);
	const log = result.stdout + result.stderr;
	expect(log.includes("Unsafe static output")).toBe(true);
	expect(/rejected-marker|demo-pendiente|127\.0\.0\.1/.test(log)).toBe(false);
}, 45_000);

test("the local demo serves only the public build and leaves cached ordinary builds empty", async () => {
	const root = emptySite();
	expectEmptyBuild(root);
	const child = spawn(process.execPath, ["scripts/demo.ts", "--port", "0"], {
		cwd: root,
		stdio: ["ignore", "pipe", "ignore"],
	});
	onTestFinished(() => {
		child.kill();
	});
	const closed = once(child, "close");
	const lines = createInterface({ input: child.stdout });
	let url: string | undefined;
	for await (const line of lines) {
		url = line.match(/datos ficticios.*(http:\/\/127\.0\.0\.1:\d+\/)/i)?.[1];
		if (url) break;
	}
	assert(url, "The demo should announce fictional data and its loopback URL");
	expect((await fetch(url)).status).toBe(200);
	expectFontLicense(
		await (await fetch(new URL("dm-sans-OFL.txt", url))).text(),
	);
	const response = await fetch(new URL("public-probe.json", url));
	const expected = Response.json(projectPublicRegistry(loadRegistry(demo)));
	expect(isDeepStrictEqual(await response.json(), await expected.json())).toBe(
		true,
	);
	for (const path of [
		"src/content/registry.json",
		"src/pages/index.astro",
		"tests/fixtures/demo.json",
		"package.json",
	]) {
		expect((await fetch(new URL(path, url))).status).toBe(404);
	}
	child.kill("SIGINT");
	await closed;
	expectEmptyBuild(root);
}, 60_000);
