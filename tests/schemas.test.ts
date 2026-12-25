import { expect, test } from "vitest";
import { incidentSchema } from "../src/domain/schemas/incident";
import { organizationSchema } from "../src/domain/schemas/organization";
import { sourceSchema } from "../src/domain/schemas/source";
import { incident, organization, original } from "./fixtures/registry";

test.each([
	{ publishedOn: undefined },
	{ publishedOn: "2026-02-29" },
	{ publisher: "  " },
	{ publisher: "\u200B" },
	{ title: "\u200B \u200B" },
	{ title: "\u2800" },
	{ title: "\uFFF9" },
	{ url: "not a URL" },
	{ url: "file:///notice" },
	{ url: "https:/synthetic.test/notice" },
])(
	"a public citation requires a date, publisher and web address: %o",
	(fields) => {
		expect(sourceSchema.safeParse({ ...original, ...fields }).success).toBe(
			false,
		);
	},
);

test.each([
	"https://user@synthetic.test/notice",
	"https://:synthetic@synthetic.test/notice",
	"https://synthetic.test/notice?access_token=synthetic",
	"https://synthetic.test/notice?id=1;access_token=synthetic",
	"https://synthetic.test/notice?oauth_token=synthetic",
	"https://synthetic.test/notice?api_token=synthetic",
	"https://synthetic.test/notice?private_token=synthetic",
	"https://synthetic.test/notice#/?private_token=synthetic",
	"https://synthetic.test/notice#/read?X-API-Key=synthetic",
	"https://synthetic.test/notice#Token=synthetic",
	"https://synthetic.test/notice?AuTh=synthetic",
	"https://synthetic.test/notice?Authorization=synthetic",
	"https://synthetic.test/notice?X-Auth-Token=synthetic",
	"https://synthetic.test/notice#/read?SAMLResponse=synthetic",
	"https://synthetic.test/notice?client_secret=synthetic",
	"https://synthetic.test/notice?%41PI%2DKey=synthetic",
	"https://synthetic.test/notice?X-Amz-Signature=synthetic",
	"https://synthetic.test/notice?x-goog-credential=synthetic",
	"https://synthetic.test/notice?expires=1&SiG=synthetic",
	"https://synthetic.test/notice?Signature=synthetic",
	"https://synthetic.test/notice#/documents/2?refresh_token=synthetic",
	"https://synthetic.test/notice#!/read?%70AsSwOrd=synthetic",
	"https://synthetic.test/notice#/read?id=2&ID%5ftoken=synthetic",
	"https://synthetic.test/notice#?sessionId=synthetic",
	"https://synthetic.test/notice?PHPSESSID=synthetic",
	"https://synthetic.test/notice?JSESSIONID=synthetic",
	"https://synthetic.test/notice;jsessionid=synthetic",
	"https://synthetic.test/notice;jsessionid=synthetic/../notice",
	"https://synthetic.test/notice;jsessionid=synthetic/%2E%2E/notice",
	"https://synthetic.test/docs;v=1;%4ASessionId=synthetic/notice",
	"https://synthetic.test/#/read;jsessionid=synthetic",
])(
	"rejects access details without including the citation in errors (case %#)",
	(url) => {
		const result = sourceSchema.safeParse({ ...original, url });
		expect(result.success).toBe(false);
		expect(result.error?.message.includes(url)).toBe(false);
	},
);

test("a rejected parameter value is absent even on its own in validation errors", () => {
	const marker = "synthetic-private-marker";
	const url = `${original.url}#/read?access_token=${marker}`;
	const result = sourceSchema.safeParse({ ...original, url });
	expect(result.success).toBe(false);
	expect(result.error?.message.includes(marker)).toBe(false);
});

test("rejects unexpected fields, including a manually assigned risk level", () => {
	expect(
		organizationSchema.safeParse({ ...organization, extra: true }).success,
	).toBe(false);
	expect(
		sourceSchema.safeParse({ ...original, attachment: true }).success,
	).toBe(false);
	expect(incidentSchema.safeParse({ ...incident, sample: true }).success).toBe(
		false,
	);
	expect(
		incidentSchema.safeParse({
			...incident,
			risk: { ...incident.risk, level: "low" },
		}).success,
	).toBe(false);
});

test("counts must be attributed, nonnegative whole numbers", () => {
	const [figure] = incident.figures;
	for (const fields of [
		{ value: -1 },
		{ value: 1.5 },
		{ sourceId: undefined },
		{ precision: undefined },
	]) {
		expect(
			incidentSchema.safeParse({
				...incident,
				figures: [{ ...figure, ...fields }],
			}).success,
		).toBe(false);
	}
});

test.each([
	undefined,
	{ kind: "other" },
	{ kind: "other", name: " " },
	{ kind: "other", name: "Chile" },
	{ kind: "other", name: " chILE " },
	{ kind: "other", name: "Chile\u200B" },
	{ kind: "other", name: "Chi\uFFF9le" },
	{ kind: "other", name: "Chile\u2800" },
	{ kind: "other", name: "Chile ⓘ" },
	{ kind: "other", name: "CL℠" },
	{ kind: "other", name: "ＣＨＬ" },
	{ kind: "other", name: "ＣＨＬ ⓘ" },
	{ kind: "other", name: "Chile\u0085" },
	{ kind: "other", name: "CL\u0000" },
	{ kind: "other", name: "\u200B" },
	{ kind: "other", name: "República de Chile" },
	{ kind: "other", name: "Repu\u200B\u0301blica de Chile" },
	{ kind: "other", name: "CL" },
	{ kind: "other", name: "CHL" },
	{ kind: "global", name: "Chile" },
])("rejects missing or ambiguous geographic scope: %o", (scope) => {
	const figures = [{ ...incident.figures[0], scope }];
	expect(incidentSchema.safeParse({ ...incident, figures }).success).toBe(
		false,
	);
});

test("both risk axes require an explanation and containment must refer to a pathway", () => {
	const { risk } = incident;
	for (const fields of [
		{ harm: { ...risk.harm, rationale: " " } },
		{ harm: { ...risk.harm, rationale: "\u200B" } },
		{ harm: { ...risk.harm, rationale: "\u2800" } },
		{ exposure: [{ ...risk.exposure[0], rationale: "\uFFF9" }] },
		{ exposure: [{ ...risk.exposure[0], rationale: "\u200B" }] },
		{ exposure: [{ ...risk.exposure[0], rationale: undefined }] },
		{ exposure: [{ ...risk.exposure[0], evidence: "effective_containment" }] },
		{
			exposure: [
				{ evidence: "contained_pathway", sourceId: "notice", rationale: " " },
			],
		},
	]) {
		expect(
			incidentSchema.safeParse({ ...incident, risk: { ...risk, ...fields } })
				.success,
		).toBe(false);
	}
});
