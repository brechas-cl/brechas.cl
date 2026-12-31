import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import {
	incident,
	organization,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

test("the timeline preserves each source's precision and separates disputed dates from the sequence", {
	timeout: 60000,
}, () => {
	const site = createAstroSite();
	const day = { date: "2026-01-10", sourceId: "notice" };
	const data = registrySchema.parse({
		...registry,
		incidents: [
			{
				...incident,
				publicCopy,
				timeline: [
					{ kind: "public_disclosure", claims: [day] },
					{
						kind: "occurrence",
						claims: [
							{ date: "2025", sourceId: "notice" },
							{ date: "2025-12", approximate: true, sourceId: "findings" },
							{ date: "unknown", sourceId: "report" },
						],
					},
					{
						kind: "detection",
						disputed: true,
						claims: [
							{ date: "2026-01-02", sourceId: "notice" },
							{ date: "2026-01-03", sourceId: "findings" },
						],
					},
					{
						kind: "authority_notification",
						claims: [{ date: "2025-11-10", sourceId: "notice" }],
					},
					{
						kind: "affected_people_communication",
						claims: [{ date: "unknown", sourceId: "notice" }],
					},
				],
			},
			{ ...incident, id: "no-events", publicCopy },
		],
	});
	site.build({
		...data,
		incidents: data.incidents.map((item) => syntheticAuthorization(item, data)),
	});
	const page = (id: string) =>
		readFileSync(join(site.dist, "brechas", id, "index.html"), "utf8");
	expect(page("no-events")).not.toContain("Cronología");
	const html =
		page(incident.id).split("Cronología")[1]?.split("Fuentes públicas")[0] ??
		"";
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	expect(text).toMatch(
		/Notificación a la autoridad 10 de noviembre de 2025 Fuente \d.*Ocurrencia de la brecha 2025 Fuente \d diciembre de 2025 \(aprox\.\) Fuente \d Fecha desconocida Fuente \d.*Divulgación pública/,
	);
	expect(html).toContain('href="#fuente-report"');
	expect(html).toContain('datetime="2025-12"');
	expect(text).toContain("Divulgación pública 10 de enero de 2026");
	expect(text).toMatch(
		/Divulgación pública.*Hechos sin fecha única o conocida.*Detección de la brecha.*Comunicación a las personas afectadas Fecha desconocida/,
	);
	expect(text).toContain(
		"Publicación de esta versión de la ficha 22 de enero de 2026",
	);
	expect(html).toMatch(
		/Detección.*?Fecha en disputa.*?2 de enero de 2026.*?href="#fuente-notice".*?3 de enero de 2026.*?href="#fuente-findings"/s,
	);
});

test("responses retain earlier statements, distinguish namesakes and cite updates", {
	timeout: 60000,
}, () => {
	const site = createAstroSite();
	const other = { ...organization, id: "second", country: "Chile" };
	const first = {
		organizationId: organization.id,
		sourceId: "notice",
		date: "2026-01-04",
	};
	const url = "https://synthetic.test/first-announcement";
	const data = registrySchema.parse({
		...registry,
		sources: registry.sources.map((source) =>
			source.id === first.sourceId ? { ...source, url } : source,
		),
		organizations: [
			organization,
			other,
			{ ...organization, id: "announcement", name: "Anuncio" },
		],
		incidents: [
			{
				...incident,
				publicCopy,
				organizationIds: [organization.id, other.id],
				responses: [
					{
						...first,
						kind: "update",
						date: "2026-01-11",
						sourceId: "findings",
						detail: "Amplió el alcance.",
					},
					{
						...first,
						kind: "denial",
						organizationId: other.id,
						detail: "Negó el acceso.",
					},
					{ ...first, kind: "announcement", detail: "Anunció una revisión." },
					{
						...first,
						kind: "implementation",
						date: "2026-01-05",
						detail: "Realizó la revisión.",
					},
					{
						...first,
						kind: "outcome",
						date: "2026-01-06",
						detail: "Informó los hallazgos.",
					},
				],
			},
		],
	});
	const authorized = {
		...data,
		incidents: [syntheticAuthorization(data.incidents[0], data)],
	};
	site.build(authorized);
	const path = join(site.dist, "brechas", incident.id, "index.html");
	const page = readFileSync(path, "utf8");
	const html = page.split("Respuestas de las organizaciones")[1] ?? "";
	expect(page).toContain(`href="${url}"`);
	expect(html).toMatch(/<data value="announcement"[^>]*>Anuncio<\/data>/);
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	expect(text).toContain(
		"Synthetic organization (Chile) Desmentido Negó el acceso. 4 de enero de 2026",
	);
	expect(text).toMatch(
		/Synthetic organization \(Argentina\) Anuncio Anunció una revisión.*Medida ejecutada Realizó la revisión.*Resultado acreditado Informó los hallazgos.*Actualización Amplió el alcance/,
	);
	expect(html).toMatch(
		/Amplió el alcance.*?11 de enero de 2026.*?href="#fuente-findings"/s,
	);
	for (const leak of [
		"<p>Respondió Anuncio.</p>",
		'<data value="update">Anuncio</data>',
		'<data value="announcement" data-astro-cid-editorialReview>Anuncio</data>',
		'<span data-id="announcement"></span>',
	]) {
		writeFileSync(path, page.replace("</body>", `${leak}</body>`));
		expect(() => assertPublicOutput(authorized, site.dist)).toThrow(
			"Unsafe static output",
		);
	}
});
