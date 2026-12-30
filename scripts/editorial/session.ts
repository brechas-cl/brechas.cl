import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { z } from "astro/zod";
import {
	type DisclosureInput,
	projectTransparency,
} from "../../src/domain/disclosure.ts";
import {
	type Cycle,
	createEditorialVault,
	type VaultState,
} from "../../src/domain/editorial.ts";
import {
	createReconciliation,
	type LedgerState,
} from "../../src/domain/reconciliation.ts";
import type { Registry } from "../../src/domain/validation.ts";
import { encodeExchange } from "./exchange.ts";
import { createInspection } from "./observe.ts";
import type { createRenderer } from "./render.ts";
import { createStore, transact } from "./storage.ts";

type Vault = ReturnType<typeof createEditorialVault>;
type ConfirmedCycle = Pick<Cycle, "id" | "cycle">;
type StopArgs =
	| Parameters<Vault["stop"]>
	| ["editor" | "privacy", ConfirmedCycle, "preventive_withdrawal"];
type Ledger = ReturnType<typeof createReconciliation>;
type Reviews = Pick<DisclosureInput, "events" | "balance">;

const checkpoint = z.strictObject({
	version: z.literal(1),
	retainUntil: z.int().positive(),
	ledger: z.custom<LedgerState>((value) => value != null),
	periods: z.record(
		z.string().regex(/^[1-9]\d{3}$/),
		z.enum(["balance", "notices"]),
	),
	receipt: z
		.string()
		.regex(/^[0-9a-f]{64}$/)
		.nullable(),
});

type Control = z.infer<typeof checkpoint>;

function ensure(value: unknown): asserts value {
	if (!value) throw new Error("Rehearsal failed");
}

export function startRehearsal(retainUntil: number, clock: () => number) {
	const vault = createEditorialVault(retainUntil, clock).snapshot();
	ensure(!vault.closed);
	return createStore(vault, {
		version: 1,
		retainUntil,
		ledger: createReconciliation().snapshot(),
		periods: {},
		receipt: null,
	} satisfies Control);
}

