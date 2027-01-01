import { z } from "astro/zod";
import { id } from "../domain/schemas/common.ts";
import type { PublicRegistry } from "./public.ts";

const base = "https://brechas.cl/data/v1/";
const publishedOn = z.iso.date();
const figure = z.strictObject({
	unit: z.enum(["people", "records"]),
	value: z.int().min(5),
	precision: z.enum(["confirmed", "estimated"]),
	scope: z.enum(["chile", "global", "unknown", "other"]),
	sourceId: id,
});
const incident = z.strictObject({
	id,
	publishedOn,
	risk: z.enum(["low", "medium", "high", "critical", "undetermined"]),
	organizationIds: z.array(id).min(1),
	sourceIds: z.array(id).min(1),
	dataCategories: z.array(
		z.enum([
			"identity",
			"contact",
			"account",
			"financial",
			"health",
			"biometric",
			"location",
			"other",
		]),
	),
	figures: z.array(figure),
});
const organization = z.strictObject({
	id,
	name: z.string().min(1),
	sector: z.string().min(1),
});
const source = z.strictObject({
	id,
	kind: z.enum(["original", "secondary", "information_request"]),
	publishedOn,
});
const count = z.int().nonnegative();
const metadata = z.strictObject({
	contractVersion: z.literal("v1"),
	methodologyVersion: z.literal(1),
	links: z.strictObject({
		methodology: z.literal("https://brechas.cl/metodologia/"),
		conditions: z.literal("https://brechas.cl/datos/#condiciones"),
		incidents: z.literal(`${base}incidents.json`),
		csv: z.literal(`${base}incidents.csv`),
		organizations: z.literal(`${base}organizations.json`),
		sources: z.literal(`${base}sources.json`),
		metadata: z.literal(`${base}metadata.json`),
		schema: z.literal(`${base}schema.json`),
	}),
	counts: z.strictObject({
		incidents: count,
		organizations: count,
		sources: count,
	}),
});

export const downloadContract = z.strictObject({
	"incidents.json": z.array(incident),
	"organizations.json": z.array(organization),
	"sources.json": z.array(source),
	"metadata.json": metadata,
});

function json(value: unknown) {
	return `${JSON.stringify(value, null, 2)}\n`;
}

const schema = z.toJSONSchema(downloadContract);
const schemaFile = json({
	...schema,
	$id: `${base}schema.json`,
	$defs: schema.properties,
	properties: Object.fromEntries(
		Object.keys(downloadContract.shape).map((file) => [
			file,
			{ $ref: `#/$defs/${file}` },
		]),
	),
});

function csv(incidents: z.infer<typeof incident>[]) {
	const columns = incident.keyof().options;
	const rows = incidents.map((item) =>
		columns
			.map((key) => {
				const value = item[key];
				return typeof value === "string"
					? value
					: `"${JSON.stringify(value).replaceAll('"', '""')}"`;
			})
			.join(","),
	);
	return `${[columns.join(","), ...rows].join("\r\n")}\r\n`;
}

export function downloadFiles(
	registry: PublicRegistry,
): Record<string, string> {
	const { incidents, organizations, sources } = registry;
	const result = downloadContract.safeParse({
		"incidents.json": incidents.map((item) => ({
			id: item.id,
			publishedOn: item.publishedOn,
			risk: item.risk.level,
			organizationIds: item.organizationIds,
			sourceIds: item.sourceIds,
			dataCategories: [
				...new Set(
					item.dataCategories.flatMap(({ category, status }) => {
						if (status === "possible") return [];
						const result =
							incident.shape.dataCategories.element.safeParse(category);
						return result.success ? [result.data] : [];
					}),
				),
			],
			figures: item.figures
				.filter(({ value }) => value >= 5)
				.flatMap(({ unit, value, precision, scope, sourceId }) =>
					unit === "accounts"
						? []
						: [{ unit, value, precision, scope: scope.kind, sourceId }],
				),
		})),
		"organizations.json": organizations.map(({ id, name, sector }) => ({
			id,
			name,
			sector,
		})),
		"sources.json": sources.map(({ id, kind, publishedOn }) => ({
			id,
			kind,
			publishedOn,
		})),
		"metadata.json": {
			contractVersion: metadata.shape.contractVersion.value,
			methodologyVersion: metadata.shape.methodologyVersion.value,
			links: Object.fromEntries(
				Object.entries(metadata.shape.links.shape).map(([key, link]) => [
					key,
					link.value,
				]),
			),
			counts: {
				incidents: incidents.length,
				organizations: organizations.length,
				sources: sources.length,
			},
		},
	});
	if (!result.success) throw new Error("Invalid v1 download");
	return {
		"incidents.json": json(result.data["incidents.json"]),
		"incidents.csv": csv(result.data["incidents.json"]),
		"organizations.json": json(result.data["organizations.json"]),
		"sources.json": json(result.data["sources.json"]),
		"metadata.json": json(result.data["metadata.json"]),
		"schema.json": schemaFile,
	};
}
