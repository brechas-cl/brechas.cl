import { rmSync } from "node:fs";
import { expect, onTestFinished, test } from "vitest";
import { openRehearsal, startRehearsal } from "../scripts/editorial/session";
import { discardStore } from "../scripts/editorial/storage";
import { createEditorialVault, type VaultState } from "../src/domain/editorial";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

const { id } = incident;
const data = registrySchema.parse({
	...registry,
	incidents: [{ ...incident, publicCopy }],
});
data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
const clock = () => 3;

function restore(state: VaultState, read = clock) {
	return createEditorialVault(100, read, JSON.parse(JSON.stringify(state)));
}

function live() {
	const vault = createEditorialVault(100, clock);
	const target = vault.begin("editor", data, id, "publication", 20);
	vault.decide("editor", data, target, "confirm", "one");
	vault.decide("privacy", data, target, "approve_privacy", "two");
	vault.decide("publisher", data, target, "authorize", "three");
	return { target, state: vault.snapshot() };
}

test("roles remain separate across restarts and rejected roles cannot alter state", () => {
	let vault = createEditorialVault(100, clock);
	const roles = ["auditor", "editor", "publisher", "privacy"] as const;
	for (const role of roles) {
		if (role !== "editor")
			expect(() => vault.begin(role, data, id, "publication", 20)).toThrow();
	}
	const target = vault.begin("editor", data, id, "publication", 20);
	for (const [owner, decision] of [
		["editor", "confirm"],
		["privacy", "approve_privacy"],
		["publisher", "authorize"],
	] as const) {
		const before = vault.snapshot();
		vault = restore(before);
		expect(vault.cycles().size).toBe(0);
		for (const role of roles) {
			if (role !== owner)
				expect(() =>
					vault.decide(role, data, target, decision, decision),
				).toThrow();
		}
		expect(vault.snapshot()).toEqual(before);
		vault.decide(owner, data, target, decision, decision);
	}
	const state = vault.snapshot();
	for (const role of roles) {
		vault = restore(state);
		if (role !== "auditor") expect(() => vault.history(role, id)).toThrow();
		else expect(vault.history(role, id)).toHaveLength(5);
		if (role !== "publisher")
			expect(() => vault.stop(role, target, "withdrawal")).toThrow();
		for (const kind of ["review_required", "preventive_withdrawal"] as const) {
			if (role === "publisher" || role === "auditor")
				expect(() => vault.stop(role, target, kind)).toThrow();
			else restore(state).stop(role, target, kind);
		}
		expect(vault.snapshot()).toEqual(state);
	}
});

test("private snapshots and live cycle maps are detached and omit source material", () => {
	const { state, target } = live();
	const text = JSON.stringify(state);
	for (const source of data.sources) {
		expect(text).not.toContain(source.url);
		expect(text).not.toContain(source.title);
	}
	const vault = createEditorialVault(100, clock, state);
	state.entries[0].stage = "withdrawal";
	vault.snapshot().entries.length = 0;
	expect(vault.publicRegistry(data).incidents).toHaveLength(1);
	vault.cycles().clear();
	expect(vault.cycles()).toEqual(new Map([[id, target.cycle]]));
	const next = vault.begin("editor", data, id, "renewal", 30);
	const restarted = restore(vault.snapshot());
	expect(restarted.publicRegistry(data).incidents).toEqual([]);
	expect(restarted.cycles().size).toBe(0);
	expect(() =>
		restarted.decide("editor", data, next, "confirm", "three"),
	).toThrow();
});

test("a rejected decision persists review and both source and document high water marks", () => {
	const { state, target } = live();
	const vault = restore(state);
	const changed = structuredClone(data);
	const source = changed.sources[0];
	source.documentVersion++;
	expect(() =>
		vault.decide("editor", changed, target, "confirm", "late"),
	).toThrow();
	const saved = vault.snapshot();
	expect(restore(saved).history("auditor", id).at(-1)?.kind).toBe(
		"review_required",
	);
	for (const stale of [
		{ ...data.sources[0], id: "alias" },
		{ ...data.sources[0], url: "https://other.example/report" },
	]) {
		const input = { incidents: [], organizations: [], sources: [stale] };
		expect(registrySchema.safeParse(input).success).toBe(true);
		expect(() => restore(saved).publicRegistry(input)).toThrow();
	}
});

const year10000 = Date.UTC(10000, 0, 1);

test("custody accepts the epoch and expires at the last four-digit UTC instant", () => {
	const end = year10000 - 1;
	const vault = createEditorialVault(end, () => 0);
	vault.begin("editor", data, id, "publication", end);
	const state = vault.snapshot();
	expect(state.entries[0].history[0].at).toBe(0);
	expect(() => createEditorialVault(year10000, clock)).toThrow();
	expect(() =>
		createEditorialVault(year10000, clock, {
			...state,
			retainUntil: year10000,
		}),
	).toThrow();
	const expired = createEditorialVault(end, () => end, state);
	expect(expired.snapshot()).toMatchObject({ closed: true, entries: [] });
});

