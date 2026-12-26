import type { Incident } from "./schemas/incident";

type RiskFactors = Incident["risk"];
type Severity = NonNullable<RiskFactors["harm"]>["severity"];
type Exposure = "contained" | "possible" | "confirmed";
type Level = "low" | "medium" | "high" | "critical";
type Missing =
	| "data_categories"
	| "harm"
	| "exposure"
	| "unresolved_conflict"
	| "scenario_selection";

const matrix = {
	limited: { contained: "low", possible: "medium", confirmed: "medium" },
	substantial: { contained: "medium", possible: "medium", confirmed: "high" },
	severe: { contained: "medium", possible: "high", confirmed: "critical" },
} satisfies Record<Severity, Record<Exposure, Level>>;

export function classifyExposure(
	observations: RiskFactors["exposure"],
): Exposure | undefined {
	let exposure: Exposure | undefined;
	for (const { evidence } of observations) {
		switch (evidence) {
			case "access":
			case "public_disclosure":
			case "misuse":
			case "actual_harm":
				return "confirmed";
			case "possible_pathway":
				exposure = "possible";
				break;
			case "contained_pathway":
				exposure ??= "contained";
		}
	}
	return exposure;
}

export type RiskAssessment =
	| { level: "undetermined"; reasons: Missing[] }
	| { level: Level; severity: Severity; exposure: Exposure };

export function assessRisk(factors: RiskFactors): RiskAssessment {
	const severity = factors.harm?.severity;
	// Verification considers the whole incident, but harm is scenario-specific.
	const exposure = classifyExposure(
		factors.exposure.filter(({ otherScenario }) => !otherScenario),
	);
	const reasons: Missing[] = [];
	if (!factors.dataCategories.length) reasons.push("data_categories");
	if (factors.unresolvedConflict) reasons.push("unresolved_conflict");
	if (!severity) reasons.push("harm");
	if (!exposure) reasons.push("exposure");
	if (!severity || !exposure || reasons.length) {
		return { level: "undetermined", reasons };
	}
	const level = matrix[severity][exposure];
	// Even limited harm with possible or confirmed exposure rates at least medium.
	if (level === "low" && classifyExposure(factors.exposure) !== "contained") {
		return { level: "undetermined", reasons: ["scenario_selection"] };
	}
	return { level, severity, exposure };
}
