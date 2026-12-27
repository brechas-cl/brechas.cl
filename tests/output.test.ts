import {
	appendFileSync,
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { projectPublicRegistry } from "../src/domain/publication";
import { registrySchema } from "../src/domain/validation";
import { assertPublicOutput } from "../src/registry/output";
import {
	incident,
	organization,
	original,
	publicCopy,
	registry,
	syntheticAuthorization,
	syntheticReview,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

function output() {
	const root = mkdtempSync(join(tmpdir(), "brechas-output-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	writeFileSync(join(root, "index.html"), "<h1>Registro</h1>");
	return root;
}

function add(root: string, name: string, text: string) {
	const path = join(root, name);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
}

test("rejects an unauthorized summary in nested metadata without echoing the file or the match", () => {
	const snapshot = registrySchema.parse(registry);
	const dist = output();
	assertPublicOutput(snapshot, dist);
	add(
		dist,
		"data/nested/index.html",
		`<meta name="description" content="${incident.summary}">`,
	);
	expect(() => assertPublicOutput(snapshot, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test.each(["detail", "authority", "reason", "scope"])(
	"rejects omitted transparency text in %s without logging it",
	(field) => {
		const marker = "Synthetic omitted text";
		const snapshot = registrySchema.parse({
			...registry,
			incidents: [
				{
					...incident,
					proceedings: [
						{
							id: "synthetic-request",
							sourceId: "request",
							date: "unknown",
							kind: "information_request",
							status: "issued",
							authority: field === "authority" ? marker : "Synthetic authority",
							detail: field === "detail" ? marker : "Synthetic detail",
						},
					],
					changes: [
						{
							kind: "correction",
							date: "2026-01-20",
							reason: field === "reason" ? marker : "Synthetic reason",
							scope: field === "scope" ? marker : "Synthetic scope",
						},
					],
				},
			],
		});
		const dist = output();
		assertPublicOutput(snapshot, dist);
		add(dist, "index.html", `<p>${marker}</p>`);
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test("rejects an omitted authority in prose but allows partial matches and the authorized name", () => {
	const name = "SinteticaXYZ";
	const data = registrySchema.parse({
		...registry,
		incidents: [name, `${name} Norte`].map((authority, i) => ({
			...incident,
			id: `synthetic-case-${i}`,
			publicCopy,
			proceedings: [
				{
					id: "synthetic-request",
					sourceId: "request",
					date: "unknown",
					kind: "information_request",
					status: "issued",
					authority,
					detail: "Synthetic detail",
				},
			],
		})),
	});
	data.incidents[1] = syntheticAuthorization(data.incidents[1], data);
	const dist = output();
	const allowed = `<p>Oficio de ${name} Norte. Otros: ${name}s y Otra${name}.</p>`;
	add(dist, "index.html", allowed);
	assertPublicOutput(data, dist);
	add(dist, "index.html", `${allowed}<p>Oficio de ${name}.</p>`);
	expect(() => assertPublicOutput(data, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test.each([
	["entries.json", JSON.stringify({ summary: 'Updated "summary" < 2' })],
	["entry.html", "<p>Updated &quot;summary&quot; &lt; 2</p>"],
	[
		"entry.html",
		String.raw`<script>const summary = "Updated \"summary\" \u003C 2";</script>`,
	],
	["entry.js", String.raw`const summary = "Updated \"summary\" \u003c 2";`],
])("rejects escaped unprojected copy (case %#)", (name, text) => {
	const snapshot = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, summary: 'Updated "summary" < 2' }],
	});
	const dist = output();
	add(dist, name, text);
	expect(() => assertPublicOutput(snapshot, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test("fails closed on missing, empty or linked output without reporting unsafe paths", () => {
	const dist = output();
	const link = join(dist, "private-path");
	const snapshot = registrySchema.parse(registry);
	expect(() => assertPublicOutput(snapshot, link)).toThrow(
		/^Unsafe static output$/,
	);
	const other = output();
	rmSync(join(other, "index.html"));
	expect(() => assertPublicOutput(snapshot, other)).toThrow(
		/^Unsafe static output$/,
	);
	symlinkSync(other, link, "junction");
	expect(() => assertPublicOutput(snapshot, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

// The three incidents share their copy, organization and citations. Only the
// first is published; the second has changed since the synthetic decisions.
const data = registrySchema.parse({
	...registry,
	incidents: ["published-case", "outdated-case", "excluded-case"].map((id) => ({
		...incident,
		id,
		publicCopy,
	})),
});
const [current, previous] = data.incidents.map((item) =>
	syntheticAuthorization(item, data),
);
const excluded = data.incidents[2];
const mixed = registrySchema.parse({
	...data,
	organizations: [
		...data.organizations,
		{
			...organization,
			id: "other-group",
			name: "Unlinked group",
			sector: "Unlinked sector",
			country: "Unlinked country",
		},
	],
	incidents: [
		current,
		{
			...previous,
			publicCopy: { ...publicCopy, title: "Changed & unreviewed" },
		},
		{
			...excluded,
			editorialReview: syntheticReview(excluded, data, "excluded"),
		},
	],
});

test("allows projected and shared information, ordinary words and partial ID matches", () => {
	const dist = output();
	add(
		dist,
		"cases/published-case/index.html",
		`<h1>${publicCopy.title}</h1><p>${incident.summary}</p><a href="${original.url}">${organization.name}</a>`,
	);
	add(dist, "app.js", 'const request = "pending"; const report = "revision";');
	add(
		dist,
		"info.html",
		"<p>Previous revision: see the report in the request.</p>",
	);
	add(dist, "config.json", '{"request": true}');
	add(
		dist,
		"outdated-case-study.json",
		JSON.stringify({ title: publicCopy.title, id: current.id }),
	);
	assertPublicOutput(mixed, dist);
});

test("a geographic label is not an organization name and cannot authorize one", () => {
	const name = "América Latina";
	const data = registrySchema.parse({
		...registry,
		incidents: [
			{
				...incident,
				publicCopy,
				figures: [{ ...incident.figures[0], scope: { kind: "other", name } }],
			},
		],
	});
	const dist = output();
	add(dist, "metodologia/index.html", `<p>Ejemplo sintético en ${name}.</p>`);
	const authorized = syntheticAuthorization(data.incidents[0], data);
	data.incidents = [withdraw(authorized)];
	assertPublicOutput(data, dist);
	data.organizations.push({ ...organization, id: "other-group", name });
	expect(() => assertPublicOutput(data, dist)).toThrow(
		/^Unsafe static output$/,
	);
	data.incidents = [authorized];
	expect(projectPublicRegistry(data).incidents).toHaveLength(1);
	expect(() => assertPublicOutput(data, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test("only a matching category option can display a label shared with an omitted source title", () => {
	const title = "Datos de contacto";
	const data = registrySchema.parse({
		...registry,
		sources: [{ ...original, title }, ...registry.sources.slice(1)],
	});
	const dist = output();
	const filter = `<select><option value="contact">${title}</option></select>`;
	add(dist, "index.html", filter);
	assertPublicOutput(data, dist);
	for (const extra of [
		`<option value="account">${title}</option>`,
		`<data value="contact">${title} y otros</data>`,
		`<cite>${title}</cite>`,
	]) {
		add(dist, "index.html", filter + extra);
		expect(() => assertPublicOutput(data, dist)).toThrow(
			/^Unsafe static output$/,
		);
	}
});

const pendingName = registrySchema.parse({
	...registry,
	organizations: [{ ...organization, name: "Nublaficticia" }],
});

test.each([
	["page.html", "<h1>Incidente de Nublaficticia</h1>"],
	["page.html", "<p>Incidente <!-- fuente -->de Nublaficticia</p>"],
	[
		"page.html",
		'<p itemscope><meta itemprop="datePublished" content="2026-01-01">Aviso de Nublaficticia.</p>',
	],
	[
		"page.html",
		'<meta name="description" content = "Incidente de Nublaficticia">',
	],
	["page.html", '<meta name="description" content=Nublaficticia>'],
	[
		"page.html",
		'<meta property="og:title" content="Incidente de Nublaficticia">',
	],
	[
		"page.html",
		'<meta name="description" content="Informe público\nIncidente de Nublaficticia">',
	],
	["index.json", '{"title":"Incidente de Nublaficticia"}'],
	[
		"page.html",
		'<script type="application/ld+json">{"headline":"Incidente de Nublaficticia"}</script>',
	],
	[
		"page.html",
		'<script type=application/ld+json>{"headline":"Incidente de Nublaficticia"}</script>',
	],
])(
	"rejects an omitted organization named in public text (case %#)",
	(file, text) => {
		const dist = output();
		add(dist, file, text);
		expect(() => assertPublicOutput(pendingName, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test("does not treat partial names or code identifiers as organization mentions", () => {
	const dist = output();
	add(dist, "index.html", '<meta name="description" content=Nublaficticias>');
	add(
		dist,
		"page.html",
		"<h1>Nublaficticias</h1><script>let Nublaficticia = 1;</script><style>.Nublaficticia { color: red; }</style>",
	);
	add(dist, "app.js", "const Nublaficticia = 2;");
	add(dist, "index.json", '{"Nublaficticia":"Incidente de Nublaficticias"}');
	add(
		dist,
		"metadata.html",
		'<script type=application/ld+json>{"Nublaficticia":true}</script>',
	);
	assertPublicOutput(pendingName, dist);
});

function withdraw(item: ReturnType<typeof syntheticAuthorization>) {
	return {
		...item,
		publicationDecision: {
			decision: "withdrawn" as const,
			withdrawnBy: "synthetic-publisher",
			withdrawnOn: "2026-01-23",
			rationale: "Synthetic withdrawal.",
			revision: item.publicationDecision.revision,
		},
	};
}

test("rejects a withdrawn one-word page title with the site suffix but allows it in prose", () => {
	const title = "Comunicadosintético";
	const data = registrySchema.parse({
		...registry,
		incidents: [
			{
				...incident,
				publicCopy: { ...publicCopy, title: `${title} actualizado` },
			},
			{
				...incident,
				id: "previous-case",
				publicCopy: { ...publicCopy, title },
			},
		],
	});
	const [published, withdrawn] = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	const snapshot = registrySchema.parse({
		...data,
		incidents: [published, withdraw(withdrawn)],
	});
	const dist = output();
	add(
		dist,
		"current.html",
		`<title>${title} actualizado | brechas.cl</title><p>Revisa el ${title}.</p>`,
	);
	assertPublicOutput(snapshot, dist);
	add(dist, "previous.html", `<title>${title} | brechas.cl</title>`);
	expect(() => assertPublicOutput(snapshot, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test.each([
	[`brechas/${organization.id}/index.html`, "ok"],
	[`brechas/${organization.id}.html`, "ok"],
	["index.html", `<a href="/brechas/${organization.id}/">Ver</a>`],
	["index.html", `<a href="brechas/${organization.id}/">Ver</a>`],
	["extra.html", `<a href='brechas/${organization.id}/'>Ver</a>`],
	["index.html", `<a href="/brechas/${organization.id}">Ver</a>`],
	["index.html", `<a href="/brechas/${organization.id}#fuentes">Ver</a>`],
	["index.json", JSON.stringify({ url: `/brechas/${organization.id}/` })],
	[
		"index.json",
		JSON.stringify({ url: `/brechas/${organization.id}?vista=1` }),
	],
	["index.json", JSON.stringify({ url: `/brechas/${organization.id}.html` })],
])(
	"rejects a withdrawn incident route even when its ID remains public as an organization (case %#)",
	(file, text) => {
		const data = registrySchema.parse({
			...registry,
			incidents: [{ ...incident, id: organization.id, publicCopy }],
		});
		const snapshot = registrySchema.parse({
			...registry,
			incidents: [
				current,
				withdraw(syntheticAuthorization(data.incidents[0], data)),
			],
		});
		const dist = output();
		add(dist, `organizaciones/${organization.id}/index.html`, organization.id);
		add(
			dist,
			`brechas/${current.id}/index.html`,
			`<a href="/organizaciones/${organization.id}/">Ver</a><a href="/brechas/${organization.id}-otra">Otra</a>`,
		);
		assertPublicOutput(snapshot, dist);
		add(dist, file, text);
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test.each([
	["brechas", "other-case"],
	["organizaciones", "other-group"],
])(
	"allows an omitted ID only inside its complete projected external citation (case %#)",
	(collection, id) => {
		const url = `https://synthetic.test/${collection}/${id}/`;
		const data = registrySchema.parse({
			organizations: [organization, { ...organization, id: "other-group" }],
			sources: [{ ...original, url }, registry.sources[1]],
			incidents: [
				{ ...incident, publicCopy },
				{ ...incident, id: "other-case" },
			],
		});
		data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
		const dist = output();
		add(dist, "index.html", `<a href="${url}">Fuente</a>`);
		add(dist, "sources.json", JSON.stringify({ url }));
		assertPublicOutput(data, dist);
		add(dist, "sources.json", JSON.stringify({ url, id }));
		expect(() => assertPublicOutput(data, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test("an external citation with a withdrawn path does not authorize a local route", () => {
	const path = `/brechas/${organization.id}/`;
	const external = `https://synthetic.test${path}`;
	const local = `https://brechas.cl${path}`;
	const data = registrySchema.parse({
		...registry,
		sources: [
			{ ...original, url: external },
			{ ...registry.sources[1], url: local },
		],
		incidents: [incident.id, organization.id].map((id) => ({
			...incident,
			id,
			publicCopy,
		})),
	});
	const [published, withdrawn] = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	data.incidents = [published, withdraw(withdrawn)];
	const dist = output();
	const citation = `<a href="${external}">Fuente</a>`;
	add(dist, "index.html", citation);
	add(dist, "sources.json", JSON.stringify({ url: external }));
	assertPublicOutput(data, dist);
	for (const url of [path, local, `${external}extra`]) {
		add(dist, "index.html", `${citation}<a href="${url}">Ver</a>`);
		expect(() => assertPublicOutput(data, dist)).toThrow(
			/^Unsafe static output$/,
		);
	}
});

test.each([
	[`organizaciones/${current.id}/index.html`, "ok"],
	[`organizaciones/${current.id}.html`, "ok"],
	["index.html", `<a href="/organizaciones/${current.id}/">Ver</a>`],
	["index.html", `<a href="organizaciones/${current.id}/">Ver</a>`],
	["extra.html", `<a href='organizaciones/${current.id}/'>Ver</a>`],
])(
	"rejects an omitted profile route even when its ID remains public as an incident (case %#)",
	(file, text) => {
		const snapshot = registrySchema.parse({
			...registry,
			incidents: [current],
			organizations: [organization, { ...organization, id: current.id }],
		});
		const dist = output();
		add(dist, `brechas/${current.id}/index.html`, current.id);
		add(dist, "index.html", `<a href="/brechas/${current.id}/">Ver</a>`);
		assertPublicOutput(snapshot, dist);
		add(dist, file, text);
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test.each([
	"Nublaficticia",
	"Nublaficticia Norte",
	"Synthetic incident",
	"Synthetic account",
])(
	"allows complete projected names and titles but rejects a separate omitted prefix (case %#)",
	(prefix) => {
		const name = "Nublaficticia Norte & Sur";
		const title = 'Synthetic incident "notice"';
		const data = registrySchema.parse({
			organizations: [
				{ ...organization, name },
				{
					...organization,
					id: "other-group",
					name: prefix === "Nublaficticia" ? prefix : "Nublaficticia Norte",
				},
			],
			sources: [
				{ ...original, title },
				registry.sources[1],
				{
					...original,
					id: "other-source",
					title: "Synthetic incident",
					url: "https://synthetic.test/other",
				},
			],
			incidents: [
				{ ...incident, publicCopy },
				{
					...incident,
					id: "other-case",
					publicCopy: { ...publicCopy, title: "Synthetic account" },
				},
			],
		});
		const snapshot = registrySchema.parse({
			...data,
			incidents: [
				syntheticAuthorization(data.incidents[0], data),
				data.incidents[1],
			],
		});
		const dist = output();
		const html = `<meta property="og:title" content="Synthetic incident &quot;notice&quot;"><h1>${publicCopy.title}</h1><p>${name.replace("&", "&amp;")}</p><cite>${title}</cite>`;
		const projected = projectPublicRegistry(snapshot);
		add(dist, "registry.json", JSON.stringify(projected));
		add(dist, "page.html", html);
		assertPublicOutput(snapshot, dist);
		add(dist, "page.html", `${html}<p>${prefix}</p>`);
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
		add(dist, "page.html", html);
		add(dist, "registry.json", JSON.stringify([prefix, projected]));
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test("allows a longer projected URL but still rejects a separate omitted URL in the same output", () => {
	const url = `${original.url}?folio=23`;
	const linked = `${url}7&lang=es`;
	const data = registrySchema.parse({
		...registry,
		sources: [
			{ ...original, url: linked },
			registry.sources[1],
			{ ...original, id: "unused", url },
		],
		incidents: [{ ...incident, publicCopy }],
	});
	const snapshot = registrySchema.parse({
		...data,
		incidents: [syntheticAuthorization(data.incidents[0], data)],
	});
	const dist = output();
	add(dist, "links.html", `<a href="${linked.replace("&", "&amp;")}">Ver</a>`);
	assertPublicOutput(snapshot, dist);
	for (const entries of [[url], [linked, url], [url, linked]]) {
		add(dist, "sources.json", JSON.stringify(entries));
		expect(() => assertPublicOutput(snapshot, dist)).toThrow(
			/^Unsafe static output$/,
		);
	}
});

const simpleIds = registrySchema.parse({
	...registry,
	incidents: ["pruebasintetica", "791"].map((id) => ({ ...incident, id })),
});

test("compiled theme and verification controls do not expose omitted IDs", () => {
	const site = createAstroSite();
	const omitted = [
		"dark",
		"light",
		"system",
		"focusin",
		"summary",
		"theme-switcher",
		"theme-label",
		"data-theme-init",
		"data-theme",
		"verified",
		"data-verification",
		"in-review",
		"unverified",
		"excluded",
		"sun",
		"moon",
		"check",
		"badge",
	];
	const data = registrySchema.parse({
		...registry,
		incidents: [current, ...omitted.map((id) => ({ ...incident, id }))],
	});
	site.build(data);
	const page = readFileSync(join(site.dist, "index.html"), "utf8");
	expect(page).toContain("Verificado");
	for (const altered of [
		page.replace("</script>", " </script>"),
		`${page}<a href="/brechas/theme-switcher/">Ver</a>`,
		`${page}<span data-verification="verified">Verificado</span>`,
		`${page}<p>theme-label</p>`,
		`${page}<div data-id="data-theme-init"></div>`,
		page.replace("</script>", 'const id = "focusin";</script>'),
		page.replace('value="dark"', 'value="dark" data-id="dark"'),
		`${page}<button type="button" value="light">Otro</button>`,
		`${page}<a href="/brechas/dark/">Ver</a>`,
		`${page}<p>summary</p>`,
		`${page}<meta name="description" content="system">`,
	]) {
		add(site.dist, "index.html", altered);
		expect(() => assertPublicOutput(data, site.dist)).toThrow(
			/^Unsafe static output$/,
		);
	}
}, 30000);

test("only accepts unmodified local fonts, even for a registry without omitted markers", () => {
	const dist = output();
	const empty = { organizations: [], incidents: [], sources: [] };
	const file = join(dist, "_astro/dm-sans-latin-wght-normal.example.woff2");
	cpSync(
		"node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
		file,
	);
	assertPublicOutput(empty, dist);
	appendFileSync(file, "extra");
	expect(() => assertPublicOutput(empty, dist)).toThrow(
		/^Unsafe static output$/,
	);
});

test("SVG geometry can coincide with an omitted ID but SVG links and data cannot", () => {
	const dist = output();
	add(
		dist,
		"drawing.svg",
		'<svg stroke-width="791"><circle r="791"/><rect width="791" x="791" ry="791"/><line x1="791" y2="791"/></svg>',
	);
	assertPublicOutput(simpleIds, dist);
	for (const tag of [
		'<a href="/brechas/791/"/>',
		'<circle r="791" data-id="791"/>',
		'<rect rx="791" data-id="791"/>',
		'<line x1="791" href="/brechas/791/"/>',
		"<text>791</text>",
	]) {
		add(dist, "drawing.svg", `<svg>${tag}</svg>`);
		expect(() => assertPublicOutput(simpleIds, dist)).toThrow(
			/^Unsafe static output$/,
		);
	}
});

test("allows ordinary counts, words, source-like keys and partial incident IDs", () => {
	const dist = output();
	add(dist, "data.json", '{"count":791,"request":true,"7910":{}}');
	add(dist, "index.tsv", "1\tpruebasintetica-otra\t1791");
	add(
		dist,
		"index.html",
		'<a href="/cases/pruebasinteticas">La pruebasintetica suma 791 casos.</a><a href="/brechas/pruebasinteticas.html">Ver</a>',
	);
	assertPublicOutput(simpleIds, dist);
});

test.each([
	["cases/791/index.html", "ok"],
	["listing.html", '<a href="/cases/pruebasintetica">Ver</a>'],
	["listing.html", '<a href="/brechas/pruebasintetica.html">Ver</a>'],
	["listing.html", '<a href="#/documentos/791">Ver</a>'],
	["listing.html", '<li data-id="pruebasintetica"></li>'],
	["detail.html", '<meta name="description" content="791">'],
	["detail.html", '<script>const id="pruebasintetica";</script>'],
	[
		"detail.html",
		'<meta property="og:url" content="https://synthetic.test/cases/791">',
	],
	["data.json", '{"pruebasintetica":{}}'],
	["data.json", '{"791":{}}'],
	["data.json", '{"id":"791"}'],
	["search.tsv", "0\tpruebasintetica\t1"],
	["search.tsv", "id\tindex\n791\t1"],
	["search.tsv", "0\t791\r\n"],
])(
	"rejects whole omitted incident IDs in structured output (case %#)",
	(name, text) => {
		const dist = output();
		add(dist, name, text);
		expect(() => assertPublicOutput(simpleIds, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test.each([
	[
		"contact",
		"listing.html",
		'<li data-categories="contact" data-id="contact"></li>',
	],
	[
		"search",
		"listing.html",
		'<search></search><a href="/cases/search">Ver</a>',
	],
	["hint", "listing.html", '<input aria-describedby="hint" data-id="hint">'],
	[
		"contact",
		"listing.html",
		'<option value="contact">Ficha retirada</option>',
	],
	["search", "detail.html", "<title>search | brechas.cl</title>"],
	["high", "detail.html", '<meta name="description" content="high">'],
	["high", "detail.html", '<script>const id="high";</script>'],
	["contact", "assets/contact.json", "ok"],
	["high", "index.json", '{"high":{}}'],
	["contact", "search.tsv", "id\tindex\ncontact\t1"],
])(
	"rejects an omitted ID used as data even when it matches a UI token (case %#)",
	(id, name, text) => {
		const data = registrySchema.parse({
			...registry,
			incidents: [{ ...incident, id }],
		});
		const dist = output();
		add(dist, name, text);
		expect(() => assertPublicOutput(data, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test.each([
	["nested/outdated-case/index.html", "ok"],
	["deep/assets/excluded-case.bin", "ok"],
	["listing.html", `<a href="/cases/${excluded.id}/">Leer más</a>`],
	["history.json", JSON.stringify({ id: previous.id })],
	["items.html", "<code>request</code>"],
	["data.js", "const id = 'report';"],
	["search/index", `0\t${previous.id}\t1`],
	["_astro/bundle.js", 'const data = "Unlinked group";'],
	["data.json", '{"sector":"Unlinked sector"}'],
	["results.html", "<span>Unlinked country</span>"],
	[".assets/data.bin", `\u0000${registry.sources[2].url}\u0000`],
	["feed.xml", "<title>Changed &amp; unreviewed</title>"],
])(
	"rejects unprojected records in any file or directory (case %#)",
	(name, text) => {
		const dist = output();
		add(dist, name, text);
		expect(() => assertPublicOutput(mixed, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);

test.each([
	"const data = {editorialReview:{}}",
	'<div data-entry="{&quot;privacyReview&quot;:{}}"></div>',
	'<meta name="publicationDecision" content="authorized">',
	'{"revision":"other"}',
	'{"documentVersion":1}',
	JSON.stringify({ otherScenario: true }),
	'{"rationale":"other"}',
	`<p>${current.editorialReview.reviewer}</p>`,
	current.privacyReview.rationale,
	current.publicationDecision.authorizedBy,
	current.publicationDecision.revision,
	incident.risk.exposure[0].rationale,
])(
	"rejects internal fields and values even for authorized records (case %#)",
	(value) => {
		const dist = output();
		add(dist, "nested/data", value);
		expect(() => assertPublicOutput(mixed, dist)).toThrow(
			/^Unsafe static output$/,
		);
	},
);
