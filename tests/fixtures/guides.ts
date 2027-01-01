import type { Guide } from "../../src/domain/guides.ts";

export function guideFixture() {
	return {
		status: "published",
		kind: "situation",
		dataCategories: [],
		title: "Practice guide",
		path: "/guias/practice/",
		scope: "Training environment",
		situations: [
			{
				id: "start-drill",
				title: "Starting a drill",
				steps: [
					{
						action: "Open the simulator",
						appliesTo: "Participants with simulator access",
						primarySources: [
							{
								authority: "Simulation team",
								title: "Training manual",
								url: "https://training.example/manual",
								section: "Getting started",
								checkedOn: "2024-01-30",
							},
						],
					},
				],
			},
		],
		relatedPaths: [],
		publishedOn: "2024-01-01",
		lastReviewedOn: "2024-01-31",
		changes: [
			{ date: "2024-01-31", reason: "New manual", scope: "First step" },
		],
		review: {
			ownerRole: "training-editor",
			backupRole: "backup-editor",
			nextReviewOn: "2024-04-30",
		},
	} satisfies Guide;
}
