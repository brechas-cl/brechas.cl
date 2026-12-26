import { expect, test } from "vitest";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import {
	incident,
	organization,
	original,
	registry,
	syntheticReview,
} from "./fixtures/registry";

test("an explicit pending decision gives the editor a revision, not confirmation", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, editorialReview: { decision: "pending" } }],
	});
	expect(verifyIncident(data.incidents[0], data)).toEqual({
		status: "in_review",
		reason: "pending_review",
		review: {
			decision: "pending",
			revision: expect.stringMatching(/^[\da-f]{64}$/),
		},
	});
});

test("a decision requires a complete, valid public review record", () => {
	const data = registrySchema.parse(registry);
	const review = syntheticReview(data.incidents[0], data, "confirmed");
	for (const editorialReview of [
		undefined,
		"confirmed",
		{ decision: "excluded" },
		{ ...review, decision: "pending" },
		{ ...review, reviewer: "" },
		{ ...review, reviewedOn: "2026-02-30" },
		{ ...review, rationale: "  " },
		{ ...review, revision: "not-a-revision" },
		{ ...review, notes: "extra" },
	]) {
		const result = registrySchema.safeParse({
			...data,
			incidents: [{ ...incident, editorialReview }],
		});
		expect(result.success).toBe(false);
	}
});

test("each cited document requires an explicit positive version number", () => {
	for (const documentVersion of [undefined, 0, 1.5]) {
		const result = registrySchema.safeParse({
			...registry,
			sources: registry.sources.map((source) => ({
				...source,
				documentVersion,
			})),
		});
		expect(result.success).toBe(false);
	}
});

test("editing a shared document without changing its ID or type invalidates just its dependents", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [
			incident,
			{ ...incident, id: "second-dependent" },
			{
				...incident,
				id: "independent",
				evidence: incident.evidence.map((entry) => ({
					...entry,
					sourceId: "findings",
				})),
				figures: [],
				risk: { dataCategories: [], exposure: [] },
			},
		],
	});
	const incidents = data.incidents.map((item) => ({
		...item,
		editorialReview: syntheticReview(item, data, "confirmed"),
	}));
	function decisions(change: Partial<typeof original>) {
		const updated = registrySchema.parse({
			...data,
			incidents,
			sources: data.sources
				.map((source) =>
					source.id === original.id ? { ...source, ...change } : source,
				)
				.toReversed(),
		});
		return updated.incidents.map(
			(item) => verifyIncident(item, updated).review.decision,
		);
	}
	expect(decisions({})).toEqual(["confirmed", "confirmed", "confirmed"]);
	expect(decisions({ title: "Amended notice" })).toEqual([
		"pending",
		"pending",
		"confirmed",
	]);
	expect(decisions({ documentVersion: 2 })).toEqual([
		"pending",
		"pending",
		"confirmed",
	]);
});

test.each(["confirmed", "excluded"] as const)(
	"the %s decision applies only to the reviewed version and needs human renewal",
	(decision) => {
		const data = registrySchema.parse(registry);
		const [item] = data.incidents;
		const editorialReview = syntheticReview(item, data, decision);
		const current = registrySchema.parse({
			...data,
			incidents: [{ ...item, editorialReview }],
		});
		const status = decision === "confirmed" ? "verified" : "excluded";
		expect(current.incidents[0].editorialReview).toEqual(editorialReview);
		expect(verifyIncident(current.incidents[0], current)).toMatchObject({
			status,
			review: { decision, revision: editorialReview.revision },
		});

		const changed = registrySchema.parse({
			...current,
			incidents: [
				{ ...current.incidents[0], summary: "A revised conclusion." },
			],
		});
		const [updated] = changed.incidents;
		const stale = verifyIncident(updated, changed);
		expect(stale).toMatchObject({
			status: "in_review",
			reason: "pending_review",
			review: { decision: "pending" },
		});
		expect(stale.review.revision).not.toBe(editorialReview.revision);
		expect(updated.editorialReview).toEqual(editorialReview);

		const renewed = registrySchema.parse({
			...changed,
			incidents: [
				{
					...updated,
					editorialReview: {
						...editorialReview,
						reviewer: "synthetic-review-team",
						reviewedOn: "2026-01-22",
						rationale: "Rechecked the new conclusion against the findings.",
						revision: stale.review.revision,
					},
				},
			],
		});
		expect(verifyIncident(renewed.incidents[0], renewed)).toMatchObject({
			status,
			review: { decision, revision: stale.review.revision },
		});
	},
);

