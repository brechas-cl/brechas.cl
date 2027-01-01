import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test, vi } from "vitest";
import registryGuide from "../docs/registro.md?raw";
import repositoryGuide from "../docs/repositorio.md?raw";
import { generateMethodology } from "../scripts/methodology";
import { assessRisk } from "../src/domain/risk";
import methodology from "../src/generated/methodology.json";
import Methodology from "../src/pages/metodologia.astro";
import { expectOnlyThemeScript } from "./helpers/theme";

vi.mock("../src/registry/public.ts", () => ({
	getPublicGuides: async () => [],
}));

const container = await AstroContainer.create();
const html = await container.renderToString(Methodology, {
	request: new Request("https://brechas.cl/metodologia"),
});
const links = Array.from(
	html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs),
	([, href, label]) => ({ href: decodeURI(href), label: label.trim() }),
);
const paragraphs = Array.from(
	html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs),
	([, text]) =>
		text
			.replace(/<[^>]*>/g, "")
			.replace(/\s+/g, " ")
			.trim(),
);
const examples = paragraphs.filter((p) => p.startsWith("Ejemplo sintético"));

test("readers can distinguish verification, risk and human permission to publish the reviewed version", () => {
	const policy = paragraphs.find((p) => p.includes("confirmados los hechos"));
	expect(policy).toMatch(
		/Ni la verificación[^.]+ni el nivel de riesgo autorizan/,
	);
	expect(policy).toMatch(
		/confirmados los hechos.*aprobar la revisión de privacidad.*autorizar expresamente la publicación de esa misma versión/,
	);
	expect(policy).toMatch(/decisiones humanas.*por separado.*misma persona/);
	expect(paragraphs).toContainEqual(
		expect.stringMatching(/riesgo indeterminado no impide.*publicar.*motivos/),
	);
});

test("the public methodology shows the reviewed editorial version in Chilean Spanish", () => {
	expect(methodology.source).toBe(
		"https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md",
	);
	expect(methodology.sha256).toMatch(/^[a-f0-9]{64}$/);
	const title = methodology.headings[0].text;
	expect(title).toMatch(/^Metodología de brechas\.cl · \d+\.\d+$/);
	expect(html.match(/<h1\b/g)).toHaveLength(1);
	expect(html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1]).toContain(title);
	expect(html).toContain('lang="es-CL"');
	expectOnlyThemeScript(html);
});

test("first-hand editorial verification remains a trial", () => {
	expect(paragraphs).toContainEqual(
		expect.stringMatching(
			/Esta vía está en ensayo\..*revisión humana independiente/,
		),
	);
});

test("sync keeps the index and text on both sides of a single risk matrix", async () => {
	const source = `# Test

## Before

| Harm | A | B | C |
| --- | --- | --- | --- |
| X | 1 | 2 | 3 |
| Y | 4 | 5 | 6 |
| Z | 7 | 8 | 9 |

## After`;
	const data = await generateMethodology(source);
	expect(data.headings.map(({ slug }) => slug)).toEqual([
		"test",
		"before",
		"after",
	]);
	expect(data.introduction).toEqual(['<h2 id="before">Before</h2>']);
	expect(data.matrix[2]).toEqual(["Y", "4", "5", "6"]);
	expect(data.explanation).toEqual(['<h2 id="after">After</h2>']);
	const incomplete = source.replace("| Z | 7 | 8 | 9 |", "");
	await expect(generateMethodology(incomplete)).rejects.toThrow(
		/Expected a 3×3 risk matrix/,
	);
});

test.each([
	"---\ntitle: Synthetic\n---\n# Test",
	"# Test\n\n<script>test()</script>",
	"# Test\n\n[Example](https://example.invalid)",
	"# Test\n\n![Example](example.png)",
])("rejects unsupported markup before publishing: %s", async (content) => {
	await expect(generateMethodology(content)).rejects.toThrow(
		/Expected plain Markdown|Unexpected methodology link|Unsupported methodology markup/,
	);
});

test("the synthetic account example leaves risk undetermined without exposure evidence", () => {
	const account = examples.find((p) =>
		p.startsWith("Ejemplo sintético: recuperación de una cuenta"),
	);
	expect(account).toMatch(
		/considerable.*exposición es posible.*riesgo es medio.*accedió sin autorización.*sube a alto/,
	);
	expect(account).toMatch(
		/sin antecedentes sobre la vía de acceso.*indeterminado/,
	);
});

test("the synthetic link example leaves risk undetermined when conflicting accounts would change the level", () => {
	const conflict = examples.find((p) =>
		p.startsWith("Ejemplo sintético: dos versiones sobre un mismo enlace"),
	);
	expect(conflict).toMatch(/bloqueó.*descargó.*ese mismo enlace/);
	expect(conflict).toMatch(/medio.*contenida.*alto.*confirmada/);
	expect(conflict).toMatch(/aclarar la contradicción.*indeterminado/);
});

