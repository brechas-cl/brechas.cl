import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import charter from "../docs/fundamentos.md?raw";
import { registrySchema } from "../src/domain/validation";
import { loadRegistry } from "../src/registry/load";
import {
	incident,
	organization,
	publicCopy,
	sources,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";
import { expectOnlyThemeScript } from "./helpers/theme";

const demo = new URL("./fixtures/demo.json", import.meta.url);

function page(dist: string, path = "/") {
	return readFileSync(join(dist, path, "index.html"), "utf8");
}

function text(html: string) {
	return html
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function expectPublicCopy(html: string) {
	expect(text(html)).not.toMatch(
		/\ben (?:preparación|desarrollo|construcción)\b|próximamente|cuando se habilite|en esta etapa solo usamos|todavía no está abierto/i,
	);
}

test("the shared header links to real destinations and marks the current page or section", () => {
	const { dist, build } = createAstroSite();
	build(loadRegistry(demo));
	const favicon = readFileSync(join(dist, "favicon.svg"), "utf8");
	expect(favicon).toContain('viewBox="-2 0 76 76"');
	expect(favicon).toContain('class="star"');
	expect(favicon).toContain("(prefers-color-scheme: dark)");
	const pages = [
		"/",
		"/brechas/",
		"/organizaciones/",
		"/datos/",
		"/metodologia/",
		"/transparencia/",
		"/proyecto/",
	];
	for (const path of [
		...pages,
		"/estadisticas/",
		"/brechas/demo-acceso/",
		"/organizaciones/demo-orbita/",
	]) {
		const html = page(dist, path);
		expectPublicCopy(html);
		const header = html.match(/<header\b[^>]*>(.*?)<\/header>/s)?.[1] ?? "";
		expect(html).toMatch(
			/<link\b[^>]*rel="icon"[^>]*type="image\/svg\+xml"[^>]*href="\/favicon\.svg"[^>]*sizes="any"/,
		);
		const wordmark = /<svg\b(?=[^>]*role="img")[^>]*aria-label="brechas\.cl"/;
		const homeLink = header.match(/<a\b[^>]*href="\/"[^>]*>.*?<\/a>/s)?.[0];
		const footer = html.split("<footer")[1] ?? "";
		for (const section of [homeLink ?? "", footer]) {
			expect(section).toMatch(wordmark);
			const icons = section.match(
				/<svg\b[^>]*class="fingerprint"[^>]*>.*?<\/svg>/gs,
			);
			expect(icons).toHaveLength(1);
			const icon = icons?.[0];
			expect(icon).toContain('aria-hidden="true"');
			expect(icon).toContain('focusable="false"');
			expect(icon).toContain('class="star-light"');
			expect(icon).toContain('class="star-dark"');
			expect(icon?.match(/\bpathLength="1"/g)).toHaveLength(11);
		}
		const links = [...header.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)];
		expect(links.map(([, href]) => href)).toEqual(pages);
		const current = links.filter(([tag]) => tag.includes("aria-current="));
		expect(current).toHaveLength(1);
		expect(current[0][1]).toBe(
			path === "/estadisticas/"
				? "/datos/"
				: pages.includes(path)
					? path
					: `/${path.split("/")[1]}/`,
		);
		for (const format of ["rss", "atom"]) {
			expect(html).toMatch(
				new RegExp(
					`<link rel="alternate" type="application/${format}\\+xml"[^>]*href="/${format}\\.xml"`,
				),
			);
		}
		expect(current[0][0]).toContain(
			pages.includes(path) ? 'aria-current="page"' : 'aria-current="location"',
		);
		expect(html).toContain('href="#contenido"');
		for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
			expect(html.split(`id="${decodeURIComponent(id)}"`)).toHaveLength(2);
		}
	}
}, 60_000);

test("the empty homepage offers useful destinations without search, figures or intake", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	const html = page(dist);
	expectIntro(html);
	expectOnlyThemeScript(html);
	expect(html).not.toMatch(
		/<(form|input|article|table)\b|Totales del registro público|demo-|mailto:/i,
	);
	const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
	expectPublicCopy(main);
	expect(main).toContain('href="/proyecto/"');
	expect(main).toContain('href="/metodologia/"');
	expect(text(main)).not.toMatch(/\d/);
}, 60_000);

test("the project page discloses funding and editorial independence and explains how corrections work", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	const html = page(dist, "/proyecto/");
	const content = text(html);
	expect(html).toMatch(/<html\b[^>]*lang="es-CL"/);
	expect(content).toContain("El proyecto");
	expect(content).toContain(
		"puede detener una publicación que exponga a alguien",
	);
	expect(content).toContain(
		"Ningún pago condiciona la inclusión, modificación o retiro de una ficha",
	);
	expect(content).toContain("actualmente autofinanciada");
	expect(content).toContain(
		"Actualmente no identificamos conflictos de interés",
	);
	expect(content).toContain(
		"No aceptamos pagos ni otros beneficios a cambio de publicar, modificar o retirar una ficha",
	);
	expect(content).toContain(
		"limita de inmediato cualquier exposición personal",
	);
	expect(content).toContain(
		"No recibimos denuncias ni solicitudes de rectificación.",
	);
	expect(content).toContain("No compartas datos personales");
	expectOnlyThemeScript(html);
	expect(html).not.toMatch(/<(form|input)\b|mailto:/i);
	expect(html.match(/<h1\b/g)).toHaveLength(1);
	for (const heading of ["Misión", "Visión"]) {
		const paragraph = charter.split(`## ${heading}\n\n`)[1].split("\n\n")[0];
		expect(content).toContain(`${heading} ${paragraph}`);
	}
	const values = [...charter.matchAll(/^- \*\*(.+?\.)\*\* (.+)$/gm)];
	expect(values.length).toBeGreaterThan(0);
	for (const [, name, description] of values) {
		expect(content).toContain(`${name} ${description}`);
	}
}, 60_000);

