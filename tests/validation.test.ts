import { expect, test } from "vitest";
import { assessRisk } from "../src/domain/risk";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	organization,
	original,
	registry,
	request,
} from "./fixtures/registry";

test("overlapping counts of people preserve geography and precision without changing individual risk", () => {
	const [initial] = registrySchema.parse(registry).incidents;
	const people = {
		unit: "people",
		precision: "confirmed",
		sourceId: "findings",
	};
	const worldwide = { ...people, value: 12_000_000, scope: { kind: "global" } };
	const regional = {
		...people,
		value: 850_000,
		scope: { kind: "other", name: "Latin America" },
		precision: "estimated",
	};
	const local = { ...people, value: 32_000, scope: { kind: "chile" } };
	const figures = [...initial.figures, worldwide, regional, local];
	const [updated] = registrySchema.parse({
		...registry,
		incidents: [{ ...initial, figures }],
	}).incidents;
	expect(updated.figures).toEqual([
		expect.objectContaining({ unit: "records", scope: { kind: "unknown" } }),
		worldwide,
		regional,
		local,
	]);
	expect(assessRisk(updated.risk)).toEqual(assessRisk(initial.risk));
});

test.each(["organizations", "sources", "incidents"] as const)(
	"rejects duplicate IDs in %s",
	(key) => {
		const entries = registry[key];
		const result = registrySchema.safeParse({
			...registry,
			[key]: [...entries, entries[0]],
		});
		expect(result.error?.issues[0].path).toEqual([key, entries.length, "id"]);
	},
);

test("an incident can reference multiple distinct, known organizations", () => {
	const organizations = [organization, { ...organization, id: "partner" }];
	const validate = (organizationIds: string[]) =>
		registrySchema.safeParse({
			...registry,
			organizations,
			incidents: [{ ...incident, organizationIds }],
		}).success;
	expect(validate([organization.id, "partner"])).toBe(true);
	expect(validate([])).toBe(false);
	expect(validate([organization.id, organization.id])).toBe(false);
	expect(validate([organization.id, "missing"])).toBe(false);
});

test("reports every broken citation at its location", () => {
	const result = registrySchema.safeParse({ ...registry, sources: [] });
	expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(
		expect.arrayContaining([
			"incidents.0.evidence.0.sourceId",
			"incidents.0.figures.0.sourceId",
			"incidents.0.risk.dataCategories.0.sourceId",
			"incidents.0.risk.harm.sourceId",
			"incidents.0.risk.exposure.0.sourceId",
		]),
	);
});

test.each([
	"https://synthetic.test/request",
	"https://SYNTHETIC.test:443/request",
	"https://synthetic.test/request#page=2",
	"https://synthetic.test/request#page=2&",
	"https://synthetic.test/request#page=2&&zoom=100",
	"https://synthetic.test/request#page=%32",
	"https://synthetic.test/request#page=2&zoom=100",
	"https://synthetic.test/request#zoom=125&page=2",
	"https://synthetic.test/request#page=2&zoom=125,0,-10",
	"https://synthetic.test/request#zoom=125.5,-10.5,0",
	"https://synthetic.test/request#section:~:text=example",
	"https://synthetic.test/request#resolución",
	"https://synthetic.test/request#2-resolucion",
	"https://synthetic.test/request#_Toc12345",
	"https://synthetic.test/request#secci%C3%B3n-2",
	"https://synthetic.test/request#:~:text=example",
	"https://synthetic.test/request?utm_source=example",
	"https://synthetic.test/request?utm_channel-id=example",
	"https://synthetic.test/request?utm%5Fsource=example",
	"https://synthetic.test/request?%75tm_medium=x",
	"https://synthetic.test/request?msclkid=x#page=2&zoom=125,0,10",
	"https://synthetic.test/request?fbclid=x&UTM_MEDIUM=y&gclid=z#section-1",
])("an information request cannot double as original evidence at %s", (url) => {
	const sources = registry.sources.map((source) =>
		source.id === "notice" ? { ...source, url } : source,
	);
	const result = registrySchema.safeParse({ ...registry, sources });
	expect(result.error?.issues[0].path).toEqual(["sources", 3, "kind"]);
});

test("empty query fields around tracking do not create a new document", () => {
	const sources = [
		{ ...request, url: `${request.url}?id=1` },
		{ ...original, url: `${request.url}?id=1&utm_source=y&` },
	];
	const result = registrySchema.safeParse({
		...registry,
		sources,
		incidents: [],
	});
	expect(result.error?.issues[0].path).toEqual(["sources", 1, "kind"]);
});

test("comparing reading references never rewrites the cited URL", () => {
	const url = `${request.url}?utm_source=example#page=2&zoom=100`;
	const sources = [request, { ...request, id: "second-page", url }];
	expect(
		registrySchema.parse({ ...registry, sources, incidents: [] }).sources,
	).toEqual(sources);
});

test("updating just one reference to a shared document rejects the conflicting version", () => {
	const second = {
		...original,
		id: "second-page",
		url: `${original.url}#page=2`,
	};
	const sources = [{ ...original, documentVersion: 2 }, second];
	const result = registrySchema.safeParse({
		...registry,
		sources,
		incidents: [],
	});
	expect(result.error?.issues.map(({ path }) => path)).toEqual([
		["sources", 1, "documentVersion"],
	]);
});

test("matching versions preserve reading references while distinct documents update independently", () => {
	const updated = { ...original, documentVersion: 2 };
	const sources = [
		updated,
		{ ...updated, id: "second-page", url: `${original.url}#page=2` },
		{ ...original, id: "other-notice", url: `${original.url}?id=2` },
	];
	expect(
		registrySchema.parse({ ...registry, sources, incidents: [] }).sources,
	).toEqual(sources);
});

test.each([
	["?id=1&utm_campaign=x#page=2", "?id=2"],
	["?part=1&part=2", "?part=2&part=1"],
	["?part=1&part=1", "?part=1"],
	["?id=1&part=", "?id=1"],
	["?name=a%20b", "?name=a+b"],
	["?%69d=1&utm%5Fsource=x", "?id=1"],
	["?utm_source%3Did=1", "?utm_source%3Did=2"],
	["#secci%C3%B3n%2F1", "#secci%C3%B3n%2F2"],
	["#malformed%", "#malformed%2"],
	["#123", "#124"],
	["#/documents/1", "#/documents/2"],
	["#/docs/2?id=1", "#/docs/2?id=1&utm_source=x"],
	["#page%3D2", "#page%3D3"],
	["#page=2%26zoom=100", "#page=2%26zoom=120"],
	["#/documents/1:~:text=example", "#/documents/2:~:text=example"],
	["#!/documents?id=1", "#!/documents?id=2"],
	["#page=2&zoom=100&doc=1", "#page=2&zoom=100&doc=2"],
	["#page=2&page=3", "#page=2&page=4"],
	["#page=2&&id=1", "#page=2&&id=2"],
	["#zoom=125&id=1", "#zoom=125&id=2"],
	["#id=1", "#id=2"],
])("preserves distinct document citations %s and %s", (first, second) => {
	const url = "https://synthetic.test/archive";
	const sources = [
		{ ...original, url: url + first },
		{ ...request, url: url + second },
	];
	const parsed = registrySchema.parse({ ...registry, sources, incidents: [] });
	expect(parsed.sources).toEqual(sources);
});

test("secondary sources cannot establish figures or risk factors", () => {
	const sources = registry.sources.map((source) => ({
		...source,
		kind: "secondary",
	}));
	const result = registrySchema.safeParse({ ...registry, sources });
	expect(result.error?.issues).toHaveLength(4);
});
