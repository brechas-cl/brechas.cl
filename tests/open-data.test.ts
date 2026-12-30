import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmdirSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { SaxesParser } from "saxes";
import { expect, expectTypeOf, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import { type Registry, registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import { correction, original, update } from "./fixtures/feeds";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

test.each([
	{
		count: 0,
		ids: [
			"datos",
			"estadisticas",
			"transparencia",
			"registro",
			"data",
			"v1",
			"contrato-datos",
			"location",
			"alternate",
			"canonical",
			"robots",
			"noindex",
			"sitemap",
			"brechas-cl",
			"blob",
			"main",
			"docs",
			"licenses",
			"by",
		],
	},
	{ count: 5, ids: ["5", "2026"] },
])(
	"open data with $count published incidents distinguishes omitted IDs",
	({ count, ids }) => {
		const { build, dist } = createAstroSite();
		const data = registrySchema.parse({
			...registry,
			incidents: Array.from({ length: count }, (_, i) => ({
				...original,
				id: `public-${i}`,
			})),
		});
		data.incidents = data.incidents.map((item) =>
			syntheticAuthorization(item, data),
		);
		data.incidents.push(...ids.map((id) => ({ ...incident, id })));
		for (const id of [
			"methodology-index",
			"index-heading",
			"history-title",
			"data-search-text",
			"lucide-download",
			"downloads",
			"scope",
			"related",
			"condiciones",
			"funding",
			"corrections",
			"files",
			"names",
		]) {
			const item = syntheticAuthorization({ ...original, id }, data);
			data.incidents.push({
				...item,
				publicationDecision: {
					decision: "withdrawn",
					revision: item.publicationDecision.revision,
					withdrawnBy: item.publicationDecision.authorizedBy,
					withdrawnOn: "2026-01-25",
					rationale: item.publicationDecision.rationale,
				},
			});
		}
		const generatedAt = "2026-02-01T12:30:10Z";
		build(data, generatedAt);
		const recheck = () =>
			assertPublicOutput(data, dist, { requireOpenData: true, generatedAt });
		const page = join(dist, count ? "estadisticas" : "datos", "index.html");
		const html = readFileSync(page, "utf8");
		if (count) {
			expect(html).toContain(">Año 2026<");
			expect(html).toContain(">5 fichas<");
		}
		for (const leak of count
			? ["<td>5</td>", "<th>2026</th>"]
			: [
					'<a href="/brechas/datos/">Ficha</a>',
					'<a href="/otro/estadisticas/">Otra</a>',
					'<a href="/brechas/transparencia/">Ficha</a>',
					'<meta content="/transparencia/">',
					'<a href="https://github.com/brechas-cl/registro">Otro</a>',
					'<a href="/data/v1/extra.json" download>Otra</a>',
					'<a href="https://github.com/brechas-cl/brechas.cl/blob/main/docs/contrato-datos.md?extra">Otra</a>',
					'<meta content="/datos/">',
					'<link rel="canonical" href="https://brechas.cl/datos/">',
					'<link rel="canonical" href="https://brechas.cl/brechas/datos/">',
					'<meta name="robots" content="noindex">',
					'<link rel="alternate" href="/otra-ruta/">',
					'<link rel="alternate" type="application/rss+xml" title="brechas.cl · RSS" href="/rss.xml">',
					'<a href="/otro/by/">Otro enlace</a>',
					"<p>v1</p>",
					'<a href="/datos/" data-id="location">Otra</a>',
					'<script>const url = "/data/v1/schema.json";</script>',
				]) {
			writeFileSync(page, html + leak);
			expect(recheck, leak).toThrow("Unsafe static output");
		}
		writeFileSync(page, html);
		for (const path of [
			join(dist, "brechas", ids[0]),
			join(dist, "datos", ids[1]),
		]) {
			mkdirSync(path);
			expect(recheck).toThrow("Unsafe static output");
			rmdirSync(path);
		}
		recheck();
	},
	30_000,
);

function validate(dist: string, data: Registry) {
	const view = projectPublicRegistry(data);
	const read = (path: string) => readFileSync(join(dist, path), "utf8");
	const json = (file: string) => JSON.parse(read(`data/v1/${file}.json`));
	const schema = json("schema");
	const ajv = new Ajv2020();
	addFormats(ajv);
	const valid = ajv.compile(schema);
	const incidents = json("incidents");
	const bundle = {
		"incidents.json": incidents,
		"organizations.json": json("organizations"),
		"sources.json": json("sources"),
		"metadata.json": json("metadata"),
	};
	expect(valid(bundle)).toBe(true);
	for (const [file, list] of Object.entries(bundle)) {
		const validateFile = ajv.getSchema(`${schema.$id}#/$defs/${file}`);
		expect(validateFile?.(list)).toBe(true);
	}
	expect(
		valid({ ...bundle, "incidents.json": [{ ...incidents[0], title: "" }] }),
	).toBe(false);
	expect(bundle["metadata.json"].counts).toEqual({
		incidents: view.incidents.length,
		organizations: view.organizations.length,
		sources: view.sources.length,
	});
	const ids = view.incidents.map(({ id }) => id);
	expect(incidents.map(({ id }: { id: string }) => id)).toEqual(ids);
	const rows = read("data/v1/incidents.csv").trimEnd().split("\r\n").slice(1);
	expect(rows.map((row) => row.split(",")[0])).toEqual(ids);
	for (const [path, entry] of [
		["rss.xml", "item"],
		["atom.xml", "entry"],
	]) {
		let count = 0;
		const parser = new SaxesParser({ xmlns: true });
		parser.on("opentag", (tag) => {
			if (tag.local === entry) count++;
		});
		const xml = read(path);
		parser.write(xml).close();
		expect(count).toBe(ids.length);
		for (const id of ids)
			expect(xml).toContain(`https://brechas.cl/brechas/${id}/`);
		expect(read("index.html")).toContain(`href="/${path}"`);
	}
	return { read, incidents, rows };
}

test("cached withdrawal of 404 preserves only the generic root fallback", () => {
	const { build, dist } = createAstroSite();
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...original, id: "404" }],
	});
	const authorized = syntheticAuthorization(data.incidents[0], data);
	data.incidents = [authorized];
	build(data);
	const detail = join(dist, "brechas/404");
	expect(existsSync(join(detail, "index.html"))).toBe(true);
	const fallback = join(dist, "404.html");
	const html = readFileSync(fallback, "utf8");
	expect(html).toContain("Página no disponible");

	const decision = authorized.publicationDecision;
	data.incidents[0].publicationDecision = {
		decision: "withdrawn",
		revision: decision.revision,
		withdrawnBy: decision.authorizedBy,
		withdrawnOn: "2026-01-25",
		rationale: decision.rationale,
	};
	const generatedAt = "2026-02-01T12:30:10Z";
	build(data, generatedAt);
	expect(existsSync(detail)).toBe(false);
	expect(readFileSync(fallback, "utf8")).toBe(html);
	const verify = () =>
		assertPublicOutput(data, dist, { requireOpenData: true, generatedAt });
	verify();
	for (const leak of [
		'<a href="/brechas/404/">Ficha</a>',
		'<a href="brechas/404/">Ficha</a>',
		'<script>const id = "404";</script>',
		"<p>&quot;404&quot;</p>",
	]) {
		writeFileSync(fallback, html + leak);
		expect(verify).toThrow("Unsafe static output");
	}
	writeFileSync(fallback, html);
	for (const path of ["brechas/404.html", "datos/404.html", "404.html.bak"]) {
		writeFileSync(join(dist, path), html);
		expect(verify).toThrow("Unsafe static output");
		unlinkSync(join(dist, path));
	}
	unlinkSync(fallback);
	mkdirSync(fallback);
	expect(verify).toThrow("Unsafe static output");
}, 60_000);

