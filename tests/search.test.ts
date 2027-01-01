import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assert, expect, test } from "vitest";
import { matches, queryFromHash } from "../src/components/search/filters";
import { projectPublicRegistry } from "../src/domain/publication";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import { loadRegistry } from "../src/registry/load";
import { assertPublicOutput } from "../src/registry/output";
import {
	incident,
	organization,
	publicCopy,
	sources,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

const demo = new URL("./fixtures/demo.json", import.meta.url);

function listing(dist: string) {
	return readFileSync(join(dist, "brechas", "index.html"), "utf8");
}

test("an empty registry explains its limits without offering a search", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	expect(existsSync(join(dist, "logos"))).toBe(false);
	const html = listing(dist);
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	expect(text).toContain("No hay fichas de incidentes publicadas.");
	expect(text).toContain(
		"La ausencia de fichas no significa que no hayan ocurrido incidentes.",
	);
	expect(html).not.toMatch(
		/type="search"|<select\b|href="\/brechas\/[^"/]+\/"/,
	);
}, 60_000);

const entries = [
	{
		text: "Acceso a cuentas\nNúbula Ficticia y Órbita Ficticia\nSe revisaron los permisos.",
		sectors: ["Educación", "Tecnología"],
		risk: "high",
		categories: ["account", "contact"],
	},
	{
		text: "Respaldo de datos\nRed Ficticia\nSe informó un incidente.",
		sectors: ["Cultura"],
		risk: "undetermined",
		categories: [],
	},
];

test("local search matches literal text across case and accent variations", () => {
	for (const query of [
		" NUBULA ",
		"o\u0301rbita",
		"ACCESO A CUENTAS",
		"permisos.",
	]) {
		expect(entries.filter(matches({ query }))).toEqual([entries[0]]);
	}
	for (const query of [".*", "<b>", "x".repeat(10_000)]) {
		expect(entries.filter(matches({ query }))).toEqual([]);
	}
	expect(entries.filter(matches({ query: "   " }))).toEqual(entries);
});

test("search collapses horizontal spaces without joining separate fields", () => {
	const entry = {
		...entries[0],
		text: "Acceso\nNúbula Digital\nDatos\t  de contacto",
	};
	for (const query of [
		"Núbula Digital",
		"Núbula   Digital",
		"datos de contacto",
	]) {
		expect(matches({ query })(entry)).toBe(true);
	}
	expect(matches({ query: "Digital Datos" })(entry)).toBe(false);
});

test("text intersects with any linked sector, the exact risk and any listed category", () => {
	const filters = {
		query: "NUBULA",
		sector: "Tecnología",
		risk: "high",
		category: "contact",
	};
	expect(entries.filter(matches(filters))).toEqual([entries[0]]);
	for (const change of [
		{ sector: "Cultura" },
		{ risk: "undetermined" },
		{ category: "health" },
		{ query: "respaldo" },
	]) {
		expect(entries.filter(matches({ ...filters, ...change }))).toEqual([]);
	}
	const unknown = { query: "", risk: "undetermined" };
	expect(entries.filter(matches(unknown))).toEqual([entries[1]]);
	expect(entries.filter(matches({ ...unknown, category: "contact" }))).toEqual(
		[],
	);
});

test("the homepage fragment decodes as plain text and malformed or empty searches show everything", () => {
	expect(queryFromHash("#q=N%C3%BAbula+%26+%C3%93rbita")).toBe(
		"Núbula & Órbita",
	);
	expect(queryFromHash("#q=%3Cem%3E%25%2B%23")).toBe("<em>%+#");
	for (const hash of [
		"",
		"#",
		"#q=",
		"#q=+",
		"#q=%XY",
		"#q=%C3",
		"#contenido",
	]) {
		expect(queryFromHash(hash)).toBe("");
	}
});

