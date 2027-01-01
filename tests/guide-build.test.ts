import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { projectPublicGuides } from "../src/domain/guides";
import { projectPublicRegistry } from "../src/domain/publication";
import { registrySchema } from "../src/domain/validation";
import { loadRegistry } from "../src/registry/load";
import { assertPublicOutput } from "../src/registry/output";
import { demoGuides } from "./fixtures/demo-guides";
import { guideFixture } from "./fixtures/guides";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

test("isolated Astro builds omit draft, withdrawn and maintenance data across rebuilds", () => {
	const { dist, build } = createAstroSite();
	const src = join(dirname(dist), "src");
	const guide = guideFixture();
	const draft = {
		status: "draft",
		kind: "situation",
		dataCategories: [],
		path: "/guias/unreleased-example/",
		title: "Unreleased example",
		scope: guide.scope,
		situations: guide.situations,
		relatedPaths: [],
		review: guide.review,
	};
	const read = (page: string) =>
		readFileSync(join(dist, page, "index.html"), "utf8");
	for (const status of ["published", "withdrawn"]) {
		writeFileSync(
			join(src, "registry/guide-data.json"),
			JSON.stringify([draft, { ...guide, status }]),
		);
		build(
			{ organizations: [], incidents: [], sources: [] },
			"2024-02-01T00:00:00Z",
		);
		const home = read("/");
		const forbidden = [
			draft.title,
			"unreleased-example",
			guide.review.ownerRole,
			guide.review.backupRole,
			guide.review.nextReviewOn,
			guide.situations[0].steps[0].primarySources[0].checkedOn,
		];
		if (status === "published") {
			expect(home).toContain('href="/guias/"');
			expect(home).toContain(`href="${guide.path}"`);
			expect(home).not.toContain('id="home-search"');
			expect(read("/guias/")).toContain(
				`${guide.path}#situacionGuia-start-drill`,
			);
			const page = read(guide.path);
			for (const text of [
				guide.title,
				"Open the simulator",
				"https://training.example/manual",
				guide.lastReviewedOn,
				"New manual",
				"First step",
			])
				expect(page).toContain(text);
		} else {
			expect(home).not.toContain("/guias/");
			expect(existsSync(join(dist, "guias"))).toBe(false);
			forbidden.push(
				guide.title,
				"practice",
				"training.example",
				"Open the simulator",
			);
		}
		for (const entry of readdirSync(dist, {
			recursive: true,
			withFileTypes: true,
		})) {
			const content = entry.isFile()
				? readFileSync(join(entry.parentPath, entry.name))
				: Buffer.alloc(0);
			for (const marker of forbidden) {
				expect(entry.name).not.toContain(marker);
				expect(content.includes(marker), entry.name).toBe(false);
			}
		}
	}
}, 90000);

test("incident advice survives withdrawal of a suggested guide and omits unpublished alternatives", () => {
	const { dist, build } = createAstroSite();
	const data = loadRegistry(new URL("./fixtures/demo.json", import.meta.url));
	const [first, accounts, fraud] = demoGuides;
	const read = (path: string) =>
		readFileSync(join(dist, path, "index.html"), "utf8");
	const expected = new Map([
		["demo-acceso", [accounts, first]],
		["demo-pagos", [fraud, first]],
		["demo-envio", [first]],
		["demo-permisos", [first]],
		["demo-respaldo", []],
	]);
	for (const allPublished of [true, false]) {
		const guides = allPublished
			? demoGuides
			: [
					{
						...first,
						situations: first.situations.toReversed(),
						relatedPaths: [],
					},
					{ ...accounts, status: "withdrawn" },
					{
						status: "draft",
						kind: fraud.kind,
						dataCategories: fraud.dataCategories,
						title: fraud.title,
						path: fraud.path,
						scope: fraud.scope,
						situations: fraud.situations,
						relatedPaths: fraud.relatedPaths,
						review: fraud.review,
					},
				];
		writeFileSync(
			join(dirname(dist), "src/registry/guide-data.json"),
			JSON.stringify(guides),
		);
		build(data, "2026-12-29T00:00:00Z");
		if (allPublished) {
			const steps = read(fraud.path).split("</details>");
			const target =
				'href="https://www.sernac.cl/portal/604/w3-propertyname-791.html"';
			for (const number of [2, 3]) {
				const label = `paso ${number} del especial del SERNAC`;
				const step = steps.find((html) => html.includes(label));
				const [advice, disclosure] = step?.split("<details") ?? [];
				expect(advice).toContain(`${target} rel="external noreferrer"`);
				expect(advice).toContain(`>${label}</a>`);
				expect(disclosure).toContain(target);
			}
		}
		const index = read("/guias/");
		const article = read(first.path);
		for (const { id, title } of first.situations) {
			const anchor = `situacionGuia-${id}`;
			expect(index).toContain(`href="${first.path}#${anchor}"`);
			expect(article).toContain(`href="#${anchor}"`);
			const heading = article.split(`id="${anchor}"`)[1]?.split("</h2>")[0];
			expect(heading).toContain(title);
		}
		expect(
			article.indexOf(first.situations[0].title) <
				article.indexOf(first.situations[1].title),
		).toBe(allPublished);
		for (const { id, recommendedActions } of projectPublicRegistry(data)
			.incidents) {
			const html = read(`/brechas/${id}/`);
			const suggestions = expected
				.get(id)
				?.filter((guide) => allPublished || guide === first);
			expect(
				Array.from(
					html.matchAll(/href="(\/guias\/[^"/]+\/)"/g),
					(match) => match[1],
				),
			).toEqual(suggestions?.map((guide) => guide.path));
			expect(html.includes("Guías que podrían servirte")).toBe(
				Boolean(suggestions?.length),
			);
			expect(html).toContain(
				"Este registro no confirma si la brecha te afectó",
			);
			for (const action of recommendedActions) expect(html).toContain(action);
		}
		if (!allPublished) {
			for (const guide of [accounts, fraud]) {
				expect(existsSync(join(dist, guide.path))).toBe(false);
				for (const path of ["/", "/guias/", first.path]) {
					expect(read(path)).not.toContain(guide.title);
					expect(read(path)).not.toContain(guide.path);
				}
			}
		}
	}
}, 90000);

