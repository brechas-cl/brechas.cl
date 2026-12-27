import type { APIContext } from "astro";
import { expect, onTestFinished, test, vi } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication.ts";
import type { Incident } from "../src/domain/schemas/incident.ts";
import { GET as atom } from "../src/pages/atom.xml.ts";
import { GET as rss } from "../src/pages/rss.xml.ts";
import { feedFiles as serialize } from "../src/registry/feeds.ts";
import { getPublicRegistry } from "../src/registry/public.ts";
import {
	correction,
	omittedCopy,
	original,
	pending,
	sameDayKinds,
	update,
	withdrawn,
	xmlTitle,
} from "./fixtures/feeds.ts";
import { registry } from "./fixtures/registry.ts";

vi.mock("../src/registry/public.ts", () => ({ getPublicRegistry: vi.fn() }));

function project(...incidents: Incident[]) {
	return projectPublicRegistry({ ...registry, incidents });
}

function url({ id }: Incident) {
	return `https://brechas.cl/brechas/${id}/`;
}

const generatedAt = "2026-01-26T12:34:56Z";
function feedFiles(snapshot: ReturnType<typeof project>) {
	return serialize(snapshot, generatedAt);
}

test("dates both empty channels at generation time", () => {
	const files = feedFiles(project());
	expect(Object.keys(files).sort()).toEqual(["atom.xml", "rss.xml"]);
	expect(files["rss.xml"]).toContain('<rss version="2.0"');
	expect(files["rss.xml"]).toContain("<channel>");
	expect(files["rss.xml"]).not.toContain("<item>");
	expect(files["rss.xml"]).toContain(
		"<lastBuildDate>Mon, 26 Jan 2026 12:34:56 GMT</lastBuildDate>",
	);
	expect(files["atom.xml"]).toContain(
		'<feed xmlns="http://www.w3.org/2005/Atom"',
	);
	expect(files["atom.xml"]).toContain(`<updated>${generatedAt}</updated>`);
	expect(files["atom.xml"]).not.toContain("<entry>");
});

test("shows only authorized current copy and escapes XML without losing Unicode", () => {
	const files = feedFiles(project(correction, pending));
	for (const body of Object.values(files)) {
		expect(body).toContain(`${xmlTitle.escaped}</title>`);
		for (const omitted of omittedCopy) expect(body).not.toContain(omitted);
		expect(body).not.toMatch(/<(?:content|summary|published)>/);
	}
	expect(files["rss.xml"]).toContain(
		`<guid isPermaLink="true">${url(correction)}</guid>`,
	);
	expect(files["rss.xml"]).toContain(`<link>${url(correction)}</link>`);
	expect(files["atom.xml"]).toContain(`<id>${url(correction)}</id>`);
	expect(files["atom.xml"]).toContain(
		`rel="alternate" href="${url(correction)}"`,
	);
});

test("sorts by version date then ID, emits one entry per incident, and does not mutate input", () => {
	const snapshot = project(original, update);
	const expected = feedFiles(snapshot);
	const shuffled = {
		...snapshot,
		incidents: [...snapshot.incidents].reverse(),
	};
	Object.freeze(shuffled.incidents);
	expect(feedFiles(shuffled)).toEqual(expected);
	const sameDate = feedFiles(project(correction, update));
	const order = [url(update), url(correction)];
	expect(
		Array.from(
			sameDate["rss.xml"].matchAll(/<guid[^>]*>(.*?)<\/guid>/g),
			([, id]) => id,
		),
	).toEqual(order);
	expect(
		Array.from(
			sameDate["atom.xml"].matchAll(/<id>(.*?)<\/id>/g),
			([, id]) => id,
		),
	).toEqual(["https://brechas.cl/atom.xml", ...order]);
	expect(expected["rss.xml"]).toContain(
		"<pubDate>Sat, 24 Jan 2026 00:00:00 GMT</pubDate>",
	);
	expect(expected["atom.xml"]).toContain(
		"<updated>2026-01-24T00:00:00Z</updated>",
	);
});

test("preserves identity through revisions and distinguishes documented change kinds", () => {
	const before = feedFiles(project(original));
	const after = feedFiles(project(correction));
	for (const files of [before, after]) {
		expect(files["rss.xml"]).toContain(
			`<guid isPermaLink="true">${url(original)}</guid>`,
		);
		expect(files["atom.xml"]).toContain(`<id>${url(original)}</id>`);
	}
	expect(before["rss.xml"]).toContain(
		"<pubDate>Thu, 22 Jan 2026 00:00:00 GMT</pubDate>",
	);
	expect(before["atom.xml"]).not.toContain("<category");
	expect(after["rss.xml"]).toContain(
		"<pubDate>Sat, 24 Jan 2026 00:00:00 GMT</pubDate>",
	);
	expect(after["rss.xml"]).toContain("<category>correction</category>");
	expect(after["rss.xml"]).not.toContain("<category>update</category>");
	expect(after["atom.xml"]).toContain('term="correction" label="Corrección"');
	const updated = feedFiles(project(update));
	expect(updated["rss.xml"]).toContain("<category>update</category>");
	expect(updated["atom.xml"]).toContain('term="update" label="Actualización"');
	const mixed = feedFiles(project(sameDayKinds));
	expect(
		Array.from(
			mixed["rss.xml"].matchAll(/<category>([^<]+)<\/category>/g),
			([, kind]) => kind,
		),
	).toEqual(["correction", "update"]);
	expect(
		Array.from(
			mixed["atom.xml"].matchAll(/<category term="([^"]+)"/g),
			([, kind]) => kind,
		),
	).toEqual(["correction", "update"]);
});

test("drops a withdrawn incident completely on regeneration", () => {
	const before = feedFiles(project(correction, update));
	const after = feedFiles(project(withdrawn, update));
	for (const body of Object.values(before))
		expect(body).toContain(url(correction));
	for (const body of Object.values(after))
		expect(body).not.toContain(url(correction));
	expect(after).toEqual(feedFiles(project(update)));
});

test.each([
	["rss.xml", rss, "application/rss+xml"],
	["atom.xml", atom, "application/atom+xml"],
] as const)(
	"serves exactly the %s serializer bytes",
	async (file, handler, type) => {
		vi.stubEnv("BRECHAS_FEED_GENERATED_AT", generatedAt);
		onTestFinished(() => {
			vi.unstubAllEnvs();
		});
		const snapshot = project(correction, update);
		vi.mocked(getPublicRegistry).mockResolvedValueOnce(snapshot);
		const response = await handler({} as APIContext);
		expect(response.headers.get("Content-Type")).toBe(`${type}; charset=utf-8`);
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(
			new TextEncoder().encode(feedFiles(snapshot)[file]),
		);
	},
);