test("cached withdrawal of location preserves other detail pages and rejects stale references", () => {
	const { build, dist } = createAstroSite();
	const data = registrySchema.parse({
		...registry,
		incidents: [original, update, { ...original, id: "location" }],
	});
	const authorized = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	data.incidents = [...authorized];
	build(data);
	const withdrawn = join(dist, "brechas/location");
	expect(existsSync(withdrawn)).toBe(true);
	const decision = authorized[2].publicationDecision;
	data.incidents[2].publicationDecision = {
		decision: "withdrawn",
		revision: decision.revision,
		withdrawnBy: decision.authorizedBy,
		withdrawnOn: "2026-01-25",
		rationale: decision.rationale,
	};
	const generatedAt = "2026-02-01T12:30:10Z";
	build(data, generatedAt);
	expect(existsSync(withdrawn)).toBe(false);
	const { read, incidents } = validate(dist, data);
	expect(incidents).toHaveLength(2);
	const page = `brechas/${original.id}/index.html`;
	const html = read(page);
	expect(html).toContain('aria-current="location"');
	for (const leak of [
		'<script>const id = "location";</script>',
		"<p>location</p>",
		'<a href="/brechas/location/">Ficha</a>',
		'<a href="/otro/location/">Otra</a>',
	]) {
		writeFileSync(join(dist, page), html + leak);
		expect(() =>
			assertPublicOutput(data, dist, { requireOpenData: true, generatedAt }),
		).toThrow("Unsafe static output");
	}
}, 60_000);

