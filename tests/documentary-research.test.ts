import { expect, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import { assessRisk } from "../src/domain/risk";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
	syntheticReview,
} from "./fixtures/registry";

function investigate() {
	return registrySchema.parse({
		...registry,
		incidents: [
			{
				...incident,
				publicCopy: {
					...publicCopy,
					uncertainty: "Only an estimate is available for Chile.",
				},
				timeline: [
					{
						kind: "occurrence",
						claims: [{ date: "2025", sourceId: "notice" }],
					},
				],
				figures: [
					{ ...incident.figures[0], scope: { kind: "global" } },
					{
						unit: "people",
						value: 12,
						precision: "estimated",
						scope: { kind: "chile" },
						sourceId: "findings",
					},
				],
			},
		],
	});
}

test("a local estimate, a request and a report cannot replace first-hand evidence of local impact", () => {
	const data = investigate();
	const [item] = data.incidents;
	const [breach, impact] = item.evidence;
	item.evidence = [
		breach,
		{ ...impact, sourceId: "request" },
		{ ...impact, sourceId: "report" },
	];
	expect(verifyIncident(item, data)).toMatchObject({
		status: "unverified",
		reason: "missing_original",
		fact: "impact_in_chile",
	});
	item.evidence.push(impact);
	item.evidence[2].position = "refutes";
	expect(verifyIncident(item, data)).toMatchObject({
		status: "in_review",
		reason: "conflict",
		fact: "impact_in_chile",
	});
	item.evidence = [breach, { ...impact, position: "refutes" }];
	item.figures = [item.figures[0]];
	expect(verifyIncident(item, data)).toMatchObject({
		status: "excluded",
		reason: "refuted",
		fact: "impact_in_chile",
	});
	item.editorialReview = syntheticReview(item, data, "excluded");
	expect(verifyIncident(item, data).status).toBe("excluded");
	expect(projectPublicRegistry(data)).toEqual({
		incidents: [],
		sources: [],
		organizations: [],
	});
});

test("a combination risk can stop a verified case independently of the harm rating", () => {
	const data = investigate();
	const [item] = data.incidents;
	const approved = syntheticAuthorization(item, data);
	const { reviewer, reviewedOn, revision } = approved.privacyReview;
	data.incidents[0] = {
		...approved,
		privacyReview: {
			decision: "rejected",
			reviewer,
			reviewedOn,
			revision,
			rationale:
				"The combined sources could single out a member of the synthetic group.",
		},
	};
	expect(verifyIncident(data.incidents[0], data).status).toBe("verified");
	expect(assessRisk(item.risk).level).toBe("medium");
	expect(projectPublicRegistry(data)).toEqual({
		incidents: [],
		sources: [],
		organizations: [],
	});

	expect(assessRisk({ ...item.risk, exposure: [] })).toEqual({
		level: "undetermined",
		reasons: ["exposure"],
	});
});

test("separate facts, estimates and reporting dates are tied to the reviewed documents", () => {
	const data = investigate();
	const [item] = data.incidents;
	const approved = syntheticAuthorization(item, data);
	data.incidents[0] = approved;
	const [copy] = projectPublicRegistry(data).incidents;
	expect(copy.facts).toEqual([
		{ fact: "personal_data_breach", sourceId: "notice" },
		{ fact: "impact_in_chile", sourceId: "findings" },
	]);
	expect(copy.figures).toEqual(item.figures);
	expect(copy.timeline[0].claims[0].date).toBe("2025");
	expect(copy.publishedOn).toBe("2026-01-22");
	data.sources[0].documentVersion++;
	expect(verifyIncident(approved, data).review.decision).toBe("pending");
	expect(projectPublicRegistry(data).incidents).toEqual([]);
});
