const kinds = [
	"publication",
	"correction",
	"update",
	"withdrawal",
	"republication",
] as const;

type Kind = (typeof kinds)[number];

export type PublicTransparency = {
	notices: { kind: Kind; month: string }[];
	indicator: { period: string; total: number } | null;
};

type Scope = {
	revision: string;
	mode: "notice" | "indicator";
};

type Decision = Scope & {
	approved: boolean;
	permanentRetention: boolean;
};

type Reviews<T> = {
	status: "final" | "pending" | "restricted";
	editorial: (Decision & T & { role: "editorial" }) | null;
	privacy: (Decision & T & { role: "privacy" }) | null;
};

type Notice = {
	eventId: string;
	kind: Kind | "preventive";
	month: string;
};

type Balance = {
	period: string;
	recordIds: readonly string[];
};

type PeriodHistory = "none" | "notices" | "balance" | "unknown";

const yearPattern = /^[1-9]\d{3}$/;

export type DisclosureInput = {
	currentMonth: string;
	historyByPeriod: Readonly<Record<string, PeriodHistory>>;
	events: readonly (Notice & Reviews<Notice> & { revision: string })[];
	balance:
		| (Balance &
				Reviews<Balance> & {
					revision: string;
					priorBalances: "none" | "published" | "unknown";
					inferenceRisk: "cleared" | "present" | "unknown";
				})
		| null;
};

function validMonth(value: string) {
	return (
		typeof value === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)
	);
}

function authorized<T>(
	candidate: Reviews<T> & { revision: string },
	mode: Scope["mode"],
	matches: (decision: T) => boolean,
) {
	return (
		candidate.status === "final" &&
		candidate.editorial?.role === "editorial" &&
		candidate.privacy?.role === "privacy" &&
		candidate.revision.trim() !== "" &&
		[candidate.editorial, candidate.privacy].every(
			(review) =>
				review?.approved === true &&
				review.permanentRetention === true &&
				review.mode === mode &&
				review.revision === candidate.revision &&
				matches(review),
		)
	);
}

function allowsDisclosure(
	history: DisclosureInput["historyByPeriod"],
	period: string,
	mode: Scope["mode"],
) {
	if (
		!history ||
		typeof history !== "object" ||
		Array.isArray(history) ||
		!Object.hasOwn(history, period)
	)
		return false;
	const prior = history[period];
	if (mode === "notice") return prior === "none" || prior === "notices";
	return (
		prior === "none" &&
		Object.getOwnPropertyNames(history).every((year) => {
			const status = history[year];
			return (
				yearPattern.test(year) && (status === "none" || status === "notices")
			);
		})
	);
}

function projectBalance(
	{ currentMonth, balance, historyByPeriod }: DisclosureInput,
	notices: PublicTransparency["notices"],
) {
	if (!balance) return null;
	const { period, recordIds } = balance;
	if (
		typeof period !== "string" ||
		!yearPattern.test(period) ||
		period >= currentMonth.slice(0, 4) ||
		currentMonth < `${Number(period) + 1}-02` ||
		balance.priorBalances !== "none" ||
		!allowsDisclosure(historyByPeriod, period, "indicator") ||
		balance.inferenceRisk !== "cleared" ||
		notices.some(({ month }) => month.startsWith(period)) ||
		!Array.isArray(recordIds) ||
		recordIds.length < 5 ||
		new Set(recordIds).size !== recordIds.length ||
		Array.from(recordIds).some(
			(id) => typeof id !== "string" || !id || id.trim() !== id,
		) ||
		!authorized<Balance>(
			balance,
			"indicator",
			(review) =>
				review.period === period &&
				Array.isArray(review.recordIds) &&
				review.recordIds.length === recordIds.length &&
				recordIds.every((id, index) => review.recordIds[index] === id),
		)
	)
		return null;
	return { period, total: recordIds.length };
}

export function projectTransparency(
	input: DisclosureInput,
): PublicTransparency {
	const notices: PublicTransparency["notices"] = [];
	if (!validMonth(input.currentMonth)) return { notices, indicator: null };

	const seen = new Set<string>();
	const conflicts = new Set<string>();
	for (const { eventId } of input.events) {
		if (seen.has(eventId)) conflicts.add(eventId);
		seen.add(eventId);
	}
	for (const event of input.events) {
		const { eventId, kind, month } = event;
		if (
			eventId.trim() &&
			!conflicts.has(eventId) &&
			kind !== "preventive" &&
			kinds.includes(kind) &&
			validMonth(month) &&
			month <= input.currentMonth &&
			allowsDisclosure(input.historyByPeriod, month.slice(0, 4), "notice") &&
			authorized<Notice>(
				event,
				"notice",
				(review) =>
					review.eventId === eventId &&
					review.kind === kind &&
					review.month === month,
			)
		)
			notices.push({ kind, month });
	}
	return { notices, indicator: projectBalance(input, notices) };
}
