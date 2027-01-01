import { z } from "astro/zod";
import { id, text } from "./schemas/common.ts";
import { sourceSchema } from "./schemas/source.ts";
import { documentKey } from "./validation.ts";

const path = z.string().regex(/^\/guias\/[a-z0-9]+(-[a-z0-9]+)*\/$/);
const date = z.iso.date();
const primarySource = z.strictObject({
	authority: text,
	title: text,
	url: sourceSchema.shape.url.regex(/^https:\/\/[^\s\\]+$/i),
	section: text,
	inlineLabel: text.optional(),
	checkedOn: date,
});

const step = z
	.strictObject({
		action: text,
		appliesTo: text,
		primarySources: z
			.array(primarySource)
			.min(1)
			.refine(
				(sources) =>
					new Set(sources.map(({ url }) => documentKey(url))).size ===
					sources.length,
				"Duplicate primary source for this step",
			),
	})
	.refine(({ appliesTo, primarySources }) => {
		const labels = primarySources
			.map(({ inlineLabel }) => inlineLabel)
			.filter(Boolean);
		const [label] = labels;
		if (!label) return true;
		const start = appliesTo.indexOf(label);
		return (
			labels.length === 1 &&
			start !== -1 &&
			start === appliesTo.lastIndexOf(label)
		);
	}, "An inline citation must match a single phrase in the step");

const content = {
	kind: z.enum(["data", "situation"]),
	label: text.optional(),
	dataCategories: z.array(
		z.strictObject({
			category: id,
			type: z
				.string()
				.regex(/^[a-z]+(?:_[a-z]+)*$/)
				.optional(),
		}),
	),
	title: text,
	path,
	scope: text,
	situations: z
		.array(
			z.strictObject({
				id: z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/),
				title: text,
				steps: z.array(step).min(1),
			}),
		)
		.min(1)
		.refine(
			(items) => new Set(items.map(({ id }) => id)).size === items.length,
			"Duplicate situation id",
		),
	relatedPaths: z.array(path),
	review: z.strictObject({ ownerRole: id, backupRole: id, nextReviewOn: date }),
};

const history = {
	publishedOn: date,
	lastReviewedOn: date,
	changes: z.array(z.strictObject({ date, reason: text, scope: text })),
};

function quarterlyDeadline(value: string) {
	const deadline = new Date(value);
	const day = deadline.getUTCDate();
	deadline.setUTCMonth(deadline.getUTCMonth() + 4, 0);
	deadline.setUTCDate(Math.min(day, deadline.getUTCDate()));
	return deadline;
}

export const guideSchema = z
	.discriminatedUnion("status", [
		z.strictObject({
			status: z.literal("draft"),
			...content,
			review: content.review.optional(),
		}),
		z.strictObject({ status: z.literal("withdrawn"), ...content, ...history }),
		z.strictObject({ status: z.literal("published"), ...content, ...history }),
	])
	.superRefine((guide, ctx) => {
		const { review, relatedPaths } = guide;
		if (
			guide.kind === "data"
				? !guide.label || !guide.dataCategories.length
				: guide.label !== undefined
		) {
			ctx.addIssue({ code: "custom", message: "Invalid guide topic" });
		}
		if (review && review.ownerRole === review.backupRole) {
			ctx.addIssue({ code: "custom", message: "Duplicate review role" });
		}
		if (
			relatedPaths.includes(guide.path) ||
			new Set(relatedPaths).size !== relatedPaths.length
		) {
			ctx.addIssue({ code: "custom", message: "Duplicate or self reference" });
		}
		for (const { steps } of guide.situations) {
			for (const { primarySources } of steps) {
				for (const { checkedOn } of primarySources) {
					if (
						(review && checkedOn >= review.nextReviewOn) ||
						(guide.status !== "draft" && checkedOn > guide.lastReviewedOn)
					) {
						ctx.addIssue({
							code: "custom",
							message: "Invalid source check date",
						});
					}
				}
			}
		}
		if (guide.status === "draft") return;
		const { publishedOn, lastReviewedOn, changes, review: maintenance } = guide;
		if (
			publishedOn > lastReviewedOn ||
			maintenance.nextReviewOn <= lastReviewedOn ||
			new Date(maintenance.nextReviewOn) > quarterlyDeadline(lastReviewedOn)
		) {
			ctx.addIssue({ code: "custom", message: "Invalid review dates" });
		}
		let previous = publishedOn;
		for (const [index, change] of changes.entries()) {
			if (change.date < previous || change.date > lastReviewedOn) {
				ctx.addIssue({
					code: "custom",
					path: ["changes", index, "date"],
					message: "Invalid change date",
				});
			}
			previous = change.date;
		}
	});

export const guidesSchema = z.array(guideSchema).superRefine((guides, ctx) => {
	const statuses = new Map(guides.map(({ path, status }) => [path, status]));
	if (statuses.size !== guides.length) {
		ctx.addIssue({ code: "custom", message: "Duplicate guide path" });
	}
	for (const [index, guide] of guides.entries()) {
		for (const [link, target] of guide.relatedPaths.entries()) {
			const status = statuses.get(target);
			if (!status || (guide.status === "published" && status !== "published")) {
				ctx.addIssue({
					code: "custom",
					path: [index, "relatedPaths", link],
					message: "Unavailable related guide",
				});
			}
		}
	}
});

export type Guide = z.infer<typeof guideSchema>;

export function projectPublicGuides(input: unknown, asOf: string) {
	const guides = guidesSchema.safeParse(input);
	if (!guides.success || !date.safeParse(asOf).success) {
		throw new Error("Invalid guide collection or cutoff");
	}
	const published = guides.data.filter((guide) => guide.status === "published");
	if (
		guides.data.some((guide) =>
			guide.status === "draft"
				? guide.situations.some(({ steps }) =>
						steps.some(({ primarySources }) =>
							primarySources.some(({ checkedOn }) => checkedOn > asOf),
						),
					)
				: guide.lastReviewedOn > asOf,
		)
	) {
		throw new Error("Guide review is later than the cutoff");
	}
	return published.map((guide) => ({
		kind: guide.kind,
		...(guide.label && { label: guide.label }),
		dataCategories: guide.dataCategories,
		title: guide.title,
		path: guide.path,
		scope: guide.scope,
		situations: guide.situations.map(({ id, title, steps }) => ({
			id,
			title,
			steps: steps.map(({ action, appliesTo, primarySources }) => ({
				action,
				appliesTo,
				primarySources: primarySources.map(
					({ authority, title, url, section, inlineLabel }) => ({
						authority,
						title,
						url,
						section,
						...(inlineLabel && { inlineLabel }),
					}),
				),
			})),
		})),
		relatedPaths: guide.relatedPaths,
		publishedOn: guide.publishedOn,
		lastReviewedOn: guide.lastReviewedOn,
		changes: guide.changes.map(({ date, reason, scope }) => ({
			date,
			reason,
			scope,
		})),
	}));
}

export type PublicGuide = ReturnType<typeof projectPublicGuides>[number];
