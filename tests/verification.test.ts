import { expect, test } from "vitest";
import { assessRisk } from "../src/domain/risk";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import { incident, registry, syntheticReview } from "./fixtures/registry";

// Exercise evidence precedence with a current decision on each synthetic case.
function reviewedFinding(
	item: typeof incident,
	decision: "confirmed" | "excluded" = "confirmed",
) {
	const data = registrySchema.parse({ ...registry, incidents: [item] });
	const [parsed] = data.incidents;
	const editorialReview = syntheticReview(parsed, data, decision);
	const { review, ...finding } = verifyIncident(
		{ ...parsed, editorialReview },
		data,
	);
	expect(review.decision).toBe(decision);
	return finding;
}

const [breach, localImpact] = incident.evidence;
const localCount = {
	unit: "people",
	value: 0,
	precision: "confirmed",
	scope: { kind: "chile" },
	sourceId: "notice",
} as const;

test("a foreign organization can have a verified breach in Chile with undetermined risk", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, risk: { dataCategories: [], exposure: [] } }],
	});
	const [reviewed] = data.incidents;
	expect(reviewedFinding(reviewed)).toEqual({
		status: "verified",
		reason: "editor_confirmed",
	});
	expect(assessRisk(reviewed.risk)).toEqual({
		level: "undetermined",
		reasons: ["data_categories", "harm", "exposure"],
	});
});

test("original evidence alone cannot substitute for human review", () => {
	const data = registrySchema.parse(registry);
	expect(verifyIncident(data.incidents[0], data)).toMatchObject({
		status: "in_review",
		reason: "pending_review",
	});
	expect(reviewedFinding(incident, "excluded")).toEqual({
		status: "excluded",
		reason: "editorial_decision",
	});
});

test.each(["report", "request"])(
	"a %s alone cannot substantiate a breach, even with editorial confirmation",
	(sourceId) => {
		const evidence = [{ ...breach, sourceId }, localImpact];
		expect(reviewedFinding({ ...incident, evidence })).toEqual({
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
	expect(reviewedFinding({ ...incident, evidence }).status).toBe("verified");
});

test("a firsthand breach notice cannot make a quoted report of local impact original", () => {
	const evidence = [breach, { ...localImpact, sourceId: "report" }];
	expect(reviewedFinding({ ...incident, evidence })).toEqual({
		status: "unverified",
		reason: "missing_original",
		fact: "impact_in_chile",
	});
});

test.each(["findings", "report"])(
	"a %s account of local impact conflicts with a breach denial in either order",
	(sourceId) => {
		const denial = { ...breach, position: "refutes" as const };
		const evidence = [denial, { ...localImpact, sourceId }];
		for (const order of [evidence, evidence.toReversed()]) {
			expect(reviewedFinding({ ...incident, evidence: order })).toEqual({
				status: "in_review",
				reason: "conflict",
				fact: "personal_data_breach",
			});
		}
	},
);

test("a request and a count cannot establish the breach against a denial", () => {
	const evidence = [
		{ ...breach, position: "refutes" as const },
		{ ...localImpact, sourceId: "request" },
	];
	const figures = [{ ...localCount, value: 1 }];
	expect(reviewedFinding({ ...incident, evidence, figures })).toEqual({
		status: "excluded",
		reason: "refuted",
		fact: "personal_data_breach",
	});
});

test("confirmed exposure flags a denial but cannot establish a breach", () => {
	const risk = {
		...incident.risk,
		exposure: [
			{
				evidence: "access",
				rationale: "Unauthorized access to account data was confirmed.",
				sourceId: "findings",
			},
		],
	};
	const denial = { ...breach, position: "refutes" as const };
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, evidence: [denial], risk }],
	});
	const [reviewed] = data.incidents;
	expect(reviewedFinding(reviewed)).toEqual({
		status: "in_review",
		reason: "conflict",
		fact: "personal_data_breach",
	});
	expect(reviewedFinding({ ...reviewed, evidence: [localImpact] })).toEqual({
		status: "unverified",
		reason: "missing_original",
		fact: "personal_data_breach",
	});
	expect(reviewedFinding({ ...incident, evidence: [denial] })).toEqual({
		status: "excluded",
		reason: "refuted",
		fact: "personal_data_breach",
	});
});

