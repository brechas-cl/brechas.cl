import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { incident, registry } from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";
import { expectOnlyThemeScript } from "./helpers/theme";

test("the static fallback offers safe recovery without revealing an unpublished incident", () => {
	const { dist, build } = createAstroSite();
	const fallback = join(dist, "404.html");
	build({ organizations: [], incidents: [], sources: [] });
	const html = readFileSync(fallback, "utf8");
	const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
	const text = main.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

	expect(html).toContain('lang="es-CL"');
	expect(main.match(/<h1\b/g)).toHaveLength(1);
	expect(text).toContain("Página no disponible");
	expect(text).toMatch(/dirección.*enlace/);
	expect(text).toContain("no confirma que haya existido una página");
	expect(text).toContain("ni que se haya retirado");
	expect(text).not.toMatch(/canal privado|solicitudes de rectificación/i);
	const links = [...main.matchAll(/<a\b[^>]*href="([^"]+)"/g)];
	expect(links.map(([, href]) => href).sort()).toEqual([
		"/brechas/",
		"/transparencia/",
	]);
	expect(main).not.toMatch(/<form\b/i);
	expectOnlyThemeScript(html);

	build(registry);
	const withUnpublished = readFileSync(fallback, "utf8");
	expect(withUnpublished).toBe(html);
	expect(withUnpublished).not.toContain(incident.id);
}, 60_000);
