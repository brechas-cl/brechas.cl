import { expect, test } from "vitest";
import { type Cycle, createEditorialVault } from "../src/domain/editorial";
import { projectPublicRegistry } from "../src/domain/publication";
import {
	type Candidate,
	createReconciliation,
} from "../src/domain/reconciliation";
import { type Registry, registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

const { id } = incident;
const empty = { incidents: [], organizations: [], sources: [] };

function candidate() {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
	return data;
}

function approve(
	vault: ReturnType<typeof createEditorialVault>,
	data: Registry,
	target: Cycle,
) {
	vault.decide("editor", data, target, "confirm", `${target.cycle}-1`);
	vault.decide("privacy", data, target, "approve_privacy", `${target.cycle}-2`);
	expect(vault.publicRegistry(data)).toEqual(empty);
	vault.decide("publisher", data, target, "authorize", `${target.cycle}-3`);
	expect(vault.publicRegistry(data)).toStrictEqual(projectPublicRegistry(data));
}

function setup() {
	const data = candidate();
	const vault = createEditorialVault(100, () => 1);
	const target = vault.begin("editor", data, id, "publication", 10);
	return { vault, data, target };
}

test("base authorization cannot bypass ordered roles or bind decisions to another revision", () => {
	const { vault, data, target } = setup();
	expect(vault.publicRegistry(data)).toEqual(empty);
	expect(() => vault.begin("auditor", data, id, "publication", 10)).toThrow();
	expect(() =>
		vault.decide("privacy", data, target, "approve_privacy", "early"),
	).toThrow();
	expect(() =>
		vault.decide("publisher", data, target, "confirm", "wrong"),
	).toThrow();
	expect(() =>
		vault.decide(
			"editor",
			data,
			{ ...target, revision: "other" },
			"confirm",
			"other",
		),
	).toThrow();
	vault.decide("editor", data, target, "confirm", "one");
	expect(() =>
		vault.decide("privacy", data, target, "approve_privacy", "one"),
	).toThrow();
	vault.decide("privacy", data, target, "approve_privacy", "two");
	expect(() =>
		vault.decide("editor", data, target, "authorize", "three"),
	).toThrow();
	expect(vault.publicRegistry(data)).toEqual(empty);
});

test("urgent suppression precedes final withdrawal; identical material needs three fresh events", () => {
	const { vault, data, target } = setup();
	approve(vault, data, target);
	expect(() =>
		vault.stop("auditor", target, "preventive_withdrawal"),
	).toThrow();
	vault.stop("privacy", target, "preventive_withdrawal");
	expect(vault.publicRegistry(data)).toEqual(empty);
	expect(() => vault.begin("editor", data, id, "republication", 20)).toThrow();
	expect(() => vault.stop("privacy", target, "withdrawal")).toThrow();
	vault.stop("publisher", target, "withdrawal");
	expect(() => vault.begin("editor", data, id, "renewal", 20)).toThrow();
	const next = vault.begin("editor", data, id, "republication", 20);
	expect(next.revision).toBe(target.revision);
	expect(next.cycle).not.toBe(target.cycle);
	expect(() =>
		vault.decide("editor", data, target, "confirm", "fresh"),
	).toThrow();
	expect(() =>
		vault.decide("editor", data, next, "confirm", `${target.cycle}-1`),
	).toThrow();
	expect(() =>
		vault.decide("publisher", data, next, "authorize", "early"),
	).toThrow();
	approve(vault, data, next);
	expect(() => vault.history("editor", id)).toThrow();
	const events = vault.history("auditor", id);
	expect(events.at(-1)).toStrictEqual({
		cycle: next.cycle,
		at: 1,
		role: "publisher",
		kind: "republication",
	});
	for (const event of events)
		expect(Object.keys(event).sort()).toEqual(["at", "cycle", "kind", "role"]);
	events.length = 0;
	expect(vault.history("auditor", id)).toHaveLength(12);
});

test("privacy can halt even an unfinished review without a registry or approvals", () => {
	const { vault, data, target } = setup();
	vault.stop("privacy", target, "preventive_withdrawal");
	expect(() =>
		vault.decide("editor", data, target, "confirm", "late"),
	).toThrow();
	expect(vault.publicRegistry(data)).toEqual(empty);
});

test("a failed deployment cannot restore the last withdrawn record from a backup", () => {
	const data = candidate();
	const { id } = data.incidents[0];
	let fault = false;
	const vault = createEditorialVault(100, () => {
		if (fault) throw new Error("Clock unavailable");
		return 1;
	});
	const state = createReconciliation();
	function deployment(observed: Candidate, routesVerified = true) {
		const { attempt } = state.prepare(state.reference(), observed);
		if (!attempt) throw new Error("Expected valid attempt");
		return state.confirm({
			attempt,
			observed,
			routesVerified,
			artifactVerified: true,
			derivativesVerified: true,
		});
	}
	const first = vault.begin("editor", data, id, "publication", 10);
	approve(vault, data, first);
	const backup = {
		registry: vault.publicRegistry(data),
		cycles: new Map([[id, first.cycle]]),
		artifact: "original",
	};
	expect(deployment(backup)).toBe(true);
	fault = true;
	vault.stop("privacy", first, "preventive_withdrawal");
	state.suppress(id);
	fault = false;
	const removal = {
		registry: vault.publicRegistry(data),
		cycles: new Map<string, string>(),
		artifact: "removal",
	};
	const base = state.reference();
	expect(deployment(removal, false)).toBe(false);
	expect(state.reference()).toBe(base);
	expect(state.activeIds()).toEqual([]);
	expect(deployment(removal)).toBe(true);
	vault.stop("publisher", first, "withdrawal");
	expect(state.prepare(state.reference(), backup).attempt).toBeNull();
	const fresh = vault.begin("editor", data, id, "republication", 20);
	approve(vault, data, fresh);
	expect(
		deployment({
			...backup,
			registry: vault.publicRegistry(data),
			cycles: new Map([[id, fresh.cycle]]),
		}),
	).toBe(true);
});

test("expiry is exclusive for pending and live decisions and cannot be undone by clock rollback", () => {
	let at = 1;
	const vault = createEditorialVault(100, () => at);
	const data = candidate();
	const first = vault.begin("editor", data, id, "publication", 2);
	at = 2;
	expect(() =>
		vault.decide("editor", data, first, "confirm", "late"),
	).toThrow();
	const second = vault.begin("editor", data, id, "publication", 3);
	approve(vault, data, second);
	at = 3;
	expect(vault.publicRegistry(data)).toEqual(empty);
	at = 2;
	expect(() => vault.publicRegistry(data)).toThrow();
	at = 4;
	const renewed = vault.begin("editor", data, id, "renewal", 5);
	approve(vault, data, renewed);
});

test("base permission loss and source changes invalidate cycles even after restoring old data", () => {
	const { vault, data, target } = setup();
	approve(vault, data, target);
	const pending = structuredClone(data);
	pending.incidents[0].privacyReview = { decision: "pending" };
	expect(vault.publicRegistry(pending)).toEqual(empty);
	expect(vault.publicRegistry(data)).toEqual(empty);
	const renewal = vault.begin("editor", data, id, "renewal", 12);
	vault.decide("editor", data, renewal, "confirm", "again");
	const changed = structuredClone(data);
	changed.sources[0].documentVersion++;
	expect(() =>
		vault.decide("privacy", changed, renewal, "approve_privacy", "late"),
	).toThrow();
	expect(() => vault.begin("editor", changed, id, "update", 20)).toThrow();
	expect(() => vault.publicRegistry(data)).toThrow();
	expect(vault.history("auditor", id).at(-1)?.kind).toBe("review_required");
});

function sharedCandidates(notice: number, findings: number) {
	const data = candidate();
	data.sources[0].documentVersion = notice;
	data.sources[1].documentVersion = findings;
	data.incidents.push({ ...data.incidents[0], id: "second-incident" });
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	return registrySchema.parse(data);
}

test.each(["decide", "begin", "publicRegistry"])(
	"%s observes newer evidence even when no editorial action succeeds",
	(operation) => {
		const vault = createEditorialVault(100, () => 1);
		const initial = sharedCandidates(1, 1);
		const newer = sharedCandidates(2, 1);
		const old = vault.begin("editor", initial, id, "publication", 10);
		const current = vault.begin("editor", initial, id, "publication", 10);

		if (operation === "decide") {
			expect(() =>
				vault.decide("editor", newer, old, "confirm", "late"),
			).toThrow();
		} else if (operation === "begin") {
			expect(() => vault.begin("editor", newer, id, "renewal", 10)).toThrow();
		} else {
			expect(vault.publicRegistry(newer)).toEqual(empty);
		}

		expect(vault.history("auditor", id).at(-1)).toMatchObject({
			cycle: current.cycle,
			role: "system",
			kind: "review_required",
		});
		expect(() => vault.publicRegistry(initial)).toThrow();
	},
);

test("wrong roles cannot advance sources and a replaced cycle cannot confirm its successor", () => {
	const vault = createEditorialVault(100, () => 1);
	const initial = sharedCandidates(1, 1);
	const newer = sharedCandidates(2, 1);
	const old = vault.begin("editor", initial, id, "publication", 10);
	const current = vault.begin("editor", initial, id, "publication", 10);
	expect(() => vault.begin("auditor", newer, id, "publication", 10)).toThrow();
	expect(() => vault.decide("privacy", newer, old, "confirm", "one")).toThrow();
	expect(() =>
		vault.decide("editor", initial, old, "confirm", "one"),
	).toThrow();
	vault.decide("editor", initial, current, "confirm", "one");
});

test("a shared source advances even when an earlier source regresses", () => {
	const vault = createEditorialVault(100, () => 1);
	const initial = sharedCandidates(2, 1);
	for (const item of initial.incidents)
		vault.begin("editor", initial, item.id, "publication", 10);
	const mixed = sharedCandidates(1, 2);
	expect(() => vault.publicRegistry(mixed)).toThrow();
	for (const item of initial.incidents)
		expect(vault.history("auditor", item.id).at(-1)?.kind).toBe(
			"review_required",
		);
	expect(() => vault.publicRegistry(initial)).toThrow();
	expect(() => vault.publicRegistry(mixed)).toThrow();
	expect(vault.publicRegistry(sharedCandidates(2, 2))).toEqual(empty);
});

test.each(["", "#:~:text=notice"])(
	"an unreferenced document blocks older shared copies across IDs (%s)",
	(fragment) => {
		const vault = createEditorialVault(100, () => 1);
		const stale = sharedCandidates(1, 1);
		const [notice] = stale.sources;
		const alias = {
			...notice,
			id: "notice-alt",
			url: notice.url + fragment,
			documentVersion: 2,
		};
		expect(vault.publicRegistry({ ...empty, sources: [alias] })).toEqual(empty);
		for (const item of stale.incidents)
			expect(() =>
				vault.begin("editor", stale, item.id, "publication", 10),
			).toThrow();
		const newer = sharedCandidates(3, 1);
		const target = vault.begin("editor", newer, id, "publication", 10);
		vault.decide("editor", newer, target, "confirm", "one");
		vault.decide("privacy", newer, target, "approve_privacy", "two");
		vault.decide("publisher", newer, target, "authorize", "three");
		expect(vault.publicRegistry(newer).incidents).toHaveLength(1);
	},
);

test("the retention cutoff closes access to the whole vault even after moving the clock back", () => {
	let at = 1;
	const vault = createEditorialVault(8, () => at);
	const data = candidate();
	expect(() => vault.begin("editor", data, id, "publication", 9)).toThrow();
	approve(vault, data, vault.begin("editor", data, id, "publication", 8));
	at = 8;
	expect(() => vault.history("auditor", id)).toThrow();
	at = 2;
	expect(() => vault.publicRegistry(data)).toThrow();
	expect(() => vault.history("auditor", id)).toThrow();
});

test.each(["correction", "update"] as const)(
	"%s needs renewed base reviews and a matching change",
	(kind) => {
		const { vault, data, target } = setup();
		approve(vault, data, target);
		data.sources[0].documentVersion++;
		const item = data.incidents[0];
		item.changes = [
			{
				kind,
				date: publicCopy.publishedOn,
				reason: "Synthetic revision.",
				scope: "Synthetic summary.",
			},
		];
		expect(vault.publicRegistry(data)).toEqual(empty);
		data.incidents[0] = syntheticAuthorization(
			registrySchema.parse(data).incidents[0],
			data,
		);
		expect(() =>
			vault.begin(
				"editor",
				data,
				id,
				kind === "update" ? "correction" : "update",
				20,
			),
		).toThrow();
		const next = vault.begin("editor", data, id, kind, 20);
		approve(vault, data, next);
		expect(vault.history("auditor", id).at(-1)?.kind).toBe(kind);
	},
);
