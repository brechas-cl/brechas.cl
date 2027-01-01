import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { expect, onTestFinished, test } from "vitest";
import { prepareIsolatedSite } from "../scripts/isolated-site";
import { projectPublicGuides } from "../src/domain/guides";
import { productionRevision } from "../src/registry/contract";
import { downloadFiles } from "../src/registry/downloads";
import {
	countRelated,
	relatedIncidents,
	suggestedGuides,
} from "../src/registry/guides";
import { assertPublicOutput } from "../src/registry/output";
import { labelOrganizations } from "../src/registry/presentation";
import { projectCards, readProduction } from "../src/registry/production";
import { statistics } from "../src/registry/statistics";
import { entity, marker } from "./fixtures/catalog";
import { guideFixture } from "./fixtures/guides";
import { organization, original } from "./fixtures/registry";

const { documentVersion, ...source } = original;
const draft = {
	summary: "Exposición de datos de contacto.",
	impactInChile: "El aviso incluye a personas en Chile.",
	organizations: [{ name: organization.name }],
	sources: [{ url: source.url }],
};
const proposal = {
	id: "synthetic-card",
	title: "Aviso de prueba",
	summary: "Exposición de datos de contacto.",
	impactInChile: "El aviso incluye a personas en Chile.",
	organizations: [organization],
	sources: [source],
};
const card = {
	...proposal,
	publishedOn: "2026-01-15",
	uncertainty: "No se conoce el alcance.",
	recommendedActions: ["Consulta los avisos oficiales."],
	facts: ["personal_data_breach", "impact_in_chile"].map((fact) => ({
		fact,
		sourceId: source.id,
	})),
};
const assessed = {
	...card,
	id: "synthetic-second",
	title: "Segundo aviso de prueba",
	figures: [
		{
			scope: "chile",
			value: 12,
			precision: "confirmed",
			unit: "people",
			sourceId: source.id,
		},
	],
	dataCategories: [{ category: "contact", sourceId: source.id }],
	risk: {
		severity: "substantial",
		exposure: "confirmed",
		harmSourceId: source.id,
		exposureSourceIds: [source.id],
		explanation: "Hay evidencia de acceso.",
	},
};
const cardV1 = {
	...card,
	recommendedActions: card.recommendedActions.map((action) => ({
		action,
		sourceId: source.id,
	})),
};
const assessedV1 = {
	...assessed,
	recommendedActions: cardV1.recommendedActions,
	dataCategories: assessed.dataCategories.map((category) => ({
		...category,
		status: "possible",
	})),
};

test("reuses shared references and classifies only documented risks", () => {
	const result = projectCards({ version: 3, entries: [card, assessed] });
	expect(result.sources).toEqual([source]);
	expect(result.organizations).toEqual([organization]);
	expect(result.incidents[0].risk).toEqual({
		level: "undetermined",
		reasons: [],
	});
	expect(result.incidents[1].risk.level).toBe("high");
	expect(result.incidents[1].figures[0].scope).toEqual({ kind: "chile" });
	expect(result.incidents[0].summary).toContain(proposal.impactInChile);
});

test("treats a root URL with or without its slash as the same source", () => {
	const root = "https://synthetic.test";
	const registry = projectCards({
		version: 3,
		entries: [
			{ ...card, sources: [{ ...source, url: root }] },
			{ ...assessed, sources: [{ ...source, url: `${root}/` }] },
		],
	});
	expect(registry.sources).toEqual([{ ...source, url: `${root}/` }]);
});

const shared = { id: "a", name: "Entidad" };

test.each(["country", "sector"])(
	"rejects an omitted %s paired with an explicit display default",
	(field) => {
		const explicit = { ...shared, [field]: "Sin información" };
		const entries = [
			{ ...card, organizations: [shared] },
			{ ...assessed, organizations: [explicit] },
		];
		expect(() => projectCards({ version: 3, entries })).toThrow();
	},
);

test("defaults missing details on shared organizations and sorts references by id", () => {
	const entry = {
		...card,
		organizations: [organization, shared],
		sources: [
			source,
			{
				...source,
				id: "a",
				url: "https://synthetic.test/documentVersion/report",
			},
		],
	};
	const result = projectCards({
		version: 3,
		entries: [entry, { ...assessed, organizations: [shared] }],
	});
	expect(result.organizations).toStrictEqual([
		{ ...shared, sector: "Sin información", country: "Sin información" },
		organization,
	]);
	expect(result.sources.map(({ id }) => id)).toEqual(["a", source.id]);
});

test("orders recent editions first, then by incident ID", () => {
	const { incidents } = projectCards({
		version: 3,
		entries: [
			card,
			{ ...assessed, publishedOn: "2026-01-16" },
			{ ...card, id: "synthetic-third" },
		],
	});
	expect(incidents.map(({ id }) => id)).toEqual([
		assessed.id,
		card.id,
		"synthetic-third",
	]);
});

test("lists a request for information without using it as evidence of either fact", () => {
	const request = {
		...source,
		kind: "information_request",
		id: "request",
		url: "https://synthetic.test/request",
	};
	const entry = { ...card, sources: [source, request] };
	const projected = projectCards({ version: 3, entries: [entry] });
	expect(projected.sources).toContainEqual(request);
	for (const claim of entry.facts) {
		const facts = entry.facts.map((item) =>
			item === claim ? { ...item, sourceId: request.id } : item,
		);
		expect(() =>
			projectCards({ version: 3, entries: [{ ...entry, facts }] }),
		).toThrow();
	}
});

