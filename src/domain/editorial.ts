import { createHash, randomUUID } from "node:crypto";
import { z } from "astro/zod";
import { type PublicRegistry, projectPublicRegistry } from "./publication.ts";
import { id as identifier } from "./schemas/common.ts";
import { revisionSchema } from "./schemas/incident.ts";
import { documentKey, type Registry, registrySchema } from "./validation.ts";
import { verifyIncident } from "./verification.ts";

const roles = z.enum(["editor", "privacy", "publisher", "auditor"]);
const releases = z.enum([
	"publication",
	"correction",
	"update",
	"renewal",
	"republication",
]);
const decisions = z.enum(["confirm", "approve_privacy", "authorize"]);
const stops = z.enum([
	"preventive_withdrawal",
	"withdrawal",
	"review_required",
]);
const timestamp = z
	.int()
	.nonnegative()
	.lt(Date.UTC(10000, 0, 1));
const deadline = timestamp.positive();
const instant = timestamp.transform((at) => (at === 0 ? 0 : at));
const eventIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const eventSchema = z.strictObject({
	cycle: z.uuidv4(),
	at: instant,
	role: roles.or(z.literal("system")),
	kind: decisions.or(releases).or(stops).or(z.literal("opened")),
});
const entrySchema = z.strictObject({
	target: z.strictObject({
		id: identifier,
		revision: revisionSchema,
		cycle: z.uuidv4(),
	}),
	release: releases,
	expiresAt: deadline,
	stage: decisions.or(stops).or(z.literal("live")),
	lastPublished: revisionSchema.nullable(),
	withdrawn: z.boolean(),
	history: z.array(eventSchema).min(1),
});
const versionKey = z
	.string()
	.refine((key) =>
		key.startsWith("id:")
			? identifier.safeParse(key.slice(3)).success
			: key.startsWith("doc:") &&
				revisionSchema.safeParse(key.slice(4)).success,
	);
const stateSchema = z.strictObject({
	retainUntil: deadline,
	latest: instant,
	closed: z.boolean(),
	entries: z.array(entrySchema),
	used: z.array(eventIdSchema),
	versions: z.array(z.tuple([versionKey, z.int().positive()])),
});

export type VaultState = z.infer<typeof stateSchema>;
export type EditorialRole = z.infer<typeof roles>;
export type Release = z.infer<typeof releases>;
export type Cycle = Readonly<{ id: string; revision: string; cycle: string }>;
type Decision = z.infer<typeof decisions>;
type Stop = z.infer<typeof stops>;
export type EditorialEvent = Readonly<z.infer<typeof eventSchema>>;
type Entry = z.infer<typeof entrySchema>;

function requireValid(condition: unknown): asserts condition {
	if (!condition) throw new Error("Editorial operation denied");
}

function record(
	entry: Entry,
	role: EditorialEvent["role"],
	kind: EditorialEvent["kind"],
	at: number,
) {
	entry.history.push({ cycle: entry.target.cycle, role, kind, at });
}

function allowed(
	entry: Pick<Entry, "stage" | "withdrawn" | "lastPublished"> | undefined,
	release: Release,
	revision: string,
) {
	if (entry?.stage === "preventive_withdrawal") return false;
	if (entry?.withdrawn) return release === "republication";
	if (!entry?.lastPublished) return release === "publication";
	if (entry.lastPublished === revision) return release === "renewal";
	return release === "correction" || release === "update";
}

