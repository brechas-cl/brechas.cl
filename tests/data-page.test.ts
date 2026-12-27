import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { loadRegistry } from "../src/registry/load";
import { createAstroSite } from "./helpers/astro-site";
import { expectOnlyThemeScript } from "./helpers/theme";

function dataPage(dist: string) {
	return readFileSync(join(dist, "datos", "index.html"), "utf8");
}

test("the empty portal offers direct downloads and accurately explains limits and reuse", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	const html = dataPage(dist);
	const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
	const text = main.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	const anchors = [...main.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)];
	const downloads = anchors.filter(([, href]) => href.startsWith("/data/"));

	expect(html).toContain('lang="es-CL"');
	expect(main.match(/<h1\b/g)).toHaveLength(1);
	expectOnlyThemeScript(html);
	expect(downloads.map(([, href]) => href).sort()).toEqual([
		"/data/v1/incidents.csv",
		"/data/v1/incidents.json",
		"/data/v1/metadata.json",
		"/data/v1/organizations.json",
		"/data/v1/schema.json",
		"/data/v1/sources.json",
	]);
	for (const [anchor] of downloads) expect(anchor).toMatch(/\sdownload\b/);
	expect(anchors.map(([, href]) => href)).toEqual(
		expect.arrayContaining([
			"/estadisticas/",
			"/rss.xml",
			"/atom.xml",
			"/metodologia/",
			"https://creativecommons.org/licenses/by/4.0/deed.es",
			"https://github.com/brechas-cl/brechas.cl/blob/main/docs/contrato-datos.md",
		]),
	);
	expect(main).toContain('id="condiciones"');
	expect(text).toContain("Contrato v1");
	expect(text).toContain("No hay fichas publicadas.");
	expect(main).not.toMatch(/<time\b/);
	expect(text).toContain("una fila CSV por ficha");
	expect(text).toContain("las listas se representan en JSON");
	expect(text).toContain("Se omiten las cifras menores de 5");
	expect(text).not.toMatch(/ejemplos sintéticos|documentación y las pruebas/);
	expect(text).toContain(
		"La licencia MIT del código no se extiende a los textos, los materiales de terceros ni los metadatos.",
	);
	expect(text).toContain("CC BY 4.0 cubre solo los derechos de brechas.cl");
	expect(text).toContain("selección y organización de los metadatos propios");
}, 60_000);

test("the portal dates the latest authorized edition without publishing incident details", () => {
	const { dist, build } = createAstroSite();
	const registry = loadRegistry(
		new URL("./fixtures/demo.json", import.meta.url),
	);
	const newest = registry.incidents.find(({ id }) => id === "demo-acceso");
	if (!newest) throw new Error("Expected the latest demo incident");
	delete newest.publicationDecision;
	build(registry);

	const html = dataPage(dist);
	const dates = [...html.matchAll(/<time\b[^>]*datetime="([^"]+)"[^>]*>/g)];
	expect(dates.map(([, date]) => date)).toEqual(["2026-02-08"]);
	expect(html).not.toMatch(/demo-|No hay fichas publicadas/);
}, 60_000);
