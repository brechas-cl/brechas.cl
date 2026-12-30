import { spawnSync } from "node:child_process";
import {
	appendFileSync,
	existsSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { decodeExchange } from "../scripts/editorial/exchange";
import { createRenderer } from "../scripts/editorial/render";
import { openRehearsal, startRehearsal } from "../scripts/editorial/session";
import { discardStore } from "../scripts/editorial/storage";
import type { DisclosureInput } from "../src/domain/disclosure";
import type { Cycle, Release } from "../src/domain/editorial";
import { type Registry, registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

const at = Date.UTC(2026, 2, 1);
const clock = () => at;
const expires = at + 86_400_000;
const retain = expires + 86_400_000;
const empty = { balance: null, events: [] };
const roots: string[] = [];
const ids = ["synthetic-first", "synthetic-second"];

function start() {
	const root = startRehearsal(retain, clock);
	roots.push(root);
	return root;
}

afterEach(() => {
	for (const root of roots.splice(0))
		rmSync(root, { recursive: true, force: true });
});

function material(version: number): Registry {
	const data = registrySchema.parse({
		...registry,
		incidents: ids.map((id) => ({
			...incident,
			id,
			publicCopy: { ...publicCopy, title: `Synthetic case ${id}` },
			summary: `Synthetic description ${id} version ${version}`,
			changes:
				version === 1
					? undefined
					: [
							{
								kind: "correction",
								reason: "Synthetic new evidence",
								date: "2026-01-22",
								scope: "Synthetic figures",
							},
						],
		})),
	});
	data.sources[0].documentVersion = version;
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	return data;
}

function authorize(
	root: string,
	data: Registry,
	id: string,
	release: Release,
	expiresAt = expires,
): Cycle {
	const session = openRehearsal(root, clock);
	const target = session.begin("editor", data, id, release, expiresAt);
	session.decide("editor", data, target, "confirm", `${release}-${id}-one`);
	session.decide(
		"privacy",
		data,
		target,
		"approve_privacy",
		`${release}-${id}-two`,
	);
	session.decide(
		"publisher",
		data,
		target,
		"authorize",
		`${release}-${id}-three`,
	);
	return target;
}

function history(year: string) {
	const notice = {
		eventId: "synthetic-notice",
		kind: "publication" as const,
		month: "2024-01",
		revision: "notice-review",
	};
	const scope = {
		...notice,
		approved: true,
		permanentRetention: true,
		mode: "notice" as const,
	};
	const balance = {
		period: year,
		recordIds: ["a", "b", "c", "d", "e"],
		revision: "balance-review",
	};
	const totals = {
		...balance,
		approved: true,
		permanentRetention: true,
		mode: "indicator" as const,
	};
	return {
		events: [
			{
				...notice,
				status: "final",
				editorial: { ...scope, role: "editorial" },
				privacy: { ...scope, role: "privacy" },
			},
		],
		balance: {
			...balance,
			status: "final",
			priorBalances: "none",
			inferenceRisk: "cleared",
			editorial: { ...totals, role: "editorial" },
			privacy: { ...totals, role: "privacy" },
		},
	} satisfies Pick<DisclosureInput, "events" | "balance">;
}

function checkAbsent(root: string, marker: string) {
	for (const file of readdirSync(root, {
		recursive: true,
		withFileTypes: true,
	})) {
		if (!file.isFile()) continue;
		expect(file.name.includes(marker)).toBe(false);
		expect(
			readFileSync(join(file.parentPath, file.name)).includes(marker),
		).toBe(false);
	}
}

function restart(
	root: string,
	expected: string[],
	pending?: { data: Registry; id: string; receipt: string | null },
	now = at,
) {
	const child = spawnSync(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			`
		import assert from 'node:assert/strict';
		import { readFileSync } from 'node:fs';
		import { decodeExchange } from './scripts/editorial/exchange.ts';
		import { openRehearsal } from './scripts/editorial/session.ts';
		const { root, at, expected, pending, empty, expires } = JSON.parse(readFileSync(0, 'utf8'));
		const session = openRehearsal(root, () => at);
		const { active, receipt } = session.confirmed();
		assert.deepEqual(active, expected);
		if (pending) {
			assert.equal(receipt, pending.receipt);
			const { registry } = decodeExchange(session.exchange(pending.data, empty));
			assert.deepEqual(registry.incidents.map(({ id }) => id), expected);
			assert.throws(() => session.begin('editor', pending.data, pending.id, 'republication', expires));
		}
	`,
		],
		{
			input: JSON.stringify({
				root,
				at: now,
				expected,
				pending,
				empty,
				expires,
			}),
			stdio: ["pipe", "ignore", "ignore"],
		},
	);
	expect(child.status).toBe(0);
}

test("confirmed output survives restart, suppresses on withdrawal and cannot be restored from a stale backup", () => {
	const root = start();
	const renderer = createRenderer();
	const session = openRehearsal(root, clock);
	const first = material(1);
	const revised = material(2);
	try {
		for (const id of ids) authorize(root, first, id, "publication");
		const disclosures = history("2023");
		expect(session.publish(first, disclosures, renderer).added).toEqual(ids);
		restart(root, ids);
		const before = session.confirmed();
		expect(before.receipt).toMatch(/^[a-f0-9]{64}$/);
		const prior = openRehearsal(root, clock);
		const other = history("2022");
		other.events[0].month =
			other.events[0].privacy.month =
			other.events[0].editorial.month =
				"2023-02";
		expect(decodeExchange(prior.exchange(first, other)).transparency).toEqual({
			notices: [],
			indicator: null,
		});
		const changed = structuredClone(first);
		changed.sources[0].documentVersion++;
		expect(
			decodeExchange(prior.exchange(changed, empty)).registry.incidents,
		).toHaveLength(0);
		expect(() => prior.exchange(first, empty)).toThrow();
		for (const id of ids)
			expect(prior.history("auditor", id).at(-1)?.kind).toBe("review_required");
		let copied = false;
		expect(() =>
			prior.publish(revised, empty, renderer, () => {
				copied = true;
			}),
		).toThrow();
		expect(copied).toBe(false);
		expect(prior.confirmed()).toEqual(before);
		const [target] = ids.map((id) =>
			authorize(root, revised, id, "correction"),
		);
		expect(session.publish(revised, empty, renderer).changed).toEqual(ids);
		const confirmed = session.confirmed();
		expect(confirmed.receipt).not.toBe(before.receipt);
		const file = join(root, "vault.json");
		const old = readFileSync(file);
		session.stop("privacy", target, "preventive_withdrawal");
		restart(root, [ids[1]]);
		expect(() =>
			session.publish(revised, empty, renderer, (path) =>
				appendFileSync(join(path, "index.html"), "altered"),
			),
		).toThrow();
		expect(session.confirmed()).toEqual({
			active: [ids[1]],
			receipt: confirmed.receipt,
		});
		session.stop("publisher", target, "withdrawal");
		restart(root, [ids[1]]);
		const pending = openRehearsal(root, clock);
		expect(() =>
			pending.begin("editor", revised, ids[0], "republication", expires),
		).toThrow();
		expect(pending.exchange(revised, empty)).not.toContain(ids[0]);
		const withdrawal = session.publish(revised, empty, renderer, (path) => {
			checkAbsent(path, ids[0]);
			checkAbsent(path, target.cycle);
			checkAbsent(path, target.revision);
			checkAbsent(path, "synthetic-privacy");
			expect(existsSync(join(path, `brechas/${ids[1]}/index.html`))).toBe(true);
		});
		expect(withdrawal.withdrawals).toEqual([ids[0]]);
		const current = readFileSync(file);
		writeFileSync(file, old);
		expect(() => openRehearsal(root, clock).exchange(revised, empty)).toThrow();
		writeFileSync(file, current);
		restart(root, [ids[1]]);
		const next = prior.begin(
			"editor",
			revised,
			ids[0],
			"republication",
			expires,
		);
		expect(next.revision).toBe(target.revision);
		expect(next.cycle).not.toBe(target.cycle);
		expect(() =>
			prior.decide(
				"editor",
				revised,
				next,
				"confirm",
				`correction-${ids[0]}-one`,
			),
		).toThrow();
		prior.decide("editor", revised, next, "confirm", "new-one");
		prior.decide("privacy", revised, next, "approve_privacy", "new-two");
		expect(
			decodeExchange(prior.exchange(revised, empty)).registry.incidents.map(
				(item) => item.id,
			),
		).toEqual([ids[1]]);
		prior.decide("publisher", revised, next, "authorize", "new-three");
		expect(prior.publish(revised, empty, renderer).restored).toEqual([ids[0]]);
		restart(root, ids);
		const expired = openRehearsal(root, () => retain);
		const last = expired.confirmed();
		restart(root, ids);
		const reopened = openRehearsal(root, () => retain);
		expect(() =>
			reopened.stop("auditor", next, "preventive_withdrawal"),
		).toThrow();
		expect(() =>
			reopened.stop("privacy", target, "preventive_withdrawal"),
		).toThrow();
		expect(() =>
			reopened.stop(
				"privacy",
				{ ...next, id: ids[1] },
				"preventive_withdrawal",
			),
		).toThrow();
		expect(reopened.confirmed()).toEqual(last);
		const { id, cycle } = next;
		reopened.stop("privacy", { id, cycle }, "preventive_withdrawal");
		restart(root, [ids[1]]);
		expect(reopened.confirmed().receipt).toBe(last.receipt);
		expect(readFileSync(file, "utf8")).not.toContain(next.cycle);
		discardStore(root);
		expect(existsSync(root)).toBe(false);
	} finally {
		renderer.dispose();
	}
}, 180_000);

test("a preventive stop with an invalid clock survives restart until absence is confirmed", () => {
	const root = start();
	const data = material(1);
	const renderer = createRenderer();
	try {
		const [target, other] = ids.map((id) =>
			authorize(root, data, id, "publication"),
		);
		const session = openRehearsal(root, clock);
		expect(session.publish(data, empty, renderer).added).toEqual(ids);
		const before = session.confirmed();
		expect(before.receipt).toMatch(/^[a-f0-9]{64}$/);

		const invalid = openRehearsal(root, () => Number.NaN);
		expect(() => invalid.exchange(data, empty)).toThrow();
		let copied = false;
		expect(() =>
			invalid.publish(data, empty, renderer, () => {
				copied = true;
			}),
		).toThrow();
		expect(copied).toBe(false);
		expect(invalid.confirmed()).toEqual(before);
		const { id, cycle } = target;
		invalid.stop("privacy", { id, cycle }, "preventive_withdrawal");

		restart(root, [other.id], { data, id: target.id, receipt: before.receipt });
		const reopened = openRehearsal(root, clock);
		expect(reopened.history("auditor", target.id).at(-1)).toMatchObject({
			cycle: target.cycle,
			kind: "preventive_withdrawal",
		});
		reopened.stop("publisher", target, "withdrawal");
		const republish = () =>
			reopened.begin("editor", data, target.id, "republication", expires);
		expect(republish).toThrow();
		const absence = reopened.publish(data, empty, renderer, (path) => {
			checkAbsent(path, target.id);
			expect(existsSync(join(path, `brechas/${other.id}/index.html`))).toBe(
				true,
			);
		});
		expect(absence.withdrawals).toEqual([target.id]);
		expect(reopened.confirmed().receipt).not.toBe(before.receipt);
		expect(republish().cycle).not.toBe(target.cycle);
	} finally {
		renderer.dispose();
	}
}, 180_000);

test("a preventive withdrawal and simultaneous expiry require a verified copy without either case", () => {
	const root = start();
	const data = material(1);
	const deadline = expires - 3_600_000;
	const atExpiry = () => deadline;
	const a = authorize(root, data, ids[0], "publication");
	const b = authorize(root, data, ids[1], "publication", deadline);
	const renderer = createRenderer();
	try {
		const initial = openRehearsal(root, clock);
		expect(initial.publish(data, empty, renderer).added).toEqual(ids);
		const before = initial.confirmed();
		expect(before.active).toEqual(ids);
		expect(before.receipt).toMatch(/^[a-f0-9]{64}$/);

		const session = openRehearsal(root, atExpiry);
		session.stop("privacy", a, "preventive_withdrawal");
		function inspect(path: string) {
			for (const id of ids) {
				expect(existsSync(join(path, "brechas", id))).toBe(false);
				checkAbsent(path, id);
			}
		}
		let copied = false;
		let injected = false;
		expect(() =>
			session.publish(data, empty, renderer, (path) => {
				copied = true;
				inspect(path);
				appendFileSync(join(path, "index.html"), b.id);
				injected = true;
			}),
		).toThrow();
		expect(copied).toBe(true);
		expect(injected).toBe(true);
		const retry = openRehearsal(root, atExpiry);
		const pending = retry.confirmed();
		expect(pending.receipt).toBe(before.receipt);
		expect(pending.active).not.toContain(a.id);
		expect(
			decodeExchange(retry.exchange(data, empty)).registry.incidents,
		).toEqual([]);

		let inspected = false;
		const diff = retry.publish(data, empty, renderer, (path) => {
			inspect(path);
			inspected = true;
		});
		expect(inspected).toBe(true);
		expect(diff).toMatchObject({
			withdrawals: [a.id],
			expired: [b.id],
			missing: [],
			blocked: [],
		});
		const confirmed = retry.confirmed();
		expect(confirmed.active).toEqual([]);
		expect(confirmed.receipt).toMatch(/^[a-f0-9]{64}$/);
		expect(confirmed.receipt).not.toBe(before.receipt);
		restart(root, [], { data, id: a.id, receipt: confirmed.receipt }, deadline);
		const reopened = openRehearsal(root, atExpiry);
		expect(reopened.history("auditor", a.id).at(-1)).toMatchObject({
			cycle: a.cycle,
			kind: "preventive_withdrawal",
			role: "privacy",
		});
		expect(reopened.history("auditor", b.id).at(-1)).toMatchObject({
			cycle: b.cycle,
			kind: "review_required",
			role: "system",
		});
	} finally {
		renderer.dispose();
	}
}, 180_000);

test("stopping confirmed cycles invalidates an open renewal and an authorized correction", () => {
	const root = start();
	const session = openRehearsal(root, clock);
	const renderer = createRenderer();
	const first = material(1);
	const revised = material(1);
	revised.incidents[1] = syntheticAuthorization(
		material(2).incidents[1],
		revised,
	);
	try {
		const [a, other] = ids.map((id) =>
			authorize(root, first, id, "publication"),
		);
		session.publish(first, empty, renderer);
		const before = session.confirmed();
		const stale = session.begin("editor", revised, a.id, "renewal", expires);
		const renewal = session.begin("editor", revised, a.id, "renewal", expires);
		const correction = authorize(root, revised, other.id, "correction");
		expect(correction.revision).not.toBe(other.revision);
		for (const role of ["auditor", "publisher"] as const)
			expect(() => session.stop(role, a, "preventive_withdrawal")).toThrow();
		for (const { id, cycle } of [
			stale,
			{ id: other.id, cycle: a.cycle },
			renewal,
		])
			expect(() =>
				session.stop("privacy", { id, cycle }, "preventive_withdrawal"),
			).toThrow();
		expect(session.confirmed()).toEqual(before);
		const { id, cycle } = a;
		session.stop("privacy", { id, cycle }, "preventive_withdrawal");
		restart(root, [other.id]);
		session.stop("editor", other, "preventive_withdrawal");
		restart(root, []);
		const reopened = openRehearsal(root, clock);
		let altered = false;
		expect(() =>
			reopened.publish(revised, empty, renderer, (path) => {
				appendFileSync(join(path, "index.html"), "altered");
				altered = true;
			}),
		).toThrow();
		expect(altered).toBe(true);
		expect(reopened.confirmed()).toEqual({
			active: [],
			receipt: before.receipt,
		});
		for (const target of [renewal, correction]) {
			expect(reopened.history("auditor", target.id).at(-1)).toMatchObject({
				cycle: target.cycle,
				kind: "preventive_withdrawal",
			});
			reopened.stop("publisher", target, "withdrawal");
		}
		expect(reopened.publish(revised, empty, renderer).withdrawals).toEqual(ids);
		restart(root, []);
		expect(() =>
			reopened.decide("editor", revised, renewal, "confirm", "stale-confirm"),
		).toThrow();
		expect(
			decodeExchange(reopened.exchange(revised, empty)).registry.incidents,
		).toEqual([]);
		const next = reopened.begin(
			"editor",
			revised,
			other.id,
			"republication",
			expires,
		);
		expect(next.cycle).not.toBe(correction.cycle);
		reopened.decide("editor", revised, next, "confirm", "fresh-one");
		reopened.decide("privacy", revised, next, "approve_privacy", "fresh-two");
		expect(reopened.exchange(revised, empty)).not.toContain(other.id);
		reopened.decide("publisher", revised, next, "authorize", "fresh-three");
		expect(reopened.publish(revised, empty, renderer).restored).toEqual([
			other.id,
		]);
	} finally {
		renderer.dispose();
	}
}, 180_000);

test.each(["begin", "decide"])(
	"suppressed %s persists shared source changes only for authorized roles",
	(operation) => {
		const root = start();
		const session = openRehearsal(root, clock);
		const first = material(1);
		const revised = structuredClone(first);
		revised.sources[0].documentVersion++;
		revised.incidents = revised.incidents.map((item) =>
			syntheticAuthorization(item, revised),
		);
		const target = authorize(root, first, ids[0], "publication");
		authorize(root, first, ids[1], "publication");
		session.stop("privacy", target, "preventive_withdrawal");
		const stopped = session.history("auditor", target.id);
		function attempt(role: "editor" | "privacy") {
			if (operation === "begin")
				return session.begin(
					role,
					revised,
					target.id,
					"republication",
					expires,
				);
			session.decide(role, revised, target, "confirm", "blocked-confirm");
		}
		expect(() => attempt("privacy")).toThrow();
		expect(session.exchange(first, empty)).toContain(ids[1]);
		expect(() => attempt("editor")).toThrow();
		const reopened = openRehearsal(root, clock);
		expect(reopened.history("auditor", target.id)).toEqual(stopped);
		expect(reopened.history("auditor", ids[1]).at(-1)).toMatchObject({
			role: "system",
			kind: "review_required",
		});
		const renderer = createRenderer();
		try {
			expect(() => reopened.publish(first, empty, renderer)).toThrow();
			expect(() => reopened.exchange(first, empty)).toThrow();
			expect(reopened.confirmed()).toEqual({ active: [], receipt: null });
		} finally {
			renderer.dispose();
		}
	},
);

test("expiry erases private records without clearing a preventive stop", () => {
	const root = start();
	const data = material(1);
	const target = authorize(root, data, ids[0], "publication");
	const session = openRehearsal(root, clock);
	expect(() => session.stop("auditor", target, "withdrawal")).toThrow();
	session.stop("privacy", target, "preventive_withdrawal");
	expect(() =>
		openRehearsal(root, () => retain).exchange(data, empty),
	).toThrow();
	expect(() => session.exchange(data, empty)).toThrow();
	expect(readFileSync(join(root, "vault.json"), "utf8")).not.toContain(
		target.cycle,
	);
	expect(
		JSON.parse(readFileSync(join(root, "control.json"), "utf8")).value.ledger
			.suppressed,
	).toEqual([ids[0]]);
});

async function publishArtifact(
	session: ReturnType<typeof openRehearsal>,
	...args: Parameters<typeof session.publish>
) {
	return session.publish(...args);
}

async function casesCiting(data: Registry, sourceId: string) {
	const { citedSourceIds } = await import("../src/domain/verification");
	return data.incidents
		.filter((item) => citedSourceIds(item).has(sourceId))
		.map(({ id }) => id);
}

function sharedSourceMaterial(version: number): Registry {
	const data = material(version);
	data.sources[0].title = `Synthetic source version ${version}`;
	data.incidents = data.incidents.map((item) => {
		const { publicCopy, figures } = item;
		if (!publicCopy || !figures) throw new Error("Incomplete synthetic case");
		return syntheticAuthorization(
			{
				...item,
				publicCopy: {
					...publicCopy,
					title: `Synthetic case ${item.id} version ${version}`,
					publishedOn: version === 1 ? publicCopy.publishedOn : "2026-02-01",
				},
				figures: figures.map((figure) => ({
					...figure,
					value: version === 1 ? figure.value : 137,
				})),
			},
			data,
		);
	});
	return data;
}

test("a correction request withdraws an unchanged case before review and republication", async () => {
	const root = start();
	const data = material(1);
	const session = openRehearsal(root, clock);
	const [target, other] = ids.map((id) =>
		authorize(root, data, id, "publication"),
	);
	const renderer = createRenderer();
	const visible = () =>
		decodeExchange(session.exchange(data, empty)).registry.incidents.map(
			({ id }) => id,
		);
	function verifyAbsence(path: string) {
		checkAbsent(path, target.id);
		expect(existsSync(join(path, `brechas/${other.id}/index.html`))).toBe(true);
	}
	try {
		let cachedRss = "";
		const initial = await publishArtifact(
			session,
			data,
			empty,
			renderer,
			(path) => {
				cachedRss = readFileSync(join(path, "rss.xml"), "utf8");
			},
		);
		expect(initial.added).toEqual(ids);
		expect(cachedRss).toContain(target.id);
		const { receipt } = session.confirmed();

		const request = { caseId: target.id, sourceId: data.sources[0].id };
		session.stop(
			"editor",
			{ id: request.caseId, cycle: target.cycle },
			"preventive_withdrawal",
		);
		expect(visible()).toEqual([other.id]);
		let staleCopy = false;
		await expect(
			publishArtifact(session, data, empty, renderer, (path) => {
				writeFileSync(join(path, "rss.xml"), cachedRss);
				staleCopy = true;
			}),
		).rejects.toThrow();
		expect(staleCopy).toBe(true);
		expect(session.confirmed()).toEqual({ active: [other.id], receipt });
		const absence = await publishArtifact(
			session,
			data,
			empty,
			renderer,
			verifyAbsence,
		);
		expect(absence.withdrawals).toEqual([target.id]);
		expect(session.confirmed().receipt).not.toBe(receipt);

		expect(await casesCiting(data, request.sourceId)).toEqual(ids);
		const republish = () =>
			session.begin("editor", data, request.caseId, "republication", expires);
		expect(republish).toThrow();
		session.stop("publisher", target, "withdrawal");
		await publishArtifact(session, data, empty, renderer, verifyAbsence);
		const next = republish();
		expect(next.revision).toBe(target.revision);
		expect(next.cycle).not.toBe(target.cycle);
		expect(() =>
			session.decide(
				"editor",
				data,
				next,
				"confirm",
				`publication-${target.id}-one`,
			),
		).toThrow();
		expect(visible()).toEqual([other.id]);
		session.decide("editor", data, next, "confirm", "rectification-editor");
		expect(visible()).toEqual([other.id]);
		session.decide(
			"privacy",
			data,
			next,
			"approve_privacy",
			"rectification-privacy",
		);
		expect(visible()).toEqual([other.id]);
		session.decide(
			"publisher",
			data,
			next,
			"authorize",
			"rectification-publisher",
		);
		const restored = await publishArtifact(
			session,
			data,
			empty,
			renderer,
			(path) => {
				expect(existsSync(join(path, `brechas/${target.id}/index.html`))).toBe(
					true,
				);
			},
		);
		expect(restored.restored).toEqual([target.id]);
		expect(session.confirmed().active).toEqual(ids);
	} finally {
		renderer.dispose();
	}
}, 180_000);

test("correcting a shared source renews each dependent case and verifies its outputs", async () => {
	const root = start();
	const first = sharedSourceMaterial(1);
	const revised = sharedSourceMaterial(2);
	const session = openRehearsal(root, clock);
	const renderer = createRenderer();
	try {
		for (const id of ids) authorize(root, first, id, "publication");
		await publishArtifact(session, first, empty, renderer);
		const confirmed = session.confirmed();
		const [source] = first.sources;
		expect(revised.sources[0].url).toBe(source.url);
		const affected = await casesCiting(first, source.id);
		expect(affected).toEqual(ids);
		expect(
			decodeExchange(session.exchange(revised, empty)).registry.incidents,
		).toEqual([]);
		let copied = false;
		await expect(
			publishArtifact(session, revised, empty, renderer, () => {
				copied = true;
			}),
		).rejects.toThrow();
		expect(copied).toBe(false);
		expect(session.confirmed()).toEqual(confirmed);
		for (const id of affected) {
			expect(session.history("auditor", id).at(-1)?.kind).toBe(
				"review_required",
			);
			const cycle = authorize(root, revised, id, "correction");
			expect(
				session
					.history("auditor", id)
					.filter((event) => event.cycle === cycle.cycle)
					.map(({ role, kind }) => [role, kind]),
			).toEqual([
				["editor", "opened"],
				["editor", "confirm"],
				["privacy", "approve_privacy"],
				["publisher", "authorize"],
				["publisher", "correction"],
			]);
		}
		const changed = await publishArtifact(
			session,
			revised,
			empty,
			renderer,
			(path) => {
				const rss = readFileSync(join(path, "rss.xml"), "utf8");
				const atom = readFileSync(join(path, "atom.xml"), "utf8");
				const sitemap = readFileSync(join(path, "sitemap.xml"), "utf8");
				const listing = readFileSync(join(path, "brechas/index.html"), "utf8");
				checkAbsent(path, source.title);
				for (const id of affected) {
					checkAbsent(path, `Synthetic case ${id} version 1`);
					const page = readFileSync(
						join(path, `brechas/${id}/index.html`),
						"utf8",
					);
					expect(page).toContain(revised.sources[0].title);
					expect(page).toContain("Corrección");
					expect(listing).toContain(`Synthetic description ${id} version 2`);
					expect(sitemap).toContain(`/brechas/${id}/</loc><lastmod>2026-02-01`);
					for (const feed of [rss, atom])
						expect(feed).toContain(`Synthetic case ${id} version 2`);
				}
				const rows = JSON.parse(
					readFileSync(join(path, "data/v1/incidents.json"), "utf8"),
				);
				expect(rows).toMatchObject(
					affected.map((id) => ({ id, figures: [{ value: 137 }] })),
				);
			},
		);
		expect(changed.changed).toEqual(affected);
	} finally {
		renderer.dispose();
	}
}, 180_000);
