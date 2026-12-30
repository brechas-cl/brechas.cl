import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { verifyCurrent, verifyDelivery } from "../scripts/production.ts";
import { themeScript } from "../src/components/theme-script.ts";
import { registryFiles } from "../src/registry/contract.ts";

function workflow(name: string) {
	return parse(readFileSync(`.github/workflows/${name}.yml`, "utf8"));
}

it("separates push builds from the PR demo with read-only permissions", () => {
	const ci = workflow("ci");
	const { verify } = ci.jobs;
	expect(ci.permissions).toEqual({});
	expect(verify.permissions).toEqual({ contents: "read" });
	for (const [name, event, path] of [
		["site", "push", "dist/"],
		["landing", "push", "landing/dist/"],
		["demo", "pull_request", `\${{ runner.temp }}/demo/`],
	]) {
		const upload = verify.steps.find(
			(step: { with?: { name?: string } }) => step.with?.name === name,
		);
		expect(upload).toMatchObject({
			if: `github.repository == 'brechas-cl/brechas.cl' && github.event_name == '${event}'`,
			uses: expect.stringMatching(/^actions\/upload-artifact@[a-f0-9]{40}$/),
			with: { path, "retention-days": 1, "if-no-files-found": "error" },
		});
		expect(verify.steps.slice(0, verify.steps.indexOf(upload))).toEqual(
			expect.arrayContaining([
				{ run: "pnpm check" },
				expect.objectContaining({ run: "pnpm build" }),
				{ run: "pnpm check:links" },
				{ run: "pnpm build:landing" },
				{ run: "node scripts/check-landing.ts" },
				expect.objectContaining({ run: "node scripts/browser-ci.ts" }),
			]),
		);
	}
});

const sha = "a".repeat(64);
const repo = "repos/brechas-cl/brechas.cl";

it("limits production to a verified download and exposes Cloudflare only to deployment", () => {
	const release = workflow("release-please");
	const { production } = release.jobs;
	expect(release.permissions).toEqual({});
	expect(production.needs).toBe("release-please");
	expect(production.environment).toBe("production");
	expect(production.permissions).toEqual({
		actions: "read",
		contents: "read",
		"pull-requests": "read",
	});
	const [download, verify, publish] = production.steps.slice(-3);
	expect(download).toMatchObject({
		uses: expect.stringMatching(/^actions\/download-artifact@[a-f0-9]{40}$/),
		with: {
			"run-id": `\${{ github.event.workflow_run.id }}`,
			name: `\${{ needs.release-please.outputs.artifact }}`,
			path: "dist",
			"digest-mismatch": "error",
		},
	});
	expect(verify.run).toBe("node scripts/production.ts");
	expect(publish).toMatchObject({
		run: "pnpm exec wrangler deploy --config wrangler.json",
		env: { CLOUDFLARE_API_TOKEN: `\${{ secrets.CLOUDFLARE_API_TOKEN }}` },
	});
	production.steps.pop();
	expect(JSON.stringify([release, workflow("ci")])).not.toContain(
		"CLOUDFLARE_API_TOKEN",
	);
	expect(JSON.stringify(production)).not.toContain("pnpm build");
	expect(JSON.parse(readFileSync("wrangler.json", "utf8"))).toMatchObject({
		workers_dev: false,
		preview_urls: false,
		observability: { enabled: false },
	});
});

