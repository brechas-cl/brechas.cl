import type { PublicIncident, PublicRegistry } from "./public.ts";

const home = "https://brechas.cl";
const listing = `${home}/brechas/`;
const title = "brechas.cl";
const description = "Registro público de brechas de seguridad en Chile";
const atomNamespace = "http://www.w3.org/2005/Atom";
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
const changeLabels = {
	correction: "Corrección",
	update: "Actualización",
} as const;

// XML 1.0 Char production, including valid supplementary code points.
const invalidXmlChar =
	/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

function xml(value: string) {
	return value
		.replace(invalidXmlChar, "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;")
		.replaceAll("\r", "&#xD;");
}

function latestChangeKinds(changes: PublicIncident["changes"]) {
	let latest = "";
	const kinds = new Set<PublicIncident["changes"][number]["kind"]>();
	for (const { date, kind } of changes) {
		if (date < latest) continue;
		if (date > latest) {
			latest = date;
			kinds.clear();
		}
		kinds.add(kind);
	}
	// Dates have day precision: two kinds on one day have no implied order.
	return (["correction", "update"] as const).filter((kind) => kinds.has(kind));
}

export function generationTime() {
	return new Date(Date.now()).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function channelFiles(registry: PublicRegistry) {
	// Development requests run without the static build coordinator.
	return feedFiles(
		registry,
		process.env.BRECHAS_FEED_GENERATED_AT ?? generationTime(),
	);
}

export function feedFiles(
	registry: PublicRegistry,
	generatedAt: string,
): Record<string, string> {
	const generated = new Date(generatedAt);
	if (
		generatedAt.length !== 20 ||
		generated.toISOString().replace(".000Z", "Z") !== generatedAt
	)
		throw new Error("Invalid feed generation time");
	const entries = registry.incidents
		.map(({ id, title, publishedOn, changes }) => ({
			id,
			title: xml(title),
			url: `${listing}${encodeURIComponent(id)}/`,
			publishedOn,
			kinds: latestChangeKinds(changes),
		}))
		.sort((a, b) => {
			if (a.publishedOn !== b.publishedOn)
				return a.publishedOn > b.publishedOn ? -1 : 1;
			return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
		})
		.map(({ title, url, publishedOn, kinds }) => {
			const dateTime = `${publishedOn}T00:00:00Z`;
			return {
				title,
				url,
				dateTime,
				utc: new Date(dateTime).toUTCString(),
				kinds,
			};
		});
	return {
		"rss.xml": [
			declaration,
			`<rss version="2.0" xmlns:atom="${atomNamespace}">`,
			"  <channel>",
			`    <title>${title}</title>`,
			`    <link>${listing}</link>`,
			`    <description>${description}</description>`,
			"    <language>es-CL</language>",
			`    <atom:link rel="self" type="application/rss+xml" href="${home}/rss.xml"/>`,
			`    <lastBuildDate>${generated.toUTCString()}</lastBuildDate>`,
			...entries.flatMap(({ title, url, utc, kinds }) => [
				"    <item>",
				`      <title>${title}</title>`,
				`      <guid isPermaLink="true">${url}</guid>`,
				`      <link>${url}</link>`,
				`      <pubDate>${utc}</pubDate>`,
				...kinds.map((kind) => `      <category>${kind}</category>`),
				"    </item>",
			]),
			"  </channel>",
			"</rss>",
			"",
		].join("\n"),
		"atom.xml": [
			declaration,
			`<feed xmlns="${atomNamespace}" xml:lang="es-CL">`,
			`  <title>${title}</title>`,
			`  <id>${home}/atom.xml</id>`,
			`  <link rel="self" type="application/atom+xml" href="${home}/atom.xml"/>`,
			`  <link rel="alternate" href="${listing}"/>`,
			`  <updated>${generatedAt}</updated>`,
			`  <author><name>${title}</name></author>`,
			...entries.flatMap(({ title, url, dateTime, kinds }) => [
				"  <entry>",
				`    <title type="text">${title}</title>`,
				`    <id>${url}</id>`,
				`    <link rel="alternate" href="${url}"/>`,
				`    <updated>${dateTime}</updated>`,
				...kinds.map(
					(kind) =>
						`    <category term="${kind}" label="${changeLabels[kind]}"/>`,
				),
				"  </entry>",
			]),
			"</feed>",
			"",
		].join("\n"),
	};
}
