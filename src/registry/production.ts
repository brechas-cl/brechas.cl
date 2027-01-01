import { isDeepStrictEqual } from "node:util";
import { z } from "astro/zod";
import { projectPublicGuides } from "../domain/guides.ts";
import {
	byId,
	newestFirst,
	type PublicRegistry,
	type PublicRisk,
} from "../domain/publication.ts";
import { riskMatrix } from "../domain/risk.ts";
import { id, text } from "../domain/schemas/common.ts";
import { factSchema, incidentSchema } from "../domain/schemas/incident.ts";
import { organizationSchema } from "../domain/schemas/organization.ts";
import { sourceSchema } from "../domain/schemas/source.ts";
import { changeSchema } from "../domain/schemas/transparency.ts";
import { digest } from "./contract.ts";

const schemaDigest =
	"8896e946fd4dd36dde093127c46d7cc69365dacd1ee3122296bb574df3edf3f1";
const date = z.iso.date().refine((value) => !value.startsWith("0"));
const source = sourceSchema.omit({ documentVersion: true }).extend({
	publishedOn: date,
	url: sourceSchema.shape.url.refine((value) => {
		const url = URL.parse(value);
		return (
			url !== null &&
			value.startsWith("https://") &&
			(url.href === value || url.origin === value) &&
			!url.port &&
			!/[?#;%&]/.test(value)
		);
	}),
});
const card = z.strictObject({
	id,
	title: text.max(120),
	summary: text,
	impactInChile: text,
	publishedOn: date,
	organizations: z
		.array(
			organizationSchema.partial({
				sector: true,
				ownership: true,
				country: true,
			}),
		)
		.min(1),
	sources: z.array(source).min(1),
	facts: z.array(z.strictObject({ fact: factSchema, sourceId: id })),
	uncertainty: text.optional(),
	recommendedActions: z.array(text).min(1),
	dataCategories: incidentSchema.shape.risk.shape.dataCategories.optional(),
	figures: z
		.array(
			incidentSchema.shape.figures.element.extend({
				scope: z.enum(["chile", "global", "unknown"]),
			}),
		)
		.optional(),
	risk: z
		.strictObject({
			severity: z.enum(["limited", "substantial", "severe"]),
			exposure: z.enum(["contained", "possible", "confirmed"]),
			explanation: text,
			harmSourceId: id,
			exposureSourceIds: z.array(id).min(1),
		})
		.optional(),
	changes: z.array(changeSchema.extend({ date })).optional(),
});

function ensure(ok: unknown): asserts ok {
	if (!ok) throw new Error("Invalid production registry");
}

function checkFields(value: unknown, key?: string, cutoff?: string) {
	if (typeof value === "string") {
		if (cutoff) {
			ensure(value === value.trim() && !value.includes("__ASTRO_IMAGE_"));
			if (key === "url") ensure(source.shape.url.safeParse(value).success);
			if (key?.endsWith("On")) {
				ensure(date.safeParse(value).success);
				ensure(key === "nextReviewOn" || value <= cutoff);
			}
			if (key?.endsWith("Role")) ensure(value.length <= 100);
		}
		ensure(value.length <= (key === "id" || key === "sourceId" ? 100 : 2000));
		ensure(
			!/[\p{Cc}\p{Cf}<>@]|\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/u.test(value),
		);
		ensure(key === "url" || !value.includes("://"));
	} else if (Array.isArray(value)) {
		for (const [index, item] of value.entries()) {
			ensure(
				!value.slice(0, index).some((other) => isDeepStrictEqual(item, other)),
			);
			checkFields(item, undefined, cutoff);
		}
	} else if (value && typeof value === "object") {
		for (const [field, child] of Object.entries(value))
			checkFields(child, field, cutoff);
	}
}

function references<T extends { id: string }>(
	items: T[],
	known: Map<string, T>,
) {
	const ids = new Set<string>();
	for (const item of items) {
		ensure(
			!ids.has(item.id) &&
				(!known.has(item.id) || isDeepStrictEqual(known.get(item.id), item)),
		);
		known.set(item.id, item);
		ids.add(item.id);
	}
	return [...ids];
}

export function projectCards(input: unknown): PublicRegistry {
	const snapshot = z
		.strictObject({ version: z.literal(3), entries: z.array(card) })
		.parse(input);
	ensure(isDeepStrictEqual(input, snapshot));
	const organizations = new Map<
		string,
		z.infer<typeof card>["organizations"][number]
	>();
	const sources = new Map<string, PublicRegistry["sources"][number]>();
	const incidents: PublicRegistry["incidents"] = [];
	let previous = "";
	for (const entry of snapshot.entries) {
		checkFields(entry);
		const {
			id,
			publishedOn,
			facts,
			dataCategories = [],
			figures = [],
			changes = [],
			risk,
		} = entry;
		ensure(
			`${id}.json` > previous &&
				publishedOn <= new Date().toISOString().slice(0, 10),
		);
		previous = `${id}.json`;
		ensure(
			entry.sources.every((s) => s.publishedOn <= publishedOn) &&
				changes.every((c) => c.date <= publishedOn),
		);
		const originals = new Set(
			entry.sources.filter((s) => s.kind === "original").map((s) => s.id),
		);
		ensure(
			factSchema.options.every((key) => facts.some(({ fact }) => fact === key)),
		);
		ensure(
			[...facts, ...dataCategories, ...figures].every(({ sourceId }) =>
				originals.has(sourceId),
			),
		);
		ensure(
			!figures.some(
				(f) =>
					f.scope === "chile" &&
					f.unit === "people" &&
					f.precision === "confirmed" &&
					f.value === 0,
			),
		);
		let assessment: PublicRisk;
		if (risk) {
			ensure(
				dataCategories.length &&
					[risk.harmSourceId, ...risk.exposureSourceIds].every((key) =>
						originals.has(key),
					),
			);
			assessment = { ...risk, level: riskMatrix[risk.severity][risk.exposure] };
		} else {
			ensure(entry.uncertainty);
			assessment = { level: "undetermined", reasons: [] };
		}
		incidents.push({
			id,
			title: entry.title,
			publishedOn,
			summary: `${entry.summary} ${entry.impactInChile}`,
			uncertainty: entry.uncertainty,
			recommendedActions: entry.recommendedActions,
			organizationIds: references(entry.organizations, organizations),
			sourceIds: references(
				entry.sources.map((item) => ({ ...item, url: new URL(item.url).href })),
				sources,
			),
			verification: "verified",
			facts,
			dataCategories,
			risk: assessment,
			figures: figures.map(({ scope, ...figure }) => ({
				...figure,
				scope: { kind: scope },
			})),
			changes,
			timeline: [],
			responses: [],
			proceedings: [],
		});
	}
	ensure(
		new Set([...sources.values()].map((s) => s.url)).size === sources.size,
	);
	return {
		organizations: [...organizations.values()]
			.map((item) => ({
				...item,
				sector: item.sector ?? "Sin información",
				country: item.country ?? "Sin información",
			}))
			.sort(byId),
		sources: [...sources.values()].sort(byId),
		incidents: incidents.sort(newestFirst),
	};
}

export function readProduction(files: Map<string, Buffer>, asOf: string) {
	const schema = files.get("v3/schema.json");
	ensure(schema && digest(schema) === schemaDigest);
	const entries = [];
	const guides = [];
	for (const path of [...files.keys()].sort()) {
		if (path === "v3/schema.json") continue;
		const match = /^(fichas|guias)\/([a-z0-9-]+)\.json$/.exec(path);
		const bytes = files.get(path);
		ensure(match && bytes && bytes.length <= 65536);
		const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
		const entry = JSON.parse(raw);
		const compact = raw.replace(
			/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\s+/g,
			(part) => part.trim().replace(/\.0+$/, ""),
		);
		ensure(compact === JSON.stringify(entry));
		const [, collection, id] = match;
		if (collection === "guias") {
			ensure(entry?.path === `/guias/${id}/` && id.length <= 100);
			checkFields(entry, undefined, asOf);
			guides.push(entry);
		} else {
			ensure(entry && (!Object.hasOwn(entry, "id") || entry.id === id));
			entries.push({ ...entry, id });
		}
	}
	return {
		production: projectCards({ version: 3, entries }),
		guides: projectPublicGuides(guides, asOf),
	};
}
