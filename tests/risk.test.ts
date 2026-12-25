import { expect, test } from "vitest";
import methodology from "../docs/metodologia.md?raw";
import { assessRisk } from "../src/domain/risk";
import { incident } from "./fixtures/registry";

const { risk } = incident;
const pathway = risk.exposure[0];
const blockedPortal = {
	evidence: "contained_pathway",
	rationale: "The portal blocked access before anyone could retrieve the data.",
	sourceId: "findings",
} as const;
const backup = {
	evidence: "possible_pathway",
	rationale: "A separate backup could be downloaded without signing in.",
	sourceId: "notice",
} as const;
const encryptedBackup = {
	evidence: "contained_pathway",
	rationale: "The backup was encrypted and the key remained inaccessible.",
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
		const levels = [blockedPortal, pathway, access].map((observation) => {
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

const { severity, category, rationale } = scenarios[2];
const severeHarm = {
	dataCategories: [{ category, sourceId: "notice" }],
	harm: { severity, rationale, sourceId: "notice" },
};

test.each([
	{
		observations: [blockedPortal, backup],
		expected: "possible",
		level: "high",
	},
	{
		observations: [blockedPortal, encryptedBackup],
		expected: "contained",
		level: "medium",
	},
	{
		observations: [access, blockedPortal, backup],
		expected: "confirmed",
		level: "critical",
	},
])(
	"severe harm with $expected exposure is $level in either order",
	({ observations, expected, level }) => {
		for (const exposure of [observations, observations.toReversed()]) {
			expect(assessRisk({ ...severeHarm, exposure })).toEqual({
				level,
				severity: "severe",
				exposure: expected,
			});
		}
	},
);

test("a low scenario cannot outrank another group's documented harm", () => {
	const { category, severity, rationale } = scenarios[0];
	const contact = {
		dataCategories: [{ category, sourceId: "notice" }],
		harm: { severity, rationale, sourceId: "notice" },
	};
	const messages = {
		evidence: "actual_harm",
		rationale: "A separate group received unsolicited messages.",
		sourceId: "findings",
	} as const;
	const both = [blockedPortal, { ...messages, otherScenario: true }];
	for (const exposure of [both, both.toReversed()]) {
		expect(assessRisk({ ...contact, exposure })).toEqual({
			level: "undetermined",
			reasons: ["scenario_selection"],
		});
	}
	expect(assessRisk({ ...contact, exposure: [messages] }).level).toBe("medium");
});

test("categories known only for another group leave the selected risk undetermined", () => {
	expect(
		assessRisk({
			dataCategories: [],
			harm: {
				severity: "severe",
				rationale: "The investigation documented a loss of livelihood.",
				sourceId: "findings",
			},
			exposure: [
				{
					evidence: "actual_harm",
					rationale: "The investigation linked that loss to the incident.",
					sourceId: "findings",
				},
				{
					...backup,
					otherScenario: true,
					rationale: "The backup held contact details for a separate group.",
				},
			],
		}),
	).toEqual({ level: "undetermined", reasons: ["data_categories"] });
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
			...severeHarm,
			exposure: [blockedPortal, encryptedBackup],
			unresolvedConflict:
				"Investigators disagree on whether the backup key was accessible.",
		},
	},
])("$missing prevents assigning a risk level", ({ missing, factors }) => {
	expect(assessRisk(factors)).toEqual({
		level: "undetermined",
		reasons: [missing],
	});
});
