import { expect, test } from "vitest";
import methodology from "../docs/metodologia.md?raw";
import { assessRisk } from "../src/domain/risk";
import type { Incident } from "../src/domain/schemas/incident";
import { incident } from "./fixtures/registry";

const { risk } = incident;
const pathway = risk.exposure[0];
const containment = {
	evidence: "effective_containment",
	rationale: "Access was blocked before anyone could retrieve the data.",
	sourceId: "findings",
} as const;
const access = {
	evidence: "access",
	rationale: "The investigation confirmed unauthorized access to usable data.",
	sourceId: "findings",
} as const;

const labels = {
	low: "Bajo",
	medium: "Medio",
	high: "Alto",
	critical: "Crítico",
	undetermined: "Indeterminado",
};
const scenarios = [
	{
		severity: "limited",
		label: "Limitada",
		category: "contact",
		rationale: "Unwanted messages are foreseeable.",
	},
	{
		severity: "substantial",
		label: "Considerable",
		category: "account",
		rationale: "Losing access would require account recovery.",
	},
	{
		severity: "severe",
		label: "Grave",
		category: "health",
		rationale:
			"Disclosure would irreversibly expose confidential medical histories.",
	},
] as const;

test.each(scenarios)(
	"$severity harm follows the public risk matrix",
	({ severity, label, category, rationale }) => {
		const levels = [containment, pathway, access].map((observation) => {
			const result = assessRisk({
				dataCategories: [{ category, sourceId: "notice" }],
				harm: { severity, rationale, sourceId: "notice" },
				exposure: [observation],
			});
			return labels[result.level];
		});
		expect(methodology).toContain(`| ${label} | ${levels.join(" | ")} |`);
	},
);

test("containment must be documented and cannot undo confirmed exposure", () => {
	const assess = (...exposure: Incident["risk"]["exposure"]) =>
		assessRisk({ ...risk, exposure });
	expect(assess(pathway)).toEqual({
		level: "medium",
		severity: "substantial",
		exposure: "possible",
	});
	for (const order of [
		[pathway, containment],
		[containment, pathway],
	]) {
		expect(assess(...order)).toMatchObject({ exposure: "contained" });
		const confirmed = {
			level: "high",
			severity: "substantial",
			exposure: "confirmed",
		};
		expect(assess(access, ...order)).toEqual(confirmed);
		expect(assess(...order, access)).toEqual(confirmed);
	}
});

test.each(["public_disclosure", "misuse", "actual_harm"] as const)(
	"%s establishes exposure without a separate access report",
	(evidence) => {
		expect(
			assessRisk({ ...risk, exposure: [{ ...access, evidence }] }),
		).toMatchObject({ level: "high", exposure: "confirmed" });
	},
);

test.each([
	{ missing: "harm", factors: { ...risk, harm: undefined } },
	{ missing: "data_categories", factors: { ...risk, dataCategories: [] } },
	{ missing: "exposure", factors: { ...risk, exposure: [] } },
	{
		missing: "unresolved_conflict",
		factors: {
			...risk,
			unresolvedConflict:
				"Investigators disagree on whether the data was usable.",
		},
	},
])("$missing prevents assigning a risk level", ({ missing, factors }) => {
	expect(assessRisk(factors)).toEqual({
		level: "undetermined",
		reasons: [missing],
	});
});