test("checks the exact set of detail routes even after the last withdrawal", () => {
	const dist = mkdtempSync(join(tmpdir(), "brechas-routes-"));
	onTestFinished(() => rmSync(dist, { recursive: true, force: true }));
	const check = (entries: unknown[]) =>
		assertPublicOutput(
			{
				organizations: [],
				incidents: [],
				sources: [],
				production: projectCards({ version: 3, entries }),
			},
			dist,
		);
	writeFileSync(join(dist, "index.html"), "Inicio");
	check([]);
	expect(() => check([card])).toThrow();
	for (const path of [
		`brechas/${card.id}`,
		`organizaciones/${organization.id}`,
	]) {
		mkdirSync(join(dist, path), { recursive: true });
		writeFileSync(join(dist, path, "index.html"), "Detalle");
		expect(() => check([])).toThrow();
	}
	check([card]);
});

test("refuses partial proposals, unsupported claims, unsafe fields and ambiguous identities", () => {
	for (const entries of [
		[proposal],
		[card, card],
		[assessed, card],
		[{ ...card, editorialReview: {} }],
		[{ ...card, webOnlyNote: "Solo para la web" }],
		[{ ...assessed, figures: [{ ...assessed.figures[0], unit: "accounts" }] }],
		[{ ...card, facts: card.facts.slice(1) }],
		[{ ...card, sources: [{ ...source, kind: "secondary" }] }],
		[{ ...card, publishedOn: "2025-01-01" }],
		[{ ...card, sources: [{ ...source, publishedOn: "0999-12-31" }] }],
		[
			{
				...card,
				changes: [
					{
						date: "0999-12-31",
						kind: "update",
						reason: "Aviso",
						scope: "Cifra",
					},
				],
			},
		],
		[{ ...card, summary: "private@synthetic.test" }],
		[{ ...card, sources: [{ ...source, url: `${source.url}?query=1` }] }],
		[card, { ...assessed, sources: [{ ...source, title: "Otra versión" }] }],
		[{ ...assessed, figures: [{ ...assessed.figures[0], value: 0 }] }],
		[{ ...assessed, risk: { ...assessed.risk, harmSourceId: "missing" } }],
	])
		expect(() => projectCards({ version: 3, entries })).toThrow();
	expect(() => readProduction(new Map(), card.publishedOn)).toThrow();
});

test("only accepts exact editorial pins", ({ onTestFinished }) => {
	const previous = process.env.BRECHAS_REGISTRY_REVISION;
	onTestFinished(() => {
		if (previous === undefined) delete process.env.BRECHAS_REGISTRY_REVISION;
		else process.env.BRECHAS_REGISTRY_REVISION = previous;
	});
	process.env.BRECHAS_REGISTRY_REVISION = "main";
	expect(productionRevision).toThrow();
	process.env.BRECHAS_REGISTRY_REVISION = "a".repeat(40);
	expect(productionRevision()).toBe("a".repeat(40));
});

const v1Schema = readFileSync("tests/fixtures/registro-v1-schema.json.raw");
const v3Schema = readFileSync("tests/fixtures/registro-v3-schema.json.raw");

function v1Files(entry: object) {
	return new Map([
		["v1/schema.json", v1Schema],
		["v3/schema.json", v3Schema],
		[`fichas/${assessed.id}.json`, Buffer.from(JSON.stringify(entry))],
	]);
}

const markerPath = "v1/organization.schema.json";
const entityPath = "organizaciones/demo.json";
const referenced = {
	...assessedV1,
	organizations: undefined,
	organizationIds: [entity.id],
};
const encode = (value: unknown) => Buffer.from(JSON.stringify(value));

function catalogFiles(entry: object = referenced) {
	return v1Files(entry).set(entityPath, encode(entity)).set(markerPath, marker);
}

test("resolves ordered references and embedded cards before publishing a single directory", () => {
	const other = { id: "alpha", name: "Otra entidad" };
	const files = catalogFiles({
		...referenced,
		organizationIds: [entity.id, other.id],
	});
	files.set("organizaciones/alpha.json", encode(other));
	files.set(
		"organizaciones/unused.json",
		encode({ ...other, id: "unused", name: "Sin ficha" }),
	);
	files.set(
		`fichas/${card.id}.json`,
		encode({
			...cardV1,
			organizations: [entity, { ...other, id: "legacy", sector: "mineria" }],
		}),
	);
	const snapshot = readProduction(files, card.publishedOn);
	expect(
		readProduction(new Map([...files].reverse()), card.publishedOn),
	).toEqual(snapshot);
	expect(
		snapshot.production.organizations.map(({ id, sector }) => [id, sector]),
	).toEqual([
		["alpha", "Sin información"],
		["demo", "Minería"],
		["legacy", "mineria"],
	]);
	expect(
		snapshot.production.incidents.find(({ id }) => id === assessed.id)
			?.organizationIds,
	).toEqual([entity.id, other.id]);
	expect(JSON.stringify(snapshot)).not.toContain("Sin ficha");
});

test("counts mixed labels once and disambiguates only active namesakes", () => {
	const files = catalogFiles();
	const labels = () =>
		labelOrganizations(
			readProduction(files, card.publishedOn).production.organizations,
		);
	expect(labels()[0].displayName).toBe(entity.name);
	for (let n = 0; n < 5; n++) {
		const id = `legacy-${n}`;
		files.set(
			`fichas/${id}.json`,
			encode({
				...cardV1,
				id,
				organizations: [entity, { ...entity, id: "other", sector: "Minería" }],
			}),
		);
	}
	expect(labels()[0].displayName).toContain(entity.id);
	expect(
		statistics(readProduction(files, card.publishedOn).production).sectors,
	).toEqual([{ label: "Minería", count: 6 }]);
	for (let n = 0; n < 5; n++) files.delete(`fichas/legacy-${n}.json`);
	expect(labels()[0].displayName).toBe(entity.name);
});

