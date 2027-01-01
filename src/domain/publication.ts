import type { CardV1 } from "../registry/card-v1.mts";
import { assessRisk, classifyExposure, type RiskAssessment } from "./risk.ts";
import type { Incident } from "./schemas/incident.ts";
import type { Organization } from "./schemas/organization.ts";
import type { Source } from "./schemas/source.ts";
import type { Registry } from "./validation.ts";
import { citedSourceIds, verifyIncident } from "./verification.ts";

export type PublicOrganization = Pick<
	Organization,
	"id" | "name" | "sector" | "country"
> &
	Partial<Pick<Organization, "ownership">>;
export type PublicSource = Pick<
	Source,
	"id" | "title" | "publisher" | "url" | "publishedOn" | "kind"
>;
export type PublicRisk =
	| Extract<RiskAssessment, { level: "undetermined" }>
	| (Exclude<RiskAssessment, { level: "undetermined" }> & {
			harmSourceId: string;
			exposureSourceIds: string[];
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
	figures: (Omit<Incident["figures"][number], "unit"> & {
		unit: NonNullable<CardV1["figures"]>[number]["unit"];
	})[];
	dataCategories: (Pick<
		NonNullable<CardV1["dataCategories"]>[number],
		"category" | "type" | "sourceId"
	> & {
		status?: "confirmed" | "possible";
	})[];
	risk: PublicRisk;
	timeline: NonNullable<Incident["timeline"]>;
	responses: NonNullable<Incident["responses"]>;
	proceedings: NonNullable<Incident["proceedings"]>;
	changes: NonNullable<Incident["changes"]>;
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
	if (!publicCopy.riskExplanation || !incident.risk.harm) return;
	const { level, severity, exposure } = assessment;
	const exposureSourceIds = new Set<string>();
	for (const observation of incident.risk.exposure) {
		if (
			!observation.otherScenario &&
			classifyExposure([observation]) === exposure
		)
			exposureSourceIds.add(observation.sourceId);
	}
	return {
		publicCopy,
		citations,
		risk: {
			level,
			severity,
			harmSourceId: incident.risk.harm.sourceId,
			exposure,
			exposureSourceIds: Array.from(exposureSourceIds),
			explanation: publicCopy.riskExplanation,
		},
	};
}

export function byId(a: { id: string }, b: { id: string }) {
	return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function newestFirst(a: PublicIncident, b: PublicIncident) {
	if (a.publishedOn === b.publishedOn) return byId(a, b);
	return a.publishedOn > b.publishedOn ? -1 : 1;
}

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
			timeline: (incident.timeline ?? []).map(({ kind, claims, disputed }) => ({
				kind,
				disputed,
				claims: claims.map(({ sourceId, date, approximate }) => ({
					sourceId,
					date,
					approximate,
				})),
			})),
			responses: (incident.responses ?? []).map(
				({ organizationId, sourceId, date, approximate, kind, detail }) => ({
					organizationId,
					sourceId,
					date,
					approximate,
					kind,
					detail,
				}),
			),
			proceedings: (incident.proceedings ?? []).map(
				({
					id,
					authority,
					sourceId,
					date,
					approximate,
					kind,
					status,
					detail,
					relatedId,
				}) => ({
					id,
					authority,
					sourceId,
					date,
					approximate,
					kind,
					status,
					detail,
					relatedId,
				}),
			),
			changes: (incident.changes ?? []).map(
				({ date, kind, reason, scope }) => ({ date, kind, reason, scope }),
			),
			risk,
		});
	}
	const organizationIds = new Set(
		incidents.flatMap((item) => item.organizationIds),
	);
	const sourceIds = new Set(incidents.flatMap((item) => item.sourceIds));
	return {
		incidents: incidents.sort(newestFirst),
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
