import { hash } from "node:crypto";
import { classifyExposure } from "./risk.ts";
import { factSchema, type Incident } from "./schemas/incident.ts";
import type { Organization } from "./schemas/organization";
import type { Source } from "./schemas/source";

type Fact = Incident["evidence"][number]["fact"];
type Decision = Incident["editorialReview"]["decision"];

type Finding =
	| { status: "excluded"; reason: "editorial_decision" }
	| { status: "in_review"; reason: "pending_review" }
	| { status: "in_review"; reason: "conflict"; fact: Fact }
	| { status: "excluded"; reason: "refuted"; fact: Fact }
	| { status: "unverified"; reason: "missing_original"; fact: Fact }
	| { status: "verified"; reason: "editor_confirmed" };

export type Verification = Finding & {
	review: { revision: string; decision: Decision };
};

export function citedSourceIds(incident: Incident) {
	const { dataCategories, exposure, harm } = incident.risk;
	const citations = [
		...incident.evidence,
		...incident.figures,
		...dataCategories,
		...exposure,
	];
	const sourceIds = new Set(citations.map(({ sourceId }) => sourceId));
	if (harm) sourceIds.add(harm.sourceId);
	for (const event of incident.timeline ?? []) {
		for (const claim of event.claims) sourceIds.add(claim.sourceId);
	}
	for (const response of incident.responses ?? [])
		sourceIds.add(response.sourceId);
	for (const action of incident.proceedings ?? [])
		sourceIds.add(action.sourceId);
	return sourceIds;
}

export function verifyIncident(
	incident: Incident,
	registry: { sources: Source[]; organizations: Organization[] },
): Verification {
	const {
		editorialReview,
		privacyReview: _privacy,
		publicationDecision: _publication,
		...material
	} = incident;
	const organizations = new Map(
		registry.organizations.map((org) => [org.id, org]),
	);
	const sources = new Map(
		registry.sources.map((source) => [source.id, source]),
	);
	const sourceIds = citedSourceIds(incident);
	const revision = hash(
		"sha256",
		JSON.stringify({
			format: 3,
			incident: material,
			organizations: incident.organizationIds.map((id) =>
				organizations.get(id),
			),
			sources: Array.from(sourceIds, (id) => sources.get(id)),
		}),
	);
	const decision =
		editorialReview.decision !== "pending" &&
		editorialReview.revision === revision
			? editorialReview.decision
			: "pending";
	return {
		...evaluateEvidence(incident, sources, decision),
		review: { revision, decision },
	};
}

function evaluateEvidence(
	incident: Incident,
	sources: Map<string, Source>,
	decision: Decision,
): Finding {
	if (decision === "excluded") {
		return { status: "excluded", reason: "editorial_decision" };
	}

	const statements = incident.evidence.filter(
		({ sourceId }) => sources.get(sourceId)?.kind !== "information_request",
	);
	const facts = factSchema.options.map((fact) => {
		const evidence = statements.filter((entry) => entry.fact === fact);
		const positions = new Set(evidence.map(({ position }) => position));
		const original = evidence.find(
			({ sourceId }) => sources.get(sourceId)?.kind === "original",
		);
		const conflictingCount =
			fact === "impact_in_chile" &&
			incident.figures.some(
				({ unit, precision, scope, value }) =>
					unit === "people" &&
					precision === "confirmed" &&
					scope.kind === "chile" &&
					positions.has(value === 0 ? "supports" : "refutes"),
			);
		const conflictingDenial =
			fact === "personal_data_breach" &&
			positions.has("refutes") &&
			(classifyExposure(incident.risk.exposure) === "confirmed" ||
				statements.some(
					(entry) =>
						entry.fact === "impact_in_chile" && entry.position === "supports",
				));
		return {
			fact,
			conflict: positions.size > 1 || conflictingCount || conflictingDenial,
			position: original?.position,
		};
	});

	const conflict = facts.find((item) => item.conflict);
	if (conflict)
		return { status: "in_review", reason: "conflict", fact: conflict.fact };
	const refuted = facts.find((item) => item.position === "refutes");
	if (refuted)
		return { status: "excluded", reason: "refuted", fact: refuted.fact };
	const missing = facts.find((item) => !item.position);
	if (missing)
		return {
			status: "unverified",
			reason: "missing_original",
			fact: missing.fact,
		};
	if (decision !== "confirmed") {
		return { status: "in_review", reason: "pending_review" };
	}
	return { status: "verified", reason: "editor_confirmed" };
}
