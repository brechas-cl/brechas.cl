import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import charter from "../docs/fundamentos.md?raw";
import Home from "../src/pages/index.astro";

const container = await AstroContainer.create();
const html = await container.renderToString(Home);

test("the homepage uses Chilean Spanish and has no scripts or intake forms", () => {
	expect(html).toContain('lang="es-CL"');
	expect(html).not.toMatch(/<(script|form)\b/i);
});

test("the homepage reflects the mission, vision and values of the charter", () => {
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	for (const heading of ["Misión", "Visión"]) {
		const paragraph = charter.split(`## ${heading}\n\n`)[1].split("\n\n")[0];
		expect(text).toContain(`${heading} ${paragraph}`);
	}

	const values = Array.from(
		charter.matchAll(/^- \*\*(.+?)\.\*\*/gm),
		(m) => m[1],
	);
	const terms = Array.from(
		html.matchAll(/<dt\b[^>]*>([^<]+)<\/dt>/g),
		(m) => m[1],
	);
	expect(values.length).toBeGreaterThan(0);
	expect(terms).toEqual(values);
});
