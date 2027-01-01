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
import {
	type CardV1,
	cardV1Validation,
	checkV1Collection,
	schemaValidation,
} from "./card-v1.mts";
import { digest } from "./contract.ts";

const schemaDigest =
	"8896e946fd4dd36dde093127c46d7cc69365dacd1ee3122296bb574df3edf3f1";
const v1Digest =
	"fabc9e96e6db7ef5c94751b18d71a122201fbc9a977e4a496758525a53590514";
const guideDigest =
	"59d44b5f5fdc7592ca97733ab07c967edbeb5aaa84f5c3ae1b3757375c3e376d";
const organizationDigest =
	"3624853aa773c58c492ceed8a79d1f708077ef385216254841a28b0999e93722";
const sectors = new Map([
	["administracion-municipal", "Administración municipal"],
	["comercio", "Comercio"],
	["educacion", "Educación"],
	["justicia", "Justicia"],
	["mineria", "Minería"],
	["salud", "Salud"],
	["servicios-financieros", "Servicios financieros"],
	["tecnologia", "Tecnología"],
	["telecomunicaciones", "Telecomunicaciones"],
	["transporte", "Transporte"],
]);
const draftDigest =
	"5c2f8e1ed111ddb0fa423cfacc8f3f28390e45fdb85245facc307c819b8d85b1";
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

function checkFields(value: unknown, key?: string) {
	if (typeof value === "string") {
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
			checkFields(item);
		}
	} else if (value && typeof value === "object") {
		for (const [field, child] of Object.entries(value))
			checkFields(child, field);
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

type Catalog = Map<string, CardV1["organizations"][number]>;

function resolveOrganizations(entry: unknown, catalog: Catalog) {
	if (!entry || typeof entry !== "object" || !("organizationIds" in entry))
		return entry;
	ensure(!Object.hasOwn(entry, "organizations"));
	const { organizationIds, ...card } = entry;
	ensure(Array.isArray(organizationIds) && organizationIds.length > 0);
	ensure(new Set(organizationIds).size === organizationIds.length);
	const organizations = organizationIds.map((id) => {
		const item = catalog.get(id);
		ensure(item);
		return item;
	});
	return { ...card, organizations };
}

function projectV1(entries: CardV1[], catalog: Catalog): PublicRegistry {
	checkV1Collection(entries, false);
	const organizations = new Map<
		string,
		PublicRegistry["organizations"][number]
	>();
	const sources = new Map<string, PublicRegistry["sources"][number]>();
	const incidents: PublicRegistry["incidents"] = entries.map((entry) => {
		for (const item of entry.organizations) {
			const canonical = catalog.get(item.id);
			ensure(!canonical || isDeepStrictEqual(canonical, item));
			if (organizations.has(item.id)) continue;
			const sector = canonical?.sector
				? sectors.get(canonical.sector)
				: item.sector;
			organizations.set(item.id, {
				...item,
				sector: sector ?? "Sin información",
				country: item.country ?? "Sin información",
			});
		}
		for (const { accessedOn, ...source } of entry.sources) {
			sources.set(source.id, source);
		}
		const { risk } = entry;
		return {
			id: entry.id,
			title: entry.title,
			publishedOn: entry.publishedOn,
			summary: `${entry.summary} ${entry.impactInChile}`,
			uncertainty: entry.uncertainty,
			recommendedActions: entry.recommendedActions.map(({ action }) => action),
			organizationIds: entry.organizations.map(({ id }) => id),
			sourceIds: entry.sources.map(({ id }) => id),
			verification: "verified",
			facts: entry.facts.map(({ fact, sourceId }) => ({ fact, sourceId })),
			dataCategories: (entry.dataCategories ?? []).flatMap(
				({ category, type, sourceId, status }) =>
					status === "ruled_out"
						? []
						: [{ category, ...(type && { type }), sourceId, status }],
			),
			risk: risk
				? {
						severity: risk.severity,
						exposure: risk.exposure,
						level: riskMatrix[risk.severity][risk.exposure],
						explanation: risk.explanation,
						harmSourceId: risk.harmSourceId,
						exposureSourceIds: risk.exposureSourceIds,
					}
				: { level: "undetermined", reasons: [] },
			figures: (entry.figures ?? []).map((figure) => ({
				unit: figure.unit,
				value: figure.value,
				sourceId: figure.sourceId,
				precision: figure.precision,
				scope:
					figure.scope === "territory"
						? { kind: "other", name: figure.territory }
						: { kind: figure.scope },
			})),
			changes: entry.changes ?? [],
			timeline: [],
			responses: [],
			proceedings: [],
		};
	});
	return {
		organizations: [...organizations.values()].sort(byId),
		sources: [...sources.values()].sort(byId),
		incidents: incidents.sort(newestFirst),
	};
}

export function readProduction(files: Map<string, Buffer>, asOf: string) {
	const schema = files.get("v3/schema.json");
	const v1 = files.get("v1/schema.json");
	const v1Fingerprint = v1 && digest(v1);
	ensure(schema ? digest(schema) === schemaDigest : v1Fingerprint === v1Digest);
	ensure(!v1 || v1Fingerprint === v1Digest || v1Fingerprint === draftDigest);
	const validation =
		v1 && v1Fingerprint === v1Digest
			? cardV1Validation(JSON.parse(v1.toString("utf8")))
			: undefined;
	const guideBytes = files.get("v1/guide.schema.json");
	ensure(!guideBytes || (validation && digest(guideBytes) === guideDigest));
	const guideSchema = guideBytes && JSON.parse(guideBytes.toString("utf8"));
	const guideValidation =
		guideBytes && schemaValidation(guideSchema, "guía.review.nextReviewOn");
	const marker = files.get("v1/organization.schema.json");
	ensure(!marker || (validation && digest(marker) === organizationDigest));
	const organizationSchema = marker && JSON.parse(marker.toString("utf8"));
	const organizationValidation = marker && schemaValidation(organizationSchema);
	const catalog: Catalog = new Map();
	const entries = [];
	const guides = [];
	const cards: [string, unknown][] = [];
	for (const path of [...files.keys()].sort()) {
		if (
			path === "v3/schema.json" ||
			path === "v1/schema.json" ||
			path === "v1/organization.schema.json" ||
			path === "v1/guide.schema.json"
		)
			continue;
		const match =
			/^(fichas|guias|organizaciones)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/.exec(
				path,
			);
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
			ensure(
				guideValidation && !guideValidation.issue(guideSchema, entry, "guía"),
			);
			guideValidation.inspect(entry, guideSchema, false);
			ensure(entry.path === `/guias/${id}/` && !raw.includes("__ASTRO_IMAGE_"));
			guides.push(entry);
		} else if (collection === "organizaciones") {
			ensure(
				organizationValidation &&
					!organizationValidation.issue(
						organizationSchema,
						entry,
						"organización",
					) &&
					entry.id === id,
			);
			organizationValidation.inspect(entry, organizationSchema, false);
			catalog.set(id, entry);
		} else if (validation) {
			cards.push([path, entry]);
		} else {
			ensure(entry && (!Object.hasOwn(entry, "id") || entry.id === id));
			entries.push({ ...entry, id });
		}
	}
	return {
		production: validation
			? projectV1(
					cards.map(([path, entry]) =>
						validation.read(path, resolveOrganizations(entry, catalog), false),
					),
					catalog,
				)
			: projectCards({ version: 3, entries }),
		guides: projectPublicGuides(guides, asOf),
	};
}
