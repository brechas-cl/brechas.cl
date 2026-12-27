import { describe, expect, it } from "vitest";
import {
	type DisclosureInput,
	projectTransparency,
} from "../src/domain/disclosure";

type Event = DisclosureInput["events"][number];

function reviews<T>(subject: T, mode: "notice" | "indicator") {
	const decision = {
		...subject,
		mode,
		approved: true,
		permanentRetention: true,
	};
	return {
		...subject,
		status: "final" as const,
		editorial: { ...decision, role: "editorial" as const },
		privacy: { ...decision, role: "privacy" as const },
	};
}

function event(kind: Event["kind"] = "publication", month = "2025-01") {
	return reviews(
		{ eventId: `event-${kind}`, revision: "r1", kind, month },
		"notice",
	);
}

const input: DisclosureInput = {
	currentMonth: "2025-02",
	historyByPeriod: { "2023": "none", "2024": "none", "2025": "none" },
	events: [],
	balance: null,
};
const ids = ["a", "b", "c", "d", "e"];

function balance(recordIds = ids, period = "2024") {
	return {
		...reviews({ revision: "r2", period, recordIds }, "indicator"),
		priorBalances: "none" as const,
		inferenceRisk: "cleared" as const,
	};
}

describe("public notices", () => {
	it("only exposes approved kinds and months", () => {
		const kinds = [
			"publication",
			"correction",
			"update",
			"withdrawal",
			"republication",
		] as const;
		const events = kinds.map((kind) => ({
			...event(kind),
			url: "https://example.invalid",
			note: "private",
		}));
		expect(projectTransparency({ ...input, events })).toStrictEqual({
			notices: kinds.map((kind) => ({ kind, month: "2025-01" })),
			indicator: null,
		});
	});

	it("never infers withdrawal or discloses an interim action", () => {
		expect(projectTransparency(input).notices).toEqual([]);
		expect(
			projectTransparency({ ...input, events: [event("preventive")] }).notices,
		).toEqual([]);
	});

	it("rejects ambiguous, invalid or unauthorized events independently", () => {
		const item = event();
		const invalid: Event[] = [
			event("unknown" as Event["kind"]),
			event("update", "2024-13"),
			event("update", "2025-03"),
			event("update", "2024-01-01"),
			{ ...item, status: "pending" },
			{ ...item, status: "restricted" },
			{ ...item, revision: "r2" },
			{ ...item, kind: "withdrawal" },
			{ ...item, month: "2024-12" },
			{ ...item, eventId: "other" },
			{ ...item, privacy: null },
			{ ...item, editorial: { ...item.editorial, approved: false } },
			{ ...item, privacy: { ...item.privacy, permanentRetention: false } },
			{ ...item, privacy: { ...item.privacy, mode: "indicator" } },
		];
		for (const candidate of invalid) {
			expect(
				projectTransparency({ ...input, events: [candidate] }).notices,
			).toEqual([]);
		}
		expect(
			projectTransparency({
				...input,
				events: [item, { ...item, status: "restricted" }],
			}).notices,
		).toEqual([]);
	});
});

describe("permanent disclosures across batches", () => {
	it("blocks a balance after an earlier notice for that year", () => {
		const events = [event("update", "2024-12")];
		expect(projectTransparency({ ...input, events }).notices).toHaveLength(1);
		const historyByPeriod = { "2024": "notices" } as const;
		expect(
			projectTransparency({ ...input, historyByPeriod, balance: balance() }),
		).toStrictEqual({ notices: [], indicator: null });
		expect(
			projectTransparency({
				...input,
				historyByPeriod,
				events: [event("correction", "2024-01")],
			}).notices,
		).toHaveLength(1);
	});

	it("blocks late notices only for the year of a published balance", () => {
		expect(
			projectTransparency({ ...input, balance: balance() }).indicator,
		).toEqual({
			period: "2024",
			total: 5,
		});
		expect(
			projectTransparency({
				...input,
				historyByPeriod: { "2024": "balance", "2025": "none" },
				events: [event("withdrawal", "2024-12"), event()],
			}),
		).toStrictEqual({
			notices: [{ kind: "publication", month: "2025-01" }],
			indicator: null,
		});
	});

	it("requires explicit, valid history for each mode independently", () => {
		for (const historyByPeriod of [
			undefined,
			null,
			{ "2025": "none" },
			{ "2024": "unknown" },
			{ "2024": "invalid" },
			{ "2024": ["none"] },
			Object.create({ "2024": "none" }),
		]) {
			const batch = { ...input, historyByPeriod };
			const events = [event("update", "2024-01")];
			expect(
				projectTransparency({ ...batch, balance: balance() }).indicator,
			).toBeNull();
			expect(projectTransparency({ ...batch, events }).notices).toEqual([]);
		}
	});
});

