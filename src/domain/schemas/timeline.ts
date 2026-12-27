import { z } from "astro/zod";
import { id } from "./common.ts";

const date = z
	.union([
		z.literal("unknown"),
		z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/),
		z.iso.date(),
	])
	.refine((value) => !value.startsWith("0000"), "Year must be positive");

export const datedClaim = z
	.strictObject({ sourceId: id, date, approximate: z.literal(true).optional() })
	.refine(({ date, approximate }) => date !== "unknown" || !approximate, {
		path: ["approximate"],
		message: "An unknown date cannot be approximate",
	});

const event = z
	.strictObject({
		kind: z.enum([
			"occurrence",
			"detection",
			"authority_notification",
			"affected_people_communication",
			"public_disclosure",
		]),
		claims: z.array(datedClaim).min(1),
		disputed: z.literal(true).optional(),
	})
	.superRefine(({ claims, disputed }, ctx) => {
		if (ctx.issues.length > 0) return;

		const seen = new Set<string>();
		const datedClaims: { sourceId: string; date: string }[] = [];
		let incompatibleSources = false;
		for (const [index, entry] of claims.entries()) {
			const { sourceId, date, approximate } = entry;
			const key = `${sourceId}:${date}:${approximate === true}`;
			if (seen.has(key)) {
				ctx.addIssue({
					code: "custom",
					path: ["claims", index],
					message: "Duplicate timeline claim",
				});
				continue;
			}
			seen.add(key);
			if (approximate || date === "unknown") continue;

			let incompatibleSameSource = false;
			for (const previous of datedClaims) {
				if (date.startsWith(previous.date) || previous.date.startsWith(date))
					continue;
				if (sourceId === previous.sourceId) incompatibleSameSource = true;
				else incompatibleSources = true;
			}
			if (incompatibleSameSource) {
				ctx.addIssue({
					code: "custom",
					path: ["claims", index, "date"],
					message: "A source cannot give incompatible dates for the same event",
				});
			}
			datedClaims.push(entry);
		}
		if (incompatibleSources !== (disputed === true)) {
			ctx.addIssue({
				code: "custom",
				path: ["disputed"],
				message: incompatibleSources
					? "Incompatible dates from distinct sources require a dispute marker"
					: "A dispute marker requires incompatible dates from distinct sources",
			});
		}
	});

export const timelineSchema = z.array(event).min(1);