test("the synthetic figures example keeps overlapping populations separate", () => {
	expect(examples).toContainEqual(
		expect.stringMatching(/mundo.*América Latina.*Chile.*No las sumamos/),
	);
});

test("readers can follow references to the original documents and their sections on GitHub", () => {
	const docs = "https://github.com/brechas-cl/brechas.cl/blob/main/docs/";
	expect(repositoryGuide.split(/\r?\n/)).toContain(
		"## Condiciones de apertura",
	);
	expect(links).toContainEqual({
		href: `${docs}repositorio.md#condiciones-de-apertura`,
		label: "apertura del sitio",
	});
	expect(links).toContainEqual({
		href: `${docs}fundamentos.md`,
		label: "carta fundacional",
	});
	const heading = "Cómo registrar o renovar la revisión editorial";
	expect(registryGuide.split(/\r?\n/)).toContain(`## ${heading}`);
	const fragment = heading.toLowerCase().replaceAll(" ", "-");
	expect(links).toContainEqual({
		href: `${docs}registro.md#${fragment}`,
		label: expect.stringContaining("registrar la decisión"),
	});
	for (const { href } of links) {
		if (/\.md(?:[?#]|$)/i.test(href)) {
			expect(href.startsWith(docs), href).toBe(true);
		}
	}
});

test("readers can jump to risk, Chile, sources, verification and publication safeguards", () => {
	for (const label of [
		"Independencia de la investigación",
		"Verificación editorial propia",
		"Qué entendemos por riesgo",
		"Cómo asignamos el nivel",
		"Qué casos consideramos en Chile",
		"Identidad de las fuentes",
		"Verificación y revisión humana",
		"Privacidad y autorización para publicar",
	]) {
		const link = links.find((item) => item.label === label);
		expect(link?.href).toMatch(/^#.+/);
		expect(html).toContain(`id="${link?.href.slice(1)}">${label}</h`);
	}
});

test("the named risk matrix associates all nine assessments with their Spanish row and column headers", () => {
	expect(html).toMatch(
		/role="region" aria-label="[^"]*riesgo[^"]*" tabindex="0"[^>]*>\s*<table/,
	);
	const tables = Array.from(html.matchAll(/<table\b[^>]*>(.*?)<\/table>/gs));
	expect(tables).toHaveLength(1);
	const table = tables[0][1];
	expect(table).toMatch(/<caption\b[^>]*>[^<]*riesgo[^<]*<\/caption>/i);

	const rows = Array.from(
		table.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs),
		([, row]) =>
			Array.from(
				row.matchAll(/<(th|td)\b([^>]*)>(.*?)<\/\1>/gs),
				([, tag, attributes, text]) => ({
					tag,
					scope: attributes.match(/\bscope="(\w+)"/)?.[1],
					label: text.trim(),
				}),
			),
	);
	const harms = [
		{ label: "Limitada", severity: "limited", category: "contact" },
		{ label: "Considerable", severity: "substantial", category: "account" },
		{ label: "Grave", severity: "severe", category: "health" },
	] as const;
	const exposures = [
		{ label: "Exposición contenida", evidence: "contained_pathway" },
		{ label: "Exposición posible", evidence: "possible_pathway" },
		{ label: "Exposición confirmada", evidence: "access" },
	] as const;
	const levels = {
		low: "Bajo",
		medium: "Medio",
		high: "Alto",
		critical: "Crítico",
		undetermined: "Indeterminado",
	};
	expect(rows).toHaveLength(4);
	expect(rows[0]).toEqual([
		{ tag: "th", scope: "col", label: "Gravedad del daño" },
		...exposures.map(({ label }) => ({ tag: "th", scope: "col", label })),
	]);
	for (const [index, { label, severity, category }] of harms.entries()) {
		const row = rows[index + 1];
		expect(row).toHaveLength(4);
		expect(row[0]).toEqual({ tag: "th", scope: "row", label });
		for (const [column, exposure] of exposures.entries()) {
			const sourceId = "notice";
			const { level } = assessRisk({
				dataCategories: [{ category, sourceId }],
				harm: { severity, sourceId, rationale: "Synthetic harm scenario" },
				exposure: [
					{
						evidence: exposure.evidence,
						sourceId,
						rationale: "Synthetic access scenario",
					},
				],
			});
			expect(row[column + 1], `${label} / ${exposure.label}`).toEqual({
				tag: "td",
				label: levels[level],
			});
		}
	}
});