export function openRehearsal(root: string, clock: () => number) {
	function run<T>(
		operation: (vault: Vault, ledger: Ledger, control: Control) => T,
	) {
		return transact(root, (state) => {
			const control = checkpoint.parse(state.control);
			ensure(state.vault != null);
			const ledger = createReconciliation(control.ledger);
			let sampled = false;
			let instant = Number.NaN;
			function operationClock() {
				if (!sampled) {
					sampled = true;
					instant = clock();
				}
				return instant;
			}
			const vault = createEditorialVault(
				control.retainUntil,
				operationClock,
				state.vault as VaultState,
				ledger.isSuppressed,
			);
			try {
				return operation(vault, ledger, control);
			} finally {
				state.vault = vault.snapshot();
				control.ledger = ledger.snapshot();
				state.control = control;
			}
		});
	}

	function project(
		vault: Vault,
		ledger: Ledger,
		control: Control,
		data: Registry,
		reviews: Reviews,
	) {
		const registry = vault.publicRegistry(data);
		ensure(!registry.incidents.some(({ id }) => ledger.isSuppressed(id)));
		const { latest, entries } = vault.snapshot();
		const expiredCycles = new Map<string, string>();
		for (const { stage, target, expiresAt } of entries) {
			if (
				stage === "review_required" &&
				expiresAt <= latest &&
				ledger.isConfirmed(target.id, target.cycle)
			)
				expiredCycles.set(target.id, target.cycle);
		}
		const generatedAt = new Date(latest)
			.toISOString()
			.replace(/\.\d{3}Z$/, "Z");
		const periods = new Set(
			reviews.events.map(({ month }) => month.slice(0, 4)),
		);
		if (reviews.balance) periods.add(reviews.balance.period);
		const transparency = projectTransparency({
			events: reviews.events,
			balance: reviews.balance,
			currentMonth: generatedAt.slice(0, 7),
			historyByPeriod: {
				...Object.fromEntries([...periods].map((year) => [year, "none"])),
				...control.periods,
			},
		});
		const text = encodeExchange(registry, transparency, generatedAt);
		const cycles = vault.cycles();
		ensure(cycles.size === registry.incidents.length);
		return {
			generatedAt,
			candidate: {
				registry,
				transparency,
				cycles,
				expiredCycles,
				text,
				receipt: control.receipt,
			},
		};
	}

	async function publish(
		data: Registry,
		reviews: Reviews,
		renderer: ReturnType<typeof createRenderer>,
		inspectCopy?: (path: string) => void | Promise<void>,
	) {
		const { generatedAt, candidate: expected } = run((vault, ledger, control) =>
			project(vault, ledger, control, data, reviews),
		);
		const { dist } = renderer.render(expected.text, generatedAt);
		const inspect = createInspection(expected.text, generatedAt);
		const artifact = inspect(dist);
		function prepare(vault: Vault, ledger: Ledger, control: Control) {
			const { candidate } = project(vault, ledger, control, data, reviews);
			ensure(isDeepStrictEqual(expected, candidate));
			const { registry, cycles, expiredCycles } = candidate;
			const { attempt, ...diff } = ledger.prepare(
				ledger.reference(),
				{ registry, cycles, artifact },
				expiredCycles,
			);
			ensure(attempt);
			return { attempt, diff };
		}
		run(prepare);
		const temporary = mkdtempSync(join(tmpdir(), "observed-"));
		try {
			const copy = join(temporary, "site");
			cpSync(dist, copy, { recursive: true });
			await inspectCopy?.(copy);
			return run((vault, ledger, control) => {
				const observed = inspect(copy);
				const { attempt, diff } = prepare(vault, ledger, control);
				ensure(
					ledger.confirm({
						attempt,
						observed: {
							registry: expected.registry,
							cycles: expected.cycles,
							artifact: observed,
						},
						artifactVerified: observed === artifact,
						routesVerified: true,
						derivativesVerified: true,
					}),
				);
				control.receipt = observed;
				for (const { month } of expected.transparency.notices)
					control.periods[month.slice(0, 4)] = "notices";
				if (expected.transparency.indicator)
					control.periods[expected.transparency.indicator.period] = "balance";
				return diff;
			});
		} catch {
			throw new Error("Rehearsal failed");
		} finally {
			rmSync(temporary, { recursive: true, force: true });
		}
	}

	return {
		begin: (...args: Parameters<Vault["begin"]>) =>
			run((vault) => vault.begin(...args)),
		decide: (...args: Parameters<Vault["decide"]>) =>
			run((vault) => vault.decide(...args)),
		history: (...args: Parameters<Vault["history"]>) =>
			run((vault) => vault.history(...args)),
		stop: (...args: StopArgs) =>
			run((vault, ledger) => {
				const [role, target, kind] = args;
				const { closed, entries } = vault.snapshot();
				const confirmedStop =
					kind === "preventive_withdrawal" &&
					(role === "privacy" || role === "editor") &&
					ledger.isConfirmed(target.id, target.cycle);
				if (closed) ensure(confirmedStop);
				else if (confirmedStop) {
					const current = entries.find(
						(entry) => entry.target.id === target.id,
					)?.target;
					ensure(current);
					vault.stop(role, current, kind);
				} else {
					ensure("revision" in target);
					vault.stop(role, target, kind);
				}
				if (kind !== "review_required") ledger.suppress(target.id);
			}),
		confirmed: () =>
			run((_, ledger, control) => ({
				active: ledger.activeIds(),
				receipt: control.receipt,
			})),
		exchange: (data: Registry, reviews: Reviews) =>
			run(
				(vault, ledger, control) =>
					project(vault, ledger, control, data, reviews).candidate.text,
			),
		publish,
	};
}
