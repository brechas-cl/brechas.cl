import type { Guide } from "../../src/domain/guides.ts";
import accounts from "./guide-accounts.ts";
import exposure from "./guide-exposure.ts";
import fraud from "./guide-fraud.ts";

export const demoGuides = [exposure, accounts, fraud].map(
	(content) =>
		({
			...content,
			kind: "situation",
			dataCategories:
				content === exposure
					? []
					: [{ category: content === fraud ? "financial" : "account" }],
			status: "published",
			publishedOn: "2026-12-29",
			lastReviewedOn: "2026-12-29",
			changes: [],
			review: {
				ownerRole: "synthetic-editor",
				backupRole: "synthetic-backup",
				nextReviewOn: "2027-03-29",
			},
		}) satisfies Guide,
);
