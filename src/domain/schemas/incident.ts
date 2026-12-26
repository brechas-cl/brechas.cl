import { z } from "astro/zod";
import { id, text } from "./common.ts";

export const factSchema = z.enum(["personal_data_breach", "impact_in_chile"]);

const evidence = z.strictObject({
	fact: factSchema,
	position: z.enum(["supports", "refutes"]),
	sourceId: id,
});

function isOtherTerritory(name: string): boolean {
	if (/\p{Cc}/u.test(name)) return false;
	// Fold full-width letters with and without symbols: ⓘ can become an extra i.
	const nonLabel = /\p{Default_Ignorable_Code_Point}|[^\p{L}\p{N}]/gu;
	return [name, name.replace(nonLabel, "")].every((variant) => {
		const label = variant.normalize("NFKD").replace(nonLabel, "");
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

export const revisionSchema = z.string().regex(/^[a-f0-9]{64}$/);

const editorialReview = z.discriminatedUnion("decision", [
	z.strictObject({ decision: z.literal("pending") }),
	z.strictObject({
		decision: z.enum(["confirmed", "excluded"]),
		reviewer: id,
		reviewedOn: z.iso.date(),
		rationale: text,
		revision: revisionSchema,
	}),
]);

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
	editorialReview,
});

export type Incident = z.infer<typeof incidentSchema>;
