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
	createEditorialVault,
	type VaultState,
} from "../../src/domain/editorial.ts";
import {
	createReconciliation,
	type LedgerState,
} from "../../src/domain/reconciliation.ts";
import type { Registry } from "../../src/domain/validation.ts";
import { encodeExchange } from "./exchange.ts";
import { inspectArtifact } from "./observe.ts";
import type { createRenderer } from "./render.ts";
import { createStore, transact } from "./storage.ts";

type Vault = ReturnType<typeof createEditorialVault>;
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
			const vault = createEditorialVault(
				control.retainUntil,
				clock,
				state.vault as VaultState,
			);
			const ledger = createReconciliation(control.ledger);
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
		control: Control,
		data: Registry,
		reviews: Reviews,
	) {
		const registry = vault.publicRegistry(data);
		const periods = new Set(
			reviews.events.map(({ month }) => month.slice(0, 4)),
		);
		if (reviews.balance) periods.add(reviews.balance.period);
		const transparency = projectTransparency({
			events: reviews.events,
			balance: reviews.balance,
			currentMonth: new Date(clock()).toISOString().slice(0, 7),
			historyByPeriod: {
				...Object.fromEntries([...periods].map((year) => [year, "none"])),
				...control.periods,
			},
		});
		const text = encodeExchange(registry, transparency);
		const cycles = vault.cycles();
		ensure(cycles.size === registry.incidents.length);
		return { registry, transparency, cycles, text, receipt: control.receipt };
	}

	function publish(
		data: Registry,
		reviews: Reviews,
		renderer: ReturnType<typeof createRenderer>,
		inspectCopy?: (path: string) => void,
	) {
		const expected = run((vault, _, control) =>
			project(vault, control, data, reviews),
		);
		const { dist, generatedAt } = renderer.render(expected.text);
		const artifact = inspectArtifact(dist, expected.text, generatedAt);
		const temporary = mkdtempSync(join(tmpdir(), "observed-"));
		try {
			const copy = join(temporary, "site");
			cpSync(dist, copy, { recursive: true });
			inspectCopy?.(copy);
			return run((vault, ledger, control) => {
				const { attempt, ...diff } = ledger.prepare(ledger.reference(), {
					registry: expected.registry,
					cycles: expected.cycles,
					artifact,
				});
				ensure(attempt);
				const observed = inspectArtifact(copy, expected.text, generatedAt);
				const current = project(vault, control, data, reviews);
				ensure(isDeepStrictEqual(expected, current));
				ensure(
					ledger.confirm({
						attempt,
						observed: {
							registry: current.registry,
							cycles: current.cycles,
							artifact: observed,
						},
						artifactVerified: observed === artifact,
						routesVerified: true,
						derivativesVerified: true,
					}),
				);
				control.receipt = observed;
				for (const { month } of current.transparency.notices)
					control.periods[month.slice(0, 4)] = "notices";
				if (current.transparency.indicator)
					control.periods[current.transparency.indicator.period] = "balance";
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
		stop: (...args: Parameters<Vault["stop"]>) =>
			run((vault, ledger) => {
				vault.stop(...args);
				if (args[2] !== "review_required") ledger.suppress(args[1].id);
			}),
		confirmed: () =>
			run((_, ledger, control) => ({
				active: ledger.activeIds(),
				receipt: control.receipt,
			})),
		exchange: (data: Registry, reviews: Reviews) =>
			run((vault, _, control) => project(vault, control, data, reviews).text),
		publish,
	};
}
