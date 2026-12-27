import { z } from "astro/zod";
import { incidentSchema } from "./schemas/incident.ts";
import { organizationSchema } from "./schemas/organization.ts";
import { type Source, sourceSchema } from "./schemas/source.ts";

const trackingParameter = /^(?:utm_[\w-]+|gclid|fbclid|msclkid)$/i;
const sectionAnchor = /^(?:\d+[._-]|_)?\p{L}[\p{L}\p{M}\p{N}_.-]*$/u;
const page = /^page=\d+$/i;
const zoom = /^zoom=\d+(?:\.\d+)?(?:,[-+]?\d+(?:\.\d+)?){0,2}$/i;

function matchesDecoded(value: string, pattern: RegExp): boolean {
	try {
		return pattern.test(decodeURIComponent(value));
	} catch {
		// Keep ambiguous references, including malformed escapes, distinct.
		return false;
	}
}

function isReadingPosition(fragment: string): boolean {
	// Split before decoding: escaped separators belong to a name or value.
	if (/%3d/i.test(fragment)) return false;
	const fields = fragment.split("&").filter(Boolean);
	if (fields.length === 1) {
		return matchesDecoded(fields[0], page) || matchesDecoded(fields[0], zoom);
	}
	return (
		fields.length === 2 &&
		fields.some((field) => matchesDecoded(field, page)) &&
		fields.some((field) => matchesDecoded(field, zoom))
	);
}

export function documentKey(citation: string): string | undefined {
	const url = URL.parse(citation);
	if (!url) return;

	// Keep the order, repetitions and encoding of resource selectors intact.
	const query = url.search
		.slice(1)
		.split("&")
		.filter(
			(field) =>
				field && !matchesDecoded(field.split("=", 1)[0], trackingParameter),
		)
		.join("&");
	url.search = query ? `?${query}` : "";
	// A text highlight can follow an anchor or an application route.
	url.hash = url.hash.replace(/:~:text=.*/i, "");
	const fragment = url.hash.slice(1);
	if (
		!fragment ||
		matchesDecoded(fragment, sectionAnchor) ||
		isReadingPosition(fragment)
	) {
		url.hash = "";
	}
	return url.href;
}

export const registrySchema = z
	.strictObject({
		organizations: z.array(organizationSchema),
		sources: z.array(sourceSchema),
		incidents: z.array(incidentSchema),
	})
	.superRefine(({ organizations, sources, incidents }, ctx) => {
		function report(path: (string | number)[], message: string) {
			ctx.addIssue({ code: "custom", path, message });
		}
		for (const [name, entries] of Object.entries({
			organizations,
			sources,
			incidents,
		})) {
			const ids = new Set<string>();
			for (const [index, { id }] of entries.entries()) {
				if (ids.has(id)) report([name, index, "id"], "Duplicate ID");
				ids.add(id);
			}
		}

		const organizationIds = new Set(organizations.map(({ id }) => id));
		const firstSourceByDocument = new Map<string, Source>();
		for (const [index, source] of sources.entries()) {
			const key = documentKey(source.url);
			if (!key) continue;
			const first = firstSourceByDocument.get(key);
			if (!first) {
				firstSourceByDocument.set(key, source);
				continue;
			}
			if (first.kind !== source.kind) {
				report(
					["sources", index, "kind"],
					"Conflicting source kinds for the same document",
				);
			}
			if (first.documentVersion !== source.documentVersion) {
				report(
					["sources", index, "documentVersion"],
					"Conflicting versions for the same document",
				);
			}
		}
		const documents = new Map(sources.map((source) => [source.id, source]));
		for (const [index, incident] of incidents.entries()) {
			const path = ["incidents", index];
			for (const [i, id] of incident.organizationIds.entries()) {
				if (!organizationIds.has(id))
					report([...path, "organizationIds", i], "Unknown organization");
			}
			for (const [i, { sourceId }] of incident.evidence.entries()) {
				if (!documents.has(sourceId))
					report([...path, "evidence", i, "sourceId"], "Unknown source");
			}
			function requireOriginal(sourceId: string, field: (string | number)[]) {
				if (documents.get(sourceId)?.kind !== "original") {
					report(
						[...path, ...field, "sourceId"],
						"An original source is required",
					);
				}
			}
			for (const [i, figure] of incident.figures.entries()) {
				requireOriginal(figure.sourceId, ["figures", i]);
			}
			const { dataCategories, exposure, harm } = incident.risk;
			for (const [i, category] of dataCategories.entries()) {
				requireOriginal(category.sourceId, ["risk", "dataCategories", i]);
			}
			for (const [i, observation] of exposure.entries()) {
				requireOriginal(observation.sourceId, ["risk", "exposure", i]);
			}
			if (harm) requireOriginal(harm.sourceId, ["risk", "harm"]);

			function checkAct(
				{ sourceId, date }: { sourceId: string; date: string },
				field: (string | number)[],
				kind?: Source["kind"],
			) {
				const source = documents.get(sourceId);
				if (
					!source ||
					(kind ? source.kind !== kind : source.kind === "information_request")
				) {
					report(
						[...path, ...field, "sourceId"],
						"Missing or incompatible source for this act",
					);
				}
				// A prefix (year or month) never sorts after a day in that period.
				if (source && date !== "unknown" && date > source.publishedOn) {
					report(
						[...path, ...field, "date"],
						"Documented act cannot postdate its source",
					);
				}
			}
			for (const [i, event] of (incident.timeline ?? []).entries()) {
				for (const [j, claim] of event.claims.entries()) {
					checkAct(claim, ["timeline", i, "claims", j]);
				}
			}
			for (const [i, response] of (incident.responses ?? []).entries()) {
				if (!incident.organizationIds.includes(response.organizationId))
					report(
						[...path, "responses", i, "organizationId"],
						"Organization not linked to incident",
					);
				checkAct(
					response,
					["responses", i],
					response.kind === "outcome" ? "original" : undefined,
				);
			}
			const actions = incident.proceedings ?? [];
			const actionIds = new Set<string>();
			for (const [i, action] of actions.entries()) {
				if (actionIds.has(action.id))
					report([...path, "proceedings", i, "id"], "Duplicate proceeding ID");
				actionIds.add(action.id);
				if (
					action.relatedId &&
					!actions.some(
						({ id, kind }) => id === action.relatedId && kind === "resolution",
					)
				)
					report(
						[...path, "proceedings", i, "relatedId"],
						"Unknown resolution",
					);
				checkAct(
					action,
					["proceedings", i],
					action.kind === "information_request"
						? "information_request"
						: "original",
				);
			}
			for (const [i, change] of (incident.changes ?? []).entries()) {
				if (
					incident.publicCopy &&
					change.date > incident.publicCopy.publishedOn
				)
					report(
						[...path, "changes", i, "date"],
						"Change cannot postdate this edition",
					);
			}
		}
	});

export type Registry = z.infer<typeof registrySchema>;