test("cached channels advance when the newest and then the last incident are withdrawn", () => {
	const { build, dist } = createAstroSite();
	const data = registrySchema.parse({
		...registry,
		incidents: [original, update],
	});
	const authorized = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	data.incidents = [...authorized];
	function publish(time: string) {
		const generatedAt = `2026-02-01T${time}Z`;
		build(data, generatedAt);
		const rss = readFileSync(join(dist, "rss.xml"), "utf8");
		const atom = readFileSync(join(dist, "atom.xml"), "utf8");
		expect(rss).toContain(
			`<lastBuildDate>Sun, 01 Feb 2026 ${time} GMT</lastBuildDate>`,
		);
		expect(atom.split("<entry>")[0]).toContain(
			`<updated>${generatedAt}</updated>`,
		);
		return [
			rss.match(/<item>.*?<\/item>/gs) ?? [],
			atom.match(/<entry>.*?<\/entry>/gs) ?? [],
		];
	}
	const [items, entries] = publish("12:30:10");
	expect(items).toHaveLength(2);
	expect(entries).toHaveLength(2);
	expect(items[1]).toContain(
		"<pubDate>Thu, 22 Jan 2026 00:00:00 GMT</pubDate>",
	);
	expect(entries[1]).toContain("<updated>2026-01-22T00:00:00Z</updated>");
	for (const [index, item] of authorized.reverse().entries()) {
		data.incidents[1 - index].publicationDecision = {
			decision: "withdrawn",
			revision: item.publicationDecision.revision,
			withdrawnBy: item.publicationDecision.authorizedBy,
			withdrawnOn: "2026-01-25",
			rationale: item.publicationDecision.rationale,
		};
		expect(publish(index ? "12:30:12" : "12:30:11")).toEqual([
			items.slice(index + 1),
			entries.slice(index + 1),
		]);
	}
}, 90_000);

test("downloads, statistics and feeds follow corrections and withdrawal across cached builds", () => {
	const { build, dist } = createAstroSite();
	function publish(item: typeof original | typeof correction, value: number) {
		const data = registrySchema.parse({
			...registry,
			incidents: [{ ...item, figures: [{ ...item.figures?.[0], value }] }],
		});
		data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
		build(data);
		return data;
	}
	const initial = validate(dist, publish(original, 27));
	expect(initial.incidents[0].figures[0].value).toBe(27);
	expect(initial.rows[0]).toContain('""value"":27');
	for (const path of ["rss.xml", "atom.xml"])
		expect(initial.read(path)).toContain(publicCopy.title);
	const data = publish(correction, 4);
	const latest = validate(dist, data);
	expect(latest.incidents[0].figures).toEqual([]);
	expect(latest.rows[0]).toMatch(/,"\[\]"$/);
	for (const path of ["rss.xml", "atom.xml"]) {
		const xml = latest.read(path);
		expect(xml).toContain("correction");
		expect(xml).toContain("&amp; &lt;ficticio&gt;");
		expect(xml).not.toContain(publicCopy.title);
	}
	const item = data.incidents[0];
	const decision = item.publicationDecision;
	if (decision?.decision !== "authorized")
		throw new Error("Expected synthetic authorization");
	item.publicationDecision = {
		decision: "withdrawn",
		revision: decision.revision,
		withdrawnBy: decision.authorizedBy,
		withdrawnOn: "2026-01-25",
		rationale: decision.rationale,
	};
	const generatedAt = "2026-02-01T12:30:12Z";
	build(data, generatedAt);
	const empty = validate(dist, data);
	expect(empty.incidents).toEqual([]);
	const statisticsPage = empty.read("estadisticas/index.html");
	expect(statisticsPage).toMatch(/>\s*0\s+fichas publicadas\s*<\/strong>/);
	expect(statisticsPage).not.toMatch(/<table\b|Cuando haya/);
	expect(existsSync(join(dist, "brechas", item.id))).toBe(false);
	for (const path of [
		"rss.xml",
		"atom.xml",
		"data/v1/organizations.json",
		"data/v1/sources.json",
	]) {
		expect(empty.read(path)).not.toContain(item.id);
		expect(empty.read(path)).not.toContain("ficticio");
	}
	const recheck = () =>
		assertPublicOutput(data, dist, { requireOpenData: true, generatedAt });
	expectTypeOf<{ requireOpenData: true }>().not.toExtend<
		Parameters<typeof assertPublicOutput>[2]
	>();
	expect(() =>
		Reflect.apply(assertPublicOutput, undefined, [
			data,
			dist,
			{ requireOpenData: true },
		]),
	).toThrow("Unsafe static output");
	for (const path of ["rss.xml", "atom.xml"]) {
		const file = join(dist, path);
		const valid = empty.read(path);
		writeFileSync(file, valid.replace("12:30:12", "12:30:11"));
		expect(recheck).toThrow("Unsafe static output");
		writeFileSync(file, valid);
	}
	for (const path of [
		"rss.xml",
		"atom.xml",
		"data/v1/incidents.json",
		"data/v1/organizations.json",
		"data/v1/sources.json",
		"data/v1/metadata.json",
		"data/v1/incidents.csv",
		"data/v1/schema.json",
	]) {
		const file = join(dist, path);
		const valid = empty.read(path);
		writeFileSync(file, `${valid} `);
		expect(recheck).toThrow("Unsafe static output");
		unlinkSync(file);
		expect(recheck).toThrow("Unsafe static output");
		writeFileSync(file, valid);
	}
	recheck();
	writeFileSync(join(dist, "data/v1/stale.json"), "[]");
	expect(recheck).toThrow("Unsafe static output");
}, 90_000);
