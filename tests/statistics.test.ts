import { describe, expect, it } from "vitest";
import {
	type PublicRegistry,
	projectPublicRegistry,
} from "../src/domain/publication";
import { statistics } from "../src/registry/statistics";
import {
	incident,
	organization,
	original,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

function sample(size: number): PublicRegistry {
	const base = projectPublicRegistry({
		...registry,
		incidents: [syntheticAuthorization({ ...incident, publicCopy }, registry)],
	});
	return {
		...base,
		incidents: Array.from({ length: size }, (_, i) => ({
			...structuredClone(base.incidents[0]),
			id: `${incident.id}-${i}`,
		})),
	};
}

function overlapping(shared: number) {
	const data = sample(10 + shared);
	const other = { ...organization, id: "other", sector: "B" };
	data.organizations.push(other);
	const contact = { category: "contact" as const, sourceId: original.id };
	for (const [i, item] of data.incidents.entries()) {
		if (i < 5) continue;
		if (i < 10) {
			item.organizationIds = [other.id];
			item.dataCategories = [contact];
		} else if (i % 2) {
			item.organizationIds.unshift(other.id);
			item.dataCategories.unshift(contact, contact);
		} else {
			item.organizationIds.push(other.id);
			item.dataCategories.push(contact);
		}
	}
	return data;
}

function timed(days: number[], missing = 0) {
	const data = sample(days.length + missing);
	const start = Date.parse(original.publishedOn);
	days.forEach((delay, i) => {
		const date = new Date(start + delay * 86_400_000)
			.toISOString()
			.slice(0, 10);
		data.incidents[i].timeline = [
			{
				kind: "occurrence",
				claims: [{ date: original.publishedOn, sourceId: original.id }],
			},
			{ kind: "detection", claims: [{ date, sourceId: original.id }] },
		];
	});
	return data;
}

describe("public statistics", () => {
	it.each([0, 1, 4])(
		"only exposes the public total for %i incidents",
		(total) => {
			expect(statistics(sample(total))).toEqual({
				total,
				years: null,
				sectors: null,
				risks: null,
				categories: null,
				detection: null,
			});
		},
	);

	it("counts the latest published revision once, independently of input order", () => {
		const data = sample(5);
		const year = publicCopy.publishedOn.slice(0, 4);
		const older = {
			...data.incidents[0],
			publishedOn: `${Number(year) - 1}${publicCopy.publishedOn.slice(4)}`,
		};
		data.incidents.unshift(older);
		data.incidents.push(older, data.incidents[1]);
		expect(statistics(data)).toMatchObject({
			total: 5,
			years: [{ label: year, count: 5 }],
		});
	});

	it("deduplicates shared sectors and category claims but keeps distinct groups", () => {
		const data = sample(5);
		const other = { ...organization, id: `${organization.id}-2` };
		data.organizations.push(other);
		for (const item of data.incidents) {
			item.organizationIds.push(other.id);
			item.dataCategories.push(item.dataCategories[0], {
				category: "contact",
				sourceId: original.id,
			});
		}
		expect(statistics(data).sectors).toEqual([
			{ label: organization.sector, count: 5 },
		]);
		expect(statistics(data).categories?.map((row) => row.count)).toEqual([
			5, 5,
		]);
		other.sector += " 2";
		expect(statistics(data).sectors?.map((row) => row.count)).toEqual([5, 5]);
	});

	it("suppresses whole dimensions including small missing groups and undetermined risk", () => {
		const data = sample(10);
		for (const [i, item] of data.incidents.slice(0, 5).entries()) {
			item.dataCategories = [];
			item.risk = { level: "undetermined", reasons: ["data_categories"] };
			const result = statistics(data);
			if (i < 4) {
				expect(result.categories).toBeNull();
				expect(result.risks).toBeNull();
			} else {
				expect(result.categories).toContainEqual({
					label: "Sin información",
					count: 5,
				});
				expect(result.risks).toContainEqual({
					label: "Indeterminado",
					count: 5,
				});
			}
			expect(result.sectors).toHaveLength(1);
		}
	});

	it.each([1, 4])("withholds both tables for %i shared incidents", (shared) => {
		expect(statistics(overlapping(shared))).toMatchObject({
			total: 10 + shared,
			sectors: null,
			categories: null,
			years: [{ count: 10 + shared }],
			risks: [{ count: 10 + shared }],
		});
	});

	it("publishes five identical sets regardless of order and repetition", () => {
		const result = statistics(overlapping(5));
		expect(result.sectors?.map((row) => row.count)).toEqual([10, 10]);
		expect(result.categories?.map((row) => row.count)).toEqual([10, 10]);
	});

	it("withholds only sectors when four incidents share an exact triple", () => {
		const data = overlapping(5);
		data.organizations.push({ ...organization, id: "third", sector: "C" });
		for (const item of data.incidents.slice(5, 14))
			item.organizationIds.push("third");
		const result = statistics(data);
		expect(result.sectors).toBeNull();
		expect(result.categories).toHaveLength(2);
	});

	it("protects small complements even with overlapping categories", () => {
		const data = sample(9);
		for (const item of data.incidents.slice(0, 5))
			item.dataCategories.push({ category: "contact", sourceId: original.id });
		expect(statistics(data).categories).toBeNull();
	});

	it("computes odd and even medians including same-day detection and consistent sources", () => {
		const data = timed([11, 1, 4, 0, 2]);
		const { claims } = data.incidents[0].timeline[0];
		claims.push({ ...claims[0], sourceId: registry.sources[1].id });
		expect(statistics(data).detection).toEqual({ count: 5, median: 2 });
		expect(statistics(timed([11, 1, 4, 0, 2, 3], 5)).detection).toEqual({
			count: 6,
			median: 2.5,
		});
	});

	it("withholds the median and sample size on either side of the threshold", () => {
		expect(statistics(timed([1, 2, 3, 4], 5)).detection).toBeNull();
		expect(statistics(timed([1, 2, 3, 4, 5], 4)).detection).toBeNull();
	});

	it("rejects reversed, disputed, approximate, partial, unknown and conflicting dates", () => {
		const data = timed([-1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
		const events = data.incidents.map((item) => item.timeline[1]);
		events[1].disputed = true;
		events[2].claims[0].approximate = true;
		events[3].claims[0].date = original.publishedOn.slice(0, 7);
		events[4].claims[0].date = "unknown";
		data.incidents[5].timeline.push(events[7]);
		events[6].claims.push(events[7].claims[0]);
		expect(statistics(data).detection).toEqual({ count: 5, median: 2 });
	});
});
