import { describe, expect, it } from "vitest";
import {
	guideSchema,
	guidesSchema,
	projectPublicGuides,
} from "../src/domain/guides.ts";
import { guideFixture } from "./fixtures/guides.ts";

const guide = guideFixture();
const cutoff = guide.lastReviewedOn;
const situation = guide.situations[0];
const step = situation.steps[0];
const source = step.primarySources[0];
const change = guide.changes[0];
const related = { ...guide, path: "/guias/second-guide/" };
const linked = { ...guide, relatedPaths: [related.path] };
const withdrawn = { ...related, status: "withdrawn" };
const draft = {
	status: "draft",
	kind: "situation",
	dataCategories: [],
	title: "Draft guide",
	path: "/guias/draft/",
	scope: guide.scope,
	situations: guide.situations,
	relatedPaths: [],
	review: guide.review,
};

describe("guide content", () => {
	it("allows unassigned drafts but requires maintenance for current and withdrawn guides", () => {
		expect(
			projectPublicGuides([{ ...draft, review: undefined }], cutoff),
		).toEqual([]);
		for (const status of ["published", "withdrawn"]) {
			expect(() =>
				projectPublicGuides([{ ...guide, status, review: undefined }], cutoff),
			).toThrow();
		}
	});

	it.each([
		"/guides/test/",
		"/guias/Test/",
		"/guias/a/b/",
		"/guias/test",
		"/guias/../",
	])("rejects unstable path %s", (path) => {
		expect(guideSchema.safeParse({ ...guide, path }).success).toBe(false);
	});

	it.each([
		"http://training.example/manual",
		"https://user@training.example/manual",
		"https://training.example/manual?access_token=",
		"https://training.example/manual#signature=",
		"https://training.example/manual;sessionid=",
	])("rejects unsafe source URL %s", (url) => {
		const input = guideFixture();
		input.situations[0].steps[0].primarySources[0].url = url;
		expect(guideSchema.safeParse(input).success).toBe(false);
	});

	it.each([
		{ status: "pending" },
		{ kind: "data" },
		{ kind: "data", label: "Account" },
		{ label: "Account" },
		{ title: " " },
		{ scope: "" },
		{ situations: [] },
		{ situations: [situation, { ...situation, title: "Different topic" }] },
		{ situations: [{ ...situation, id: "1" }] },
		{ situations: [{ ...situation, id: "invalid#id" }] },
		{ situations: [{ ...situation, id: undefined }] },
		{ situations: [{ ...situation, steps: [] }] },
		{ review: { ...guide.review, backupRole: guide.review.ownerRole } },
		{ publishedOn: "2024-02-01" },
		{ lastReviewedOn: "2024-02-30" },
		{ review: { ...guide.review, nextReviewOn: guide.lastReviewedOn } },
		{ review: { ...guide.review, nextReviewOn: "2024-05-01" } },
		{ changes: [{ ...change, date: "2023-12-31" }] },
		{ changes: [{ ...change, date: "2024-02-01" }] },
		{ changes: [change, { ...change, date: "2024-01-02" }] },
		{ changes: [{ ...change, reason: "" }] },
		{ changes: [{ ...change, scope: "" }] },
	])("rejects incomplete or inconsistent content %#", (fields) => {
		expect(guideSchema.safeParse({ ...guide, ...fields }).success).toBe(false);
	});

	it.each([
		{ action: "" },
		{ appliesTo: "" },
		{ primarySources: [] },
		{ primarySources: [{ ...source, authority: "" }] },
		{ primarySources: [{ ...source, section: "" }] },
		{ primarySources: [{ ...source, checkedOn: "2024-02-01" }] },
		{ primarySources: [{ ...source, inlineLabel: "unknown phrase" }] },
		{
			appliesTo: "Read the manual before opening the manual",
			primarySources: [{ ...source, inlineLabel: "the manual" }],
		},
		{
			primarySources: [
				{ ...source, inlineLabel: "Participants" },
				{
					...source,
					url: "https://training.example/access",
					inlineLabel: "access",
				},
			],
		},
		{ primarySources: [source, { ...source, url: `${source.url}#start` }] },
	])("requires explicit support for every step %#", (fields) => {
		const steps = [step, { ...step, ...fields }];
		const situations = [situation, { ...situation, id: "second", steps }];
		expect(guideSchema.safeParse({ ...guide, situations }).success).toBe(false);
	});

	it("rejects extra fields at every level", () => {
		const levels = [guide, guide.review, change, situation, step, source];
		for (const target of levels) {
			const input = structuredClone({ guide, target });
			Object.assign(input.target, { notes: "Internal" });
			expect(() => projectPublicGuides([input.guide], cutoff)).toThrow(
				"Invalid guide collection or cutoff",
			);
		}
	});
});

describe("public guides", () => {
	it.each(["2023-12-31", "2024-01-30", "2024-02-30", "2024-01-31T23:59:59Z"])(
		"rejects premature publication or an invalid cutoff %s",
		(asOf) => {
			expect(() => projectPublicGuides([guide], asOf)).toThrow();
		},
	);

	it("does not renew or withdraw a guide automatically on its review deadline", () => {
		expect(projectPublicGuides([guide], "2024-05-01")[0].lastReviewedOn).toBe(
			cutoff,
		);
	});

	it("keeps only links to other published guides", () => {
		expect(
			projectPublicGuides([linked, related], cutoff)[0].relatedPaths,
		).toEqual([related.path]);
	});

	it.each([
		[guide, guide],
		[related, withdrawn],
		[linked],
		[linked, withdrawn],
		[{ ...guide, relatedPaths: [draft.path] }, draft],
		[{ ...guide, relatedPaths: [guide.path] }],
		[{ ...guide, relatedPaths: [related.path, related.path] }, related],
	])("rejects ambiguous or unavailable routes %#", (...guides) => {
		expect(guidesSchema.safeParse(guides).success).toBe(false);
		expect(() => projectPublicGuides(guides, cutoff)).toThrow();
	});

	it("does not infer publication from review dates", () => {
		expect(projectPublicGuides([], cutoff)).toEqual([]);
		expect(projectPublicGuides([draft, withdrawn], cutoff)).toEqual([]);
		expect(
			guideSchema.safeParse({ ...draft, status: "published" }).success,
		).toBe(false);
	});

	it("projects exactly the public fields at every level", () => {
		expect(
			projectPublicGuides([draft, guide, withdrawn], cutoff),
		).toStrictEqual([
			{
				kind: guide.kind,
				dataCategories: [],
				title: guide.title,
				path: guide.path,
				scope: guide.scope,
				situations: [
					{
						id: situation.id,
						title: situation.title,
						steps: [
							{
								action: step.action,
								appliesTo: step.appliesTo,
								primarySources: [
									{
										authority: source.authority,
										title: source.title,
										url: source.url,
										section: source.section,
									},
								],
							},
						],
					},
				],
				relatedPaths: [],
				publishedOn: guide.publishedOn,
				lastReviewedOn: guide.lastReviewedOn,
				changes: [
					{ date: change.date, reason: change.reason, scope: change.scope },
				],
			},
		]);
	});
});