test("exposure in another scenario flags a denial without raising individual risk", () => {
	const possible = {
		evidence: "possible_pathway",
		rationale: "Health data may have been accessible.",
		sourceId: "findings",
	};
	const confirmed = {
		evidence: "actual_harm",
		rationale: "A separate group received unsolicited messages.",
		sourceId: "findings",
		otherScenario: true,
	};
	for (const exposure of [
		[possible, confirmed],
		[confirmed, possible],
		[confirmed],
	]) {
		const risk = {
			dataCategories: [{ category: "health", sourceId: "findings" }],
			harm: {
				severity: "severe",
				rationale: "Disclosure could cause lasting discrimination.",
				sourceId: "findings",
			},
			exposure,
		};
		const evidence = [{ ...breach, position: "refutes" }];
		const data = registrySchema.parse({
			...registry,
			incidents: [{ ...incident, evidence, figures: [], risk }],
		});
		const [reviewed] = data.incidents;
		expect(reviewedFinding(reviewed)).toEqual({
			status: "in_review",
			reason: "conflict",
			fact: "personal_data_breach",
		});
		expect(assessRisk(reviewed.risk).level).toBe(
			exposure.includes(possible) ? "high" : "undetermined",
		);
	}
});

test("a global count neither proves nor refutes impact in Chile", () => {
	const figures = [
		{ ...incident.figures[0], scope: { kind: "global" as const } },
	];
	const worldwide = { ...incident, figures };
	expect(reviewedFinding({ ...worldwide, evidence: [breach] })).toEqual({
		status: "unverified",
		reason: "missing_original",
		fact: "impact_in_chile",
	});
	const evidence = [breach, { ...localImpact, position: "refutes" as const }];
	expect(reviewedFinding({ ...worldwide, evidence })).toEqual({
		status: "excluded",
		reason: "refuted",
		fact: "impact_in_chile",
	});
});

test.each([
	{ value: 0, position: "supports", sourceId: "findings" },
	{ value: 0, position: "supports", sourceId: "notice" },
	{ value: 0, position: "supports", sourceId: "report" },
	{ value: 1, position: "refutes", sourceId: "findings" },
] as const)(
	"a confirmed count of $value people in Chile conflicts when $sourceId $position local impact",
	({ value, position, sourceId }) => {
		const evidence = [breach, { ...localImpact, position, sourceId }];
		const figures = [incident.figures[0], { ...localCount, value }];
		for (const order of [evidence, evidence.toReversed()]) {
			const data = registrySchema.parse({
				...registry,
				incidents: [{ ...incident, evidence: order, figures }],
			});
			const [reviewed] = data.incidents;
			expect(reviewedFinding(reviewed)).toEqual({
				status: "in_review",
				reason: "conflict",
				fact: "impact_in_chile",
			});
			expect(assessRisk(reviewed.risk)).toEqual(assessRisk(incident.risk));
		}
	},
);

test.each([
	{ figures: [] },
	{ figures: [{ ...localCount, value: 1 }] },
	{ figures: [{ ...localCount, unit: "records" }] },
	{ figures: [{ ...localCount, precision: "estimated" }] },
	{ figures: [{ ...localCount, scope: { kind: "global" } }] },
	{ figures: [{ ...localCount, scope: { kind: "unknown" } }] },
	{
		figures: [
			{ ...localCount, scope: { kind: "other", name: "Latin America" } },
		],
	},
])("no contradiction with documented local impact: $figures", ({ figures }) => {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, figures }],
	});
	expect(reviewedFinding(data.incidents[0]).status).toBe("verified");
});

test.each([
	{ value: 0, present: breach, missing: localImpact },
	{ value: 1, present: breach, missing: localImpact },
	{ value: 1, present: localImpact, missing: breach },
])(
	"$value people cannot replace evidence of $missing.fact",
	({ value, present, missing }) => {
		const figures = [{ ...localCount, value }];
		const evidence = [present, { ...missing, sourceId: "request" }];
		expect(reviewedFinding({ ...incident, evidence, figures })).toEqual({
			status: "unverified",
			reason: "missing_original",
			fact: missing.fact,
		});
	},
);

test("secondary evidence disputing local impact requires review even without counts", () => {
	const evidence = [
		...incident.evidence,
		{ ...localImpact, position: "refutes" as const, sourceId: "report" },
	];
	for (const order of [evidence, evidence.toReversed()]) {
		expect(
			reviewedFinding({ ...incident, figures: [], evidence: order }),
		).toEqual({
			status: "in_review",
			reason: "conflict",
			fact: "impact_in_chile",
		});
	}
});

test.each(["findings", "report"])(
	"conflicting %s require review regardless of source order",
	(sourceId) => {
		const evidence = [
			...incident.evidence,
			{ ...breach, position: "refutes" as const, sourceId },
		];
		for (const order of [evidence, evidence.toReversed()]) {
			expect(reviewedFinding({ ...incident, evidence: order })).toEqual({
				status: "in_review",
				reason: "conflict",
				fact: "personal_data_breach",
			});
		}
	},
);