test("requires a pinned v1 catalog and validates every reference and resolved card", () => {
	const rejects = (files: Map<string, Buffer>) =>
		expect(() => readProduction(files, card.publishedOn)).toThrow();
	rejects(v1Files(referenced));
	rejects(v1Files(assessedV1).set(entityPath, encode(entity)));
	rejects(
		new Map([
			["v3/schema.json", v3Schema],
			[markerPath, marker],
		]),
	);
	rejects(catalogFiles(assessedV1).set(markerPath, Buffer.from(`${marker}\n`)));
	for (const organizationIds of [
		null,
		[],
		entity.id,
		[1],
		["unknown"],
		[entity.id, entity.id],
	])
		rejects(catalogFiles({ ...referenced, organizationIds }));
	for (const entry of [
		{ ...referenced, organizations: null },
		{ ...assessedV1, organizationIds: null },
		{ ...assessedV1, organizationIds: [entity.id] },
		{ ...referenced, facts: [] },
		{ ...assessedV1, organizations: [{ ...entity, sector: "Minería" }] },
	])
		rejects(catalogFiles(entry));
});

test("rejects malformed unused entities and enforces the byte limit", () => {
	for (const data of [
		{ id: "different" },
		{ name: "" },
		{ country: " " },
		{ sector: "Minería" },
		{ ownership: null },
		{ extra: true },
		{ name: "x".repeat(2001) },
	])
		expect(() =>
			readProduction(
				catalogFiles(assessedV1).set(
					entityPath,
					encode({ ...entity, ...data }),
				),
				card.publishedOn,
			),
		).toThrow();
	const padded = JSON.stringify(entity).padEnd(65536);
	for (const size of [65536, 65537]) {
		const files = catalogFiles().set(
			entityPath,
			Buffer.from(padded.padEnd(size)),
		);
		const read = () => readProduction(files, card.publishedOn);
		if (size === 65536) expect(read).not.toThrow();
		else expect(read).toThrow();
	}
});

test("resolves thousands of references on a single card in editorial order", () => {
	const organizationIds = Array.from({ length: 5000 }, (_, n) => `e${n}`);
	const files = catalogFiles({ ...referenced, organizationIds });
	for (const id of organizationIds)
		files.set(`organizaciones/${id}.json`, encode({ ...entity, id }));
	const { production } = readProduction(files, card.publishedOn);
	expect(production.incidents[0].organizationIds).toEqual(organizationIds);
});

test("indexes a large catalog while exposing only referenced entities", () => {
	const files = catalogFiles();
	for (let n = 0; n < 5000; n++) {
		const id = `entity-${n}`;
		files.set(`organizaciones/${id}.json`, encode({ ...entity, id }));
		if (n % 10 === 0)
			files.set(
				`fichas/${id}.json`,
				encode({ ...referenced, id, organizationIds: [id, entity.id] }),
			);
	}
	const { production } = readProduction(files, card.publishedOn);
	expect(production.organizations).toHaveLength(501);
	expect(production.incidents).toHaveLength(501);
});

test("validates and projects the v1 evidence without showing discarded categories", () => {
	const entry = {
		...assessedV1,
		dataCategories: [
			...assessedV1.dataCategories.map((category) => ({
				...category,
				type: "phone",
			})),
			{ category: "location", status: "ruled_out", sourceId: source.id },
		],
		figures: [
			{
				...assessed.figures[0],
				unit: "accounts",
				scope: "territory",
				territory: "Región del Biobío",
			},
		],
	};
	const ajv = new Ajv2020();
	addFormats(ajv);
	expect(ajv.compile(JSON.parse(v1Schema.toString()))(entry)).toBe(true);
	const registry = readProduction(v1Files(entry), card.publishedOn).production;
	const [incident] = registry.incidents;
	expect(incident.dataCategories).toEqual(entry.dataCategories.slice(0, 1));
	expect(incident.figures[0]).toMatchObject({
		unit: "accounts",
		scope: { kind: "other", name: "Región del Biobío" },
	});
	expect(incident.recommendedActions).toEqual(card.recommendedActions);
	expect(
		JSON.parse(downloadFiles(registry)["incidents.json"])[0],
	).toMatchObject({
		dataCategories: [],
		figures: [],
	});
	expect(() => readProduction(v1Files(assessed), card.publishedOn)).toThrow();
	for (const territory of ["C.L.", "República-de-Chile"])
		expect(() =>
			readProduction(
				v1Files({ ...entry, figures: [{ ...entry.figures[0], territory }] }),
				card.publishedOn,
			),
		).toThrow();
	const changed = v1Files(entry);
	changed.set("v1/schema.json", Buffer.concat([v1Schema, Buffer.from("\n")]));
	expect(() => readProduction(changed, card.publishedOn)).toThrow();
});

