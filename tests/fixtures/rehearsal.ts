import { openRehearsal } from "../../scripts/editorial/session";
import type { Cycle, Release } from "../../src/domain/editorial";
import { type Registry, registrySchema } from "../../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./registry";

export const at = Date.UTC(2026, 2, 1);
export const clock = () => at;
export const expires = at + 86_400_000;
export const retain = expires + 86_400_000;
export const empty = { balance: null, events: [] };
export const ids = ["synthetic-first", "synthetic-second"];

export function material(version: number): Registry {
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

export function authorize(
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
