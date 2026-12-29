import { expect, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import {
	type Candidate,
	createReconciliation,
	type LedgerState,
} from "../src/domain/reconciliation";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

type Ledger = ReturnType<typeof createReconciliation>;
const id = incident.id;
const empty: Candidate = {
	registry: { incidents: [], sources: [], organizations: [] },
	cycles: new Map(),
	artifact: "empty",
};

function candidate(cycle: string): Candidate {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	data.incidents = [syntheticAuthorization(data.incidents[0], data)];
	return {
		registry: projectPublicRegistry(data),
		cycles: new Map([[id, cycle]]),
		artifact: "synthetic-artifact",
	};
}

function reopen(ledger: Ledger) {
	return createReconciliation(JSON.parse(JSON.stringify(ledger.snapshot())));
}

function prepare(ledger: Ledger, observed: Candidate) {
	const { attempt } = ledger.prepare(ledger.reference(), observed);
	if (!attempt) throw new Error("Expected a valid plan");
	return {
		attempt,
		observed,
		artifactVerified: true,
		routesVerified: true,
		derivativesVerified: true,
	};
}

test("a restart keeps the confirmed projection and retry binding but no capabilities", () => {
	const first = createReconciliation();
	expect(first.confirm(prepare(first, candidate("original")))).toBe(true);
	const renewal = candidate("renewal");
	const check = prepare(first, renewal);
	const next = reopen(first);
	expect(next.activeIds()).toEqual([id]);
	expect(next.confirm(check)).toBe(false);
	expect(() => next.prepare(first.reference(), candidate("stale"))).toThrow(
		"Stale reference",
	);
	expect(next.prepare(next.reference(), empty).missing).toEqual([id]);
	const altered = structuredClone(renewal);
	altered.registry.sources[0].title += "!";
	expect(next.prepare(next.reference(), altered).blocked).toEqual([id]);
	const retry = prepare(next, renewal);
	expect(next.confirm({ ...retry, routesVerified: false })).toBe(false);
	const last = reopen(next);
	for (const invalid of [altered, candidate("stale")]) {
		expect(last.prepare(last.reference(), invalid).blocked).toEqual([id]);
	}
	expect(last.confirm(prepare(last, renewal))).toBe(true);
	const current = reopen(last);
	expect(
		current.prepare(current.reference(), candidate("original")).blocked,
	).toEqual([id]);
});

test("urgent suppression survives failed removal and retires all observed cycles", () => {
	const first = createReconciliation();
	expect(first.confirm(prepare(first, candidate("live")))).toBe(true);
	prepare(first, candidate("reserved"));
	first.suppress(id);
	const removal = prepare(first, empty);
	expect(first.confirm({ ...removal, observed: candidate("unexpected") })).toBe(
		false,
	);
	const blocked = reopen(first);
	expect(blocked.activeIds()).toEqual([]);
	expect(
		blocked.prepare(blocked.reference(), candidate("during")),
	).toMatchObject({
		withdrawals: [id],
		blocked: [id],
		attempt: null,
	});
	const retry = reopen(blocked);
	expect(retry.confirm(prepare(retry, empty))).toBe(true);
	const retired = reopen(retry);
	for (const cycle of ["live", "reserved", "unexpected", "during"]) {
		expect(
			retired.prepare(retired.reference(), candidate(cycle)),
		).toMatchObject({
			restored: [id],
			blocked: [id],
			attempt: null,
		});
	}
	expect(retired.confirm(prepare(retired, candidate("fresh")))).toBe(true);
	expect(reopen(retired).activeIds()).toEqual([id]);
});

test("snapshots are detached and omit publication text and artifact details", () => {
	const ledger = createReconciliation();
	const next = candidate("initial");
	prepare(ledger, next);
	const saved = ledger.snapshot();
	const restored = createReconciliation(saved);
	const json = JSON.stringify(saved);
	expect(json).not.toContain(next.registry.incidents[0].facts[0].fact);
	expect(json).not.toContain(next.registry.sources[0].title);
	expect(json).not.toContain(next.artifact);
	saved.reserved[0][1].content = "0".repeat(64);
	saved.used.length = 0;
	for (const instance of [ledger, restored]) {
		expect(instance.confirm(prepare(instance, next))).toBe(true);
	}
});

test("opening malformed or incomplete state fails closed", () => {
	const ledger = createReconciliation();
	prepare(ledger, candidate("initial"));
	const saved = ledger.snapshot();
	const [key, record] = saved.reserved[0];
	for (const invalid of [
		null,
		{},
		{ ...saved, version: 2 },
		{ ...saved, pending: "attempt" },
		{ ...saved, used: [] },
		{ ...saved, used: [record.cycle, record.cycle] },
		{ ...saved, reserved: [[key, { ...record, text: "unexpected" }]] },
		{ ...saved, reserved: [[key, { ...record, content: "invalid" }]] },
		{ ...saved, confirmed: saved.reserved },
		{ ...saved, suppressed: [key] },
		{ ...saved, withdrawn: [" "] },
		{ ...saved, reserved: [] },
	]) {
		expect(() => createReconciliation(invalid as LedgerState)).toThrow(
			"Invalid ledger state",
		);
	}
});
