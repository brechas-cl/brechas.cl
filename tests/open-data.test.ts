import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { SaxesParser } from "saxes";
import { expect, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import { type Registry, registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import { correction, original } from "./fixtures/feeds";
import {
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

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
	build(data);
	const empty = validate(dist, data);
	expect(empty.incidents).toEqual([]);
	expect(empty.read("estadisticas/index.html")).toContain(
		"Aún no hay fichas publicadas",
	);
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
		assertPublicOutput(data, dist, { requireOpenData: true });
	for (const path of [
		"rss.xml",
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