test("matches only documented subtypes and counts the strongest matching evidence once per incident", () => {
	const financial = { category: "financial", sourceId: source.id };
	const payment = { ...financial, type: "payment_card" };
	const account = { ...financial, type: "bank_account" };
	const files = new Map([["v1/schema.json", v1Schema]]);
	const evidence = [
		[{ ...financial, status: "confirmed" }],
		[
			{ ...account, status: "confirmed" },
			{ ...payment, status: "possible" },
		],
		[
			{ ...payment, status: "confirmed" },
			{ ...account, status: "ruled_out" },
		],
	];
	for (const [i, dataCategories] of evidence.entries()) {
		const id = `practice-${i}`;
		files.set(
			`fichas/${id}.json`,
			Buffer.from(JSON.stringify({ ...cardV1, id, dataCategories })),
		);
	}
	const { incidents } = readProduction(files, card.publishedOn).production;
	const guides = projectPublicGuides(
		["payment_card", "bank_account"].map((type, index) => ({
			...guideFixture(),
			kind: "data",
			label: "Training",
			path: `/guias/training-${index}/`,
			dataCategories: [{ category: "financial", type }],
		})),
		card.publishedOn,
	);
	expect(suggestedGuides(incidents[0], guides)).toEqual([]);
	expect(
		suggestedGuides(incidents[1], guides).map(({ evidence }) => evidence),
	).toEqual(["possible", "confirmed"]);
	expect(suggestedGuides(incidents[2], guides).map(({ path }) => path)).toEqual(
		[guides[0].path],
	);
	expect(countRelated(incidents, guides[0])).toBe(
		"1 ficha con exposición confirmada · 1 ficha con exposición posible",
	);
	expect(relatedIncidents(incidents, guides[1]).map(({ id }) => id)).toEqual([
		"practice-1",
	]);
	expect(
		countRelated(incidents, { dataCategories: [{ category: "financial" }] }),
	).toBe("3 fichas con exposición confirmada");
});