it("selects the initial upload and stable releases of the current SHA", ({
	onTestFinished,
	skip,
}) => {
	if (process.platform !== "linux") skip();
	const root = mkdtempSync(join(tmpdir(), "brechas-delivery-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	const output = join(root, "output");
	const job = workflow("release-please").jobs["release-please"];
	const { run } = job.steps.find(
		(step: { id: string }) => step.id === "delivery",
	);
	function selection(tag: string, overrides: Record<string, string> = {}) {
		writeFileSync(output, "");
		execFileSync("bash", ["-ec", `gh() { echo "$PATCH"; }\n${run}`], {
			env: {
				GITHUB_OUTPUT: output,
				GITHUB_SHA: sha,
				CREATED: String(Boolean(tag)),
				RELEASE_SHA: tag ? sha : "",
				TAG: tag,
				...overrides,
			},
		});
		return readFileSync(output, "utf8").trim();
	}
	const added = "+          name: landing";
	expect(selection("", { PATCH: added })).toBe("artifact=landing");
	expect(selection("", { PATCH: `-  name: landing\n${added}` })).toBe("");
	expect(selection("", { PATCH: "+          name: demo" })).toBe("");
	expect(selection("")).toBe("");
	expect(selection("v0.9.9")).toBe("artifact=landing");
	expect(selection("v1.0.0-rc.1", { PATCH: added })).toBe("");
	expect(selection("v1.0.0", { CREATED: "false", PATCH: added })).toBe("");
	expect(selection("v1.0.0", { RELEASE_SHA: "other" })).toBe("");
	expect(selection("v1.0.0")).toBe("artifact=site");
	expect(selection("v2.0.0")).toBe("artifact=site");
});

function candidate(artifact = "site") {
	const pr = {
		merged: true,
		merge_commit_sha: sha,
		base: { ref: "main" },
		head: { ref: "release-please--branches--main--components--brechas-cl" },
		user: { login: "github-actions[bot]" },
		merged_by: { type: "User" },
	};
	const run = {
		event: "push",
		path: ".github/workflows/ci.yml",
		head_repository: { full_name: "brechas-cl/brechas.cl" },
		head_branch: "main",
		head_sha: sha,
		run_attempt: 1,
		conclusion: "success",
	};
	const site = {
		name: artifact,
		workflow_run: { id: 42, head_sha: sha },
		expired: false,
		digest: `sha256:${"b".repeat(64)}`,
	};
	const ref = { type: "commit", sha };
	const parent = "c".repeat(64);
	const prior = {
		encoding: "base64",
		content: Buffer.from("jobs: {verify: {steps: []}}").toString("base64"),
	};
	const latest = { tag_name: "v1.0.0", draft: false, prerelease: false };
	const responses: Record<string, unknown> = {
		[`${repo}/releases/latest`]: latest,
		[`${repo}/commits/${sha}`]: { parents: [{ sha: parent }] },
		[`${repo}/contents/.github/workflows/ci.yml?ref=${parent}`]: prior,
		[`${repo}/commits/${sha}/pulls`]: [{ number: 1 }],
		[`${repo}/pulls/1`]: pr,
		[`${repo}/actions/runs/42`]: run,
		[`${repo}/actions/runs/42/artifacts?name=${artifact}`]: {
			artifacts: [site],
		},
	};
	function check(tag = "v1.0.0") {
		responses[`${repo}/git/ref/tags/${tag}`] = { object: ref };
		verifyDelivery(
			{
				artifact,
				tag,
				version: tag.slice(1) || "0.9.9",
				sha,
				runId: 42,
				attempt: 1,
			},
			(path) => responses[path],
		);
	}
	return { check, ref, pr, run, site, latest, prior };
}

it("requires the human merge that first archives the landing before v1", () => {
	const { latest, pr, check, prior } = candidate("landing");
	latest.tag_name = "v0.9.9";
	pr.user.login = "maintainer";
	pr.head.ref = "delivery";
	check("");
	pr.merged_by.type = "Bot";
	expect(() => check("")).toThrow("human merge");
	pr.merged_by.type = "User";
	expect(() => check("v0.9.9")).toThrow("human merge");
	prior.content = readFileSync(".github/workflows/ci.yml", "base64");
	expect(() => check("")).toThrow("rollout");
	latest.tag_name = "v1.0.0";
	expect(() => check("")).toThrow("stable release");
});

it("switches from landing to site at v1.0.0 and never deploys demos", () => {
	const landing = candidate("landing");
	landing.latest.tag_name = "v0.9.9";
	landing.check("v0.9.9");
	expect(() => landing.check("v0.9.9-rc.1")).toThrow("Invalid release");
	expect(() => landing.check("v1.0.0")).toThrow("Invalid release");
	expect(() => candidate("demo").check()).toThrow("Invalid release");
	const { check, latest, site } = candidate();
	check();
	latest.prerelease = true;
	expect(check).toThrow("stable release");
	latest.prerelease = false;
	latest.tag_name = "v10.2.1";
	check("v10.2.1");
	site.name = "demo";
	expect(() => check("v10.2.1")).toThrow("CI artifact");
	for (const tag of ["v0.9.9", "v1.0.0-rc.1", "v2.01.1", "v1.1", "v1.0.0+x"])
		expect(() => check(tag)).toThrow("Invalid release");
});

it("rejects a moved tag, bot merge, PR run, rerun or mismatched archive", () => {
	const { check, ref, pr, run, site } = candidate();
	ref.sha = "b".repeat(64);
	expect(check).toThrow("Tag");
	ref.sha = sha;
	pr.merged_by.type = "Bot";
	expect(check).toThrow("human merge");
	pr.merged_by.type = "User";
	run.event = "pull_request";
	expect(check).toThrow("CI run");
	run.event = "push";
	run.conclusion = "failure";
	expect(check).toThrow("CI run");
	run.conclusion = "success";
	run.head_sha = "b".repeat(64);
	expect(check).toThrow("CI run");
	run.head_sha = sha;
	run.run_attempt++;
	expect(check).toThrow("CI run");
	run.run_attempt--;
	site.workflow_run.id++;
	expect(check).toThrow("CI artifact");
	site.workflow_run.id--;
	site.expired = true;
	expect(check).toThrow("CI artifact");
	site.expired = false;
	site.digest = "";
	expect(check).toThrow("CI artifact");
});

it("blocks stale or unavailable editorial snapshots and newer main commits", () => {
	const files = registryFiles();
	const revision = "c".repeat(40);
	const main = { type: "commit", sha };
	const editorial = { type: "commit", sha: revision };
	const get = (path: string) => {
		if (path === `${repo}/git/ref/heads/main`) return { object: main };
		if (path.endsWith("/git/ref/heads/main")) return { object: editorial };
		for (const [name, value] of Object.entries(files)) {
			if (path.endsWith(`/contents/${name}?ref=${revision}`))
				return {
					type: "file",
					encoding: "base64",
					content: Buffer.from(value).toString("base64"),
				};
		}
		throw new Error("Unexpected request");
	};
	verifyCurrent(sha, get);
	editorial.type = "tag";
	expect(() => verifyCurrent(sha, get)).toThrow("editorial revision");
	editorial.type = "commit";
	expect(() =>
		verifyCurrent(sha, (path) => {
			if (path.includes("/contents/")) editorial.sha = "d".repeat(40);
			return get(path);
		}),
	).toThrow("Main changed");
	editorial.sha = revision;
	main.sha = "d".repeat(64);
	expect(() => verifyCurrent(sha, get)).toThrow("Main changed");
	main.sha = sha;
	expect(() =>
		verifyCurrent(sha, (path) => {
			if (path.includes("/contents/")) throw new Error("Forbidden");
			return get(path);
		}),
	).toThrow("Forbidden");
	files["registry.json"] = "{}";
	expect(() => verifyCurrent(sha, get)).toThrow("Editorial snapshot");
	expect(() =>
		verifyCurrent(sha, () => {
			throw new Error("Forbidden");
		}),
	).toThrow("Forbidden");
});

it("allows the theme and search initialization without arbitrary inline scripts", () => {
	const headers = readFileSync("public/_headers", "utf8");
	const scripts = headers.match(/script-src [^;]+/)?.[0];
	const placeholder = readFileSync(
		"src/components/search/SearchPlaceholder.astro",
		"utf8",
	).split(/<script is:inline>|<\/script>/)[1];
	for (const source of [themeScript, placeholder]) {
		const hash = createHash("sha256").update(source).digest("base64");
		expect(scripts).toContain(`'sha256-${hash}'`);
	}
	expect(scripts).not.toContain("unsafe-inline");
});
