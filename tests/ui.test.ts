import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import Button from "../src/components/ui/Button.astro";
import EditorialCard from "../src/components/ui/EditorialCard.astro";
import SourceCitation from "../src/components/ui/SourceCitation.astro";
import SiteLayout from "../src/layouts/SiteLayout.astro";
import Preview from "../src/pages/dev/[preview].astro";

const container = await AstroContainer.create();
const html = await container.renderToString(Preview);

test("the preview has a skip target, a single current page and working fragments", () => {
	expect(html).toMatch(/<body\b[^>]*>\s*<a\b[^>]*href="#contenido"/);
	expect(html).toMatch(/<main\b[^>]*id="contenido"[^>]*tabindex="-1"/);
	expect(html.match(/aria-current="page"/g)).toHaveLength(1);
	for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
		expect(html.split(`id="${id}"`)).toHaveLength(2);
	}
});

test("a layout without destinations does not show empty navigation", async () => {
	const page = await container.renderToString(SiteLayout, {
		props: { title: "Prueba", description: "Página de prueba", links: [] },
	});
	expect(page).not.toContain("<nav");
	expect(page).toContain('name="referrer" content="no-referrer"');
});

test("the theme disclosure starts hidden and names each choice in text", () => {
	const switcher =
		html.match(
			/<details\b[^>]*\bid="theme-switcher"[^>]*>.*?<\/details>/s,
		)?.[0] ?? "";
	expect(switcher).toMatch(/^<details\b[^>]*\shidden\b/);
	expect(switcher).toMatch(/<summary\b[^>]*aria-label="Cambiar tema"/);
	expect(switcher).toContain('role="group"');
	expect(switcher).toContain('aria-labelledby="theme-label"');
	expect(switcher).toMatch(/id="theme-label"[^>]*>Tema<\/span>/);
	const buttons = switcher.match(/<button\b[^>]*>.*?<\/button>/gs) ?? [];
	expect(
		buttons.map((button) => button.replace(/<[^>]*>/g, "").trim()),
	).toEqual(["Claro", "Oscuro", "Sistema"]);
	for (const button of buttons) expect(button).toContain('type="button"');
});

test("controls have visible labels, with no search parameters or default submission", async () => {
	const form = html.match(/<form\b[\s\S]*?<\/form>/)?.[0] ?? "";
	const submits = form.match(/<(?:button|input)\b[^>]*\stype="submit"[^>]*>/g);
	expect(submits).toHaveLength(1);
	expect(submits?.[0]).toMatch(/\sdisabled\b/);
	const controls = [...html.matchAll(/<(?:input|select)\b([^>]+)>/g)];
	expect(controls).toHaveLength(3);
	for (const [, attributes] of controls) {
		const id = attributes.match(/\bid="([^"]+)"/)?.[1];
		expect(id).toBeTruthy();
		expect(html).toMatch(
			new RegExp(`<label\\b[^>]*for="${id}"[^>]*>[^<]+</label>`),
		);
		expect(attributes).not.toContain("name=");
	}
	expect(await container.renderToString(Button)).toContain('type="button"');
});

test("the table names every risk in text and keeps the verification status separate", () => {
	const table = html.match(/<table\b[\s\S]*?<\/table>/)?.[0] ?? "";
	expect(table).toMatch(/<caption\b[^>]*>Riesgo para las personas<\/caption>/);
	expect(table).toContain('scope="col"');
	expect(table.match(/scope="row"/g)).toHaveLength(5);
	for (const label of ["bajo", "medio", "alto", "crítico", "indeterminado"]) {
		expect(table).toContain(`Riesgo ${label}`);
	}
	for (const status of [
		"Excluido",
		"En revisión",
		"Sin verificar",
		"Verificado",
	]) {
		expect(html).toContain(status);
		expect(table).not.toContain(status);
	}
	const firstCard = html.match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "";
	expect(firstCard).toContain("Riesgo indeterminado");
	expect(firstCard).toContain("Verificado");
});

test("a standalone card escapes its title and needs no link or metadata", async () => {
	const card = await container.renderToString(EditorialCard, {
		props: { title: "Ejemplo <sin enlace>", heading: "h2" },
	});
	expect(card).toMatch(/<h2\b[^>]*>Ejemplo &lt;sin enlace/);
	expect(card).not.toMatch(/<a\b/);
});

test("a citation distinguishes an information request and preserves its calendar date", async () => {
	const citation = await container.renderToString(SourceCitation, {
		props: {
			kind: "information_request",
			url: "#nota",
			title: "Nota de prueba",
			publisher: "Equipo de ejemplo",
			publishedOn: "2000-01-01",
		},
	});
	expect(citation).toContain("Solicitud de antecedentes");
	expect(citation).toContain('href="#nota"');
	expect(citation).toMatch(/datetime="2000-01-01"[^>]*>1 de enero de 2000/);
});
