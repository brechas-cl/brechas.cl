import { z } from "astro/zod";
import { id, text } from "./common";

export const factSchema = z.enum(["personal_data_breach", "impact_in_chile"]);

const evidence = z.strictObject({
	fact: factSchema,
	position: z.enum(["supports", "refutes"]),
	sourceId: id,
});

function isOtherTerritory(name: string): boolean {
	if (/\p{Cc}/u.test(name)) return false;
	// Compatibility normalization folds full-width letters but also turns ⓘ into i.
	// Check both spellings without changing the recorded territory.
	return (["NFD", "NFKD"] as const).every((form) => {
		const label = name
			.normalize(form)
			.replace(/\p{Default_Ignorable_Code_Point}|[^\p{L}\p{N}]/gu, "");
		return !/^(?:cl|chl|(?:republicade)?chile)$/i.test(label);
	});
}

const geographicScope = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.enum(["chile", "global", "unknown"]) }),
	z.strictObject({
		kind: z.literal("other"),
		name: text.refine(isOtherTerritory, "Name a territory other than Chile"),
	}),
]);

const figure = z.strictObject({
	unit: z.enum(["people", "records"]),
	value: z.int().nonnegative(),
	precision: z.enum(["confirmed", "estimated"]),
	scope: geographicScope,
	sourceId: id,
});

const category = z.strictObject({
	category: z.enum([
		"identity",
		"contact",
		"account",
		"financial",
		"health",
		"biometric",
		"location",
		"other",
	]),
	sourceId: id,
});

const riskFactors = z.strictObject({
	dataCategories: z.array(category),
	harm: z
		.strictObject({
			severity: z.enum(["limited", "substantial", "severe"]),
			rationale: text,
			sourceId: id,
		})
		.optional(),
	exposure: z.array(
		z.strictObject({
			evidence: z.enum([
				"possible_pathway",
				"contained_pathway",
				"access",
				"public_disclosure",
				"misuse",
				"actual_harm",
			]),
			otherScenario: z.boolean().optional(),
			rationale: text,
			sourceId: id,
		}),
	),
	unresolvedConflict: text.optional(),
});

export const incidentSchema = z.strictObject({
	id,
	organizationIds: z
		.array(id)
		.min(1)
		.refine(
			(ids) => new Set(ids).size === ids.length,
			"Duplicate organization",
		),
	summary: text,
	evidence: z.array(evidence),
	figures: z.array(figure),
	risk: riskFactors,
	editorialReview: z.enum(["pending", "confirmed", "excluded"]),
});

export type Incident = z.infer<typeof incidentSchema>;
