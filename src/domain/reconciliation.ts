import { createHash } from "node:crypto";
import { z } from "astro/zod";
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

const identifier = z
	.string()
	.min(1)
	.refine((value) => value.trim() === value);
const fingerprint = z.string().regex(/^[a-f0-9]{64}$/);
const entry = z.strictObject({ cycle: identifier, content: fingerprint });
const records = z.array(z.tuple([identifier, entry]));
const ledger = z.strictObject({
	version: z.literal(1),
	confirmed: records,
	reserved: records,
	suppressed: z.array(identifier),
	withdrawn: z.array(identifier),
	used: z.array(identifier),
	checksum: fingerprint,
});

type Entry = z.infer<typeof entry>;
export type LedgerState = z.infer<typeof ledger>;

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

function restore(state: LedgerState) {
	const result = ledger.safeParse(state);
	if (!result.success) throw new Error("Invalid ledger state");
	const { checksum, ...data } = result.data;
	const cycles = new Set(data.used);
	const suppressed = new Set(data.suppressed);
	if (
		checksum !== digest(data) ||
		cycles.size !== data.used.length ||
		suppressed.size !== data.suppressed.length ||
		new Set(data.withdrawn).size !== data.withdrawn.length ||
		new Map(data.confirmed).size !== data.confirmed.length ||
		new Map(data.reserved).size !== data.reserved.length ||
		data.reserved.some(([id]) => suppressed.has(id))
	)
		throw new Error("Invalid ledger state");
	for (const [, { cycle }] of [...data.confirmed, ...data.reserved]) {
		if (!cycles.delete(cycle)) throw new Error("Invalid ledger state");
	}
	return data;
}

export function createReconciliation(state?: LedgerState) {
	const initial = state === undefined ? undefined : restore(state);
	let confirmed = new Map(initial?.confirmed);
	let reference = Symbol();
	let pending: { attempt: symbol; binding: string } | undefined;
	const suppressed = new Set(initial?.suppressed);
	const withdrawn = new Set(initial?.withdrawn);
	const used = new Set(initial?.used);
	const reserved = new Map(initial?.reserved);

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
			return;
		}
		for (const entry of observed.entries.values()) used.add(entry.cycle);
	}

	function prepare(
		base: symbol,
		candidate: Candidate,
		expiredCycles?: ReadonlyMap<string, string>,
	) {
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
		const expired: string[] = [];
		const blocked: string[] = [];
		const withdrawals = [...suppressed];
		const removing = withdrawals.some((id) => confirmed.has(id));
		for (const [id, previous] of confirmed) {
			if (entries.has(id) || suppressed.has(id)) continue;
			if (removing && expiredCycles?.get(id) === previous.cycle)
				expired.push(id);
			else missing.push(id);
		}
		for (const [id, next] of entries) {
			const previous = confirmed.get(id);
			if (!previous) (withdrawn.has(id) ? restored : added).push(id);
			else if (
				previous.cycle !== next.cycle ||
				previous.content !== next.content
			)
				changed.push(id);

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
			expired,
			missing,
			blocked,
			withdrawals,
		};
		if (missing.length || blocked.length) return { ...diff, attempt: null };
		for (const [id, entry] of entries) {
			if (confirmed.get(id)?.cycle === entry.cycle) reserved.delete(id);
		}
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
		snapshot(): LedgerState {
			const data = {
				version: 1 as const,
				confirmed: structuredClone([...confirmed]),
				reserved: structuredClone([...reserved]),
				suppressed: [...suppressed],
				withdrawn: [...withdrawn],
				used: [...used],
			};
			return { ...data, checksum: digest(data) };
		},
		reference: () => reference,
		isSuppressed: (id: string) => suppressed.has(id),
		isConfirmed: (id: string, cycle: string) =>
			confirmed.has(id) && confirmed.get(id)?.cycle === cycle,
		activeIds: () =>
			Array.from(confirmed.keys()).filter((id) => !suppressed.has(id)),
		suppress,
		prepare,
		confirm,
	};
}
