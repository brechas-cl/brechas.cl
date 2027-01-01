import { isDeepStrictEqual } from "node:util";

type Schema = {
	$ref?: string;
	$defs?: Record<string, Schema>;
	type?: string;
	const?: unknown;
	enum?: unknown[];
	properties?: Record<string, Schema>;
	additionalProperties?: false;
	required?: string[];
	dependentRequired?: Record<string, string[]>;
	minProperties?: number;
	items?: Schema;
	minItems?: number;
	uniqueItems?: boolean;
	contains?: Schema;
	minimum?: number;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	format?: string;
	allOf?: Schema[];
	anyOf?: Schema[];
	oneOf?: Schema[];
	not?: Schema;
	if?: Schema;
	then?: Schema;
	else?: Schema;
};

type Scoped = { organizationId?: string; groupId?: string };
type Citation = { sourceId: string };
type Organization = {
	id: string;
	name: string;
	sector?: string;
	ownership?: "public" | "private";
	country?: string;
};
type Source = {
	id: string;
	title: string;
	publisher: string;
	url: string;
	publishedOn: string;
	kind: "original" | "secondary" | "information_request";
	accessedOn?: string;
};

export type CardV1 = {
	id: string;
	title: string;
	summary: string;
	impactInChile: string;
	publishedOn: string;
	organizations: Organization[];
	sources: Source[];
	facts: (Citation & { fact: "personal_data_breach" | "impact_in_chile" })[];
	uncertainty?: string;
	recommendedActions: (Citation &
		Scoped & { action: string; appliesTo?: string[] })[];
	dataCategories?: (Citation &
		Scoped & {
			category:
				| "identity"
				| "contact"
				| "account"
				| "financial"
				| "health"
				| "biometric"
				| "location"
				| "employment"
				| "education"
				| "legal"
				| "communications"
				| "activity"
				| "other";
			status: "confirmed" | "possible" | "ruled_out";
			type?: string;
		})[];
	figures?: (Citation &
		Scoped & {
			unit: "people" | "records" | "accounts";
			value: number;
			precision: "confirmed" | "estimated";
		} & (
			| { scope: "territory"; territory: string }
			| { scope: "chile" | "global" | "unknown" }
		))[];
	risk?: Scoped & {
		severity: "limited" | "substantial" | "severe";
		exposure: "contained" | "possible" | "confirmed";
		explanation: string;
		harmSourceId: string;
		exposureSourceIds: string[];
		exposureLocators?: Citation[];
	};
	affectedGroups?: (Citation & { id: string; organizationId?: string })[];
	changes?: {
		date: string;
		kind: "correction" | "update";
		reason: string;
		scope: string;
	}[];
};

export class CardV1Error extends Error {}

function requireValid(ok: unknown, message: string): asserts ok {
	if (!ok) throw new CardV1Error(message);
}

