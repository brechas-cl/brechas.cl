import { assessRisk, type RiskAssessment } from "./risk.ts";
import type { Incident } from "./schemas/incident.ts";
import type { Organization } from "./schemas/organization.ts";
import type { Source } from "./schemas/source.ts";
import type { Registry } from "./validation.ts";
import { citedSourceIds, verifyIncident } from "./verification.ts";

export type PublicOrganization = Pick<
	Organization,
	"id" | "name" | "sector" | "country" | "ownership"
>;
export type PublicSource = Pick<
	Source,
	"id" | "title" | "publisher" | "url" | "publishedOn" | "kind"
>;
export type PublicRisk =
	| Extract<RiskAssessment, { level: "undetermined" }>
	| (Exclude<RiskAssessment, { level: "undetermined" }> & {
			explanation: string;
	  });
export type PublicIncident = {
	id: string;
	title: string;
	summary: string;
	publishedOn: string;
	uncertainty?: string;
	recommendedActions: string[];
	organizationIds: string[];
	sourceIds: string[];
	verification: "verified";
	facts: Pick<Incident["evidence"][number], "fact" | "sourceId">[];
	figures: Incident["figures"];
	dataCategories: Incident["risk"]["dataCategories"];
	risk: PublicRisk;
};
export type PublicRegistry = {
	incidents: PublicIncident[];
	organizations: PublicOrganization[];
	sources: PublicSource[];
};

function authorizedCopy(incident: Incident, registry: Registry) {
	const { editorialReview, privacyReview, publicationDecision, publicCopy } =
		incident;
	const { status, review } = verifyIncident(incident, registry);
	if (
		status !== "verified" ||
		review.decision !== "confirmed" ||
		editorialReview.decision !== "confirmed" ||
		privacyReview?.decision !== "approved" ||
		privacyReview.revision !== review.revision ||
		publicationDecision?.decision !== "authorized" ||
		publicationDecision.revision !== review.revision ||
		!publicCopy
	)
		return;

	// ISO calendar dates, not deployment timestamps or scheduled releases.
	const citations = citedSourceIds(incident);
	if (
		registry.sources.some(
			({ id, publishedOn }) =>
				citations.has(id) && publishedOn > editorialReview.reviewedOn,
		) ||
		editorialReview.reviewedOn > privacyReview.reviewedOn ||
		privacyReview.reviewedOn > publicationDecision.authorizedOn ||
		publicationDecision.authorizedOn > publicCopy.publishedOn
	)
		return;
	const assessment = assessRisk(incident.risk);
	if (assessment.level === "undetermined") {
		return {
			publicCopy,
			citations,
			risk: { level: assessment.level, reasons: assessment.reasons },
		};
	}
	if (!publicCopy.riskExplanation) return;
	const { level, severity, exposure } = assessment;
	return {
		publicCopy,
		citations,
		risk: {
			level,
			severity,
			exposure,
			explanation: publicCopy.riskExplanation,
		},
	};
}

function byId(a: { id: string }, b: { id: string }) {
	return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// Build only. Use the complete snapshot validated by the registry loader.
export function projectPublicRegistry(registry: Registry): PublicRegistry {
	const originals = new Set(
		registry.sources
			.filter((source) => source.kind === "original")
			.map((source) => source.id),
	);
	const incidents: PublicIncident[] = [];
	for (const incident of registry.incidents) {
		const copy = authorizedCopy(incident, registry);
		if (!copy) continue;
		const { publicCopy, citations, risk } = copy;
		incidents.push({
			id: incident.id,
			title: publicCopy.title,
			summary: incident.summary,
			publishedOn: publicCopy.publishedOn,
			uncertainty: publicCopy.uncertainty,
			recommendedActions: publicCopy.recommendedActions.slice(),
			organizationIds: incident.organizationIds.slice(),
			sourceIds: Array.from(citations),
			verification: "verified",
			facts: incident.evidence
				.filter(
					({ sourceId, position }) =>
						position === "supports" && originals.has(sourceId),
				)
				.map(({ fact, sourceId }) => ({ fact, sourceId })),
			figures: incident.figures.map(
				({ unit, value, precision, scope, sourceId }) => ({
					unit,
					value,
					precision,
					sourceId,
					scope:
						scope.kind === "other"
							? { kind: scope.kind, name: scope.name }
							: { kind: scope.kind },
				}),
			),
			dataCategories: incident.risk.dataCategories.map(
				({ category, sourceId }) => ({ category, sourceId }),
			),
			risk,
		});
	}
	const organizationIds = new Set(
		incidents.flatMap((item) => item.organizationIds),
	);
	const sourceIds = new Set(incidents.flatMap((item) => item.sourceIds));
	return {
		incidents: incidents.sort((a, b) =>
			a.publishedOn === b.publishedOn
				? byId(a, b)
				: a.publishedOn > b.publishedOn
					? -1
					: 1,
		),
		organizations: registry.organizations
			.filter(({ id }) => organizationIds.has(id))
			.map(({ id, name, sector, country, ownership }) => ({
				id,
				name,
				sector,
				country,
				ownership,
			}))
			.sort(byId),
		sources: registry.sources
			.filter(({ id }) => sourceIds.has(id))
			.map(({ id, title, publisher, url, kind, publishedOn }) => ({
				id,
				title,
				publisher,
				url,
				kind,
				publishedOn,
			}))
			.sort(byId),
	};
}