test("the static list links each published incident once, newest first, without editorial records", () => {
	const { dist, build } = createAstroSite();
	build(loadRegistry(demo));
	const html = listing(dist);
	expect(html.match(/href="\/brechas\/[^"/]+\/"/g)).toEqual([
		'href="/brechas/demo-acceso/"',
		'href="/brechas/demo-respaldo/"',
		'href="/brechas/demo-pagos/"',
		'href="/brechas/demo-permisos/"',
		'href="/brechas/demo-envio/"',
	]);
	expect(html).toContain("Núbula Ficticia y Órbita Ficticia");
	expect(html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ")).toContain(
		"Riesgo indeterminado",
	);
	expect(html).not.toMatch(
		/demo-pendiente|pendiente de revisión|Red Ficticia Pendiente|demo-interno|editorialReview|privacyReview|publicationDecision|documentVersion|rationale|revision|[a-f0-9]{64}/,
	);
}, 60_000);

test("separate results distinguish public namesakes and show only the linked organization", () => {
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
	const results = listing(dist).match(/<tr\b[^>]*data-sectors=.*?<\/tr>/gs);
	for (const [id, label] of [
		["norte", "Red Ficticia (Chile)"],
		["sur", "Red Ficticia (Uruguay)"],
	]) {
		const result = results?.find((entry) =>
			entry.includes(`href="/brechas/caso-${id}/"`),
		);
		expect(result).toContain(label);
		expect(result?.match(/Red Ficticia/g)).toHaveLength(1);
	}
}, 60_000);