function validateHistory(entry: Entry, latest: number, cycles: Set<string>) {
	let stage: Entry["stage"] | undefined;
	let cycle: string | undefined;
	let published = false;
	let withdrawn = false;
	let previous = 0;
	let count = 0;
	let currentPublished = false;
	let prior: Pick<Entry, "stage" | "withdrawn" | "lastPublished"> | undefined;
	for (let index = 0; index < entry.history.length; index++) {
		const event = entry.history[index];
		const { at, role, kind } = event;
		requireValid(at >= previous && at <= latest);
		if (kind === "opened") {
			requireValid(
				role === "editor" &&
					stage !== "preventive_withdrawal" &&
					!cycles.has(event.cycle),
			);
			cycle = event.cycle;
			cycles.add(cycle);
			prior = stage && { stage, withdrawn, lastPublished: entry.lastPublished };
			stage = "confirm";
		} else {
			requireValid(cycle === event.cycle && stage && stage !== "withdrawal");
			if (kind === "withdrawal") {
				requireValid(role === "publisher");
				withdrawn = true;
				stage = kind;
			} else if (
				kind === "preventive_withdrawal" ||
				kind === "review_required"
			) {
				requireValid(stage !== "preventive_withdrawal" && stage !== kind);
				requireValid(
					role === "editor" ||
						role === "privacy" ||
						(role === "system" && kind === "review_required"),
				);
				if (kind === "preventive_withdrawal") withdrawn = true;
				stage = kind;
			} else {
				requireValid(stage === kind && canDecide(role, kind));
				count++;
				if (kind === "confirm") stage = "approve_privacy";
				else if (kind === "approve_privacy") stage = "authorize";
				else {
					const release = entry.history[++index];
					requireValid(
						release &&
							release.cycle === cycle &&
							release.role === "publisher" &&
							release.at === at &&
							releases.safeParse(release.kind).success,
					);
					requireValid(
						withdrawn
							? release.kind === "republication"
							: published
								? release.kind !== "publication" &&
									release.kind !== "republication"
								: release.kind === "publication",
					);
					if (cycle === entry.target.cycle) {
						requireValid(
							release.kind === entry.release &&
								entry.lastPublished === entry.target.revision,
						);
						currentPublished = true;
					}
					published = true;
					withdrawn = false;
					stage = "live";
				}
			}
		}
		if (
			cycle === entry.target.cycle &&
			stage !== "preventive_withdrawal" &&
			stage !== "review_required" &&
			stage !== "withdrawal"
		)
			requireValid(at < entry.expiresAt);
		previous = at;
	}
	requireValid(
		cycle === entry.target.cycle &&
			stage === entry.stage &&
			withdrawn === entry.withdrawn &&
			published === (entry.lastPublished !== null),
	);
	if (!currentPublished)
		requireValid(allowed(prior, entry.release, entry.target.revision));
	return count;
}

function canDecide(role: EditorialEvent["role"], decision: Decision) {
	return (
		(decision === "confirm" && role === "editor") ||
		(decision === "approve_privacy" && role === "privacy") ||
		(decision === "authorize" && role === "publisher")
	);
}

