import { getCollection } from "astro:content";
import { assessRisk } from "../domain/risk";
import type { Registry } from "../domain/validation";
import { verifyIncident } from "../domain/verification";

export async function getRegistry(): Promise<Registry> {
	const [organizations, documents, incidents] = await Promise.all([
		getCollection("organizations"),
		getCollection("sources"),
		getCollection("incidents"),
	]);
	return {
		organizations: organizations.map(({ data }) => data),
		sources: documents.map(({ data }) => data),
		incidents: incidents.map(({ data }) => data),
	};
}

export async function getEvaluatedRegistry() {
	const { incidents, ...references } = await getRegistry();
	return {
		...references,
		incidents: incidents.map((incident) => ({
			incident,
			verification: verifyIncident(incident, references),
			risk: assessRisk(incident.risk),
		})),
	};
}
