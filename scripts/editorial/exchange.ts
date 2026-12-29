import { isDeepStrictEqual } from "node:util";
import { z } from "astro/zod";
import type { PublicTransparency } from "../../src/domain/disclosure.ts";
import type {
	PublicIncident,
	PublicRegistry,
} from "../../src/domain/publication.ts";
import { id, text } from "../../src/domain/schemas/common.ts";
import {
	factSchema,
	incidentSchema,
} from "../../src/domain/schemas/incident.ts";
import { organizationSchema } from "../../src/domain/schemas/organization.ts";
import { sourceSchema } from "../../src/domain/schemas/source.ts";
import { timelineSchema } from "../../src/domain/schemas/timeline.ts";
import {
	changeSchema,
	proceedingSchema,
	responseSchema,
} from "../../src/domain/schemas/transparency.ts";
import { documentKey } from "../../src/domain/validation.ts";
import { generationTime } from "../../src/registry/feeds.ts";

export type Exchange = {
	version: 2;
	registry: PublicRegistry;
	transparency: PublicTransparency;
};

const fields = incidentSchema.shape;
const copy = fields.publicCopy.unwrap().shape;
const date = z.iso.date().refine((value) => !value.startsWith("0000"));
const instant = z.iso.datetime({ precision: 0 });
const risk = z.union([
	z.strictObject({
		level: z.literal("undetermined"),
		reasons: z
			.array(
				z.enum([
					"data_categories",
					"harm",
					"exposure",
					"unresolved_conflict",
					"scenario_selection",
				]),
			)
			.min(1),
	}),
	z.strictObject({
		level: z.enum(["low", "medium", "high", "critical"]),
		severity: fields.risk.shape.harm.unwrap().shape.severity,
		exposure: z.enum(["contained", "possible", "confirmed"]),
		harmSourceId: id,
		exposureSourceIds: z.array(id).min(1),
		explanation: text,
	}),
]);

const incident = z.strictObject({
	id,
	title: copy.title,
	summary: text,
	publishedOn: date,
	uncertainty: copy.uncertainty,
	recommendedActions: copy.recommendedActions,
	organizationIds: fields.organizationIds,
	sourceIds: z.array(id).min(1),
	verification: z.literal("verified"),
	facts: z.array(z.strictObject({ fact: factSchema, sourceId: id })),
	figures: fields.figures,
	dataCategories: fields.risk.shape.dataCategories,
	timeline: z.array(timelineSchema.element),
	responses: z.array(responseSchema),
	proceedings: z.array(proceedingSchema),
	changes: z.array(changeSchema),
	risk,
});

const exchange = z.strictObject({
	version: z.literal(2),
	registry: z.strictObject({
		incidents: z.array(incident),
		organizations: z.array(organizationSchema),
		sources: z.array(
			sourceSchema
				.omit({ documentVersion: true })
				.extend({ publishedOn: date }),
		),
	}),
	transparency: z.strictObject({
		notices: z.array(
			z.strictObject({
				kind: z.enum([
					"publication",
					"correction",
					"update",
					"withdrawal",
					"republication",
				]),
				month: z.string().regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/),
			}),
		),
		indicator: z
			.strictObject({
				period: z.string().regex(/^[1-9]\d{3}$/),
				total: z.int().min(5),
			})
			.nullable(),
	}),
});

function requireValid(condition: boolean): asserts condition {
	if (!condition) throw new Error("Invalid exchange");
}

function unique(items: readonly unknown[]) {
	requireValid(
		new Set(items.map((item) => JSON.stringify(item))).size === items.length,
	);
}

const levels = {
	limited: { contained: "low", possible: "medium", confirmed: "medium" },
	substantial: { contained: "medium", possible: "medium", confirmed: "high" },
	severe: { contained: "medium", possible: "high", confirmed: "critical" },
};

