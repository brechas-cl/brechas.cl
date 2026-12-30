import { expect, test } from "vitest";

const routes = ["software", "privacy", "rectification"] as const;
type Route = (typeof routes)[number];
type Actor = `${Route}-${"primary" | "backup"}` | "custody" | "visitor";
type Entry = {
	excerpt: string;
	expiresAt: number;
	assignee: Actor | undefined;
	published: boolean;
};
type RecoveryControl = {
	generation: number;
	suppressed: readonly string[];
	withdrawn: readonly string[];
	revoked: readonly string[];
};

function recover(
	snapshot: ReadonlyMap<string, Entry>,
	now: number,
	latestGeneration: number,
	control?: RecoveryControl,
) {
	if (control?.generation !== latestGeneration) throw new Error("Denied");
	const restored = new Map<string, Entry>();
	for (const [id, entry] of snapshot) {
		if (entry.expiresAt <= now || control.suppressed.includes(id)) continue;
		restored.set(id, {
			...entry,
			assignee: control.revoked.includes(id) ? undefined : entry.assignee,
			published: entry.published && !control.withdrawn.includes(id),
		});
	}
	return restored;
}

function exercise(route: Route, excerpt: string) {
	const id = `synthetic-${route}`;
	const primary = `${route}-primary` as const;
	const backup = `${route}-backup` as const;
	const inbox = new Map<string, Entry>([
		[id, { excerpt, expiresAt: 30, assignee: primary, published: false }],
	]);
	const replies: { id: string; status: string }[] = [];
	const suppression = new Set<string>();

	function read(actor: Actor) {
		const entry = inbox.get(id);
		if (entry?.assignee !== actor) throw new Error("Denied");
		return entry.excerpt;
	}
	function reply(actor: Actor, status: string) {
		read(actor);
		replies.push({ id, status });
	}
	function handOff(actor: Actor, next?: Actor) {
		const entry = inbox.get(id);
		if (
			!entry ||
			actor !== "custody" ||
			(next !== undefined && next !== backup)
		)
			throw new Error("Denied");
		inbox.set(id, { ...entry, assignee: next });
	}
	function erase(actor: Actor) {
		if (actor !== "custody") throw new Error("Denied");
		inbox.delete(id);
		replies.length = 0;
		suppression.add(id);
	}
	return {
		backup,
		erase,
		handOff,
		id,
		inbox,
		primary,
		read,
		replies,
		reply,
		suppression,
	};
}

test.each([
	["software", "synthetic-version-and-operational-impact", "mitigated"],
	["privacy", "synthetic-location-and-purpose", "restricted"],
	["rectification", "synthetic-claim-and-public-source", "corrected"],
] as const)(
	"private %s route handles denial, absence and erasure",
	(route, excerpt, result) => {
		const request = exercise(route, excerpt);
		for (const actor of [
			"visitor",
			"custody",
			request.backup,
			...routes
				.filter((candidate) => candidate !== route)
				.map((candidate) => `${candidate}-primary` as const),
		] as const)
			expect(() => request.read(actor)).toThrow("Denied");
		expect(request.read(request.primary)).toBe(excerpt);
		request.reply(request.primary, "received");
		request.reply(request.primary, "under-review");
		expect(() => request.handOff(request.primary, request.backup)).toThrow(
			"Denied",
		);
		request.handOff("custody");
		expect(() => request.read(request.primary)).toThrow("Denied");
		expect(() => request.reply(request.backup, result)).toThrow("Denied");
		request.handOff("custody", request.backup);
		expect(() => request.reply(request.primary, result)).toThrow("Denied");
		expect(request.read(request.backup)).toBe(excerpt);
		request.reply(request.backup, result);
		expect(request.replies).toEqual([
			{ id: request.id, status: "received" },
			{ id: request.id, status: "under-review" },
			{ id: request.id, status: result },
		]);
		const stale = new Map(request.inbox);
		expect(() => request.erase(request.backup)).toThrow("Denied");
		request.erase("custody");
		expect(request.inbox.size).toBe(0);
		expect(request.replies).toEqual([]);
		expect(() => request.read(request.backup)).toThrow("Denied");
		expect(stale.has(request.id)).toBe(true);
		expect(() => recover(stale, 20, 2)).toThrow("Denied");
		const restored = recover(stale, 20, 2, {
			generation: 2,
			suppressed: [...request.suppression],
			withdrawn: [],
			revoked: [],
		});
		expect(restored.has(request.id)).toBe(false);
		stale.clear();
		expect(stale.size).toBe(0);
	},
);

test("isolated recovery requires current control and excludes expired entries without a tombstone", () => {
	const backupAt = 10;
	const restoreAt = 20;
	const live = {
		excerpt: "synthetic-current-entry",
		expiresAt: 30,
		assignee: "rectification-primary",
		published: true,
	} satisfies Entry;
	const withdrawn = { ...live, excerpt: "synthetic-withdrawn-entry" };
	const snapshot = new Map([
		["current", live],
		["expired", { ...live, expiresAt: restoreAt }],
		["erased", { ...live, excerpt: "synthetic-erased-entry" }],
		["withdrawn", withdrawn],
	]);
	const stale = { generation: 1, suppressed: [], withdrawn: [], revoked: [] };
	expect(recover(snapshot, backupAt, 1, stale)).toEqual(snapshot);

	const latestGeneration = 2;
	const current = {
		generation: 2,
		suppressed: ["erased"],
		withdrawn: ["withdrawn"],
		revoked: ["withdrawn"],
	};
	expect(() => recover(snapshot, restoreAt, latestGeneration, stale)).toThrow(
		"Denied",
	);
	const restored = recover(snapshot, restoreAt, latestGeneration, current);
	expect(restored).toEqual(
		new Map<string, Entry>([
			["current", live],
			[
				"withdrawn",
				{
					...withdrawn,
					assignee: undefined,
					published: false,
				},
			],
		]),
	);
});

test("personal exposure stops reads before purge and keeps follow-up private", () => {
	const marker = "synthetic-withdrawal-marker";
	const request = exercise("privacy", marker);
	const paths = ["page", "download", "index", "feed"];
	const origin = new Map(paths.map((path) => [path, marker]));
	const cache = new Map(origin);
	let blocked = false;
	function serve(path: string) {
		return blocked ? undefined : (cache.get(path) ?? origin.get(path));
	}
	function checkAbsence() {
		for (const copy of [origin, cache])
			if ([...copy.values()].includes(marker)) throw new Error("Stale copy");
	}

	expect(paths.map(serve)).toEqual(paths.map(() => marker));
	blocked = true;
	expect(paths.map(serve)).toEqual(paths.map(() => undefined));
	expect(request.replies).toEqual([]);
	request.reply(request.primary, "blocked");
	origin.clear();
	for (const path of paths.slice(0, -1)) cache.delete(path);
	expect(checkAbsence).toThrow("Stale copy");
	expect(paths.map(serve)).toEqual(paths.map(() => undefined));
	request.reply(request.primary, "purge-pending");
	cache.clear();
	expect(checkAbsence).not.toThrow();
	request.reply(request.primary, "removal-verified");
	expect(request.replies.map(({ status }) => status)).toEqual([
		"blocked",
		"purge-pending",
		"removal-verified",
	]);
	expect(JSON.stringify(request.replies)).not.toContain(marker);
	expect(paths.map(serve)).toEqual(paths.map(() => undefined));
	request.erase("custody");
	expect(request.replies).toEqual([]);
});