test("the homepage offers local search and links the three latest public incidents by publication date", () => {
	const { dist, build } = createAstroSite();
	build(loadRegistry(demo));
	const html = page(dist);
	expectIntro(html);
	expectLocalSearch(html);
	expect(html.indexOf('id="home-search"')).toBeLessThan(
		html.indexOf('aria-label="Totales del registro público"'),
	);
	expect(
		text(
			html.match(
				/<ul\b[^>]*aria-label="Totales del registro público".*?<\/ul>/s,
			)?.[0] ?? "",
		),
	).toBe("5 Fichas 4 Organizaciones 6 Fuentes");
	expect(text(html)).toContain("Fecha Organización Datos afectados Riesgo");
	const cards =
		html
			.match(/<tbody\b[^>]*>(.*?)<\/tbody>/s)?.[1]
			.match(/<tr\b.*?<\/tr>/gs) ?? [];
	expect(cards.map((card) => card.match(/href="([^"]+)"/)?.[1])).toEqual([
		"/brechas/demo-acceso/",
		"/brechas/demo-respaldo/",
		"/brechas/demo-pagos/",
	]);
	expect(cards.map(text)).toEqual([
		expect.stringContaining("Núbula Ficticia y Órbita Ficticia"),
		expect.stringContaining("Red Ficticia de Bibliotecas"),
		expect.stringContaining("Tómbola Ficticia"),
	]);
	expect(cards[0]).not.toMatch(/Red Ficticia|Tómbola Ficticia/);
	for (const card of cards) {
		expect(text(card)).toMatch(/Verificado .+ Riesgo /);
		expect(card).toContain('class="logo"');
		expect(card).not.toContain("<img");
	}
	expect(cards.map(text)).toEqual([
		expect.stringContaining("Ficha actualizada el 10 feb 2026"),
		expect.stringContaining("Ficha publicada el 8 feb 2026"),
		expect.stringContaining("Ficha publicada el 6 feb 2026"),
	]);
	expect(html).not.toMatch(
		/en preparación|demo-pendiente|Red Ficticia Pendiente|demo-interno|publicationDecision|documentVersion/,
	);
}, 60_000);

test("recent cards distinguish public namesakes even when each appears in a separate case", () => {
	const { dist, build } = createAstroSite();
	const organizations = [
		{ ...organization, id: "norte", name: "Red Ficticia", country: "Chile" },
		{ ...organization, id: "sur", name: "Red Ficticia", country: "Uruguay" },
	];
	const data = registrySchema.parse({
		organizations,
		sources,
		incidents: organizations.map(({ id }) => ({
			...incident,
			publicCopy,
			id: `caso-${id}`,
			organizationIds: [id],
		})),
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);
	const cards = page(dist).match(/<tr\b[^>]*>.*?<\/tr>/gs);
	for (const [id, label] of [
		["norte", "Red Ficticia (Chile)"],
		["sur", "Red Ficticia (Uruguay)"],
	]) {
		const card = cards?.find((entry) =>
			entry.includes(`href="/brechas/caso-${id}/"`),
		);
		expect(card).toContain(label);
		expect(card?.match(/Red Ficticia/g)).toHaveLength(1);
	}
}, 60_000);

function expectLocalSearch(html: string) {
	expect(html.match(/<form\b/g)).toHaveLength(1);
	expect(html).not.toMatch(/mailto:|<textarea\b|<select\b/i);
	const [form] = html.match(/<form\b[^>]*>.*?<\/form>/s) ?? [];
	expect(form).toContain('role="search"');
	expect(form).toMatch(/^<form\b[^>]*\shidden\b/);
	expect(form).toContain('action="/brechas/"');
	expect(form).toContain('type="submit"');
	expect(form).toContain("Organización o incidente");
	const inputs = html.match(/<input\b[^>]*>/g) ?? [];
	expect(inputs).toHaveLength(1);
	expect(inputs[0]).toContain('type="search"');
	expect(inputs[0]).toContain('autocomplete="off"');
	expect(inputs[0]).toContain('spellcheck="false"');
	expect(inputs[0]).not.toMatch(/\sname=/);
	expect(html.split("<main")[1]).toContain('href="/brechas/"');
}

function expectIntro(html: string) {
	expect(html).toContain('lang="es-CL"');
	expect(text(html)).toContain("Registro público");
	const main = html.match(/<main\b[^>]*>.*?<\/main>/s)?.[0] ?? "";
	expect(main).not.toContain("huella-digital.svg");
	const fingerprint = /<svg\b[^>]*class="fingerprint"[^>]*>.*?<\/svg>/s;
	const logo = html.split("</header>")[0].match(fingerprint)?.[0];
	expect(logo).toBeDefined();
	expect(main.match(fingerprint)?.[0]).toBe(logo);
	expect(text(html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1] ?? "")).toBe(
		"Brechas de seguridad en Chile",
	);
	expect(html.split("<footer")[1]).toContain('href="/proyecto/"');
}