test("a stale exclusion cannot override new conflicting evidence", () => {
	const data = registrySchema.parse(registry);
	const editorialReview = syntheticReview(data.incidents[0], data, "excluded");
	const evidence = [
		{ ...incident.evidence[0], position: "refutes" },
		incident.evidence[1],
	];
	const changed = registrySchema.parse({
		...data,
		incidents: [{ ...incident, evidence, editorialReview }],
	});
	expect(verifyIncident(changed.incidents[0], changed)).toMatchObject({
		status: "in_review",
		reason: "conflict",
		fact: "personal_data_breach",
		review: { decision: "pending" },
	});
});

test("changes to either fact, figures, geography or risk invalidate the review even if the outcome could stay the same", () => {
	const data = registrySchema.parse(registry);
	const [item] = data.incidents;
	const editorialReview = syntheticReview(item, data, "confirmed");
	const {
		evidence: [breach, impact],
		figures: [count],
		risk,
	} = item;
	const [observation] = risk.exposure;
	const changes = {
		breach: { evidence: [{ ...breach, sourceId: "findings" }, impact] },
		impact: { evidence: [breach, { ...impact, sourceId: "notice" }] },
		count: { figures: [{ ...count, value: 101 }] },
		territory: { figures: [{ ...count, scope: { kind: "chile" } }] },
		category: {
			risk: {
				...risk,
				dataCategories: [{ category: "contact", sourceId: "notice" }],
			},
		},
		harm: {
			risk: {
				...risk,
				harm: { ...risk.harm, rationale: "A different consequence." },
			},
		},
		exposure: {
			risk: {
				...risk,
				exposure: [{ ...observation, rationale: "A new pathway." }],
			},
		},
		scenario: {
			risk: { ...risk, exposure: [{ ...observation, otherScenario: true }] },
		},
		conflict: { risk: { ...risk, unresolvedConflict: "Different estimates." } },
	};
	for (const [name, change] of Object.entries(changes)) {
		const updated = registrySchema.parse({
			...data,
			incidents: [{ ...item, ...change, editorialReview }],
		});
		expect(
			verifyIncident(updated.incidents[0], updated).review.decision,
			name,
		).toBe("pending");
	}
});

test("figures and each risk factor bind sources even when neither fact cites them", () => {
	const citations = ["count", "category", "harm", "exposure"].map((id) => ({
		...original,
		id,
		url: `https://synthetic.test/${id}`,
	}));
	const data = registrySchema.parse({
		...registry,
		sources: [...registry.sources, ...citations],
		incidents: [
			{
				...incident,
				figures: [{ ...incident.figures[0], sourceId: "count" }],
				risk: {
					dataCategories: [{ category: "contact", sourceId: "category" }],
					harm: { ...incident.risk.harm, sourceId: "harm" },
					exposure: [{ ...incident.risk.exposure[0], sourceId: "exposure" }],
				},
			},
		],
	});
	const [item] = data.incidents;
	const editorialReview = syntheticReview(item, data, "confirmed");
	for (const { id } of citations) {
		const updated = registrySchema.parse({
			...data,
			incidents: [{ ...item, editorialReview }],
			sources: data.sources.map((source) =>
				source.id === id
					? { ...source, publisher: "Revised publisher" }
					: source,
			),
		});
		expect(
			verifyIncident(updated.incidents[0], updated).review.decision,
			id,
		).toBe("pending");
	}
});

test("only organizations named in the incident affect the decision", () => {
	const data = registrySchema.parse(registry);
	const editorialReview = syntheticReview(data.incidents[0], data, "confirmed");
	const other = { ...organization, id: "other-organization" };
	function evaluate(organizations: typeof registry.organizations) {
		const updated = registrySchema.parse({
			...data,
			incidents: [{ ...incident, editorialReview }],
			organizations,
		});
		return verifyIncident(updated.incidents[0], updated).review.decision;
	}
	expect(evaluate([other, organization])).toBe("confirmed");
	expect(evaluate([organization, { ...other, country: "Chile" }])).toBe(
		"confirmed",
	);
	expect(evaluate([other, { ...organization, country: "Chile" }])).toBe(
		"pending",
	);
});
