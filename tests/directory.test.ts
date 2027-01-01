import { expect, test } from "vitest";
import {
	orderedLookup,
	organizationDirectory,
	organizationHistories,
} from "../src/registry/directory";
import { organization } from "./fixtures/registry";

test("indexes preserve card order and limit work for thousands of namesakes in one sector", () => {
	const size = 4000;
	let fields = 0;
	let links = 0;
	const organizations = Array.from({ length: size }, (_, i) => ({
		...organization,
		get id() {
			fields++;
			return `org-${i}`;
		},
		get country() {
			fields++;
			return "Chile";
		},
		get sector() {
			fields++;
			return "Cultura";
		},
	}));
	const incidents = organizations.map(({ id }, rank) => ({
		rank,
		get organizationIds() {
			links++;
			return [id, "org-0"];
		},
	}));
	const histories = organizationHistories(incidents);
	const lookup = orderedLookup(organizations);
	const { directory, related, linked } = organizationDirectory(organizations);
	expect(new Set(directory.map((item) => item.displayName)).size).toBe(size);
	expect(histories.get("org-0")).toEqual(incidents);
	expect(linked(["org-12", "org-2", "org-12"]).map((item) => item.id)).toEqual([
		"org-12",
		"org-2",
	]);
	let peers = 0;
	for (const item of directory) {
		const ids = related(item).map((peer) => peer.id);
		if (!ids.includes(item.id)) peers += ids.length;
		expect(lookup([item.id])[0]).toBe(
			organizations[histories.get(item.id)?.[0].rank ?? -1],
		);
	}
	expect(peers).toBe(size * 3);
	expect(fields).toBeLessThan(size * 40);
	expect(links).toBeLessThan(size * 4);
});

test("an unknown sector does not establish a relationship", () => {
	const { directory, related } = organizationDirectory(
		["a", "b"].map((id) => ({
			...organization,
			id,
			sector: "Sin información",
		})),
	);
	expect(related(directory[0])).toEqual([]);
});