describe("annual balance", () => {
	it.each([
		["2024", "2025-02", "2023"],
		["2025", "2026-02", "2024"],
	])(
		"requires consistent history to publish the %s balance",
		(period, currentMonth, otherYear) => {
			const year = currentMonth.slice(0, 4);
			const month = `${year}-01`;
			const batch = {
				...input,
				currentMonth,
				events: [event("update", month)],
				balance: balance(ids, period),
			};
			const historyByPeriod = {
				[period]: "none",
				[otherYear]: "notices",
				[year]: "none",
			} as const;
			const notices = [{ kind: "update", month }];
			expect(projectTransparency({ ...batch, historyByPeriod })).toStrictEqual({
				notices,
				indicator: { period, total: 5 },
			});
			const blockedHistories = [
				{ ...historyByPeriod, [period]: "balance" },
				{ ...historyByPeriod, [otherYear]: "balance" },
				{ ...historyByPeriod, [otherYear]: "unknown" },
				{ ...historyByPeriod, [otherYear]: "invalid" },
				{ ...historyByPeriod, [`${otherYear}-01`]: "none" },
			] as const;
			for (const blockedHistory of blockedHistories) {
				expect(
					projectTransparency({
						...batch,
						historyByPeriod:
							blockedHistory as DisclosureInput["historyByPeriod"],
					}),
				).toStrictEqual({ notices, indicator: null });
			}
		},
	);

	it("waits a full month after closing and only returns period and total", () => {
		const candidate = { ...input, balance: { ...balance(), breakdown: ids } };
		for (const currentMonth of ["2024-12", "2025-01", "2025-00", "invalid"]) {
			expect(
				projectTransparency({ ...candidate, currentMonth }).indicator,
			).toBeNull();
		}
		expect(projectTransparency(candidate).indicator).toStrictEqual({
			period: "2024",
			total: 5,
		});
	});

	it("never substitutes zero or counts repeated records toward the threshold", () => {
		for (const records of [
			[],
			...ids.map((_, i) => ids.slice(i + 1)),
			["a", ...ids.slice(0, 4)],
		]) {
			expect(
				projectTransparency({ ...input, balance: balance(records) }).indicator,
			).toBeNull();
		}
	});

	it("suppresses inference risks, comparisons and overlapping notices", () => {
		const item = balance();
		const blocked: DisclosureInput["balance"][] = [
			{ ...item, priorBalances: "published" },
			{ ...item, priorBalances: "unknown" },
			{ ...item, inferenceRisk: "present" },
			{ ...item, inferenceRisk: "unknown" },
		];
		for (const candidate of blocked) {
			expect(
				projectTransparency({ ...input, balance: candidate }).indicator,
			).toBeNull();
		}
		expect(
			projectTransparency({
				...input,
				balance: item,
				events: [event("correction", "2024-01")],
			}),
		).toStrictEqual({
			notices: [{ kind: "correction", month: "2024-01" }],
			indicator: null,
		});
	});

	it("requires both permanent approvals for the exact annual cohort", () => {
		const item = balance();
		const blocked: DisclosureInput["balance"][] = [
			balance(ids, "2023-12"),
			{ ...item, period: "2023" },
			{ ...item, recordIds: ["z", ...ids.slice(1)] },
			{ ...item, status: "pending" },
			{ ...item, status: "restricted" },
			{ ...item, editorial: null },
			{ ...item, privacy: { ...item.privacy, revision: "old" } },
			{ ...item, privacy: { ...item.privacy, mode: "notice" } },
			{ ...item, editorial: { ...item.editorial, permanentRetention: false } },
		];
		for (const candidate of blocked) {
			expect(
				projectTransparency({ ...input, balance: candidate }).indicator,
			).toBeNull();
		}
	});
});