export function createEditorialVault(
	retainUntil: number,
	clock: () => number = Date.now,
	state?: VaultState,
	isSuppressed?: (id: string) => boolean,
) {
	const parsed = stateSchema.safeParse(
		state === undefined
			? {
					retainUntil,
					latest: 0,
					closed: false,
					entries: [],
					used: [],
					versions: [],
				}
			: state,
	);
	requireValid(parsed.success && parsed.data.retainUntil === retainUntil);
	const saved = parsed.data;
	const entries = new Map<string, Entry>();
	const used = new Set(saved.used);
	const versions = new Map(saved.versions);
	let { latest, closed } = saved;
	requireValid(
		used.size === saved.used.length && versions.size === saved.versions.length,
	);
	let sourceMax = 0;
	let documentMax = 0;
	for (const [key, version] of versions) {
		if (key.startsWith("id:")) sourceMax = Math.max(sourceMax, version);
		else documentMax = Math.max(documentMax, version);
	}
	requireValid(sourceMax === documentMax);
	if (closed)
		requireValid(
			!saved.entries.length &&
				!used.size &&
				!versions.size &&
				latest === retainUntil,
		);
	else requireValid(latest < retainUntil);
	const cycles = new Set<string>();
	let count = 0;
	for (const entry of saved.entries) {
		requireValid(
			!entries.has(entry.target.id) &&
				entry.expiresAt <= retainUntil &&
				versions.size > 0,
		);
		count += validateHistory(entry, latest, cycles);
		entries.set(entry.target.id, entry);
	}
	requireValid(count === used.size);

	function expire(at: number) {
		if (at < retainUntil) return;
		entries.clear();
		versions.clear();
		used.clear();
		latest = retainUntil;
		closed = true;
	}

	function now() {
		const reading = instant.safeParse(clock());
		requireValid(reading.success && reading.data >= latest);
		const at = reading.data;
		expire(at);
		requireValid(!closed);
		latest = at;
		return at;
	}

	function observeClock() {
		try {
			const reading = instant.safeParse(clock());
			if (reading.success) latest = Math.max(latest, reading.data);
		} catch {}
		expire(latest);
	}

	function observeVersions(sources: Registry["sources"]) {
		let current = true;
		for (const { id, url, documentVersion } of sources) {
			const document = documentKey(url);
			const keys = [`id:${id}`];
			if (document)
				keys.push(`doc:${createHash("sha256").update(document).digest("hex")}`);
			else current = false;
			for (const key of keys) {
				const previous = versions.get(key) ?? 0;
				if (documentVersion < previous) current = false;
				else versions.set(key, documentVersion);
			}
		}
		return current;
	}

	function inspect(input: Registry) {
		const at = now();
		const parsed = registrySchema.safeParse(input);
		const data = parsed.data;
		const current = data && observeVersions(data.sources);
		const revisions = new Map<string, string>();
		if (data && current) {
			const eligible = new Set(
				projectPublicRegistry(data).incidents.map((item) => item.id),
			);
			for (const item of data.incidents) {
				if (eligible.has(item.id))
					revisions.set(item.id, verifyIncident(item, data).review.revision);
			}
		}
		for (const [id, entry] of entries) {
			if (
				entry.stage === "withdrawal" ||
				entry.stage === "preventive_withdrawal" ||
				entry.stage === "review_required"
			)
				continue;
			if (
				at >= entry.expiresAt ||
				revisions.get(id) !== entry.target.revision
			) {
				entry.stage = "review_required";
				record(entry, "system", entry.stage, at);
			}
		}
		requireValid(data && current);
		return { at, data, revisions };
	}

	function match({ id, cycle, revision }: Cycle) {
		const entry = entries.get(id);
		requireValid(
			entry &&
				entry.target.cycle === cycle &&
				entry.target.revision === revision,
		);
		return entry;
	}

	return {
		snapshot(): VaultState {
			observeClock();
			return structuredClone({
				retainUntil,
				latest,
				closed,
				entries: [...entries.values()],
				used: [...used],
				versions: [...versions],
			});
		},

		cycles(): Map<string, string> {
			const at = now();
			const live = new Map<string, string>();
			for (const [id, entry] of entries) {
				if (entry.stage === "live" && at < entry.expiresAt)
					live.set(id, entry.target.cycle);
			}
			return live;
		},

		begin(
			role: EditorialRole,
			input: Registry,
			id: string,
			release: Release,
			expiresAt: number,
		): Cycle {
			requireValid(role === "editor");
			const { at, revisions, data } = inspect(input);
			requireValid(!isSuppressed?.(id));
			const revision = revisions.get(id);
			const prior = entries.get(id);
			requireValid(revision && allowed(prior, release, revision));
			requireValid(
				deadline.safeParse(expiresAt).success &&
					expiresAt > at &&
					expiresAt <= retainUntil,
			);
			if (release === "correction" || release === "update") {
				requireValid(
					data.incidents.find((item) => item.id === id)?.changes?.at(-1)
						?.kind === release,
				);
			}
			const target = Object.freeze({ id, revision, cycle: randomUUID() });
			const entry: Entry = {
				target,
				release,
				expiresAt,
				stage: "confirm",
				history: prior?.history ?? [],
				withdrawn: prior?.withdrawn ?? false,
				lastPublished: prior?.lastPublished ?? null,
			};
			entries.set(id, entry);
			record(entry, role, "opened", at);
			return target;
		},

		decide(
			role: EditorialRole,
			input: Registry,
			target: Cycle,
			decision: Decision,
			eventId: string,
		) {
			requireValid(canDecide(role, decision));
			const { at } = inspect(input);
			requireValid(!isSuppressed?.(target.id));
			const entry = match(target);
			requireValid(
				entry.stage === decision &&
					eventIdSchema.safeParse(eventId).success &&
					!used.has(eventId),
			);
			used.add(eventId);
			record(entry, role, decision, at);
			if (decision === "confirm") entry.stage = "approve_privacy";
			else if (decision === "approve_privacy") entry.stage = "authorize";
			else {
				entry.stage = "live";
				entry.withdrawn = false;
				entry.lastPublished = entry.target.revision;
				record(entry, role, entry.release, at);
			}
		},

		stop(role: EditorialRole, target: Cycle, kind: Stop) {
			requireValid(
				kind === "withdrawal"
					? role === "publisher"
					: (kind === "preventive_withdrawal" || kind === "review_required") &&
							(role === "editor" || role === "privacy"),
			);
			const entry = match(target);
			requireValid(
				entry.stage !== "withdrawal" &&
					entry.stage !== kind &&
					(entry.stage !== "preventive_withdrawal" || kind === "withdrawal"),
			);
			entry.stage = kind;
			if (kind !== "review_required") entry.withdrawn = true;
			observeClock();
			if (closed) return;
			record(entry, role, kind, latest);
		},

		publicRegistry(input: Registry): PublicRegistry {
			const { data } = inspect(input);
			const incidents = data.incidents.filter(
				({ id }) => entries.get(id)?.stage === "live",
			);
			return projectPublicRegistry({ ...data, incidents });
		},

		history(role: EditorialRole, id: string): EditorialEvent[] {
			requireValid(role === "auditor");
			now();
			return structuredClone(entries.get(id)?.history ?? []);
		},
	};
}
