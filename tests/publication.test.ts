import { expect, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import { registrySchema } from "../src/domain/validation";
import { verifyIncident } from "../src/domain/verification";
import {
	incident,
	organization,
	publicCopy,
	registry,
	syntheticAuthorization,
	syntheticReview,
} from "./fixtures/registry";

function approvedCase() {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	return syntheticAuthorization(data.incidents[0], data);
}

function project(change: object) {
	return projectPublicRegistry(
		registrySchema.parse({ ...registry, ...change }),
	);
}

test("the public record contains only reviewed fields, attributed facts and linked records", () => {
	const data = registrySchema.parse({
		...registry,
		organizations: [organization, { ...organization, id: "unlinked" }],
		incidents: [
			{
				...incident,
				publicCopy,
				evidence: [
					...incident.evidence,
					{ ...incident.evidence[0], sourceId: "request" },
				],
				figures: [
					...incident.figures,
					{
						unit: "people",
						value: 10,
						precision: "estimated",
						sourceId: "findings",
						scope: { kind: "other", name: "Argentina" },
					},
				],
			},
		],
	});
	const approved = syntheticAuthorization(data.incidents[0], data);
	const result = project({ ...data, incidents: [approved] });
	expect(result).toStrictEqual({
		organizations: [
			{
				id: "synthetic-organization",
				name: "Synthetic organization",
				sector: "Services",
				country: "Argentina",
				ownership: "private",
			},
		],
		sources: [
			{
				id: "findings",
				title: "Synthetic findings on the impact in Chile",
				publisher: "Synthetic investigator",
				kind: "original",
				publishedOn: "2026-01-12",
				url: "https://synthetic.test/findings",
			},
			{
				id: "notice",
				title: "Synthetic incident notice",
				publisher: organization.name,
				kind: "original",
				publishedOn: "2026-01-12",
				url: "https://synthetic.test/notice",
			},
			{
				id: "request",
				title: "Synthetic information request",
				publisher: "Synthetic regulator",
				kind: "information_request",
				publishedOn: "2026-01-12",
				url: "https://synthetic.test/request",
			},
		],
		incidents: [
			{
				id: incident.id,
				title: publicCopy.title,
				summary: incident.summary,
				publishedOn: "2026-01-22",
				uncertainty: publicCopy.uncertainty,
				recommendedActions: ["Review recent account activity."],
				organizationIds: [organization.id],
				sourceIds: ["notice", "findings", "request"],
				verification: "verified",
				facts: [
					{ fact: "personal_data_breach", sourceId: "notice" },
					{ fact: "impact_in_chile", sourceId: "findings" },
				],
				figures: [
					{
						unit: "records",
						value: 100,
						precision: "confirmed",
						scope: { kind: "unknown" },
						sourceId: "notice",
					},
					{
						unit: "people",
						value: 10,
						precision: "estimated",
						scope: { kind: "other", name: "Argentina" },
						sourceId: "findings",
					},
				],
				dataCategories: [{ category: "account", sourceId: "notice" }],
				risk: {
					level: "medium",
					severity: "substantial",
					exposure: "possible",
					explanation: publicCopy.riskExplanation,
				},
			},
		],
	});
});

test("an undetermined risk is public with reason codes; a rating needs its own public explanation", () => {
	const copy = {
		...publicCopy,
		uncertainty: undefined,
		riskExplanation: undefined,
	};
	const data = registrySchema.parse({
		...registry,
		incidents: [
			{ ...incident, id: "unexplained", publicCopy: copy },
			{ ...incident, id: "no-copy" },
			{
				...incident,
				publicCopy: copy,
				risk: {
					dataCategories: [],
					exposure: [],
					unresolvedConflict: "Synthetic disagreement.",
				},
			},
		],
	});
	const { incidents } = project({
		incidents: data.incidents.map((item) => syntheticAuthorization(item, data)),
	});
	expect(incidents.map((item) => item.id)).toEqual([incident.id]);
	expect(incidents[0].risk).toStrictEqual({
		level: "undetermined",
		reasons: ["data_categories", "unresolved_conflict", "harm", "exposure"],
	});
	expect(incidents[0].verification).toBe("verified");
});

test("publication order and shared references remain deterministic; changing one document disables just its two cases", () => {
	const partner = { ...organization, id: "partner" };
	const data = registrySchema.parse({
		...registry,
		organizations: [organization, partner],
		incidents: [
			{ ...incident, id: "older", publicCopy },
			{
				...incident,
				id: "newer",
				organizationIds: [organization.id, partner.id],
				publicCopy: { ...publicCopy, publishedOn: "2026-01-23" },
			},
			{
				...incident,
				id: "independent",
				publicCopy,
				organizationIds: [partner.id],
				evidence: incident.evidence.map((item) => ({
					...item,
					sourceId: "findings",
				})),
				figures: [],
				risk: { dataCategories: [], exposure: [] },
			},
		],
	});
	const incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	const published = project({ ...data, incidents });
	expect(published.incidents.map((item) => item.id)).toEqual([
		"newer",
		"independent",
		"older",
	]);
	expect(published.organizations.map((item) => item.id)).toEqual([
		"partner",
		organization.id,
	]);
	expect(published.sources.map((item) => item.id)).toEqual([
		"findings",
		"notice",
	]);
	expect(
		project({
			...data,
			incidents: incidents.toReversed(),
			sources: data.sources.toReversed(),
		}),
	).toStrictEqual(published);
	const updated = registrySchema.parse({
		...data,
		incidents,
		sources: data.sources.map((item) =>
			item.id === "notice" ? { ...item, documentVersion: 2 } : item,
		),
	});
	const remaining = projectPublicRegistry(updated);
	expect(remaining.incidents.map((item) => item.id)).toEqual(["independent"]);
	expect(remaining.organizations.map((item) => item.id)).toEqual(["partner"]);
	expect(remaining.sources.map((item) => item.id)).toEqual(["findings"]);
	const renewed = syntheticAuthorization(updated.incidents[0], updated);
	expect(
		project({
			...updated,
			incidents: [renewed, ...incidents.slice(1)],
		}).incidents.map((item) => item.id),
	).toEqual(["independent", "older"]);
});

test("only verified cases with three affirmative decisions for the same revision qualify", () => {
	const approved = approvedCase();
	const { editorialReview, privacyReview, publicationDecision } = approved;
	const stale = "0".repeat(64);
	const pending = { decision: "pending" };
	expect(
		project({ incidents: [approved] }).incidents.map(({ id }) => id),
	).toEqual([incident.id]);
	for (const change of [
		{ editorialReview: pending },
		{ editorialReview: syntheticReview(approved, registry, "excluded") },
		{ editorialReview: { ...editorialReview, revision: stale } },
		{ privacyReview: undefined },
		{ privacyReview: pending },
		{
			privacyReview: {
				...syntheticReview(approved, registry, "excluded"),
				decision: "rejected",
			},
		},
		{ privacyReview: { ...privacyReview, revision: stale } },
		{ publicationDecision: undefined },
		{ publicationDecision: pending },
		{ publicationDecision: { ...publicationDecision, revision: stale } },
		{
			publicationDecision: {
				decision: "withdrawn",
				withdrawnBy: "synthetic-publisher",
				withdrawnOn: "2026-01-23",
				rationale: "Synthetic withdrawal.",
				revision: publicationDecision.revision,
			},
		},
	]) {
		expect(
			project({ incidents: [{ ...approved, ...change }] }).incidents,
		).toEqual([]);
	}
});

test("publication chronology runs from cited documents through both reviews to authorization and editorial publication", () => {
	const approved = approvedCase();
	const { editorialReview, privacyReview, publicationDecision } = approved;
	for (const change of [
		{ editorialReview: { ...editorialReview, reviewedOn: "2026-01-11" } },
		{ privacyReview: { ...privacyReview, reviewedOn: "2026-01-19" } },
		{
			publicationDecision: {
				...publicationDecision,
				authorizedOn: "2026-01-20",
			},
		},
		{
			publicationDecision: {
				...publicationDecision,
				authorizedOn: "2026-01-23",
			},
		},
	]) {
		expect(
			project({ incidents: [{ ...approved, ...change }] }).incidents,
		).toEqual([]);
	}
	const sameDay = {
		...approved,
		editorialReview: { ...editorialReview, reviewedOn: "2026-01-22" },
		privacyReview: { ...privacyReview, reviewedOn: "2026-01-22" },
	};
	expect(
		project({
			incidents: [sameDay],
			sources: registry.sources.map((source) =>
				source.id === "report"
					? { ...source, publishedOn: "2026-01-24" }
					: source,
			),
		}).incidents,
	).toHaveLength(1);
});

test("changing only a negative decision's status cannot approve a case", () => {
	const exclusion = syntheticReview(incident, registry, "excluded");
	const rejection = { ...exclusion, decision: "rejected" };
	const withdrawal = {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-23",
		rationale: "Synthetic withdrawal for reassessment.",
		revision: exclusion.revision,
	};
	const negative = {
		...incident,
		editorialReview: exclusion,
		privacyReview: rejection,
		publicationDecision: withdrawal,
	};
	function accepts(change: object) {
		return registrySchema.safeParse({
			...registry,
			incidents: [{ ...negative, ...change }],
		}).success;
	}
	expect(accepts({})).toBe(true);
	expect(
		accepts({ editorialReview: { ...exclusion, decision: "confirmed" } }),
	).toBe(false);
	expect(
		accepts({ privacyReview: { ...rejection, decision: "approved" } }),
	).toBe(false);
	expect(
		accepts({ publicationDecision: { ...withdrawal, decision: "authorized" } }),
	).toBe(false);
});

test("approvals need explicit checks, a valid role, date, revision and public justification", () => {
	const approved = approvedCase();
	const { privacyReview, publicationDecision } = approved;
	const invalidTrace = [
		{ revision: "" },
		{ rationale: " " },
		{ notes: "extra" },
	];
	for (const fields of [
		...invalidTrace,
		{ reviewer: " " },
		{ reviewedOn: "2026-02-30" },
		{ combinationRisk: undefined },
		{ combinationRisk: "unacceptable" },
		{ publicSourcesChecked: false },
		{ publicSourcesChecked: undefined },
	]) {
		expect(
			registrySchema.safeParse({
				...registry,
				incidents: [
					{ ...approved, privacyReview: { ...privacyReview, ...fields } },
				],
			}).success,
		).toBe(false);
	}
	for (const fields of [
		...invalidTrace,
		{ authorizedBy: undefined },
		{ authorizedOn: "2026-02-30" },
	]) {
		expect(
			registrySchema.safeParse({
				...registry,
				incidents: [
					{
						...approved,
						publicationDecision: { ...publicationDecision, ...fields },
					},
				],
			}).success,
		).toBe(false);
	}
});

test("even current affirmative decisions never override contradictions, refutations or missing evidence", () => {
	const [breach, impact] = incident.evidence;
	for (const evidence of [
		[breach, impact, { ...impact, sourceId: "report", position: "refutes" }],
		[breach, { ...impact, position: "refutes" }],
		[breach],
	]) {
		const data = registrySchema.parse({
			...registry,
			incidents: [{ ...incident, publicCopy, evidence }],
		});
		const approved = syntheticAuthorization(data.incidents[0], data);
		expect(verifyIncident(approved, data).review.decision).toBe("confirmed");
		expect(project({ incidents: [approved] }).incidents).toEqual([]);
	}
});

test("the material revision covers every public field but none of the decisions", () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	const approved = syntheticAuthorization(data.incidents[0], data);
	function verify(change: object) {
		const [item] = registrySchema.parse({
			...data,
			incidents: [{ ...approved, ...change }],
		}).incidents;
		return verifyIncident(item, data).review;
	}
	const current = {
		decision: "confirmed",
		revision: approved.editorialReview.revision,
	};
	expect(verify({})).toEqual(current);
	expect(
		verify({
			editorialReview: {
				...approved.editorialReview,
				reviewer: "another-editor",
			},
			privacyReview: {
				...approved.privacyReview,
				rationale: "Synthetic reassessment.",
			},
			publicationDecision: { decision: "pending" },
		}),
	).toEqual(current);
	for (const change of [
		{ title: "Another synthetic title" },
		{ publishedOn: "2026-01-23" },
		{ recommendedActions: ["Another synthetic action."] },
		{ uncertainty: "An additional uncertainty." },
		{ riskExplanation: "A new synthetic explanation." },
	]) {
		expect(verify({ publicCopy: { ...publicCopy, ...change } }).decision).toBe(
			"pending",
		);
	}
});
