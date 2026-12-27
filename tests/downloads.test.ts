import { describe, expect, it } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication.ts";
import { downloadContract, downloadFiles } from "../src/registry/downloads.ts";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry.ts";

function authorized() {
	const data = structuredClone(registry);
	data.incidents[0] = syntheticAuthorization(
		{ ...data.incidents[0], publicCopy },
		data,
	);
	return projectPublicRegistry(data);
}

function parse(files: Record<string, string>) {
	return downloadContract.parse(
		Object.fromEntries(
			Object.keys(downloadContract.shape).map((key) => [
				key,
				JSON.parse(files[key]),
			]),
		),
	);
}

describe("v1 downloads", () => {
	it("publishes only the six files, even without authorized incidents", () => {
		const files = downloadFiles(projectPublicRegistry(registry));
		expect(Object.keys(files).sort()).toEqual([
			"incidents.csv",
			"incidents.json",
			"metadata.json",
			"organizations.json",
			"schema.json",
			"sources.json",
		]);
		const data = parse(files);
		for (const key of [
			"incidents.json",
			"organizations.json",
			"sources.json",
		] as const)
			expect(data[key]).toEqual([]);
		expect(data["metadata.json"]).toMatchObject({
			contractVersion: "v1",
			methodologyVersion: 1,
			counts: { incidents: 0, organizations: 0, sources: 0 },
			links: {
				conditions: "https://brechas.cl/datos/#condiciones",
				methodology: "https://brechas.cl/metodologia/",
			},
		});
		expect(files["incidents.csv"]).toBe(
			"id,publishedOn,risk,organizationIds,sourceIds,dataCategories,figures\r\n",
		);
	});

	it("preserves precision and attribution without small figures or geographic names", () => {
		const snapshot = authorized();
		const item = snapshot.incidents[0];
		const original = item.figures[0];
		item.figures.push(
			{ ...original, value: 0 },
			{ ...original, value: 4 },
			{
				...original,
				unit: "people",
				precision: "estimated",
				value: 5,
				scope: { kind: "other", name: item.title },
			},
		);
		item.dataCategories.push(item.dataCategories[0]);
		const files = downloadFiles(snapshot);
		expect(downloadFiles(snapshot)).toEqual(files);
		const data = parse(files);
		expect(data["incidents.json"]).toEqual([
			{
				id: incident.id,
				publishedOn: publicCopy.publishedOn,
				risk: item.risk.level,
				organizationIds: item.organizationIds,
				sourceIds: item.sourceIds,
				dataCategories: ["account"],
				figures: [
					{
						unit: "records",
						value: original.value,
						precision: "confirmed",
						scope: "unknown",
						sourceId: original.sourceId,
					},
					{
						unit: "people",
						value: 5,
						precision: "estimated",
						scope: "other",
						sourceId: original.sourceId,
					},
				],
			},
		]);
		expect(data["sources.json"]).toEqual(
			snapshot.sources.map(({ id, kind, publishedOn }) => ({
				id,
				kind,
				publishedOn,
			})),
		);
		expect(data["metadata.json"].counts).toEqual({
			incidents: 1,
			organizations: 1,
			sources: item.sourceIds.length,
		});
	});

	it("keeps free text in JSON and round-trips quoted arrays in one CSV row", () => {
		const snapshot = authorized();
		const org = snapshot.organizations[0];
		org.name = `=1+1,"áéíóú ñ"\r\n${org.name}`;
		const item = snapshot.incidents[0];
		item.title = org.name;
		item.risk = { level: "undetermined", reasons: [] };
		item.dataCategories = [];
		const files = downloadFiles(snapshot);
		const data = parse(files);
		expect(data["organizations.json"]).toEqual([
			{ id: org.id, name: org.name, sector: org.sector },
		]);
		const [, row, end, ...extra] = files["incidents.csv"].split("\r\n");
		expect([end, ...extra]).toEqual([""]);
		const [id, date, risk, ...lists] = row.split(
			/,(?=(?:[^"]*"[^"]*")*[^"]*$)/,
		);
		expect([id, date, risk]).toEqual([
			item.id,
			item.publishedOn,
			"undetermined",
		]);
		expect(
			lists.map((cell) => JSON.parse(cell.slice(1, -1).replaceAll('""', '"'))),
		).toEqual([
			item.organizationIds,
			item.sourceIds,
			[],
			data["incidents.json"][0].figures,
		]);
	});

	it.each(["=", "+", "-", "@", "\t", "\r", "\n", 'a,"'])(
		"rejects unsafe scalar prefixes (%j)",
		(prefix) => {
			const snapshot = authorized();
			snapshot.incidents[0].id = prefix + incident.id;
			expect(() => downloadFiles(snapshot)).toThrow("Invalid v1 download");
		},
	);

	it("defines a closed contract per JSON file and rejects incompatible changes", () => {
		const files = downloadFiles(authorized());
		const data = parse(files);
		const schema = JSON.parse(files["schema.json"]);
		expect(Object.keys(schema.$defs).sort()).toEqual(Object.keys(data).sort());
		const record = schema.$defs["incidents.json"].items;
		expect(record.additionalProperties).toBe(false);
		expect(record.properties.figures.items.properties.value.minimum).toBe(5);
		const row = data["incidents.json"][0];
		for (const change of [
			{ risk: null },
			{ title: publicCopy.title },
			{ publishedOn: "invalid" },
			{ figures: [{ ...row.figures[0], value: 4 }] },
		]) {
			expect(
				downloadContract.safeParse({
					...data,
					"incidents.json": [{ ...row, ...change }],
				}).success,
			).toBe(false);
		}
	});
});
