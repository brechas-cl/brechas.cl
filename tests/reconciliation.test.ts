import { expect, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import {
	type Candidate,
	createReconciliation,
} from "../src/domain/reconciliation";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

const id = incident.id;
const empty: Candidate = {
	registry: { incidents: [], organizations: [], sources: [] },
	cycles: new Map(),
	artifact: "empty",
};

function candidate(cycle = "first"): Candidate {
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	data.incidents = [syntheticAuthorization(data.incidents[0], data)];
	return {
		registry: projectPublicRegistry(data),
		cycles: new Map([[id, cycle]]),
		artifact: "release",
	};
}

const other = "synthetic-b";

function pair(first = "first", second = "b"): Candidate {
	const next = candidate(first);
	const secondIncident = structuredClone(next.registry.incidents[0]);
	next.registry.incidents.push({ ...secondIncident, id: other });
	next.cycles = new Map([...next.cycles, [other, second]]);
	return next;
}

function proof(attempt: symbol | null, observed: Candidate) {
	if (!attempt) throw new Error("Expected a valid plan");
	return {
		attempt,
		observed,
		artifactVerified: true,
		routesVerified: true,
		derivativesVerified: true,
	};
}

function published() {
	const state = createReconciliation();
	const initial = candidate();
	const base = state.reference();
	const plan = state.prepare(base, initial);
	expect(plan.added).toEqual([id]);
	expect(state.activeIds()).toEqual([]);
	expect(state.reference()).toBe(base);
	expect(state.confirm(proof(plan.attempt, structuredClone(initial)))).toBe(
		true,
	);
	return state;
}

test("an unexplained omission requires review and never creates a withdrawal", () => {
	const state = published();
	const base = state.reference();
	expect(state.prepare(base, empty)).toMatchObject({
		missing: [id],
		withdrawals: [],
		attempt: null,
	});
	expect(state.activeIds()).toEqual([id]);
	expect(state.prepare(base, candidate()).changed).toEqual([]);
});

test("only expiry of the confirmed cycle can accompany a confirmed record's removal", () => {
	const state = createReconciliation();
	deploy(state, pair());
	const expired = new Map([[other, "b"]]);
	state.suppress("never-published");
	expect(state.prepare(state.reference(), candidate(), expired)).toMatchObject({
		missing: [other],
		expired: [],
		attempt: null,
	});
	state.suppress(id);
	const base = state.reference();
	for (const unproven of [undefined, new Map([[other, "unconfirmed"]])]) {
		expect(state.prepare(base, empty, unproven)).toMatchObject({
			missing: [other],
			expired: [],
			attempt: null,
		});
	}
	expect(state.prepare(base, candidate(), expired)).toMatchObject({
		blocked: [id],
		attempt: null,
	});
	const plan = state.prepare(base, empty, expired);
	expect(plan).toMatchObject({
		withdrawals: ["never-published", id],
		expired: [other],
		missing: [],
	});
	expect(state.confirm(proof(plan.attempt, empty))).toBe(true);
	const reopened = createReconciliation(state.snapshot());
	expect(reopened.activeIds()).toEqual([]);
	expect(reopened.prepare(reopened.reference(), pair())).toMatchObject({
		blocked: [id, other],
		attempt: null,
	});
});

test.each(["sources", "organizations", "incidents"] as const)(
	"changes in %s require a fresh cycle",
	(field) => {
		const state = published();
		const base = state.reference();
		const next = candidate();
		const data = next.registry;
		if (field === "sources") data.sources[0].title += "!";
		if (field === "organizations") data.organizations[0].name += "!";
		if (field === "incidents") data.incidents[0].facts[0].fact += "!";
		expect(state.prepare(base, next)).toMatchObject({
			changed: [id],
			blocked: [id],
			attempt: null,
		});
		next.cycles = new Map([[id, "second"]]);
		expect(state.confirm(proof(state.prepare(base, next).attempt, next))).toBe(
			true,
		);
		expect(state.prepare(state.reference(), candidate()).blocked).toEqual([id]);
	},
);

test("urgent suppression survives failure and forbids restoring even identical material with old cycles", () => {
	const state = published();
	const old = state.reference();
	const renewal = candidate("renewal");
	const plan = state.prepare(old, renewal);
	expect(plan.changed).toEqual([id]);
	state.suppress(id);
	expect(state.confirm(proof(plan.attempt, renewal))).toBe(false);
	expect(() => state.prepare(old, empty)).toThrow();
	const base = state.reference();
	const removal = state.prepare(base, empty);
	expect(removal.withdrawals).toEqual([id]);
	const check = proof(removal.attempt, empty);
	expect(state.confirm({ ...check, routesVerified: false })).toBe(false);
	expect(state.confirm(check)).toBe(false);
	expect(state.activeIds()).toEqual([]);
	expect(state.prepare(base, candidate()).blocked).toEqual([id]);
	expect(state.confirm(proof(state.prepare(base, empty).attempt, empty))).toBe(
		true,
	);
	const current = state.reference();
	for (const stale of [candidate(), renewal]) {
		expect(state.prepare(current, stale)).toMatchObject({
			restored: [id],
			blocked: [id],
			attempt: null,
		});
	}
	const fresh = candidate("fresh");
	expect(
		state.confirm(proof(state.prepare(current, fresh).attempt, fresh)),
	).toBe(true);
	expect(state.activeIds()).toEqual([id]);
});

function deploy(
	state: ReturnType<typeof createReconciliation>,
	next: Candidate,
) {
	const plan = state.prepare(state.reference(), next);
	expect(state.confirm(proof(plan.attempt, next))).toBe(true);
}

test.each(["missing", "blocked", "suppressed", "mismatch", "unverified"])(
	"a cycle seen during %s cannot restore a withdrawn incident",
	(reason) => {
		const state = createReconciliation();
		deploy(state, pair());
		const base = state.reference();
		const old = pair("a2");
		if (reason === "missing") {
			expect(state.prepare(base, candidate("a2"))).toMatchObject({
				missing: [other],
				attempt: null,
			});
		} else if (reason === "blocked") {
			const incompatible = pair("a2", "first");
			expect(state.prepare(base, incompatible)).toMatchObject({
				blocked: [other],
				attempt: null,
			});
		} else if (reason !== "suppressed") {
			const check = proof(state.prepare(base, pair()).attempt, old);
			check.routesVerified = reason !== "unverified";
			expect(state.confirm(check)).toBe(false);
		}
		state.suppress(id);
		if (reason === "suppressed") {
			expect(state.prepare(state.reference(), old).blocked).toEqual([id]);
		}
		const remaining = pair();
		remaining.registry.incidents.shift();
		remaining.cycles = new Map([[other, "b"]]);
		deploy(state, remaining);
		for (let retry = 0; retry < 2; retry++) {
			expect(state.prepare(state.reference(), old)).toMatchObject({
				restored: [id],
				blocked: [id],
				attempt: null,
			});
		}
		deploy(state, pair("a3"));
	},
);

test.each(["stale reference", "stale attempt", "no pending attempt"])(
	"cycles observed with %s cannot restore withdrawn material",
	(reason) => {
		const state = createReconciliation();
		const old = state.reference();
		deploy(state, candidate());
		const base = state.reference();
		const renewal = pair("a2", "b2");
		if (reason === "stale reference") {
			expect(() => state.prepare(old, renewal)).toThrow("Stale reference");
		} else {
			if (reason === "stale attempt") state.prepare(base, candidate());
			expect(state.confirm(proof(Symbol(), renewal))).toBe(false);
		}
		expect(state.reference()).toBe(base);
		expect(state.activeIds()).toEqual([id]);
		state.suppress(id);
		deploy(state, empty);
		expect(state.prepare(state.reference(), renewal)).toMatchObject({
			restored: [id],
			blocked: [id, other],
			attempt: null,
		});
		deploy(state, candidate("a3"));
	},
);

test("stale messages cannot cancel a valid deployment", () => {
	const state = published();
	const next = candidate("renewal");
	const plan = state.prepare(state.reference(), next);
	expect(() => state.prepare(Symbol(), next)).toThrow("Stale reference");
	expect(state.confirm(proof(Symbol(), next))).toBe(false);
	expect(state.confirm(proof(plan.attempt, next))).toBe(true);
});

test("stale messages preserve only the existing retry reservation", () => {
	const state = published();
	const base = state.reference();
	const next = candidate("reserved");
	const check = proof(state.prepare(base, next).attempt, next);
	const stale = candidate("stale");
	expect(() => state.prepare(Symbol(), stale)).toThrow("Stale reference");
	const unexpected = candidate("unexpected");
	expect(state.confirm(proof(Symbol(), unexpected))).toBe(false);
	expect(state.confirm({ ...check, routesVerified: false })).toBe(false);
	expect(state.prepare(base, stale).blocked).toEqual([id]);
	expect(state.prepare(base, unexpected).blocked).toEqual([id]);
	deploy(state, next);
});

test("malformed observations preserve rejection errors and do not consume cycles", () => {
	const state = published();
	const next = candidate("renewal");
	const malformed = { ...next, artifact: "" };
	const plan = state.prepare(state.reference(), candidate());
	const check = proof(plan.attempt, malformed);
	expect(() => state.prepare(Symbol(), malformed)).toThrow("Stale reference");
	expect(state.confirm(proof(Symbol(), malformed))).toBe(false);
	expect(() => state.confirm(check)).toThrow("Invalid reference");
	expect(state.confirm(check)).toBe(false);
	deploy(state, next);
});

test("resolving an omission allows only the original renewal content", () => {
	const state = createReconciliation();
	deploy(state, pair());
	const base = state.reference();
	expect(state.prepare(base, candidate("a2")).missing).toEqual([other]);
	const altered = pair("a2");
	altered.registry.incidents[0].facts[0].fact += "!";
	for (let retry = 0; retry < 2; retry++) {
		expect(state.prepare(base, altered)).toMatchObject({
			blocked: [id],
			attempt: null,
		});
	}
	deploy(state, pair("a2"));
});

test("only the latest attempt can confirm once, even for an empty registry", () => {
	const state = createReconciliation();
	const base = state.reference();
	const first = proof(state.prepare(base, empty).attempt, empty);
	const second = proof(state.prepare(base, empty).attempt, empty);
	expect(state.confirm(first)).toBe(false);
	expect(state.confirm(second)).toBe(true);
	expect(state.confirm(second)).toBe(false);
	expect(() => state.prepare(base, empty)).toThrow();
});

test.each([
	"artifact",
	"cycle",
	"content",
	"artifactVerified",
	"derivativesVerified",
])("rejects mismatch or failure: %s", (field) => {
	const state = createReconciliation();
	const base = state.reference();
	const next = candidate();
	const check = proof(state.prepare(base, next).attempt, next);
	if (field === "artifact") next.artifact = "other";
	if (field === "cycle") next.cycles = new Map([[id, "other"]]);
	if (field === "content") next.registry.sources[0].title += "!";
	if (field === "artifactVerified" || field === "derivativesVerified")
		check[field] = false;
	expect(state.confirm(check)).toBe(false);
	expect(state.reference()).toBe(base);
	expect(state.activeIds()).toEqual([]);
	const retry = candidate();
	expect(state.confirm(proof(state.prepare(base, retry).attempt, retry))).toBe(
		true,
	);
});

test("rejects incomplete projections and ambiguous cycle assignments", () => {
	const state = createReconciliation();
	const previous = proof(
		state.prepare(state.reference(), empty).attempt,
		empty,
	);
	const next = candidate();
	const prepare = () => state.prepare(state.reference(), next);
	next.cycles = new Map();
	expect(prepare).toThrow();
	expect(state.confirm(previous)).toBe(false);
	next.cycles = new Map([
		[id, "one"],
		["other", "one"],
	]);
	next.registry.incidents.push({ ...next.registry.incidents[0], id: "other" });
	expect(prepare).toThrow();
	next.cycles = new Map([
		[id, "one"],
		["other", "two"],
	]);
	next.registry.sources = [];
	expect(prepare).toThrow();
});