test.each(["sector", "0", "2", "4", "contact", "search", "high", "hint"])(
	"a withdrawn ID can coincide with interface markup or a printed fragment but not a real link (case %#)",
	(id) => {
		const { dist, build } = createAstroSite();
		const data = loadRegistry(demo);
		const payment = data.incidents.find((item) => item.id === "demo-pagos");
		assert(payment?.editorialReview.decision === "confirmed");
		assert(payment.privacyReview?.decision === "approved");
		assert(payment.publicationDecision?.decision === "authorized");
		payment.id = id;
		const { revision } = verifyIncident(payment, data).review;
		payment.editorialReview.revision = revision;
		payment.privacyReview.revision = revision;
		payment.publicationDecision.revision = revision;
		expect(
			projectPublicRegistry(data).incidents.some((item) => item.id === id),
		).toBe(true);
		payment.publicationDecision = {
			decision: "withdrawn",
			withdrawnBy: "demo-interno-publicacion",
			withdrawnOn: "2026-02-12",
			rationale: "Synthetic withdrawal.",
			revision,
		};
		build(data);
		expect(listing(dist)).toContain("4 incidentes");
		expect(existsSync(join(dist, "brechas", id))).toBe(false);
		writeFileSync(
			join(dist, "extra.html"),
			`<a href="/brechas/${id}/">Ver</a>`,
		);
		expect(() => assertPublicOutput(data, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
	60_000,
);

test("withdrawing a numeric incident keeps one working option for canonically equivalent sectors", () => {
	const { dist, build } = createAstroSite();
	const organizations = [
		{ ...organization, id: "tienda", sector: "Comercio" },
		{ ...organization, id: "norte", sector: "Educación" },
		{ ...organization, id: "sur", sector: "Educacio\u0301n" },
	];
	const data = registrySchema.parse({
		organizations,
		sources,
		incidents: ["tienda", "norte", "sur", "1"].map((id) => ({
			...incident,
			publicCopy,
			id,
			organizationIds: [id === "1" ? "tienda" : id],
		})),
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);
	const path = join(dist, "brechas", "1");
	expect(existsSync(join(path, "index.html"))).toBe(true);
	expect(listing(dist)).toContain('href="/brechas/1/"');

	const numeric = data.incidents.find(({ id }) => id === "1");
	assert(numeric?.publicationDecision?.decision === "authorized");
	numeric.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-23",
		rationale: "Synthetic withdrawal.",
		revision: numeric.publicationDecision.revision,
	};
	build(data);
	expect(existsSync(path)).toBe(false);
	const html = listing(dist);
	expect(html).not.toContain('href="/brechas/1/"');
	expect(html.normalize().match(/>Educación<\/option>/g)).toHaveLength(1);
	const option = html
		.normalize()
		.match(/<option\b[^>]*value="([^"]+)"[^>]*>Educación<\/option>/);
	assert(option);
	const results = html.match(/<tr\b[^>]*data-sectors=.*?<\/tr>/gs) ?? [];
	const selected = results.filter((row) =>
		row.includes(`data-sectors="${option[1]}"`),
	);
	expect(selected).toHaveLength(2);
	expect(selected.join("")).toContain('href="/brechas/norte/"');
	expect(selected.join("")).toContain('href="/brechas/sur/"');
}, 60_000);

test("sector options group equivalent labels but retain a published spelling after withdrawal", () => {
	const { dist, build } = createAstroSite();
	const composed = "Educación superior";
	const decomposed = "Educacio\u0301n superior";
	const data = registrySchema.parse({
		organizations: [
			{ ...organization, id: "norte", sector: composed },
			{ ...organization, id: "sur", sector: decomposed },
			{ ...organization, id: "este", sector: "Comercio  local" },
			{ ...organization, id: "oeste", sector: "Comercio\tlocal" },
		],
		sources,
		incidents: [
			{ ...incident, publicCopy, id: "primero", organizationIds: ["norte"] },
			{ ...incident, publicCopy, id: "segundo", organizationIds: ["sur"] },
			{
				...incident,
				publicCopy,
				id: "tercero",
				organizationIds: ["este", "oeste"],
			},
		],
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	const first = data.incidents[0];
	assert(first.publicationDecision?.decision === "authorized");
	first.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-23",
		rationale: "Synthetic withdrawal.",
		revision: first.publicationDecision.revision,
	};
	build(data);
	const html = listing(dist);
	expect(html).toContain(`>${decomposed}</option>`);
	expect(html).not.toContain(composed);
	expect(html.match(/>Comercio\s+local<\/option>/g)).toHaveLength(1);
	const option = html.match(
		/<option\b[^>]*value="([^"]+)"[^>]*>Comercio\s+local<\/option>/,
	);
	assert(option);
	expect(
		html
			.match(/<tr\b[^>]*data-sectors="[^"]*".*?<\/tr>/gs)
			?.filter(
				(row) =>
					row.includes(`data-sectors="${option[1]}"`) &&
					row.includes('href="/brechas/tercero/"'),
			),
	).toHaveLength(1);
}, 60_000);

test("filter options and results follow a shared source change and a withdrawal", () => {
	const { dist, build } = createAstroSite();
	const data = loadRegistry(demo);
	build(data);
	const html = listing(dist);
	const text = html
		.split("<main")[1]
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ");
	expect(text).toContain("5 incidentes");
	expect(text).toContain("Educación");
	expect(text).toContain("Tecnología");
	expect(text).toContain("Datos de contacto");
	expect(html).toMatch(/<search\b[^>]*\bhidden\b/);
	expect(html).toMatch(/role="status"/);
	expect(html).not.toMatch(/<form\b/);

	const source = data.sources.find(({ id }) => id === "demo-informe");
	assert(source);
	source.documentVersion++;
	build(data);
	const updated = listing(dist);
	expect(updated).toContain("3 incidentes");
	expect(updated).not.toMatch(
		/Educación|Tecnología|Datos de contacto|Datos de cuenta|Núbula|Órbita|demo-acceso|demo-permisos/,
	);
	expect(updated).toContain("Comercio");
	expect(updated).toContain("Datos financieros");
	expect(updated).toContain('href="/brechas/demo-pagos/"');

	const payment = data.incidents.find(({ id }) => id === "demo-pagos");
	assert(payment?.publicationDecision?.decision === "authorized");
	payment.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "demo-interno-publicacion",
		withdrawnOn: "2026-02-12",
		rationale: "Synthetic withdrawal.",
		revision: payment.publicationDecision.revision,
	};
	build(data);
	const remaining = listing(dist);
	expect(remaining).toContain("2 incidentes");
	expect(remaining).not.toMatch(
		/Comercio|Datos financieros|Tómbola|demo-pagos/,
	);
	expect(remaining).toContain("Cultura");
	expect(remaining).toContain("Datos de identificación");
	expect(remaining.match(/href="\/brechas\/[^"/]+\/"/g)).toEqual([
		'href="/brechas/demo-respaldo/"',
		'href="/brechas/demo-envio/"',
	]);
}, 60_000);