test("confirmed preserves decisions through a corrupt clock until valid expiry", () => {
	const root = startRehearsal(100, clock);
	onTestFinished(() => discardStore(root));
	const session = openRehearsal(root, clock);
	const target = session.begin("editor", data, id, "publication", 20);
	session.decide("editor", data, target, "confirm", "one");
	const history = session.history("auditor", id);
	const corrupt = openRehearsal(root, () => Number.MAX_SAFE_INTEGER);
	corrupt.confirmed();
	expect(openRehearsal(root, clock).history("auditor", id)).toEqual(history);
	corrupt.stop("privacy", target, "preventive_withdrawal");
	expect(openRehearsal(root, clock).history("auditor", id)).toEqual([
		...history,
		{
			cycle: target.cycle,
			role: "privacy",
			kind: "preventive_withdrawal",
			at: 3,
		},
	]);
	openRehearsal(root, () => 100).confirmed();
	expect(() => openRehearsal(root, clock).history("auditor", id)).toThrow();
});

test("a persistent session accepts negative zero as the epoch", () => {
	const read = () => -0;
	const root = startRehearsal(100, read);
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	const session = openRehearsal(root, read);
	const target = session.begin("editor", data, id, "publication", 20);
	session.decide("editor", data, target, "confirm", "one");
	session.decide("privacy", data, target, "approve_privacy", "two");
	session.decide("publisher", data, target, "authorize", "three");

	const reopened = openRehearsal(root, () => 0);
	const history = reopened.history("auditor", id);
	expect(history.map(({ kind }) => kind)).toEqual([
		"opened",
		"confirm",
		"approve_privacy",
		"authorize",
		"publication",
	]);
	for (const { at } of history) expect(at).toBe(0);

	reopened.stop("privacy", target, "preventive_withdrawal");
	const stopped = openRehearsal(root, () => 0);
	expect(stopped.history("auditor", id)).toEqual([
		...history,
		{
			cycle: target.cycle,
			role: "privacy",
			kind: "preventive_withdrawal",
			at: 0,
		},
	]);
	expect(() =>
		stopped.begin("editor", data, id, "republication", 40),
	).toThrow();
});

test("rehydrating epoch timestamps canonicalizes negative zero", () => {
	const vault = createEditorialVault(100, () => 0);
	vault.begin("editor", data, id, "publication", 20);
	const state = vault.snapshot();
	state.latest = -0;
	state.entries[0].history[0].at = -0;
	const restored = createEditorialVault(100, () => -0, state).snapshot();
	expect(restored.latest).toBe(0);
	expect(restored.entries[0].history[0].at).toBe(0);
});

const invalidReadings = [
	NaN,
	Infinity,
	100.5,
	year10000,
	Number.MAX_SAFE_INTEGER,
	Number.MAX_SAFE_INTEGER + 1,
];

test.each(invalidReadings)(
	"a rejected clock reading of %s preserves custody across restarts",
	(at) => {
		const { state, target } = live();
		const vault = restore(state, () => at);
		expect(() => vault.publicRegistry(data)).toThrow(
			"Editorial operation denied",
		);
		const restarted = restore(vault.snapshot());
		expect(restarted.snapshot()).toEqual(state);
		expect(restarted.cycles().get(id)).toBe(target.cycle);
		vault.stop("privacy", target, "preventive_withdrawal");
		const stopped = restore(vault.snapshot());
		expect(stopped.publicRegistry(data).incidents).toEqual([]);
	},
);

test("a broken clock cannot prevent suppression or allow early republication", () => {
	const { state, target } = live();
	const broken = restore(state, () => {
		throw new Error("Unavailable");
	});
	broken.stop("privacy", target, "preventive_withdrawal");
	const vault = restore(broken.snapshot());
	expect(vault.publicRegistry(data).incidents).toEqual([]);
	expect(vault.cycles().size).toBe(0);
	expect(() => vault.begin("editor", data, id, "republication", 40)).toThrow();
	vault.stop("publisher", target, "withdrawal");
	const withdrawn = restore(vault.snapshot());
	const next = withdrawn.begin("editor", data, id, "republication", 40);
	expect(() =>
		restore(withdrawn.snapshot()).decide(
			"editor",
			data,
			next,
			"confirm",
			"one",
		),
	).toThrow();
});

test("cycle expiry, clock rollback and retention erasure survive rejected calls", () => {
	const { state } = live();
	const expired = restore(state, () => 20);
	expect(expired.publicRegistry(data).incidents).toEqual([]);
	const saved = expired.snapshot();
	expect(() => restore(saved).publicRegistry(data)).toThrow();
	const closed = restore(saved, () => 100);
	expect(() => closed.history("auditor", id)).toThrow();
	const erased = closed.snapshot();
	expect(erased).toMatchObject({
		closed: true,
		entries: [],
		used: [],
		versions: [],
	});
	expect(() => restore(erased).publicRegistry(data)).toThrow();
});

test("invalid metadata and inconsistent decision trails fail closed on opening", () => {
	const { state } = live();
	const [entry] = state.entries;
	for (const invalid of [
		null,
		{ ...state, extra: true },
		{ ...state, retainUntil: 101 },
		{ ...state, latest: 2 },
		{ ...state, closed: true },
		{ ...state, used: ["one", "one", "two"] },
		{ ...state, versions: [...state.versions, state.versions[0]] },
		{ ...state, entries: [entry, entry] },
	]) {
		expect(() => restore(invalid as VaultState)).toThrow(
			"Editorial operation denied",
		);
	}
	for (const change of [
		{ stage: "confirm" },
		{ withdrawn: true },
		{ expiresAt: 3 },
		{ lastPublished: null },
		{ history: entry.history.slice(0, -1) },
		{ history: entry.history.map((event) => ({ ...event, role: "editor" })) },
		{ target: { ...entry.target, extra: true } },
	]) {
		expect(() =>
			restore({ ...state, entries: [{ ...entry, ...change }] } as VaultState),
		).toThrow("Editorial operation denied");
	}
});
