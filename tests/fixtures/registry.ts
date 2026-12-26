import type { Incident } from "../../src/domain/schemas/incident";
import type { Organization } from "../../src/domain/schemas/organization";
import type { Source } from "../../src/domain/schemas/source";
import { verifyIncident } from "../../src/domain/verification";

export const organization: Organization = {
	id: "synthetic-organization",
	name: "Synthetic organization",
	country: "Argentina",
	sector: "Services",
	ownership: "private",
};

export const original: Source = {
	id: "notice",
	title: "Synthetic incident notice",
	publisher: organization.name,
	publishedOn: "2026-01-12",
	documentVersion: 1,
	kind: "original",
	url: "https://synthetic.test/notice",
};

export const request: Source = {
	...original,
	id: "request",
	kind: "information_request",
	title: "Synthetic information request",
	publisher: "Synthetic regulator",
	url: "https://synthetic.test/request",
};

export const sources: Source[] = [
	original,
	{
		...original,
		id: "findings",
		title: "Synthetic findings on the impact in Chile",
		publisher: "Synthetic investigator",
		url: "https://synthetic.test/findings",
	},
	{
		...original,
		id: "report",
		kind: "secondary",
		title: "Synthetic coverage of the incident",
		publisher: "Synthetic news outlet",
		url: "https://synthetic.test/report",
	},
	request,
];

export const incident: Incident = {
	id: "synthetic-incident",
	organizationIds: [organization.id],
	summary: "Synthetic breach affecting account holders in Chile.",
	evidence: [
		{ fact: "personal_data_breach", position: "supports", sourceId: "notice" },
		{ fact: "impact_in_chile", position: "supports", sourceId: "findings" },
	],
	figures: [
		{
			unit: "records",
			value: 100,
			precision: "confirmed",
			scope: { kind: "unknown" },
			sourceId: "notice",
		},
	],
	risk: {
		dataCategories: [{ category: "account", sourceId: "notice" }],
		harm: {
			severity: "substantial",
			rationale: "Account holders may have to recover their accounts.",
			sourceId: "notice",
		},
		exposure: [
			{
				evidence: "possible_pathway",
				rationale: "Incorrect permissions could have given others access.",
				sourceId: "notice",
			},
		],
	},
	editorialReview: { decision: "pending" },
};

export const registry = {
	organizations: [organization],
	sources,
	incidents: [incident],
};

// Synthetic decisions only. Take the revision before making any changes.
export function syntheticReview(
	item: Incident,
	data: typeof registry,
	decision: "confirmed" | "excluded",
) {
	const review = {
		reviewer: "synthetic-editor",
		reviewedOn: "2026-01-20",
		rationale: "Synthetic assessment of both original sources.",
		revision: verifyIncident(item, data).review.revision,
	};
	return decision === "confirmed"
		? { decision, factsChecked: true as const, ...review }
		: { decision, ...review };
}

export const publicCopy = {
	title: "Synthetic account breach",
	publishedOn: "2026-01-22",
	uncertainty: "The number of people affected is unknown.",
	riskExplanation: "Account access may require a recovery procedure.",
	recommendedActions: ["Review recent account activity."],
};

// Only for synthetic test data. Pass parsed material, including public copy.
export function syntheticAuthorization(item: Incident, data: typeof registry) {
	const editorialReview = syntheticReview(item, data, "confirmed");
	const { revision } = editorialReview;
	return {
		...item,
		editorialReview,
		privacyReview: {
			decision: "approved",
			combinationRisk: "acceptable",
			publicSourcesChecked: true,
			reviewer: "synthetic-privacy",
			reviewedOn: "2026-01-21",
			rationale: "Synthetic combination assessment and link checks.",
			revision,
		},
		publicationDecision: {
			decision: "authorized",
			authorizedBy: "synthetic-publisher",
			authorizedOn: "2026-01-22",
			rationale: "Synthetic release of this version.",
			revision,
		},
	} as const;
}
