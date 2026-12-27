import { createHash, randomUUID } from "node:crypto";
import { type PublicRegistry, projectPublicRegistry } from "./publication.ts";
import { documentKey, type Registry, registrySchema } from "./validation.ts";
import { verifyIncident } from "./verification.ts";

export type EditorialRole = "editor" | "privacy" | "publisher" | "auditor";
export type Release =
	"publication" | "correction" | "update" | "renewal" | "republication";
export type Cycle = Readonly<{ id: string; revision: string; cycle: string }>;
type Decision = "confirm" | "approve_privacy" | "authorize";
type Stop = "preventive_withdrawal" | "withdrawal" | "review_required";
export type EditorialEvent = Readonly<{
	cycle: string;
	at: number;
	role: EditorialRole | "system";
	kind: Decision | Release | Stop | "opened";
}>;

type Entry = {
	target: Cycle;
	release: Release;
	expiresAt: number;
	stage: Decision | Stop | "live";
	lastPublished?: string;
	withdrawn: boolean;
	history: EditorialEvent[];
};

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

function allowed(entry: Entry | undefined, release: Release, revision: string) {
	if (entry?.stage === "preventive_withdrawal") return false;
	if (entry?.withdrawn) return release === "republication";
	if (!entry?.lastPublished) return release === "publication";
	if (entry.lastPublished === revision) return release === "renewal";
	return release === "correction" || release === "update";
}

// The caller supplies the complete current registry. Never retain its contents.
export function createEditorialVault(
	retainUntil: number,
	clock: () => number = Date.now,
) {
	requireValid(Number.isSafeInteger(retainUntil) && retainUntil > 0);
	const entries = new Map<string, Entry>();
	const used = new Set<string>();
	const versions = new Map<string, number>();
	let latest = 0;
	let closed = false;

	function expire(at: number) {
		if (at < retainUntil) return;
		entries.clear();
		versions.clear();
		used.clear();
		closed = true;
	}

	function now() {
		const at = clock();
		expire(at);
		requireValid(!closed && Number.isSafeInteger(at) && at >= latest);
		latest = at;
		return at;
	}

	function observeVersions(sources: Registry["sources"]) {
		let current = true;
		// Even a rejected snapshot can advance other sources.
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
		begin(
			role: EditorialRole,
			input: Registry,
			id: string,
			release: Release,
			expiresAt: number,
		): Cycle {
			requireValid(role === "editor");
			const { at, revisions, data } = inspect(input);
			const revision = revisions.get(id);
			const prior = entries.get(id);
			requireValid(revision && allowed(prior, release, revision));
			requireValid(
				Number.isSafeInteger(expiresAt) &&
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
				lastPublished: prior?.lastPublished,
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
			requireValid(
				(decision === "confirm" && role === "editor") ||
					(decision === "approve_privacy" && role === "privacy") ||
					(decision === "authorize" && role === "publisher"),
			);
			// A superseded cycle can still bring newer source versions.
			const { at } = inspect(input);
			const entry = match(target);
			requireValid(
				entry.stage === decision &&
					typeof eventId === "string" &&
					/^[a-zA-Z0-9_-]{1,80}$/.test(eventId) &&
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
			// A clock fault must never prevent suppression.
			entry.stage = kind;
			if (kind !== "review_required") entry.withdrawn = true;
			try {
				const observed = clock();
				if (Number.isSafeInteger(observed)) latest = Math.max(latest, observed);
			} catch {
				// Use the last known instant when the clock is unavailable.
			}
			expire(latest);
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