const checkout = process.env.BRECHAS_REGISTRY_TEST_DIR;
test.runIf(checkout)(
	"checks proposal history, publication, correction, withdrawal and return with registry tools",
	() => {
		if (!checkout) throw new Error();
		const card = cardV1;
		const assessed = assessedV1;
		const root = mkdtempSync(join(tmpdir(), "brechas-contract-"));
		onTestFinished(() => rmSync(root, { recursive: true, force: true }));
		const repo = join(root, "registry");
		const site = join(root, "site");
		for (const path of [
			"verify.mjs",
			"cards.mjs",
			"v1/schema.json",
			"v1/validation.mts",
			"v1/guide.schema.json",
			"v1/guide.validation.mts",
			"v3/schema.json",
			"manifest.json",
			"registry.json",
			"schema.json",
			"LICENSE",
			"AGENTS.md",
			"CONTRIBUTING.md",
			"README.md",
			"SECURITY.md",
			".agents/skills/brechas-editorial/SKILL.md",
			".github/CODEOWNERS",
			".github/pull_request_template.md",
			".github/workflows/validate.yml",
		]) {
			mkdirSync(join(repo, path, ".."), { recursive: true });
			copyFileSync(join(checkout, path), join(repo, path));
		}
		const methodology = "docs/metodologia.md";
		if (existsSync(join(checkout, methodology))) {
			mkdirSync(join(repo, "docs"), { recursive: true });
			copyFileSync(join(checkout, methodology), join(repo, methodology));
		}
		const env = {
			PATH: process.env.PATH,
			TMPDIR: root,
			HOME: root,
			GIT_CONFIG_NOSYSTEM: "1",
			ASTRO_TELEMETRY_DISABLED: "1",
		};
		const git = (...args: string[]) =>
			execFileSync(
				"git",
				[
					"-c",
					"user.name=Fixture",
					"-c",
					"user.email=fixture@example.invalid",
					...args,
				],
				{ cwd: repo, env, encoding: "utf8" },
			).trim();
		function commit() {
			git("add", ".");
			git("commit", "-qm", "test: synthetic edition");
			return git("rev-parse", "HEAD");
		}
		function check(...args: string[]) {
			return spawnSync(process.execPath, ["verify.mjs", ...args], {
				cwd: repo,
				env,
			}).status;
		}
		function review(against = base) {
			const output = join(root, "output");
			const summary = join(root, "summary");
			writeFileSync(output, "");
			writeFileSync(summary, "");
			const { status } = spawnSync(
				process.execPath,
				["verify.mjs", "--proposal", "--history", against],
				{
					cwd: repo,
					env: { ...env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
				},
			);
			return {
				status,
				output: readFileSync(output, "utf8").trim(),
				summary: readFileSync(summary, "utf8"),
			};
		}
		git("init", "-q", "-b", "main", "--object-format=sha1");
		expect(check()).toBe(0);
		const ajv = new Ajv2020();
		addFormats(ajv);
		const v3 = readFileSync(join(repo, "v3/schema.json"));
		const schema = readFileSync(join(repo, "v1/schema.json"));
		expect(readFileSync("tests/fixtures/registro-v1-schema.json.raw")).toEqual(
			schema,
		);
		expect(readFileSync("src/registry/card-v1.mts")).toEqual(
			readFileSync(join(repo, "v1/validation.mts")),
		);
		const accepts = ajv.compile(JSON.parse(schema.toString()));
		expect(accepts(card)).toBe(true);
		expect(accepts(draft)).toBe(false);
		for (const key of [
			"facts",
			"recommendedActions",
			"publishedOn",
			"uncertainty",
		]) {
			expect(accepts({ ...card, [key]: undefined })).toBe(false);
		}
		expect(accepts({ ...card, facts: card.facts.slice(1) })).toBe(false);
		const base = commit();
		const path = join(repo, `fichas/${card.id}.json`);
		const rawDraft = JSON.stringify(draft);
		const trailingComma = (json: string) => `${json.slice(0, -1)},}`;
		const withQuote = (words: string) =>
			rawDraft.replace(draft.summary, `El aviso dice "${words}".`);
		for (const [branch, entry] of [
			["duplicate-key", Buffer.from(`{"summary":"Otra",${rawDraft.slice(1)}`)],
			["ambiguous", Buffer.from(rawDraft.replace(draft.summary, 'Uno" "dos'))],
			[
				"comma-quote-private",
				Buffer.from(
					rawDraft.replace(
						draft.summary,
						'Dice "prueba", private@synthetic.test',
					),
				),
			],
			[
				"comma-quote-unknown",
				Buffer.from(
					rawDraft.replace(
						draft.summary,
						'Dice "prueba", luego.","private":"texto',
					),
				),
			],
			[
				"redundant-escape",
				Buffer.from(rawDraft.replace("Exposición", "\\u0045xposición")),
			],
			[
				"comma-with-private-text",
				Buffer.from(
					trailingComma(
						rawDraft.replace(draft.summary, "private@synthetic.test"),
					),
				),
			],
			[
				"quotes-with-private-text",
				Buffer.from(withQuote("private@synthetic.test")),
			],
			[
				"comma-with-unknown-field",
				Buffer.from(trailingComma(JSON.stringify({ ...draft, private: true }))),
			],
			["restricted-text", { ...draft, summary: "private@synthetic.test" }],
			[
				"restricted-choice",
				{
					...draft,
					sources: [{ url: source.url, kind: "private@synthetic.test" }],
				},
			],
			[
				"restricted-link",
				{ ...draft, sources: [{ url: `${source.url}?query=1` }] },
			],
			[
				"unknown-field",
				{
					...draft,
					organizations: [{ name: organization.name, private: true }],
				},
			],
			[
				"invalid-utf8",
				Buffer.from(JSON.stringify({ ...draft, summary: "\u00ff" }), "latin1"),
			],
			["unexpected-file", null],
		] as const) {
			git("switch", "-q", "-c", branch, base);
			mkdirSync(join(repo, "fichas"), { recursive: true });
			const extra = join(repo, "notes.txt");
			if (Buffer.isBuffer(entry)) writeFileSync(path, entry);
			else if (entry) writeFileSync(path, JSON.stringify(entry));
			else writeFileSync(extra, "");
			commit();
			if (!entry) rmSync(extra);
			writeFileSync(path, JSON.stringify(card));
			commit();
			expect(check(), branch).toBe(0);
			expect(check("--proposal", "--history", base), branch).toBe(1);
			expect(check("--history", base), branch).toBe(1);
		}
		git("switch", "-q", "main");
		mkdirSync(join(repo, "fichas"), { recursive: true });
		for (const broken of [
			trailingComma(rawDraft),
			withQuote("datos de contacto"),
			rawDraft.replace(draft.summary, 'El aviso dice: "datos de contacto".'),
			rawDraft.replace(
				draft.summary,
				'El aviso dice "contacto", según la fuente.',
			),
			rawDraft.replace(draft.summary, 'El aviso, según "la fuente".'),
		]) {
			writeFileSync(path, broken);
			commit();
			expect(check("--proposal", "--history", base)).toBe(1);
			writeFileSync(path, rawDraft);
			commit();
			expect(check("--proposal", "--history", base)).toBe(0);
		}
		const pending = review();
		expect(pending).toMatchObject({ status: 0, output: "ready=false" });
		for (const field of [
			"title",
			"organizations",
			"sources",
			"facts",
			"personal_data_breach",
			"impact_in_chile",
			"recommendedActions",
			"uncertainty",
			"publishedOn",
			"Mantenimiento",
		])
			expect(pending.summary).toContain(field);
		expect(pending.summary).not.toContain(organization.name);
		expect(pending.summary).not.toContain(source.url);
		expect(check()).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({
				...draft,
				recommendedActions: [],
				sources: [{ url: "https://synthetic.test" }],
			}),
		);
		commit();
		const emptyActions = review();
		expect(emptyActions).toMatchObject({ status: 0, output: "ready=false" });
		expect(emptyActions.summary).toContain("recommendedActions");
		expect(emptyActions.summary).toContain("sources.kind");
		writeFileSync(
			path,
			JSON.stringify({
				...draft,
				sources: [
					{ url: "https://synthetic.test" },
					{ url: "https://synthetic.test/" },
				],
			}),
		);
		commit();
		expect(review().status).toBe(1);
		writeFileSync(
			path,
			JSON.stringify({
				...card,
				facts: [],
				sources: [{ ...source, kind: "secondary" }],
			}),
		);
		commit();
		const secondary = review();
		expect(secondary).toMatchObject({ status: 0, output: "ready=false" });
		expect(secondary.summary).toContain("fuente original");
		expect(secondary.summary).not.toContain("sources.kind");
		const decimal = JSON.stringify({
			...card,
			figures: assessed.figures,
			summary: "Valor 12.0 sin redondeo.",
		}).replace('"value":12', '"value":12.0');
		writeFileSync(path, decimal);
		commit();
		expect(check("--history", base)).toBe(0);
		const edition = (raw: string) =>
			readProduction(
				new Map([
					["v3/schema.json", v3],
					["v1/schema.json", schema],
					[`fichas/${card.id}.json`, Buffer.from(raw)],
				]),
				card.publishedOn,
			).production;
		expect(edition(decimal).incidents[0].summary).toContain("Valor 12.0");
		expect(edition(decimal).incidents[0].figures[0].value).toBe(12);
		for (const invalid of ["12.1", "12.0000000000000001", '12.0,"value":12']) {
			const raw = decimal.replace('"value":12.0', `"value":${invalid}`);
			writeFileSync(path, raw);
			expect(check("--proposal")).toBe(1);
			expect(() => edition(raw)).toThrow();
		}
		writeFileSync(
			path,
			JSON.stringify({ ...card, sources: [{ ...source, kind: "orginal" }] }),
		);
		commit();
		expect(review()).toMatchObject({ status: 1, output: "", summary: "" });
		expect(check("--history", base)).not.toBe(0);
		writeFileSync(path, JSON.stringify({ ...card, publishedOn: undefined }));
		commit();
		const waiting = review();
		expect(waiting).toMatchObject({ status: 0, output: "ready=false" });
		expect(waiting.summary).toContain("publishedOn");
		expect(waiting.summary).not.toContain("facts");
		expect(check("--history", base)).toBe(1);
		writeFileSync(path, JSON.stringify(card));
		commit();
		expect(review()).toMatchObject({ status: 0, output: "ready=true" });
		expect(check("--history", base)).toBe(0);
		writeFileSync(
			path,
			JSON.stringify({
				...draft,
				summary: `${draft.summary} `,
				organizations: { name: organization.name },
				sources: [{ url: "https://Synthetic.test/aviso" }],
				impactInChile: undefined,
				publishedOn: "2026-02-30",
			}),
		);
		commit();
		expect(check("--proposal", "--history", base)).not.toBe(0);
		writeFileSync(path, JSON.stringify(card));
		commit();
		expect(check("--history", base)).toBe(0);
		writeFileSync(path, JSON.stringify(draft));
		commit();
		expect(check("--proposal", "--history", base)).toBe(0);
		writeFileSync(path, `{"summary":"Otra",${JSON.stringify(draft).slice(1)}`);
		expect(check("--proposal")).not.toBe(0);
		for (const field of Object.keys(draft)) {
			writeFileSync(path, JSON.stringify({ ...draft, [field]: undefined }));
			expect(check("--proposal")).not.toBe(0);
		}
		writeFileSync(path, JSON.stringify({ ...proposal, private: true }));
		expect(check("--proposal")).not.toBe(0);
		const ambiguous = {
			...card,
			sources: [{ ...source, url: "https://synthetic.test/terms&signature" }],
		};
		writeFileSync(path, JSON.stringify(ambiguous));
		expect(() => edition(JSON.stringify(ambiguous))).toThrow();
		expect(check()).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({ ...card, webOnlyNote: "Solo para la web" }),
		);
		expect(check("--proposal")).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({ ...card, facts: card.facts.slice(1) }),
		);
		expect(check()).not.toBe(0);
		writeFileSync(path, JSON.stringify(card));
		expect(check()).toBe(0);
		const first = commit();
		expect(check("--history", base)).toBe(0);
		const files = new Map([
			["v3/schema.json", v3],
			["v1/schema.json", schema],
			[`fichas/${card.id}.json`, readFileSync(path)],
		]);
		expect(
			readProduction(files, card.publishedOn).production.incidents,
		).toHaveLength(1);
		writeFileSync(join(repo, "v3/schema.json"), "{}");
		expect(check()).not.toBe(0);
		expect(check("--schema")).toBe(0);
		expect(readFileSync(join(repo, "v3/schema.json"))).toEqual(v3);
		files.set("v3/schema.json", Buffer.from("{}"));
		expect(() => readProduction(files, card.publishedOn)).toThrow();
		prepareIsolatedSite(site);
		writeFileSync(
			join(site, "src/registry/archive.ts"),
			readFileSync("src/registry/archive.ts", "utf8")
				.replace(
					"https://github.com/brechas-cl/registro.git",
					pathToFileURL(repo).href,
				)
				.replace('GIT_ALLOW_PROTOCOL: "https"', 'GIT_ALLOW_PROTOCOL: "file"'),
		);
		function build(revision: string) {
			return spawnSync(process.execPath, ["src/registry/build-site.ts"], {
				cwd: site,
				env: { ...env, BRECHAS_REGISTRY_REVISION: revision },
			}).status;
		}
		const page = join(site, "dist/brechas", card.id, "index.html");
		const read = (path: string) =>
			readFileSync(join(site, "dist", path), "utf8");
		const json = (name: string) => JSON.parse(read(`data/v1/${name}.json`));
		function publish(
			revision: string,
			expected: Pick<typeof card, "id" | "title" | "publishedOn">[],
		) {
			expect(build(revision)).toBe(0);
			const ids = expected.map(({ id }) => id);
			const incidents = json("incidents");
			expect(incidents.map(({ id }: { id: string }) => id)).toEqual(ids);
			expect(json("metadata").counts.incidents).toBe(ids.length);
			const rows = read("data/v1/incidents.csv")
				.trimEnd()
				.split("\r\n")
				.slice(1);
			expect(rows.map((row) => row.split(",")[0])).toEqual(ids);
			const stats = read("estadisticas/index.html");
			expect(stats).toContain(
				`${ids.length} ${ids.length === 1 ? "ficha publicada" : "fichas publicadas"}`,
			);
			expect(stats).not.toContain("<table");
			const rss = read("rss.xml");
			const atom = read("atom.xml");
			expect(rss.split("<item>")).toHaveLength(ids.length + 1);
			expect(atom.split("<entry>")).toHaveLength(ids.length + 1);
			for (const [index, { id, title, publishedOn }] of expected.entries()) {
				expect(incidents[index].publishedOn).toBe(publishedOn);
				expect(rows[index]).toContain(`${id},${publishedOn},`);
				expect(read(`brechas/${id}/index.html`)).toContain(title);
				expect(read("brechas/index.html")).toContain(title);
				expect(rss).toContain(`/brechas/${id}/`);
				expect(atom).toContain(`/brechas/${id}/`);
			}
			return incidents;
		}
		publish(first, [card]);
		expect(readFileSync(page, "utf8")).toContain(card.title);
		expect(readFileSync(page, "utf8")).toContain(card.uncertainty);
		expect(readFileSync(page, "utf8")).not.toContain(
			"Qué grado de exposición hubo",
		);
		const other = join(repo, `fichas/${assessed.id}.json`);
		writeFileSync(other, JSON.stringify(assessed));
		expect(check()).toBe(0);
		const pair = commit();
		expect(check("--history", base)).not.toBe(0);
		expect(check("--history", first)).toBe(0);
		const initial = publish(pair, [card, assessed]);
		expect(initial[0].figures).toEqual([]);
		expect(initial[1].figures).toEqual(assessed.figures);
		expect(json("sources")).toHaveLength(1);
		const revised = { ...source, title: "Aviso ampliado" };
		const request = {
			...source,
			id: "request",
			kind: "information_request" as const,
			url: "https://synthetic.test/documentVersion/request",
			publisher: "Autoridad de prueba",
			title: "Oficio de solicitud de información",
			publishedOn: "2026-01-16",
		};
		const changes = [
			{
				date: "2026-01-16",
				kind: "update",
				reason: "Ampliación del aviso",
				scope: "Fuente compartida",
			},
		];
		const updated = {
			...card,
			summary:
				"El 16 de enero la autoridad de prueba solicitó información. El oficio no es una sanción.",
			publishedOn: request.publishedOn,
			organizations: [
				organization,
				{ id: "additional", name: "Segunda entidad" },
			],
			sources: [revised, request],
			figures: [
				{
					scope: "global",
					value: 1500,
					precision: "estimated",
					unit: "records",
					sourceId: revised.id,
				},
			],
			changes,
		};
		writeFileSync(
			path,
			JSON.stringify({
				...card,
				publishedOn: request.publishedOn,
				sources: [source, request],
				facts: card.facts.map((claim) => ({ ...claim, sourceId: request.id })),
			}),
		);
		expect(check()).not.toBe(0);
		writeFileSync(path, JSON.stringify(updated));
		expect(check()).not.toBe(0);
		commit();
		const conflict = review(pair);
		expect(conflict).toMatchObject({ status: 0, output: "ready=false" });
		expect(conflict.summary).toContain("fuente compartida");
		expect(conflict.summary).not.toContain(revised.title);
		const dependent = {
			...assessed,
			sources: [revised],
			publishedOn: request.publishedOn,
			changes,
		};
		writeFileSync(other, JSON.stringify(dependent));
		expect(check()).toBe(0);
		const update = commit();
		expect(check("--history", pair)).toBe(0);
		const current = publish(update, [updated, dependent]);
		expect(current[0].figures).toEqual(updated.figures);
		expect(current[1].figures).toEqual(assessed.figures);
		expect(json("metadata").counts).toEqual({
			incidents: 2,
			organizations: 2,
			sources: 2,
		});
		expect(json("organizations")[0]).toEqual({
			id: "additional",
			name: "Segunda entidad",
			sector: "Sin información",
		});
		expect(read("organizaciones/additional/index.html")).not.toContain(
			"Privada",
		);
		expect(readFileSync(page, "utf8")).toContain(request.url);
		expect(readFileSync(page, "utf8")).not.toContain("revisa la cronología");
		expect(readFileSync(page, "utf8")).toContain(updated.summary);
		expect(readFileSync(page, "utf8")).toContain(
			"Este documento solo acredita la solicitud",
		);
		expect(read("rss.xml")).toContain("<category>update</category>");
		expect(read("atom.xml")).toContain('term="update"');
		expect(readFileSync(page, "utf8")).toContain("Ficha actualizada el");
		const correction = {
			...updated,
			title: "Aviso corregido",
			publishedOn: "2026-01-17",
		};
		writeFileSync(path, JSON.stringify(correction));
		expect(check()).toBe(0);
		commit();
		expect(check("--history", update)).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({
				...correction,
				changes: [
					...changes,
					{
						kind: "correction",
						reason: "Error de transcripción",
						scope: "Título",
						date: correction.publishedOn,
					},
				],
			}),
		);
		writeFileSync(path, `\uFEFF${readFileSync(path, "utf8")}`);
		expect(check()).toBe(0);
		const second = commit();
		expect(check("--history", update)).toBe(0);
		expect(build(first)).not.toBe(0);
		publish(second, [correction, dependent]);
		const history = `organizaciones/${organization.id}/index.html`;
		for (const route of ["index.html", "brechas/index.html", history]) {
			expect(read(route)).toContain(correction.title);
			expect(read(route)).toContain(dependent.title);
			expect(read(route)).toContain("Ficha corregida el");
			expect(read(route)).toContain("Ficha actualizada el");
		}
		expect(readFileSync(page, "utf8")).toContain("Ficha corregida el");
		expect(read("rss.xml")).toContain("<category>correction</category>");
		expect(read("atom.xml")).toContain('term="correction"');
		expect(readFileSync(page, "utf8")).toContain("Error de transcripción");
		rmSync(path);
		expect(check()).toBe(0);
		const single = commit();
		expect(check("--history", second)).toBe(0);
		publish(single, [dependent]);
		expect(existsSync(page)).toBe(false);
		for (const route of ["index.html", "brechas/index.html", history]) {
			expect(read(route)).not.toContain(correction.title);
			expect(read(route)).toContain(dependent.title);
		}
		expect(json("sources")).toHaveLength(1);
		expect(json("organizations")).toHaveLength(1);
		rmSync(other);
		expect(check()).toBe(0);
		const last = commit();
		expect(check("--history", single)).toBe(0);
		publish(last, []);
		expect(existsSync(join(site, "dist", history))).toBe(false);
		expect(read("index.html")).not.toContain(dependent.title);
		expect(json("sources")).toEqual([]);
		expect(build(single)).not.toBe(0);
		expect(readFileSync(join(site, "dist/registro.txt"), "utf8").trim()).toBe(
			last,
		);
		mkdirSync(join(repo, "fichas"), { recursive: true });
		writeFileSync(path, JSON.stringify(card));
		commit();
		expect(check("--history", last)).not.toBe(0);
		const restored = { ...card, publishedOn: "2026-01-18" };
		const { id, ...returned } = restored;
		writeFileSync(path, JSON.stringify(returned));
		const reinstated = commit();
		expect(check("--history", last)).toBe(0);
		publish(reinstated, [restored]);
		expect(readFileSync(page, "utf8")).toContain("Ficha publicada el");
		expect(readFileSync(page, "utf8")).not.toContain("Error de transcripción");
		const guide = guideFixture();
		const guideSchema = readFileSync(join(repo, "v1/guide.schema.json"));
		const acceptsGuide = ajv.compile(JSON.parse(guideSchema.toString()));
		expect(acceptsGuide(guide)).toBe(true);
		const guideFiles = new Map([
			["v1/schema.json", schema],
			["v1/guide.schema.json", guideSchema],
			["guias/practice.json", Buffer.from(JSON.stringify(guide))],
		]);
		const result = readProduction(guideFiles, guide.lastReviewedOn);
		expect(result.production.incidents).toEqual([]);
		expect(result.guides).toMatchObject([{ path: guide.path }]);
		expect(JSON.stringify(result.guides)).not.toMatch(
			/review|checkedOn|status/,
		);
		expect(() => readProduction(guideFiles, guide.publishedOn)).toThrow();
		guideFiles.set(
			"v1/guide.schema.json",
			Buffer.concat([guideSchema, Buffer.from("\n")]),
		);
		expect(() => readProduction(guideFiles, guide.lastReviewedOn)).toThrow();
		const directory = join(repo, "guias");
		mkdirSync(directory);
		const guideFile = join(directory, "practice.json");
		const pendingGuide = {
			status: "draft",
			kind: "data",
			label: "Card",
			dataCategories: [{ category: "financial", type: "payment_card" }],
			path: "/guias/pending/",
			title: "Unreleased guide",
			scope: guide.scope,
			situations: guide.situations,
			relatedPaths: [],
		};
		expect(acceptsGuide(pendingGuide)).toBe(true);
		const mismatch = {
			...pendingGuide,
			dataCategories: [{ category: "contact", type: "payment_card" }],
		};
		expect(acceptsGuide(mismatch)).toBe(false);
		writeFileSync(
			join(directory, "pending.json"),
			JSON.stringify(pendingGuide),
		);
		writeFileSync(guideFile, JSON.stringify({ ...guide, changes: [] }));
		const withGuide = commit();
		expect(check("--history", reinstated)).toBe(0);
		publish(withGuide, [restored]);
		expect(read("guias/practice/index.html")).toContain(guide.title);
		expect(read("guias/practice/index.html")).not.toContain(
			guide.review.ownerRole,
		);
		expect(read("guias/index.html")).not.toContain(pendingGuide.title);
		expect(read("sitemap.xml")).toContain(guide.path);
		expect(read("sitemap.xml")).not.toContain(pendingGuide.path);
		rmSync(path);
		publish(commit(), []);
		expect(read("index.html")).toContain(`href="${guide.path}"`);
		writeFileSync(
			guideFile,
			JSON.stringify({
				...guide,
				status: "withdrawn",
				changes: [
					{
						date: guide.lastReviewedOn,
						reason: "Simulation ended",
						scope: "Whole guide",
					},
				],
			}),
		);
		const retired = commit();
		expect(check("--history", withGuide)).toBe(0);
		publish(retired, []);
		expect(existsSync(join(site, "dist/guias"))).toBe(false);
		expect(read("sitemap.xml")).not.toContain("/guias/");
		for (const invalid of [
			JSON.stringify({ ...mismatch, path: guide.path }),
			JSON.stringify({ ...guide, path: "/guias/other/" }),
			JSON.stringify({ ...guide, relatedPaths: [pendingGuide.path] }),
			JSON.stringify({ ...guide, scope: "private@synthetic.test" }),
			`{"status":"draft",${JSON.stringify(guide).slice(1)}`,
		]) {
			writeFileSync(guideFile, invalid);
			expect(build(commit())).not.toBe(0);
		}
		git("switch", "-q", "-c", "parallel-proposal", base);
		mkdirSync(join(repo, "fichas"), { recursive: true });
		const parallel = join(repo, `fichas/${assessed.id}.json`);
		writeFileSync(parallel, JSON.stringify(assessed));
		commit();
		expect(check("--history", base)).toBe(0);
		git("merge", "-q", "--no-edit", first);
		expect(check("--proposal", "--history", first)).toBe(0);
		expect(check("--history", first)).toBe(0);
		expect(check("--history", base)).not.toBe(0);
		rmSync(path);
		commit();
		expect(check("--history", first)).not.toBe(0);
		writeFileSync(path, JSON.stringify(card));
		writeFileSync(
			parallel,
			JSON.stringify({
				...assessed,
				changes,
				publishedOn: request.publishedOn,
			}),
		);
		commit();
		expect(check("--history", first)).not.toBe(0);
	},
	240000,
);
