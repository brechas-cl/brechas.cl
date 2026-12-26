import { classifyExposure } from "./risk";
import { factSchema, type Incident } from "./schemas/incident";
import type { Source } from "./schemas/source";

type Fact = Incident["evidence"][number]["fact"];

export type Verification =
	| { status: "excluded"; reason: "editorial_decision" }
	| { status: "in_review"; reason: "pending_review" }
	| { status: "in_review"; reason: "conflict"; fact: Fact }
	| { status: "excluded"; reason: "refuted"; fact: Fact }
	| { status: "unverified"; reason: "missing_original"; fact: Fact }
	| { status: "verified"; reason: "editor_confirmed" };

export function verifyIncident(
	incident: Incident,
	sources: Source[],
): Verification {
	if (incident.editorialReview === "excluded") {
		return { status: "excluded", reason: "editorial_decision" };
	}

	const kinds = new Map(sources.map(({ id, kind }) => [id, kind]));
	const statements = incident.evidence.filter(
		({ sourceId }) => kinds.get(sourceId) !== "information_request",
	);
	const facts = factSchema.options.map((fact) => {
		const evidence = statements.filter((entry) => entry.fact === fact);
		const positions = new Set(evidence.map(({ position }) => position));
		const original = evidence.find(
			({ sourceId }) => kinds.get(sourceId) === "original",
		);
		// Population and period are unknown. Flag a possible conflict for review;
		// never use a count as evidence of either fact.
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
	if (incident.editorialReview !== "confirmed") {
		return { status: "in_review", reason: "pending_review" };
	}
	return { status: "verified", reason: "editor_confirmed" };
}
