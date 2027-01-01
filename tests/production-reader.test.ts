import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readProduction } from "../src/registry/production";
import { guideFixture } from "./fixtures/guides";
import {
	incident,
	organization,
	original,
	publicCopy,
} from "./fixtures/registry";

const pinnedSchema = readFileSync("tests/fixtures/registro-v3-schema.json.raw");
const { documentVersion, ...source } = original;
const card = {
	title: "Exposición de datos en la versión 12.00",
	summary: incident.summary,
	impactInChile: "El aviso incluye a personas en Chile.",
	publishedOn: publicCopy.publishedOn,
	uncertainty: publicCopy.uncertainty,
	recommendedActions: publicCopy.recommendedActions,
	organizations: [organization],
	sources: [source],
	facts: incident.evidence.map(({ fact }) => ({ fact, sourceId: source.id })),
	figures: [{ ...incident.figures[0], scope: "unknown", value: 12 }],
};
const raw = JSON.stringify(card).replace('"value":12', '"value":12.00');
const bytes = Buffer.from(`\uFEFF${raw}`);

function read(entry: Buffer, schema: Buffer = pinnedSchema) {
	return readProduction(
		new Map([
			["v3/schema.json", schema],
			["fichas/synthetic-card.json", entry],
		]),
		card.publishedOn,
	).production;
}

test("only exposes published guides from the same edition, without maintenance fields", () => {
	const guide = guideFixture();
	const files = new Map([
		["v3/schema.json", pinnedSchema],
		["guias/practice.json", Buffer.from(JSON.stringify(guide))],
	]);
	const read = () => readProduction(files, guide.lastReviewedOn);
	expect(read().production.incidents).toEqual([]);
	expect(read().guides).toMatchObject([{ path: guide.path }]);
	expect(JSON.stringify(read().guides)).not.toMatch(/review|checkedOn|status/);
	expect(() => readProduction(files, guide.publishedOn)).toThrow();
	files.set(
		"guias/practice.json",
		Buffer.from(JSON.stringify({ ...guide, status: "withdrawn" })),
	);
	expect(read().guides).toEqual([]);
	files.set("guias/alias.json", Buffer.from(JSON.stringify(guide)));
	expect(read).toThrow();
});

test("reads a UTF-8 card with a BOM and derives its ID from the path", () => {
	expect(read(bytes).incidents).toMatchObject([
		{ id: "synthetic-card", title: card.title, figures: [{ value: 12 }] },
	]);
});

test("rejects even a whitespace change to the pinned schema", () => {
	const changed = Buffer.concat([pinnedSchema, Buffer.from("\n")]);
	expect(() => read(bytes, changed)).toThrow();
});

test("rejects invalid UTF-8 inside a JSON string", () => {
	expect(() => read(Buffer.from(raw, "latin1"))).toThrow();
});

test("rejects a card ID that differs from the filename", () => {
	const mismatch = JSON.stringify({ ...card, id: "another-card" });
	expect(() => read(Buffer.from(mismatch))).toThrow();
});
