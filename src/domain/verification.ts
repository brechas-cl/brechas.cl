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
	const facts = factSchema.options.map((fact) => {
		const evidence = incident.evidence.filter((entry) => entry.fact === fact);
		const positions = new Set(
			evidence
				.filter(({ sourceId }) => kinds.get(sourceId) !== "information_request")
				.map(({ position }) => position),
		);
		const original = evidence.find(
			({ sourceId }) => kinds.get(sourceId) === "original",
		);
		return { fact, conflict: positions.size > 1, position: original?.position };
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
