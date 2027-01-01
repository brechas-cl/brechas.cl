import { copyFileSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assert, expect, test } from "vitest";
import { registrySchema } from "../src/domain/validation";
import { loadRegistry } from "../src/registry/load";
import { readLogos } from "../src/registry/logos";
import { labelOrganizations } from "../src/registry/presentation";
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

function page(dist: string, path: string) {
	const html = readFileSync(join(dist, path, "index.html"), "utf8");
	return { html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
}

function organizationLinks(dist: string, path: string) {
	return [
		...page(dist, path).html.matchAll(
			/<a\b[^>]*href="\/organizaciones\/([^/]+)\/"[^>]*>([^<]+)<\/a>/g,
		),
	].map(([, slug, label]) => [slug, label.trim()]);
}

test("an empty registry publishes only the directory and explains the limits of coverage", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	expect(readdirSync(join(dist, "organizaciones"))).toEqual(["index.html"]);
	const { html, text } = page(dist, "organizaciones");
	expect(html).toMatch(/<h1\b[^>]*>\s*Organizaciones\s*<\/h1>/);
	expect(text).toContain("No hay fichas de organizaciones publicadas.");
	expect(text).toContain("no significa que no haya tenido incidentes");
	expect(html).not.toMatch(/href="\/organizaciones\/[^"/]+\/"|demo-|<form\b/);
}, 60_000);

test("the directory links each published organization once in Chilean name order, including foreign entities", () => {
	const { dist, build } = createAstroSite();
	const fixtures = loadRegistry(demo);
	const data = registrySchema.parse({
		organizations: [
			...fixtures.organizations,
			{ ...organization, name: "Ñire Ficticio" },
		],
		sources: [...fixtures.sources, ...sources],
		incidents: [{ ...incident, publicCopy }, ...fixtures.incidents],
	});
	data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
	build(data);
	const { html, text } = page(dist, "organizaciones");
	expect(html.match(/href="\/organizaciones\/[^"/]+\/"/g)).toEqual([
		'href="/organizaciones/demo-nubula/"',
		'href="/organizaciones/synthetic-organization/"',
		'href="/organizaciones/demo-orbita/"',
		'href="/organizaciones/demo-red/"',
		'href="/organizaciones/demo-tombola/"',
	]);
	expect(text).toContain(
		"Órbita Ficticia Sector Tecnología Tipo de entidad Privada País de la sede Argentina",
	);
	expect(text).toContain(
		"Sector Cultura Tipo de entidad Pública País de la sede Chile",
	);
	expect(text).toContain("no implica responsabilidad");
	expect(text).toContain("no significa que no haya tenido incidentes");
	expect(html).not.toMatch(
		/demo-pendiente|Red Ficticia Pendiente|demo-interno|synthetic-privacy/,
	);
}, 60_000);

test("the directory and profile link visible images to the public credits", () => {
	const { dist, build } = createAstroSite();
	const directory = join(dist, "../src/assets/logos");
	const [logo] = readLogos(directory);
	for (const extension of ["webp", "license.json"])
		copyFileSync(
			join(directory, `${logo.id}.${extension}`),
			join(directory, `${organization.id}.${extension}`),
		);
	const data = registrySchema.parse({
		organizations: [
			{ ...organization, ownership: "public" },
			{ ...organization, id: "peer", name: "Synthetic peer" },
		],
		sources,
		incidents: [
			{ ...incident, publicCopy },
			{
				...incident,
				publicCopy,
				id: "shared",
				organizationIds: [organization.id, "peer"],
			},
		],
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);
	const linked = organizationLinks(dist, "brechas/shared");
	expect(linked.map(([id]) => id)).toEqual([organization.id, "peer"]);
	expect(page(dist, "brechas/shared").html.match(/id="fuente-[^"]+"/g)).toEqual(
		['id="fuente-findings"', 'id="fuente-notice"'],
	);
	const routes = [
		"organizaciones",
		`organizaciones/${organization.id}`,
		"organizaciones/peer",
	];
	for (const route of routes) {
		const { html } = page(dist, route);
		expect(html).toContain(`src="/logos/${organization.id}.webp"`);
		expect(html).toContain('href="/brechas/#creditos-logos"');
	}
	expect(page(dist, "brechas").html).toContain('id="creditos-logos"');
	const single = data.incidents[0];
	assert(single.publicationDecision?.decision === "authorized");
	single.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-25",
		rationale: "Synthetic withdrawal.",
		revision: single.publicationDecision.revision,
	};
	build(data);
	for (const route of [...routes, "brechas"]) {
		const { html } = page(dist, route);
		expect(html).not.toContain(`/logos/${organization.id}.webp`);
		expect(html).not.toContain("creditos-logos");
	}
}, 60_000);

