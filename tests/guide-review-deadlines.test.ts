import { expect, test } from "vitest";
import {
	guideReviewDeadlines,
	projectPublicGuides,
} from "../src/domain/guides.ts";
import { guideFixture } from "./fixtures/guides.ts";

test.each([
	["2024-04-22", "current", 8],
	["2024-04-23", "upcoming", 7],
	["2024-04-30", "upcoming", 0],
	["2024-05-01", "overdue", -1],
	["2024-05-03", "overdue", -3],
] as const)(
	"classifies a review due on April 30 as of %s",
	(asOf, status, daysLeft) => {
		const guide = guideFixture();
		expect(guideReviewDeadlines([guide], asOf)).toEqual([
			{ path: guide.path, status, daysLeft },
		]);
	},
);

test("counts leap days and leaves the published history unchanged across repeated checks", () => {
	const guide = guideFixture();
	guide.review.nextReviewOn = "2024-03-01";
	const input = [guide];
	const original = structuredClone(input);
	const before = projectPublicGuides(input, "2024-02-28");
	expect(guideReviewDeadlines(input, "2024-02-28")[0].daysLeft).toBe(2);
	const overdue = guideReviewDeadlines(input, "2024-03-02");
	expect(guideReviewDeadlines(input, "2024-03-02")).toEqual(overdue);
	expect(input).toEqual(original);
	expect(projectPublicGuides(input, "2024-03-02")).toEqual(before);
});

test("excludes drafts and withdrawn guides from the maintenance report", () => {
	const guide = guideFixture();
	const { title, scope, situations, relatedPaths, review } = guide;
	const draft = {
		status: "draft",
		path: "/guias/draft/",
		title,
		scope,
		situations,
		relatedPaths,
		review,
	};
	const withdrawn = { ...guide, status: "withdrawn", path: "/guias/old/" };
	expect(guideReviewDeadlines([draft, withdrawn], "2024-05-01")).toEqual([]);
	expect(guideReviewDeadlines([], "2024-05-01")).toEqual([]);
});

test("rejects impossible cutoffs, future reviews and invalid schedules", () => {
	const guide = guideFixture();
	expect(() => guideReviewDeadlines([guide], "2024-02-30")).toThrow();
	expect(() => guideReviewDeadlines([guide], "2024-01-30")).toThrow();
	guide.review.nextReviewOn = "2024-05-01";
	expect(() => guideReviewDeadlines([guide], "2024-04-30")).toThrow();
});
