import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

function authorize(item: unknown, sources = registry.sources) {
	const data = registrySchema.parse({
		...registry,
		sources,
		incidents: [item],
	});
	const authorized = syntheticAuthorization(data.incidents[0], data);
	return { ...data, incidents: [authorized] };
}

test("a reauthorized correction removes suppressed copy from the entire warm build", () => {
	const { dist, build } = createAstroSite();
	const marker = "marcador-sintetico-retirado";
	const originalSummary = `Resumen inicial: ${marker}.`;
	const originalReason = `Motivo inicial: ${marker}.`;
	const safeSummary = "El incidente afectó a titulares de cuentas en Chile.";
	const safeReason = "Se retiró un detalle que no era necesario publicar.";
	const safeScope = "Resumen de la ficha e historial editorial.";
	const detail = () =>
		readFileSync(join(dist, "brechas", incident.id, "index.html"), "utf8");
	const listing = () =>
		readFileSync(join(dist, "brechas", "index.html"), "utf8");
	const searchRow = () =>
		listing()
			.match(/<li\b[^>]*data-sectors=[^>]*>[\s\S]*?<\/li>/g)
			?.find((row) => row.includes(`href="/brechas/${incident.id}/"`));
	const history = (html: string) =>
		html
			.match(/<details\b[^>]*>[\s\S]*?<\/details>/g)
			?.find(
				(panel) =>
					panel.includes('id="historial-editorial"') &&
					panel.includes("Historial editorial"),
			) ?? "";
	const lead = (html: string) =>
		html.match(/<p class="lead"[^>]*>([^<]*)<\/p>/)?.[1]?.trim();

	const initial = authorize({
		...incident,
		publicCopy,
		summary: originalSummary,
		changes: [
			{
				date: "2026-01-21",
				kind: "update",
				reason: originalReason,
				scope: "Resumen de la ficha.",
			},
		],
	});
	build(initial);
	let html = detail();
	expect(lead(html)).toBe(originalSummary);
	expect(html).toContain(
		`<meta name="description" content="${originalSummary}"`,
	);
	expect(history(html)).toContain("Actualización");
	expect(history(html)).toContain(originalReason);
	expect(html).not.toContain('id="actuaciones-oficiales"');
	// Local search indexes the title and paragraph text directly from these rows.
	expect(searchRow()).toContain(originalSummary);

	const corrected = authorize({
		...incident,
		publicCopy,
		summary: safeSummary,
		changes: [
			{
				date: "2026-01-22",
				kind: "correction",
				reason: safeReason,
				scope: safeScope,
			},
		],
	});
	expect(corrected.incidents[0].publicationDecision.revision).not.toBe(
		initial.incidents[0].publicationDecision.revision,
	);
	build(corrected);
	html = detail();
	expect(lead(html)).toBe(safeSummary);
	expect(html).toContain(`<meta name="description" content="${safeSummary}"`);
	expect(history(html)).toContain("Corrección");
	expect(history(html)).toContain('datetime="2026-01-22"');
	expect(history(html)).toContain(safeReason);
	expect(history(html)).toContain(safeScope);
	expect(searchRow()).toContain(safeSummary);

	for (const entry of readdirSync(dist, {
		recursive: true,
		withFileTypes: true,
	})) {
		const path = join(entry.parentPath, entry.name);
		expect(path).not.toContain(marker);
		if (entry.isFile()) {
			expect(readFileSync(path).includes(marker), path).toBe(false);
		}
	}
}, 60_000);

test("official proceedings distinguish a closure without sanction from an appealed resolution", () => {
	const { dist, build } = createAstroSite();
	const authority = "Autoridad fiscalizadora ficticia";
	const tribunal = "Tribunal ficticio de revisión";
	const action = { authority, date: "2026-01-10", sourceId: "findings" };
	build(
		authorize({
			...incident,
			publicCopy,
			proceedings: [
				{
					...action,
					id: "request",
					kind: "information_request",
					status: "issued",
					sourceId: "request",
					detail: "Se pidieron antecedentes técnicos.",
				},
				{
					...action,
					id: "investigation",
					kind: "investigation",
					status: "closed_without_sanction",
					detail: "Se cerró el expediente de fiscalización.",
				},
				{
					...action,
					id: "resolution",
					kind: "resolution",
					status: "appealed",
					detail: "Se dictó una resolución en un expediente distinto.",
				},
				{
					...action,
					id: "appeal",
					kind: "appeal",
					status: "pending",
					relatedId: "resolution",
					authority: tribunal,
					detail: "El recurso sigue en trámite.",
				},
			],
		}),
	);
	const html = readFileSync(
		join(dist, "brechas", incident.id, "index.html"),
		"utf8",
	);
	const row = (id: string) =>
		html.match(
			new RegExp(`<li\\b[^>]*id="actuacion-${id}"[^>]*>[\\s\\S]*?<\\/li>`),
		)?.[0] ?? "";
	const investigation = row("investigation");
	expect(investigation).toContain("Investigación");
	expect(investigation).toContain("Cerrada sin sanción");
	expect(investigation).toContain(authority);
	expect(investigation).toContain('datetime="2026-01-10"');
	expect(investigation).toContain('href="#fuente-findings"');
	expect(row("resolution")).toContain("Impugnada");
	expect(row("appeal")).toContain("Pendiente");
	expect(row("appeal")).toContain(tribunal);
	expect(row("appeal")).toContain('href="#actuacion-resolution"');
	expect(row("request")).toContain(
		"no confirma la brecha, no acredita una infracción ni implica una sanción",
	);
	expect(row("request")).toContain('href="#fuente-request"');
	expect(html).not.toContain("Sanción firme");
	expect(html).not.toContain('id="historial-editorial"');
}, 30_000);

test("only published proceeding labels can match uncited source titles", () => {
	const { dist, build } = createAstroSite();
	const authorized = authorize(
		{
			...incident,
			publicCopy,
			proceedings: [
				{
					id: "closure",
					authority: "Autoridad fiscalizadora ficticia",
					date: "2026-01-10",
					sourceId: "findings",
					kind: "closure",
					status: "closed_without_sanction",
					detail: "Se cerró el expediente de fiscalización.",
				},
			],
		},
		[
			...registry.sources,
			...[
				"Cierre sin sanción",
				"Cierre del procedimiento",
				"Cerrada sin sanción",
			].map((title, index) => ({
				...registry.sources[0],
				id: `uncited-${index}`,
				title,
				url: `https://synthetic.test/uncited-${index}`,
			})),
		],
	);
	build(authorized);
	const path = join(dist, "brechas", incident.id, "index.html");
	const html = readFileSync(path, "utf8");
	expect(html).toMatch(
		/<data value="closure"[^>]*>Cierre del procedimiento<\/data>/,
	);
	expect(html).toMatch(
		/<data value="closure:closed_without_sanction"[^>]*>Cierre sin sanción<\/data>/,
	);
	for (const leak of [
		"<p>Cierre sin sanción</p>",
		"<p>Cierre del procedimiento</p>",
		'<data value="closure">Cierre sin sanción</data>',
		'<data value="closure:closed_without_sanction">Cierre sin sanción.</data>',
		'<data value="investigation:closed_without_sanction">Cierre sin sanción</data>',
		'<data value="investigation:closed_without_sanction">Cerrada sin sanción</data>',
	]) {
		writeFileSync(path, html.replace("</body>", `${leak}</body>`));
		expect(() => assertPublicOutput(authorized, dist)).toThrow(
			"Unsafe static output",
		);
	}
}, 30_000);
