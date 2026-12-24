import { expect, test } from "vitest";
import { assessRisk } from "../src/domain/risk";
import { registrySchema } from "../src/domain/validation";
import { incident, organization, registry } from "./fixtures/registry";

test("adding an estimate of affected people keeps record counts and individual risk separate", () => {
	const [initial] = registrySchema.parse(registry).incidents;
	expect(initial.figures.map(({ unit }) => unit)).toEqual(["records"]);
	const people = {
		value: 25,
		unit: "people",
		precision: "estimated",
		sourceId: "findings",
	};
	const [updated] = registrySchema.parse({
		...registry,
		incidents: [{ ...initial, figures: [...initial.figures, people] }],
	}).incidents;
	expect(updated.figures).toEqual([incident.figures[0], people]);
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

test("an information request cannot double as original evidence under another ID", () => {
	const sources = registry.sources.map((source) =>
		source.id === "notice"
			? { ...source, url: "https://SYNTHETIC.test:443/request" }
			: source,
	);
	const result = registrySchema.safeParse({ ...registry, sources });
	expect(result.error?.issues[0].path).toEqual(["sources", 3, "kind"]);
});

test("secondary sources cannot establish figures or risk factors", () => {
	const sources = registry.sources.map((source) => ({
		...source,
		kind: "secondary",
	}));
	const result = registrySchema.safeParse({ ...registry, sources });
	expect(result.error?.issues).toHaveLength(4);
});