function checkIncident(
	item: PublicIncident,
	sources: Map<string, PublicRegistry["sources"][number]>,
) {
	const {
		sourceIds,
		organizationIds,
		facts,
		figures,
		dataCategories,
		risk,
		proceedings,
	} = item;
	for (const list of [
		sourceIds,
		facts,
		figures,
		dataCategories,
		item.recommendedActions,
		item.timeline,
		item.responses,
		item.changes,
	])
		unique(list);
	const cited = new Set(sourceIds);
	function source(key: string) {
		const entry = sources.get(key);
		requireValid(
			cited.has(key) && !!entry && entry.publishedOn <= item.publishedOn,
		);
		return entry;
	}
	for (const key of sourceIds) source(key);
	for (const fact of factSchema.options)
		requireValid(facts.some((entry) => entry.fact === fact));
	for (const { sourceId } of [...facts, ...figures, ...dataCategories])
		requireValid(source(sourceId).kind === "original");
	for (const figure of figures)
		requireValid(
			!(
				figure.unit === "people" &&
				figure.precision === "confirmed" &&
				figure.scope.kind === "chile" &&
				figure.value === 0
			),
		);
	if (risk.level === "undetermined") {
		unique(risk.reasons);
		requireValid(
			risk.reasons.includes("data_categories") === !dataCategories.length,
		);
		requireValid(
			!risk.reasons.includes("scenario_selection") || risk.reasons.length === 1,
		);
	} else {
		requireValid(
			dataCategories.length > 0 &&
				levels[risk.severity][risk.exposure] === risk.level,
		);
		unique(risk.exposureSourceIds);
		for (const key of [risk.harmSourceId, ...risk.exposureSourceIds])
			requireValid(source(key).kind === "original");
	}
	function act(
		{ sourceId, date }: { sourceId: string; date: string },
		kind?: PublicRegistry["sources"][number]["kind"],
	) {
		const entry = source(sourceId);
		requireValid(
			kind ? entry.kind === kind : entry.kind !== "information_request",
		);
		requireValid(date === "unknown" || date <= entry.publishedOn);
	}
	for (const event of item.timeline)
		for (const claim of event.claims) act(claim);
	for (const response of item.responses) {
		requireValid(organizationIds.includes(response.organizationId));
		act(response, response.kind === "outcome" ? "original" : undefined);
	}
	unique(proceedings.map((entry) => entry.id));
	for (const action of proceedings) {
		act(
			action,
			action.kind === "information_request"
				? "information_request"
				: "original",
		);
		if (action.relatedId)
			requireValid(
				proceedings.some(
					(entry) =>
						entry.id === action.relatedId && entry.kind === "resolution",
				),
			);
	}
	for (const change of item.changes)
		requireValid(change.date <= item.publishedOn);
}

function checkRegistry({ incidents, organizations, sources }: PublicRegistry) {
	const usedOrganizations = new Set(
		incidents.flatMap((item) => item.organizationIds),
	);
	const usedSources = new Set(incidents.flatMap((item) => item.sourceIds));
	for (const { id } of organizations)
		requireValid(usedOrganizations.delete(id));
	const documents = new Map<string, string>();
	for (const { id, url, kind } of sources) {
		requireValid(usedSources.delete(id));
		const key = documentKey(url);
		requireValid(!!key && (!documents.has(key) || documents.get(key) === kind));
		documents.set(key, kind);
	}
	requireValid(!usedOrganizations.size && !usedSources.size);
	unique(incidents.map((item) => item.id));
	const byId = new Map(sources.map((entry) => [entry.id, entry]));
	for (const item of incidents) checkIncident(item, byId);
}

function parseExchange(input: unknown): Exchange {
	const value = exchange.parse(input);
	requireValid(isDeepStrictEqual(input, value));
	return value;
}

function validate(value: Exchange, generatedAt: string) {
	const day = instant.parse(generatedAt).slice(0, 10);
	const current = day.slice(0, 7);
	for (const { publishedOn } of value.registry.incidents)
		requireValid(publishedOn <= day);
	checkRegistry(value.registry);
	const { notices, indicator } = value.transparency;
	unique(notices);
	for (const { month } of notices)
		requireValid(month <= current && month.slice(0, 4) !== indicator?.period);
	if (indicator)
		requireValid(
			indicator.period < current.slice(0, 4) &&
				`${Number(indicator.period) + 1}-02` <= current,
		);
	return value;
}

function distinct<T>(items: T[]) {
	const seen = new Set<string>();
	return items.filter((item) => {
		const key = JSON.stringify(item);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

export function encodeExchange(
	registry: PublicRegistry,
	transparency: PublicTransparency,
	generatedAt = generationTime(),
): string {
	try {
		const value = parseExchange({ version: 2, registry, transparency });
		value.transparency.notices = distinct(value.transparency.notices);
		for (const item of value.registry.incidents) {
			item.facts = distinct(item.facts);
			item.figures = distinct(item.figures);
			item.dataCategories = distinct(item.dataCategories);
			item.recommendedActions = distinct(item.recommendedActions);
			item.timeline = distinct(item.timeline);
			item.responses = distinct(item.responses);
			item.changes = distinct(item.changes);
			if (item.risk.level === "undetermined")
				item.risk.reasons = distinct(item.risk.reasons);
		}
		return JSON.stringify(validate(value, generatedAt));
	} catch {
		throw new Error("Invalid exchange");
	}
}

export function decodeExchange(
	text: string,
	generatedAt = generationTime(),
): Exchange {
	try {
		const value = validate(parseExchange(JSON.parse(text)), generatedAt);
		requireValid(JSON.stringify(value) === text);
		return value;
	} catch {
		throw new Error("Invalid exchange");
	}
}
