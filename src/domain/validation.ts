import { z } from "astro/zod";
import { incidentSchema } from "./schemas/incident";
import { organizationSchema } from "./schemas/organization";
import { sourceSchema } from "./schemas/source";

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
		const kindsByUrl = new Map<string, (typeof sources)[number]["kind"]>();
		for (const [index, { url, kind }] of sources.entries()) {
			const href = URL.parse(url)?.href;
			if (!href) continue;
			if (kindsByUrl.has(href) && kindsByUrl.get(href) !== kind) {
				report(
					["sources", index, "kind"],
					"Conflicting source kinds for the same URL",
				);
			} else {
				kindsByUrl.set(href, kind);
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
