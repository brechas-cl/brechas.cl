import { createHash } from "node:crypto";
import type { PublicRegistry } from "./publication.ts";

export type Candidate = {
	registry: PublicRegistry;
	cycles: ReadonlyMap<string, string>;
	artifact: string;
};

export type DeploymentCheck = {
	attempt: symbol;
	observed: Candidate;
	artifactVerified: boolean;
	routesVerified: boolean;
	derivativesVerified: boolean;
};

type Entry = { cycle: string; content: string };

function digest(value: unknown) {
	const json = JSON.stringify(value, (_, item) => {
		if (!item || typeof item !== "object" || Array.isArray(item)) return item;
		return Object.fromEntries(
			Object.keys(item)
				.sort()
				.map((key) => [key, item[key]]),
		);
	});
	return createHash("sha256").update(json).digest("hex");
}

function token(value: string | undefined): string {
	if (!value || typeof value !== "string" || value.trim() !== value)
		throw new Error("Invalid reference");
	return value;
}

function index<T extends { id: string }>(items: T[]) {
	const records = new Map(items.map((item) => [token(item.id), item]));
	if (records.size !== items.length) throw new Error("Duplicate ID");
	const used = new Set<string>();
	return {
		resolve(id: string) {
			const record = records.get(id);
			if (!record) throw new Error("Missing dependency");
			used.add(id);
			return record;
		},
		complete: () => used.size === records.size,
	};
}

function snapshot({ registry, cycles, artifact }: Candidate) {
	const sources = index(registry.sources);
	const organizations = index(registry.organizations);
	const entries = new Map<string, Entry>();
	for (const incident of registry.incidents) {
		const id = token(incident.id);
		if (entries.has(id)) throw new Error("Duplicate incident");
		entries.set(id, {
			cycle: token(cycles.get(id)),
			content: digest([
				incident,
				incident.sourceIds.map(sources.resolve),
				incident.organizationIds.map(organizations.resolve),
			]),
		});
	}
	if (!sources.complete() || !organizations.complete())
		throw new Error("Unlinked records");
	if (
		cycles.size !== entries.size ||
		new Set(cycles.values()).size !== entries.size
	)
		throw new Error("Invalid cycle assignment");
	return {
		entries,
		binding: digest([token(artifact), registry, Array.from(entries)]),
	};
}

export function createReconciliation() {
	let confirmed = new Map<string, Entry>();
	let reference = Symbol();
	let pending: { attempt: symbol; binding: string } | undefined;
	const suppressed = new Set<string>();
	const withdrawn = new Set<string>();
	const used = new Set<string>();
	const reserved = new Map<string, Entry>();

	function suppress(id: string) {
		suppressed.add(token(id));
		reserved.delete(id);
		pending = undefined;
		reference = Symbol();
	}

	function observeRejected(candidate: Candidate) {
		let observed: ReturnType<typeof snapshot>;
		try {
			observed = snapshot(candidate);
		} catch {
			// Malformed input must not override the original rejection.
			return;
		}
		for (const entry of observed.entries.values()) used.add(entry.cycle);
	}

	function prepare(base: symbol, candidate: Candidate) {
		if (base !== reference) {
			observeRejected(candidate);
			throw new Error("Stale reference");
		}
		pending = undefined;
		const { entries, binding } = snapshot(candidate);
		const added: string[] = [];
		const changed: string[] = [];
		const restored: string[] = [];
		const missing: string[] = [];
		const blocked: string[] = [];
		for (const id of confirmed.keys()) {
			if (!entries.has(id) && !suppressed.has(id)) missing.push(id);
		}
		for (const [id, next] of entries) {
			const previous = confirmed.get(id);
			if (!previous) (withdrawn.has(id) ? restored : added).push(id);
			else if (
				previous.cycle !== next.cycle ||
				previous.content !== next.content
			)
				changed.push(id);

			// A failed attempt may retry only the same authorization and content.
			const known =
				previous?.cycle === next.cycle ? previous : reserved.get(id);
			const seen = used.has(next.cycle);
			used.add(next.cycle);
			if (
				suppressed.has(id) ||
				(seen &&
					(known?.cycle !== next.cycle || known.content !== next.content))
			)
				blocked.push(id);
			else if (!seen) reserved.set(id, next);
		}
		const diff = {
			added,
			changed,
			restored,
			missing,
			blocked,
			withdrawals: [...suppressed],
		};
		if (missing.length || blocked.length) return { ...diff, attempt: null };
		for (const [id, entry] of entries) reserved.set(id, entry);
		pending = { attempt: Symbol(), binding };
		return { ...diff, attempt: pending.attempt };
	}

	function confirm(check: DeploymentCheck) {
		if (!pending || check.attempt !== pending.attempt) {
			observeRejected(check.observed);
			return false;
		}
		const { binding } = pending;
		pending = undefined;
		const verified =
			check.artifactVerified === true &&
			check.routesVerified === true &&
			check.derivativesVerified === true;
		let observed: ReturnType<typeof snapshot>;
		try {
			observed = snapshot(check.observed);
		} catch (error) {
			if (!verified) return false;
			throw error;
		}
		// Observing a deployment never grants a retry reservation.
		for (const entry of observed.entries.values()) used.add(entry.cycle);
		if (!verified || observed.binding !== binding) return false;
		confirmed = observed.entries;
		for (const id of suppressed) withdrawn.add(id);
		suppressed.clear();
		reserved.clear();
		reference = Symbol();
		return true;
	}

	return {
		reference: () => reference,
		activeIds: () =>
			Array.from(confirmed.keys()).filter((id) => !suppressed.has(id)),
		suppress,
		prepare,
		confirm,
	};
}
