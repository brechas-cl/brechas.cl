import { expect, test } from "vitest";
import { assessRisk } from "../src/domain/risk";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import { incident, registry, sources } from "./fixtures/registry";

const [breach, localImpact] = incident.evidence;

test("a foreign organization can have a verified breach in Chile with undetermined risk", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, risk: { dataCategories: [], exposure: [] } }],
	});
	const [reviewed] = data.incidents;
	expect(verifyIncident(reviewed, data.sources)).toEqual({
		status: "verified",
		reason: "editor_confirmed",
	});
	expect(assessRisk(reviewed.risk)).toEqual({
		level: "undetermined",
		reasons: ["data_categories", "harm", "exposure"],
	});
});

test("original evidence alone cannot substitute for human review", () => {
	expect(
		verifyIncident({ ...incident, editorialReview: "pending" }, sources),
	).toEqual({ status: "in_review", reason: "pending_review" });
	expect(
		verifyIncident({ ...incident, editorialReview: "excluded" }, sources),
	).toEqual({ status: "excluded", reason: "editorial_decision" });
});

test.each(["report", "request"])(
	"a %s alone cannot substantiate a breach, even with editorial confirmation",
	(sourceId) => {
		const evidence = [{ ...breach, sourceId }, localImpact];
		expect(verifyIncident({ ...incident, evidence }, sources)).toEqual({
			status: "unverified",
			reason: "missing_original",
			fact: "personal_data_breach",
		});
	},
);

test("an information request does not contradict original findings", () => {
	const evidence = [
		...incident.evidence,
		{ ...breach, sourceId: "request", position: "refutes" as const },
	];
	expect(verifyIncident({ ...incident, evidence }, sources).status).toBe(
		"verified",
	);
});

test("a global count neither proves nor refutes impact in Chile", () => {
	const figures = [
		{ ...incident.figures[0], scope: { kind: "global" as const } },
	];
	const worldwide = { ...incident, figures };
	expect(verifyIncident({ ...worldwide, evidence: [breach] }, sources)).toEqual(
		{
			status: "unverified",
			reason: "missing_original",
			fact: "impact_in_chile",
		},
	);
	const evidence = [breach, { ...localImpact, position: "refutes" as const }];
	expect(verifyIncident({ ...worldwide, evidence }, sources)).toEqual({
		status: "excluded",
		reason: "refuted",
		fact: "impact_in_chile",
	});
});

test.each(["findings", "report"])(
	"conflicting %s require review regardless of source order",
	(sourceId) => {
		const evidence = [
			...incident.evidence,
			{ ...breach, position: "refutes" as const, sourceId },
		];
		for (const order of [evidence, evidence.toReversed()]) {
			expect(verifyIncident({ ...incident, evidence: order }, sources)).toEqual(
				{
					status: "in_review",
					reason: "conflict",
					fact: "personal_data_breach",
				},
			);
		}
	},
);