function record(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

const identifier = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const today = () => new Date().toISOString().slice(0, 10);

function allowedText(value: string, urlField: boolean, historical = false) {
	if (/[\p{Cc}\p{Cf}<>@]|\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/u.test(value))
		return false;
	if (!urlField) return !value.includes("://");
	const url = URL.parse(value);
	return (
		url &&
		/^https:\/\//i.test(value) &&
		(historical || url.href === value || url.origin === value) &&
		/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
			url.hostname,
		) &&
		!url.username &&
		!url.password &&
		!url.port &&
		!/[?#;%&]/.test(value)
	);
}

function validDate(value: string, scheduled: boolean) {
	const date = new Date(value);
	return (
		/^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
		!Number.isNaN(date.valueOf()) &&
		date.toISOString().startsWith(value) &&
		(scheduled || value <= today())
	);
}

function draftSchema(schema: Schema): Schema {
	const { properties } = schema;
	if (!properties) throw new Error("Invalid card schema");
	const { allOf, ...facts } = properties.facts;
	return {
		...schema,
		required: ["summary", "impactInChile", "organizations", "sources"],
		anyOf: undefined,
		properties: {
			...properties,
			organizations: {
				...properties.organizations,
				items: { ...properties.organizations.items, required: ["name"] },
			},
			sources: {
				...properties.sources,
				items: { ...properties.sources.items, required: ["url"] },
			},
			facts,
			recommendedActions: { ...properties.recommendedActions, minItems: 0 },
		},
	};
}

export function schemaValidation(schema: Schema, scheduledField?: string) {
	function resolve(rule: Schema): Schema {
		if (!rule.$ref) return rule;
		const name = rule.$ref.match(/^#\/\$defs\/(\w+)$/)?.[1];
		if (!name || !schema.$defs || !Object.hasOwn(schema.$defs, name))
			throw new Error("Invalid schema reference");
		return schema.$defs[name];
	}

	function issue(
		rule: Schema,
		value: unknown,
		path: string,
	): string | undefined {
		rule = resolve(rule);
		if (
			(rule.type === "object" && !record(value)) ||
			(rule.type === "array" && !Array.isArray(value)) ||
			(rule.type === "string" && typeof value !== "string") ||
			(rule.type === "integer" &&
				(typeof value !== "number" || !Number.isSafeInteger(value))) ||
			(rule.type === "number" &&
				(typeof value !== "number" ||
					!Number.isFinite(value) ||
					value > Number.MAX_SAFE_INTEGER)) ||
			(Object.hasOwn(rule, "const") && !isDeepStrictEqual(rule.const, value)) ||
			(rule.enum && !rule.enum.some((item) => isDeepStrictEqual(item, value)))
		)
			return path;
		if (typeof value === "string") {
			const length = [...value].length;
			if (
				length < (rule.minLength ?? 0) ||
				length > (rule.maxLength ?? Infinity) ||
				(rule.pattern && !new RegExp(rule.pattern, "u").test(value)) ||
				(rule.format === "date" &&
					!validDate(value, path === scheduledField)) ||
				(rule.format === "uri" && !allowedText(value, true))
			)
				return path;
		} else if (typeof value === "number") {
			if (value < (rule.minimum ?? -Infinity)) return path;
		} else if (Array.isArray(value)) {
			const { contains } = rule;
			if (
				value.length < (rule.minItems ?? 0) ||
				(contains && !value.some((item) => !issue(contains, item, path)))
			)
				return path;
			const seen = rule.uniqueItems ? new Map<unknown, unknown[]>() : null;
			for (const [index, item] of value.entries()) {
				const field = `${path}[${index}]`;
				if (seen) {
					const key =
						record(item) && typeof item.id === "string" ? item.id : undefined;
					const matches = seen.get(key) ?? [];
					if (matches.some((other) => isDeepStrictEqual(other, item)))
						return field;
					matches.push(item);
					seen.set(key, matches);
				}
				const invalid = rule.items && issue(rule.items, item, field);
				if (invalid) return invalid;
			}
		} else if (record(value)) {
			if (Object.keys(value).length < (rule.minProperties ?? 0)) return path;
			const required = [...(rule.required ?? [])];
			for (const [key, dependencies] of Object.entries(
				rule.dependentRequired ?? {},
			)) {
				if (Object.hasOwn(value, key)) required.push(...dependencies);
			}
			const missing = required.find((key) => !Object.hasOwn(value, key));
			if (missing) return `${path}.${missing}`;
			for (const [key, child] of Object.entries(value)) {
				const field = `${path}.${key}`;
				if (!rule.properties || !Object.hasOwn(rule.properties, key)) {
					if (rule.additionalProperties === false) return path;
					continue;
				}
				const invalid = issue(rule.properties[key], child, field);
				if (invalid) return invalid;
			}
		}
		if (
			rule.anyOf?.every((choice) => issue(choice, value, path)) ||
			(rule.oneOf &&
				rule.oneOf.filter((choice) => !issue(choice, value, path)).length !==
					1) ||
			(rule.not && !issue(rule.not, value, path))
		)
			return path;
		for (const condition of rule.allOf ?? []) {
			const invalid = issue(condition, value, path);
			if (invalid) return invalid;
		}
		const branch =
			rule.if && (issue(rule.if, value, path) ? rule.else : rule.then);
		return branch ? issue(branch, value, path) : undefined;
	}

	function inspect(value: unknown, rule: Schema, historical: boolean) {
		rule = resolve(rule);
		if (Array.isArray(value)) {
			for (const item of value) inspect(item, rule.items ?? rule, historical);
		} else if (record(value)) {
			for (const [key, child] of Object.entries(value)) {
				const fields = (rule.items ?? rule).properties;
				requireValid(
					fields && Object.hasOwn(fields, key),
					"El documento contiene un campo no admitido.",
				);
				inspect(child, fields[key], historical);
			}
		} else if (typeof value === "string") {
			const text = historical ? value.replace(/^ +| +$/g, "") : value;
			const allowed = allowedText(text, rule.format === "uri", historical);
			requireValid(
				historical
					? !text || allowed
					: allowed &&
							text === text.trim() &&
							/(?!\p{Default_Ignorable_Code_Point})[\p{L}\p{N}]/u.test(text),
				"El documento contiene texto o un enlace no permitido. Revisa SECURITY.md.",
			);
		}
	}

	return { issue, inspect };
}

export function cardV1Validation(schema: Schema) {
	const { issue, inspect } = schemaValidation(schema);
	const draft = draftSchema(schema);
	function read(path: string, entry: unknown, proposal: boolean) {
		const field = issue(proposal ? draft : schema, entry, "ficha");
		requireValid(
			!field,
			`Revisa ${field}: valor ausente, no permitido o repetido.`,
		);
		inspect(entry, schema, false);
		const id = path.slice("fichas/".length, -".json".length);
		const card = entry as CardV1;
		requireValid(
			identifier.test(id) && id.length <= 100 && (!card.id || card.id === id),
			"Usa un nombre de archivo válido que coincida con id si está presente.",
		);
		return {
			...card,
			id,
			sources: card.sources.map((source) => ({
				...source,
				url: new URL(source.url).href,
			})),
		};
	}

	return {
		read,
		checkHistorical: (entry: unknown) => inspect(entry, schema, true),
	};
}

function checkReferences(card: CardV1) {
	const {
		organizations,
		sources,
		affectedGroups = [],
		risk,
		dataCategories = [],
		recommendedActions = [],
	} = card;
	const organizationIds = new Set(organizations.map(({ id }) => id));
	const groups = new Map(affectedGroups.map((group) => [group.id, group]));
	const originals = new Set(
		sources.filter((source) => source.kind === "original").map(({ id }) => id),
	);
	const sourceIds = new Set(sources.map(({ id }) => id));
	requireValid(
		groups.size === affectedGroups.length,
		"No repitas un id en affectedGroups.",
	);

	function visit(value: unknown) {
		if (Array.isArray(value)) {
			for (const item of value) visit(item);
		} else if (record(value)) {
			const {
				organizationId,
				groupId,
				sourceId,
				page,
				endPage,
				date,
				endDate,
				start,
				end,
			} = value;
			if (typeof organizationId === "string")
				requireValid(
					organizationIds.has(organizationId),
					"Revisa organizationId.",
				);
			if (typeof groupId === "string") {
				const group = groups.get(groupId);
				requireValid(
					group &&
						(!group.organizationId ||
							!organizationId ||
							group.organizationId === organizationId),
					"Revisa groupId: debe corresponder a esta ficha y a la organización indicada.",
				);
			}
			if (typeof sourceId === "string")
				requireValid(
					sourceIds.has(sourceId),
					"Revisa sourceId: cita una fuente de esta ficha.",
				);
			requireValid(
				!(
					typeof page === "number" &&
					typeof endPage === "number" &&
					endPage < page
				) &&
					!(
						typeof date === "string" &&
						typeof endDate === "string" &&
						!orderedDates(date, endDate)
					) &&
					!(
						typeof start === "string" &&
						typeof end === "string" &&
						!orderedDates(start, end)
					),
				"Revisa el orden y la granularidad de las fechas o las páginas.",
			);
			for (const item of Object.values(value)) visit(item);
		}
	}

	visit(card);
	requireValid(
		[
			...(card.facts ?? []),
			...dataCategories,
			...(card.figures ?? []),
			...affectedGroups,
		].every(({ sourceId }) => originals.has(sourceId)),
		"Cada hecho, categoría, cifra y colectivo debe citar una fuente original.",
	);

	const organizationFor = (item: Scoped) =>
		item.organizationId ??
		(item.groupId ? groups.get(item.groupId)?.organizationId : undefined);
	const matches = (scope: Scoped, evidence: Scoped) =>
		(!scope.groupId || scope.groupId === evidence.groupId) &&
		(!organizationFor(scope) ||
			organizationFor(scope) === organizationFor(evidence));
	const supports = (scope: Scoped, type?: string) =>
		dataCategories.some(
			(item) =>
				item.status !== "ruled_out" &&
				(!type || item.type === type) &&
				matches(scope, item),
		);
	if (risk) {
		requireValid(
			supports(risk) &&
				[risk.harmSourceId, ...risk.exposureSourceIds].every((id) =>
					originals.has(id),
				) &&
				(risk.exposureLocators ?? []).every(({ sourceId }) =>
					risk.exposureSourceIds.includes(sourceId),
				),
			"El riesgo requiere fuentes originales y categorías confirmadas o posibles para ese mismo alcance.",
		);
	}
	for (const action of recommendedActions) {
		requireValid(
			(action.appliesTo ?? []).every((type) => supports(action, type)),
			"Revisa appliesTo: indica tipos confirmados o posibles para ese mismo alcance.",
		);
	}
}

function orderedDates(start: string, end: string) {
	const precision = Math.min(start.length, end.length);
	return (
		/^[1-9]/.test(start) &&
		/^[1-9]/.test(end) &&
		start.slice(0, precision) <= end.slice(0, precision)
	);
}

function normalizedTerritory(value: string) {
	return value
		.normalize("NFKD")
		.toLowerCase()
		.replace(/\p{Default_Ignorable_Code_Point}|[^\p{L}\p{N}]/gu, "");
}

export function checkV1Collection(entries: CardV1[], proposal: boolean) {
	const organizations = new Map<string, Organization>();
	const sources = new Map<string, Omit<Source, "accessedOn">>();
	const urls = new Map<string, string>();
	const pending = new Set<string>();
	for (const entry of entries) {
		const {
			facts = [],
			recommendedActions,
			risk,
			uncertainty,
			publishedOn,
		} = entry;
		for (const field of ["title", "publishedOn"] as const)
			if (!entry[field]) pending.add(field);
		for (const fact of ["personal_data_breach", "impact_in_chile"]) {
			if (!facts.some((item) => item.fact === fact))
				pending.add(`facts: ${fact}`);
		}
		if (!risk && !uncertainty) pending.add("uncertainty");
		if (!recommendedActions?.length) pending.add("recommendedActions");
		if (!entry.sources.some((source) => source.kind === "original"))
			pending.add("fuente original");

		for (const field of ["organizations", "sources"] as const) {
			const seen = new Set<string>();
			for (const item of entry[field]) {
				if (!item.id) {
					pending.add(`${field}.id`);
					continue;
				}
				requireValid(
					!seen.has(item.id),
					`No repitas un id en ${field} de la misma ficha.`,
				);
				seen.add(item.id);
			}
		}
		for (const org of entry.organizations) {
			if (!org.id) continue;
			if (
				organizations.has(org.id) &&
				!isDeepStrictEqual(organizations.get(org.id), org)
			) {
				pending.add(
					"organizations: unificar los datos de la organización compartida",
				);
			}
			organizations.set(org.id, org);
		}
		requireValid(
			new Set(entry.sources.map(({ url }) => url)).size ===
				entry.sources.length,
			"Hay un enlace repetido en sources. Cita cada documento una sola vez en la ficha.",
		);
		for (const { accessedOn, ...source } of entry.sources) {
			for (const field of [
				"title",
				"publisher",
				"publishedOn",
				"kind",
			] as const) {
				if (!source[field]) pending.add(`sources.${field}`);
			}
			requireValid(
				!source.publishedOn || !accessedOn || source.publishedOn <= accessedOn,
				"La consulta no puede ser anterior a la publicación de la fuente.",
			);
			if (!source.id) continue;
			requireValid(
				!urls.has(source.url) || urls.get(source.url) === source.id,
				"Usa un solo id por URL.",
			);
			urls.set(source.url, source.id);
			if (
				sources.has(source.id) &&
				!isDeepStrictEqual(sources.get(source.id), source)
			) {
				pending.add(
					"sources: unificar los datos de la fuente compartida entre fichas",
				);
			}
			sources.set(source.id, source);
		}
		checkReferences(entry);
		for (const figure of entry.figures ?? []) {
			requireValid(
				figure.scope !== "territory" ||
					!["chile", "republicadechile", "cl", "chl"].includes(
						normalizedTerritory(figure.territory),
					),
				"Usa scope: chile para todo Chile.",
			);
			requireValid(
				!(
					figure.scope === "chile" &&
					figure.unit === "people" &&
					figure.precision === "confirmed" &&
					figure.value === 0
				),
				"Cero personas contradice el impacto en Chile.",
			);
		}
		if (publishedOn) {
			requireValid(
				entry.sources.every(
					(source) => !source.publishedOn || source.publishedOn <= publishedOn,
				) &&
					(entry.changes ?? []).every((change) => change.date <= publishedOn),
				"La publicación no puede ser anterior a las fuentes o los cambios.",
			);
		}
	}
	requireValid(
		proposal || pending.size === 0,
		`Revisa ${[...pending].join(", ")}.`,
	);
	return [...pending];
}