test("labels distinguish names that render alike without rewriting the public names", () => {
	const first = {
		...organization,
		id: "a",
		name: "Red Ficticia",
		country: "Chile",
	};
	const second = {
		...organization,
		id: "b",
		name: "Red  Ficticia",
		country: "Uruguay",
	};
	const labels = labelOrganizations([first, second]);
	expect(labels[0]).toMatchObject({
		name: "Red Ficticia",
		displayName: "Red Ficticia (Chile)",
	});
	expect(labels[1]).toMatchObject({
		name: "Red  Ficticia",
		displayName: "Red  Ficticia (Uruguay)",
	});
});

test("labels stay distinct when a literal name already includes the qualifying slug", () => {
	const network = { ...organization, name: "Red Ficticia", country: "Chile" };
	const labels = labelOrganizations([
		{ ...network, id: "red-a" },
		{ ...network, id: "red-b", country: "Uruguay" },
		{ ...network, id: "red-c", name: "Red Ficticia (Chile)" },
		{ ...network, id: "red-d", name: "Red Ficticia (Chile) (red-a)" },
	]);
	expect(new Set(labels.map(({ displayName }) => displayName)).size).toBe(4);
});

test("public homonyms keep distinct links, metadata and histories even for their separate cases", () => {
	const { dist, build } = createAstroSite();
	const data = registrySchema.parse({
		organizations: [
			{ ...organization, id: "norte", name: "Red Ficticia", country: "Chile" },
			{ ...organization, id: "sur", name: "Red Ficticia", country: "Uruguay" },
		],
		sources,
		incidents: [
			{ id: "shared", organizationIds: ["norte", "sur"] },
			{ id: "solo-norte", organizationIds: ["norte"] },
			{ id: "solo-sur", organizationIds: ["sur"] },
		].map((item) => ({ ...incident, publicCopy, ...item })),
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);

	const labels = [
		["norte", "Red Ficticia (Chile)"],
		["sur", "Red Ficticia (Uruguay)"],
	];
	expect(organizationLinks(dist, "organizaciones")).toEqual(labels);
	expect(organizationLinks(dist, "brechas/shared")).toEqual(labels);
	for (const [id, label] of labels) {
		expect(organizationLinks(dist, `brechas/solo-${id}`)).toEqual([
			[id, label],
		]);
		const { html } = page(dist, `organizaciones/${id}`);
		expect(html).toContain(`<title>${label} | brechas.cl</title>`);
		expect(html).toContain(
			`name="description" content="Incidentes vinculados a ${label} con impacto documentado en personas en Chile."`,
		);
		expect(html.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1].trim()).toBe(label);
		expect(html.match(/href="\/brechas\/[^"/]+\/"/g)).toEqual([
			'href="/brechas/shared/"',
			`href="/brechas/solo-${id}/"`,
		]);
		expect(html).toContain("Red Ficticia (Chile) y Red Ficticia (Uruguay)");
		expect(html).toContain(`>${label}</p>`);
	}
}, 60_000);

