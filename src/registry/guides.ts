import type { PublicGuide } from "../domain/guides.ts";
import type { PublicIncident } from "./public.ts";

export const firstSteps = "/guias/que-hacer-ante-una-filtracion/";

type Evidence = Pick<PublicIncident, "dataCategories">;
type Topic = Pick<PublicGuide, "dataCategories">;

export const exposureLabels = {
	confirmed: "Exposición confirmada",
	possible: "Exposición posible",
	unspecified: "Sin estado de exposición",
};

function matchEvidence(incident: Evidence, guide: Topic) {
	let match: keyof typeof exposureLabels | undefined;
	for (const { category, type, status } of incident.dataCategories) {
		if (
			guide.dataCategories.length &&
			!guide.dataCategories.some(
				(selector) =>
					selector.category === category &&
					(!selector.type || selector.type === type),
			)
		)
			continue;
		if (status === "confirmed") return status;
		match = status ?? match ?? "unspecified";
	}
	return match;
}

export function relatedIncidents(incidents: PublicIncident[], guide: Topic) {
	return incidents
		.flatMap(({ id, title, publishedOn, dataCategories }) => {
			const evidence = matchEvidence({ dataCategories }, guide);
			return evidence ? [{ id, title, publishedOn, evidence }] : [];
		})
		.sort(
			(a, b) =>
				b.publishedOn.localeCompare(a.publishedOn) || a.id.localeCompare(b.id),
		);
}

export function countRelated(incidents: PublicIncident[], guide: Topic) {
	const counts = { confirmed: 0, possible: 0, unspecified: 0 };
	for (const incident of incidents) {
		const evidence = matchEvidence(incident, guide);
		if (evidence) counts[evidence]++;
	}
	return Object.entries(counts)
		.flatMap(([status, count]) => {
			if (!count) return [];
			const label =
				status === "unspecified"
					? "sin estado de exposición"
					: status === "possible"
						? "con exposición posible"
						: "con exposición confirmada";
			return [`${count} ${count === 1 ? "ficha" : "fichas"} ${label}`];
		})
		.join(" · ");
}

export function situationId(id: string) {
	return `situacionGuia-${id}`;
}

export function suggestedGuides(incident: Evidence, guides: PublicGuide[]) {
	return guides
		.flatMap((guide) => {
			const evidence = matchEvidence(incident, guide);
			return evidence ? [{ ...guide, evidence }] : [];
		})
		.sort(
			(a, b) =>
				Number(!a.dataCategories.length) - Number(!b.dataCategories.length),
		);
}
