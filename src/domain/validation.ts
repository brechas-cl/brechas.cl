import { z } from "astro/zod";
import { incidentSchema } from "./schemas/incident";
import { organizationSchema } from "./schemas/organization";
import { type Source, sourceSchema } from "./schemas/source";

const trackingParameter = /^(?:utm_[\w-]+|gclid|fbclid|msclkid)$/i;
const sectionAnchor = /^(?:\d+[._-]|_)?\p{L}[\p{L}\p{M}\p{N}_.-]*$/u;
const pageReference = /^page=\d+(?:&zoom=\d+(?:\.\d+)?(?:,\d+,\d+)?)?$/i;

function matchesDecoded(value: string, pattern: RegExp): boolean {
	try {
		return pattern.test(decodeURIComponent(value));
	} catch {
		// Keep ambiguous references, including malformed escapes, distinct.
		return false;
	}
}

function documentKey(citation: string): string | undefined {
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
		// Encoded separators can be part of a resource name or value.
		(!/%(?:26|3d)/i.test(fragment) && matchesDecoded(fragment, pageReference))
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
		const kindsByDocument = new Map<string, Source["kind"]>();
		for (const [index, { url, kind }] of sources.entries()) {
			const key = documentKey(url);
			if (!key) continue;
			const previous = kindsByDocument.get(key);
			if (previous && previous !== kind) {
				report(
					["sources", index, "kind"],
					"Conflicting source kinds for the same document",
				);
			} else {
				kindsByDocument.set(key, kind);
			}
		}
		const kinds = new Map(sources.map(({ id, kind }) => [id, kind]));
		for (const [index, incident] of incidents.entries()) {
			const path = ["incidents", index];
			for (const [i, id] of incident.organizationIds.entries()) {
				if (!organizationIds.has(id))
					report([...path, "organizationIds", i], "Unknown organization");
			}
			for (const [i, { sourceId }] of incident.evidence.entries()) {
				if (!kinds.has(sourceId))
					report([...path, "evidence", i, "sourceId"], "Unknown source");
			}
			function requireOriginal(sourceId: string, field: (string | number)[]) {
				if (kinds.get(sourceId) !== "original") {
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
		}
	});
