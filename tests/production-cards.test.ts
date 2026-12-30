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
import { expect, onTestFinished, test } from "vitest";
import { prepareIsolatedSite } from "../scripts/isolated-site";
import { productionRevision } from "../src/registry/contract";
import { assertPublicOutput } from "../src/registry/output";
import { projectCards, readProduction } from "../src/registry/production";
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
		[{ ...card, summary: "private@synthetic.test" }],
		[{ ...card, sources: [{ ...source, url: `${source.url}?query=1` }] }],
		[card, { ...assessed, sources: [{ ...source, title: "Otra versión" }] }],
		[{ ...assessed, figures: [{ ...assessed.figures[0], value: 0 }] }],
		[{ ...assessed, risk: { ...assessed.risk, harmSourceId: "missing" } }],
	])
		expect(() => projectCards({ version: 3, entries })).toThrow();
	expect(() => readProduction(new Map())).toThrow();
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

const checkout = process.env.BRECHAS_REGISTRY_TEST_DIR;
test.runIf(checkout)(
	"checks proposal history, generation, publication, correction and withdrawal with registry tools",
	() => {
		if (!checkout) throw new Error();
		const root = mkdtempSync(join(tmpdir(), "brechas-contract-"));
		onTestFinished(() => rmSync(root, { recursive: true, force: true }));
		const repo = join(root, "registry");
		const site = join(root, "site");
		for (const path of [
			"verify.mjs",
			"cards.mjs",
			"manifest.json",
			"registry.json",
			"schema.json",
			"LICENSE",
			"AGENTS.md",
			"CONTRIBUTING.md",
			"README.md",
			"SECURITY.md",
			".github/CODEOWNERS",
			".github/pull_request_template.md",
			".github/workflows/validate.yml",
		]) {
			mkdirSync(join(repo, path, ".."), { recursive: true });
			copyFileSync(join(checkout, path), join(repo, path));
		}
		const env = {
			PATH: process.env.PATH,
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
		git("init", "-q", "-b", "main", "--object-format=sha1");
		expect(check("--generate")).toBe(0);
		const base = commit();
		mkdirSync(join(repo, "fichas"));
		const path = join(repo, `fichas/${card.id}.json`);
		writeFileSync(path, JSON.stringify(draft));
		commit();
		expect(check("--proposal", "--history", base)).toBe(0);
		expect(check("--generate")).not.toBe(0);
		writeFileSync(path, `{"summary":"Otra",${JSON.stringify(draft).slice(1)}`);
		expect(check("--proposal")).not.toBe(0);
		for (const field of Object.keys(draft)) {
			writeFileSync(path, JSON.stringify({ ...draft, [field]: undefined }));
			expect(check("--proposal")).not.toBe(0);
		}
		writeFileSync(path, JSON.stringify({ ...proposal, private: true }));
		expect(check("--proposal")).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({ ...card, webOnlyNote: "Solo para la web" }),
		);
		expect(check("--proposal")).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({ ...card, facts: card.facts.slice(1) }),
		);
		expect(check("--generate")).not.toBe(0);
		writeFileSync(path, JSON.stringify(card));
		expect(check("--generate")).toBe(0);
		const first = commit();
		expect(check("--history", base)).toBe(0);
		const generated = () =>
			new Map(
				["manifest.json", "registry.json", "schema.json"].map((name) => [
					name,
					readFileSync(join(repo, "v3", name)),
				]),
			);
		const files = generated();
		expect(readProduction(files).incidents).toHaveLength(1);
		rmSync(join(repo, "v3"), { recursive: true });
		expect(check("--generate")).toBe(0);
		expect(generated()).toEqual(files);
		writeFileSync(join(repo, "v3/manifest.json"), "{}");
		expect(check()).not.toBe(0);
		expect(check("--generate")).toBe(0);
		files.set("registry.json", Buffer.from("{}"));
		expect(() => readProduction(files)).toThrow();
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
		function publish(revision: string, expected: (typeof card)[]) {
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
		expect(check("--generate")).toBe(0);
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
			url: "https://synthetic.test/request",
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
				{ ...organization, id: "additional", name: "Segunda entidad" },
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
		expect(check("--generate")).not.toBe(0);
		writeFileSync(path, JSON.stringify(updated));
		expect(check("--generate")).not.toBe(0);
		const dependent = {
			...assessed,
			sources: [revised],
			publishedOn: request.publishedOn,
			changes,
		};
		writeFileSync(other, JSON.stringify(dependent));
		expect(check("--generate")).toBe(0);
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
		expect(readFileSync(page, "utf8")).toContain(updated.summary);
		expect(readFileSync(page, "utf8")).toContain(
			"Este documento solo acredita la solicitud",
		);
		expect(read("rss.xml")).toContain("<category>update</category>");
		expect(read("atom.xml")).toContain('term="update"');
		const correction = {
			...updated,
			title: "Aviso corregido",
			publishedOn: "2026-01-17",
		};
		writeFileSync(path, JSON.stringify(correction));
		expect(check("--generate")).toBe(0);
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
		expect(check("--generate")).toBe(0);
		const second = commit();
		expect(check("--history", update)).toBe(0);
		expect(build(first)).not.toBe(0);
		publish(second, [correction, dependent]);
		const history = `organizaciones/${organization.id}/index.html`;
		for (const route of ["index.html", history]) {
			expect(read(route)).toContain(correction.title);
			expect(read(route)).toContain(dependent.title);
		}
		expect(read("rss.xml")).toContain("<category>correction</category>");
		expect(read("atom.xml")).toContain('term="correction"');
		expect(readFileSync(page, "utf8")).toContain("Error de transcripción");
		rmSync(path);
		expect(check("--generate")).toBe(0);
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
		expect(check("--generate")).toBe(0);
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
		git("switch", "-q", "-c", "parallel-proposal", base);
		mkdirSync(join(repo, "fichas"), { recursive: true });
		const parallel = join(repo, `fichas/${assessed.id}.json`);
		writeFileSync(parallel, JSON.stringify({ ...proposal, id: assessed.id }));
		commit();
		git("merge", "-q", "--no-edit", first);
		expect(check("--proposal", "--history", first)).toBe(0);
		expect(check("--history", first)).not.toBe(0);
		writeFileSync(parallel, JSON.stringify(assessed));
		expect(check("--generate")).toBe(0);
		commit();
		expect(check("--history", first)).toBe(0);
	},
	120000,
);