test("data guides count public cases by category, link the latest five and keep advice readable without scripts", () => {
	const { dist, build } = createAstroSite();
	const guide = {
		...guideFixture(),
		kind: "data",
		label: "Datos de cuenta",
		dataCategories: [{ category: "account" }],
		path: "/guias/cuenta/",
	};
	const other = {
		...guide,
		label: "Datos financieros",
		dataCategories: [{ category: "financial" }],
		path: "/guias/finanzas/",
	};
	const examples = Array.from({ length: 7 }, (_, index) => ({
		...incident,
		id: `training-case-${index}`,
		publicCopy: { ...publicCopy, publishedOn: `2026-01-${22 + index}` },
	}));
	const data = registrySchema.parse({ ...registry, incidents: examples });
	writeFileSync(
		join(dirname(dist), "src/registry/guide-data.json"),
		JSON.stringify([other, guide]),
	);
	build(
		{
			...data,
			incidents: data.incidents.map((item, index) =>
				index === 6 ? item : syntheticAuthorization(item, data),
			),
		},
		"2026-01-29T00:00:00Z",
	);
	const read = (path: string) =>
		readFileSync(join(dist, path, "index.html"), "utf8");
	const index = read("/guias/");
	expect(index).toContain("¿Qué dato podría haberse expuesto?");
	expect(index).toMatch(/6 fichas sin estado de exposición/);
	expect(index).not.toContain("exposición confirmada");
	expect(index).toContain('id="inquiryText"');
	const page = read(guide.path);
	expect(page).toContain("Pregunta a la organización por tus datos");
	expect(page).toContain('id="fuentes"');
	expect(page).toContain("Últimas fichas relacionadas");
	expect(page.indexOf("Open the simulator")).toBeLessThan(
		page.indexOf("En esta guía"),
	);
	expect(
		Array.from(
			page.matchAll(/href="\/brechas\/training-case-(\d)\/"/g),
			(match) => match[1],
		),
	).toEqual(["5", "4", "3", "2", "1"]);
	expect(read(other.path)).not.toContain("Últimas fichas");
	const article = read("/brechas/training-case-1/");
	expect(article).toContain(`href="${guide.path}"`);
	expect(article).not.toContain(`href="${other.path}"`);
}, 60000);

test("published guide links and directories do not mask obsolete incident identifiers", () => {
	const { dist, build } = createAstroSite();
	const guide = guideFixture();
	const generatedAt = "2026-01-23T00:00:00Z";
	const data = {
		...registry,
		incidents: ["guias", "location", "practice", "situacion1"].map((id) => ({
			...incident,
			id,
		})),
	};
	writeFileSync(
		join(dirname(dist), "src/registry/guide-data.json"),
		JSON.stringify([guide]),
	);
	build(data, generatedAt);
	const guides = projectPublicGuides([guide], generatedAt.slice(0, 10));
	const file = join(dist, guide.path, "index.html");
	const html = readFileSync(file, "utf8");
	for (const leak of [
		'<a href="/brechas/guias/">Caso</a>',
		'<a href="#situacion1">Ficha retirada</a>',
		"<p>location</p>",
		'<a href="/otra/practice/">Caso</a>',
		'<a href="/guias/" data-astro-cid-foo>Guías</a>',
	]) {
		writeFileSync(file, html + leak);
		expect(() =>
			assertPublicOutput(data, dist, {
				requireOpenData: true,
				generatedAt,
				guides,
			}),
		).toThrow("Unsafe static output");
	}
}, 60000);
