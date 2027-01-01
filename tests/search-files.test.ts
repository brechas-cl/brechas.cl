import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { SaxesParser } from "saxes";
import { expect, test } from "vitest";
import { projectPublicGuides } from "../src/domain/guides";
import { projectPublicRegistry } from "../src/domain/publication";
import type { Incident } from "../src/domain/schemas/incident";
import { registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import { searchFiles } from "../src/registry/search-files";
import { correction, original, pending, update } from "./fixtures/feeds";
import { guideFixture } from "./fixtures/guides";
import { registry, syntheticAuthorization } from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

const home = "https://brechas.cl";
const generatedAt = "2026-02-01T12:30:10Z";

function sitemap(...incidents: Incident[]) {
	const view = projectPublicRegistry({ ...registry, incidents });
	return searchFiles(view, [])["sitemap.xml"];
}

function locations(xml: string) {
	new SaxesParser({ xmlns: true }).write(xml).close();
	return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
}

test("dates each incident with its current version and omits pending ones", () => {
	const url = `${home}/brechas/${original.id}/`;
	expect(sitemap(original, pending)).toContain(
		`<loc>${url}</loc><lastmod>${original.publicCopy?.publishedOn}</lastmod>`,
	);
	expect(sitemap(correction)).toContain(
		`<loc>${url}</loc><lastmod>${correction.publicCopy?.publishedOn}</lastmod>`,
	);
	expect(sitemap(original, pending)).not.toContain(pending.id);
	expect(sitemap(pending)).toBe(sitemap());
	expect(sitemap()).not.toContain("<lastmod>");
});

test("a retrospective incident announces its version date and not when it occurred", () => {
	const retrospective = {
		timeline: [
			{
				kind: "occurrence" as const,
				claims: [{ sourceId: "notice", date: "2019-03" }],
			},
		],
	};
	for (const item of [original, correction]) {
		const past = syntheticAuthorization(
			{ ...item, ...retrospective },
			registry,
		);
		expect(projectPublicRegistry({ ...registry, incidents: [past] })).toEqual(
			expect.objectContaining({
				incidents: [expect.objectContaining(retrospective)],
			}),
		);
		expect(sitemap(past)).toBe(sitemap(item));
	}
	expect(sitemap(correction)).not.toBe(sitemap(original));
});

test("search files announce exactly the current pages across cached builds", () => {
	const { build, dist } = createAstroSite();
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
	const read = (path: string) => readFileSync(join(dist, path), "utf8");
	function publish(
		current: Incident[],
		retired: Incident[],
		status: "published" | "withdrawn",
	) {
		const collection = [draft, { ...guide, status }];
		writeFileSync(
			join(dirname(dist), "src/registry/guide-data.json"),
			JSON.stringify(collection),
		);
		const data = registrySchema.parse({
			...registry,
			incidents: [...current, ...retired],
		});
		data.incidents = data.incidents.map((item, index) => {
			const authorized = syntheticAuthorization(item, data);
			if (index < current.length) return authorized;
			const { revision, authorizedBy, rationale } =
				authorized.publicationDecision;
			return {
				...authorized,
				publicationDecision: {
					decision: "withdrawn",
					revision,
					withdrawnBy: authorizedBy,
					withdrawnOn: "2026-01-25",
					rationale,
				},
			};
		});
		build(data, generatedAt);
		for (const entry of readdirSync(dist, {
			recursive: true,
			withFileTypes: true,
		})) {
			const content = entry.isFile()
				? readFileSync(join(entry.parentPath, entry.name))
				: Buffer.alloc(0);
			for (const { id, publicCopy } of retired) {
				for (const marker of [id, publicCopy?.title ?? id]) {
					expect(entry.name).not.toContain(marker);
					expect(content.includes(marker), entry.name).toBe(false);
				}
			}
		}
		const urls = locations(read("sitemap.xml"));
		const pages = readdirSync(dist, { recursive: true, encoding: "utf8" })
			.map((path) => path.replaceAll("\\", "/"))
			.filter(
				(path) => path.endsWith("index.html") && !path.startsWith("dev/"),
			);
		expect(urls.toSorted()).toEqual(
			pages.map((path) => `${home}/${path.slice(0, -10)}`).toSorted(),
		);
		const heads = pages.map((path) => {
			const [head] = read(path).split("</head>");
			expect(head.match(/<link rel="canonical"[^>]*>/g)).toEqual([
				`<link rel="canonical" href="${home}/${path.slice(0, -10)}">`,
			]);
			expect(head).not.toContain('name="robots"');
			expect(head).toMatch(/<meta name="description" content="[^"]+"/);
			return head;
		});
		const titles = heads.map((head) => /<title>([^<]+)</.exec(head)?.[1]);
		expect(titles).not.toContain(undefined);
		expect(new Set(titles).size).toBe(pages.length);
		const [missing] = read("404.html").split("</head>");
		expect(missing).toContain('<meta name="robots" content="noindex">');
		expect(missing).not.toContain('rel="canonical"');
		expect(read("robots.txt")).toContain(`Sitemap: ${home}/sitemap.xml`);
		return {
			urls,
			verify: () =>
				assertPublicOutput(data, dist, {
					requireOpenData: true,
					generatedAt,
					guides: projectPublicGuides(collection, generatedAt.slice(0, 10)),
				}),
		};
	}

	const first = publish([original, update], [], "published");
	expect(first.urls).toEqual(
		expect.arrayContaining([
			`${home}/brechas/${original.id}/`,
			`${home}/organizaciones/${original.organizationIds[0]}/`,
			`${home}/guias/`,
			`${home}${guide.path}`,
		]),
	);
	const announced = read("sitemap.xml");

	const second = publish([update], [original], "withdrawn");
	expect(second.urls).toContain(`${home}/brechas/${update.id}/`);
	expect(second.urls).not.toContain(`${home}/brechas/${original.id}/`);
	expect(second.urls.join()).not.toContain("/guias/");

	const third = publish([], [original, update], "withdrawn");
	expect(third.urls).toHaveLength(8);
	third.verify();
	const current = read("sitemap.xml");
	for (const stale of [announced, `${current} `]) {
		writeFileSync(join(dist, "sitemap.xml"), stale);
		expect(third.verify).toThrow("Unsafe static output");
	}
	writeFileSync(join(dist, "sitemap.xml"), current);
	const page = read("index.html");
	writeFileSync(
		join(dist, "index.html"),
		page.replace(
			`<link rel="canonical" href="${home}/">`,
			`<link rel="canonical" href="${home}/brechas/${original.id}/">`,
		),
	);
	expect(third.verify).toThrow("Unsafe static output");
}, 90_000);
