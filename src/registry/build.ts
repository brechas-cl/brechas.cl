import { getCollection } from "astro:content";
import { assessRisk } from "../domain/risk";
import { verifyIncident } from "../domain/verification";

// Build-only editorial data, never page props. The three collections come
// from the same registrySchema.parse during Astro's content sync.
export async function getEvaluatedRegistry() {
	const [organizations, documents, incidents] = await Promise.all([
		getCollection("organizations"),
		getCollection("sources"),
		getCollection("incidents"),
	]);
	const references = {
		organizations: organizations.map(({ data }) => data),
		sources: documents.map(({ data }) => data),
	};
	return {
		...references,
		incidents: incidents.map(({ data: incident }) => ({
			incident,
			verification: verifyIncident(incident, references),
			risk: assessRisk(incident.risk),
		})),
	};
}