test("a literal name matching a public label has distinct links and titles and leaves no trace after withdrawal", () => {
	const { dist, build } = createAstroSite();
	const network = { ...organization, name: "Red Ficticia", country: "Chile" };
	const data = registrySchema.parse({
		organizations: [
			{ ...network, id: "red-a" },
			{ ...network, id: "red-b", country: "Uruguay" },
			{ ...network, id: "red-c", name: "Red Ficticia (Chile)" },
		],
		sources,
		incidents: [
			{ id: "shared-ab", organizationIds: ["red-a", "red-b"] },
			{ id: "shared-ac", organizationIds: ["red-a", "red-c"] },
			{ id: "solo-c", organizationIds: ["red-c"] },
		].map((item) => ({ ...incident, publicCopy, ...item })),
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);

	const a = ["red-a", "Red Ficticia (Chile) (red-a)"];
	const b = ["red-b", "Red Ficticia (Uruguay)"];
	const c = ["red-c", "Red Ficticia (Chile) (red-c)"];
	expect(organizationLinks(dist, "organizaciones")).toEqual([a, b, c]);
	expect(organizationLinks(dist, "organizaciones/red-a")).toEqual([b, c]);
	expect(organizationLinks(dist, "brechas/shared-ab")).toEqual([a, b]);
	expect(organizationLinks(dist, "brechas/shared-ac")).toEqual([a, c]);
	expect(organizationLinks(dist, "brechas/solo-c")).toEqual([c]);
	for (const [id, label] of [a, b, c]) {
		expect(page(dist, `organizaciones/${id}`).html).toContain(
			`<title>${label} | brechas.cl</title>`,
		);
	}

	for (const item of data.incidents.slice(1)) {
		assert(item.publicationDecision?.decision === "authorized");
		item.publicationDecision = {
			decision: "withdrawn",
			withdrawnBy: "synthetic-publisher",
			withdrawnOn: "2026-01-23",
			rationale: "Synthetic withdrawal.",
			revision: item.publicationDecision.revision,
		};
	}
	build(data);
	expect(organizationLinks(dist, "organizaciones")).toEqual([
		["red-a", "Red Ficticia (Chile)"],
		b,
	]);
	const pages = () =>
		readdirSync(dist, { recursive: true, encoding: "utf8" })
			.sort()
			.filter((file) => file.endsWith(".html"))
			.map((file) => [file, readFileSync(join(dist, file), "utf8")]);
	const afterWithdrawal = pages();
	expect(organizationLinks(dist, "organizaciones/red-a")).toEqual([b]);
	build({
		...data,
		organizations: data.organizations.slice(0, 2),
		incidents: [data.incidents[0]],
	});
	expect(afterWithdrawal).toEqual(pages());
}, 60_000);

test("only public namesakes require a qualifier, using sector and then public slug to break ties", () => {
	const { dist, build } = createAstroSite();
	const network = {
		...organization,
		name: "Red Ficticia",
		country: "Chile",
		sector: "Cultura",
	};
	const data = registrySchema.parse({
		organizations: [
			{ ...network, id: "red-a" },
			{ ...network, id: "red-b" },
			{ ...network, id: "red-c", sector: "Educación" },
			{ ...network, id: "taller", name: "Taller Ficticio" },
			{ ...network, id: "taller-omitido", name: "Taller Ficticio" },
		],
		sources,
		incidents: [
			{
				...incident,
				publicCopy,
				organizationIds: ["red-a", "red-b", "red-c", "taller"],
			},
		],
	});
	data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
	build(data);
	const labels = [
		["red-a", "Red Ficticia (Chile, Cultura, red-a)"],
		["red-b", "Red Ficticia (Chile, Cultura, red-b)"],
		["red-c", "Red Ficticia (Chile, Educación)"],
		["taller", "Taller Ficticio"],
	];
	expect(organizationLinks(dist, "organizaciones")).toEqual(labels);
	expect(organizationLinks(dist, "brechas/synthetic-incident")).toEqual(labels);
	const { html } = page(dist, "organizaciones/taller");
	expect(html).toContain("<title>Taller Ficticio | brechas.cl</title>");
	expect(html).not.toMatch(/Taller Ficticio \(|taller-omitido/);
}, 60_000);

test("each organization has a unique history by publication date, with the risk to people for each case", () => {
	const { dist, build } = createAstroSite();
	const data = loadRegistry(demo);
	build(data);
	const histories = {
		"demo-nubula": ["demo-acceso", "demo-permisos"],
		"demo-orbita": ["demo-acceso"],
		"demo-red": ["demo-respaldo", "demo-envio"],
		"demo-tombola": ["demo-pagos"],
	};
	expect(readdirSync(join(dist, "organizaciones")).sort()).toEqual([
		...Object.keys(histories),
		"index.html",
	]);
	for (const [slug, ids] of Object.entries(histories)) {
		const { html, text } = page(dist, `organizaciones/${slug}`);
		expect(html).toContain('href="/organizaciones/"');
		expect(html.match(/href="\/brechas\/[^"/]+\/"/g)).toEqual(
			ids.map((id) => `href="/brechas/${id}/"`),
		);
		expect(text).toContain("no implica responsabilidad");
		expectOnlyThemeScript(html);
		expect(html).not.toMatch(
			/<form\b|demo-pendiente|Red Ficticia Pendiente|demo-interno|editorialReview|privacyReview|publicationDecision|documentVersion|rationale|revision|[a-f0-9]{64}/,
		);
	}
	const orbit = page(dist, "organizaciones/demo-orbita");
	expect(orbit.html).toMatch(/<h1\b[^>]*>\s*Órbita Ficticia\s*<\/h1>/);
	expect(orbit.text).toContain(
		"Sector Tecnología Tipo de entidad Privada País de la sede Argentina",
	);
	expect(orbit.text).toContain("Núbula Ficticia y Órbita Ficticia");
	expect(orbit.text).toContain("Ficha actualizada el 10 de febrero de 2026");
	expect(orbit.text).toContain("Riesgo alto");
	const libraries = page(dist, "organizaciones/demo-red");
	expect(libraries.text).toMatch(
		/Verificado Riesgo indeterminado .*Verificado Riesgo bajo/,
	);

	const report = data.sources.find(({ id }) => id === "demo-informe");
	assert(report);
	report.documentVersion++;
	build(data);
	expect(readdirSync(join(dist, "organizaciones")).sort()).toEqual([
		"demo-red",
		"demo-tombola",
		"index.html",
	]);
	expect(page(dist, "organizaciones").html).not.toMatch(
		/demo-nubula|Núbula|demo-orbita|Órbita/,
	);
}, 60_000);

test("incidents link back to their organizations and withdrawals remove links and orphan profiles on rebuild", () => {
	const { dist, build } = createAstroSite();
	const data = loadRegistry(demo);
	const pending = data.incidents.find(({ id }) => id === "demo-pendiente");
	assert(pending);
	pending.organizationIds.push("demo-nubula");
	build(data);
	for (const [id, organizations] of Object.entries({
		"demo-acceso": ["demo-nubula", "demo-orbita"],
		"demo-permisos": ["demo-nubula"],
		"demo-envio": ["demo-red"],
		"demo-respaldo": ["demo-red"],
		"demo-pagos": ["demo-tombola"],
	})) {
		const { html } = page(dist, `brechas/${id}`);
		expect(html.match(/href="\/organizaciones\/[^"/]+\/"/g)).toEqual(
			organizations.map((slug) => `href="/organizaciones/${slug}/"`),
		);
	}
	const shared = data.incidents.find(({ id }) => id === "demo-acceso");
	expect(page(dist, "organizaciones/demo-nubula").text).toContain(
		"Historial 2 incidentes Última publicación 10 de febrero de 2026",
	);
	expect(page(dist, "organizaciones").html).toMatch(/<search hidden[^>]*>/);
	assert(shared?.publicationDecision?.decision === "authorized");
	shared.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "demo-interno-publicacion",
		withdrawnOn: "2026-02-12",
		rationale: "Synthetic withdrawal.",
		revision: shared.publicationDecision.revision,
	};
	build(data);
	expect(readdirSync(join(dist, "organizaciones")).sort()).toEqual([
		"demo-nubula",
		"demo-red",
		"demo-tombola",
		"index.html",
	]);
	expect(page(dist, "organizaciones").html).not.toMatch(
		/demo-orbita|Órbita|demo-pendiente/,
	);
	const { html } = page(dist, "organizaciones/demo-nubula");
	for (const path of ["organizaciones", "organizaciones/demo-nubula"]) {
		expect(page(dist, path).text).toContain(
			"Historial 1 incidente Última publicación 4 de febrero de 2026",
		);
		expect(page(dist, path).html).not.toContain("Tecnología");
	}
	expect(html).toContain('href="/brechas/demo-permisos/"');
	expect(html).not.toMatch(
		/demo-acceso|Órbita|demo-pendiente|pendiente de revisión|demo-interno|withdrawn/,
	);
}, 60_000);
