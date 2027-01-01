import { labelKey, labelOrganizations } from "./presentation";
import type { PublicIncident, PublicOrganization } from "./public";

export function orderedLookup<T extends { id: string }>(items: readonly T[]) {
	const index = new Map(items.map((item) => [item.id, item]));
	return (ids: readonly string[]) =>
		[...new Set(ids)]
			.map((id) => index.get(id))
			.filter((item) => item !== undefined);
}

export function organizationHistories<
	T extends Pick<PublicIncident, "organizationIds">,
>(incidents: readonly T[]) {
	const histories = new Map<string, T[]>();
	for (const incident of incidents) {
		for (const id of new Set(incident.organizationIds)) {
			const history = histories.get(id) ?? [];
			history.push(incident);
			histories.set(id, history);
		}
	}
	return histories;
}

export function organizationDirectory(
	organizations: readonly PublicOrganization[],
) {
	const collator = new Intl.Collator("es-CL");
	const labeled = labelOrganizations(organizations);
	const directory = labeled.toSorted((a, b) =>
		collator.compare(a.name, b.name),
	);
	const sectors = Map.groupBy(directory, ({ sector }) => labelKey(sector));
	sectors.delete("Sin información");
	return {
		directory,
		linked: orderedLookup(labeled),
		related({ id, sector }: PublicOrganization) {
			const peers = sectors.get(labelKey(sector)) ?? [];
			return peers
				.slice(0, 4)
				.filter((peer) => peer.id !== id)
				.slice(0, 3);
		},
	};
}
