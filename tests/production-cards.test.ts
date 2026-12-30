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
import { projectCards, readProduction } from "../src/registry/production";
import { organization, original } from "./fixtures/registry";

const { documentVersion, ...source } = original;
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
	expect(result.incidents[0].risk.level).toBe("undetermined");
	expect(result.incidents[1].risk.level).toBe("high");
	expect(result.incidents[1].figures[0].scope).toEqual({ kind: "chile" });
	expect(result.incidents[0].summary).toContain(proposal.impactInChile);
});

test("refuses partial proposals, unsupported claims, unsafe fields and ambiguous identities", () => {
	for (const entries of [
		[proposal],
		[card, card],
		[assessed, card],
		[{ ...card, editorialReview: {} }],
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
			".github/editorial/actualizacion.yml",
			".github/editorial/correccion.yml",
			".github/editorial/propuesta.yml",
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
			execFileSync("git", args, { cwd: repo, env, encoding: "utf8" }).trim();
		function commit() {
			git("add", ".");
			git(
				"-c",
				"user.name=Fixture",
				"-c",
				"user.email=fixture@example.invalid",
				"commit",
				"-qm",
				"test: synthetic edition",
			);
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
		writeFileSync(path, JSON.stringify(proposal));
		commit();
		expect(check("--proposal", "--history", base)).toBe(0);
		expect(check("--generate")).not.toBe(0);
		writeFileSync(path, JSON.stringify({ ...proposal, private: true }));
		expect(check("--proposal")).not.toBe(0);
		writeFileSync(path, JSON.stringify(card));
		expect(check("--generate")).toBe(0);
		const first = commit();
		expect(check("--history", base)).toBe(0);
		const files = new Map(
			["manifest.json", "registry.json", "schema.json"].map((name) => [
				name,
				readFileSync(join(repo, "v3", name)),
			]),
		);
		expect(readProduction(files).incidents).toHaveLength(1);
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
		expect(build(first)).toBe(0);
		expect(readFileSync(page, "utf8")).toContain(card.title);
		const correction = {
			...card,
			title: "Aviso corregido",
			publishedOn: "2026-01-16",
		};
		writeFileSync(path, JSON.stringify(correction));
		expect(check("--generate")).toBe(0);
		commit();
		expect(check("--history", first)).not.toBe(0);
		writeFileSync(
			path,
			JSON.stringify({
				...correction,
				changes: [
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
		expect(check("--history", first)).toBe(0);
		expect(build(first)).not.toBe(0);
		expect(build(second)).toBe(0);
		expect(readFileSync(page, "utf8")).toContain(correction.title);
		rmSync(path);
		expect(check("--generate")).toBe(0);
		const last = commit();
		expect(check("--history", second)).toBe(0);
		expect(build(last)).toBe(0);
		expect(existsSync(page)).toBe(false);
		expect(readFileSync(join(site, "dist/registro.txt"), "utf8").trim()).toBe(
			last,
		);
	},
	120000,
);
