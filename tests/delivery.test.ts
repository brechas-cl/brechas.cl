import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";
import {
	currentRelease,
	deploymentArtifact,
	selectRevision,
	verifyBuild,
	verifyCheckout,
	verifyCurrent,
} from "../scripts/production.ts";
import { themeScript } from "../src/components/theme-script.ts";

function workflow(name: string) {
	return parse(readFileSync(`.github/workflows/${name}.yml`, "utf8"));
}

it("pins a validated revision for main pushes and dispatches, never PR demos", () => {
	const ci = workflow("ci");
	const { verify } = ci.jobs;
	expect(ci.permissions).toEqual({});
	expect(verify.permissions).toEqual({ contents: "read" });
	expect(ci.on.workflow_dispatch.inputs.registry_revision).toMatchObject({
		type: "string",
		required: true,
	});
	expect(verify.if).toContain("github.ref == 'refs/heads/main'");
	const main =
		"github.repository == 'brechas-cl/brechas.cl' && github.event_name != 'pull_request'";
	expect(verify.steps).toEqual(
		expect.arrayContaining([
			expect.objectContaining({
				id: "registry",
				if: main,
				run: "node scripts/production.ts select",
				env: expect.objectContaining({
					BRECHAS_REGISTRY_REVISION: `\${{ inputs.registry_revision }}`,
				}),
			}),
			expect.objectContaining({
				run: "pnpm build",
				env: {
					BRECHAS_REGISTRY_REVISION: `\${{ steps.registry.outputs.revision }}`,
				},
			}),
			expect.objectContaining({
				run: "node scripts/production.ts check",
				if: main,
			}),
		]),
	);
	for (const [name, event, path] of [
		["site", main, "dist/"],
		[
			"landing",
			"github.repository == 'brechas-cl/brechas.cl' && github.event_name == 'push'",
			"landing/dist/",
		],
		[
			"demo",
			"github.repository == 'brechas-cl/brechas.cl' && github.event_name == 'pull_request'",
			`\${{ runner.temp }}/demo/`,
		],
	]) {
		const upload = verify.steps.find(
			(step: { with?: { name?: string } }) => step.with?.name === name,
		);
		expect(upload).toMatchObject({
			if: event,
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
	const { production, refresh, select } = release.jobs;
	expect(release.permissions).toEqual({});
	expect(release.jobs["release-please"].if).toContain(
		"workflow_run.event == 'push'",
	);
	expect(select.if).toContain("workflow_run.event == 'workflow_dispatch'");
	expect(select.if).toContain("workflow_run.conclusion == 'success'");
	expect(select.permissions).toEqual(production.permissions);
	expect(refresh.needs).toBe("select");
	expect(refresh.if).toBe("needs.select.outputs.sha != ''");
	expect(refresh.environment).toBeUndefined();
	expect(refresh.permissions).toEqual(production.permissions);
	expect(refresh.steps).toEqual(
		expect.arrayContaining([
			expect.objectContaining({
				with: expect.objectContaining({
					path: "stable",
					ref: `\${{ needs.select.outputs.sha }}`,
				}),
			}),
			{ run: "pnpm install --frozen-lockfile", "working-directory": "stable" },
			{
				run: "pnpm build",
				"working-directory": "stable",
				env: {
					BRECHAS_REGISTRY_REVISION: `\${{ needs.select.outputs.revision }}`,
				},
			},
			{ run: "pnpm check:links", "working-directory": "stable" },
			expect.objectContaining({
				id: "upload",
				with: expect.objectContaining({
					path: "stable/dist/",
					"retention-days": 1,
				}),
			}),
		]),
	);
	expect(production.needs).toEqual(["release-please", "select", "refresh"]);
	expect(production.concurrency).toEqual({ group: "production", queue: "max" });
	expect(production.environment).toBe("production");
	expect(production.permissions).toEqual({
		actions: "read",
		contents: "read",
		"pull-requests": "read",
	});
	const [download, stable, verify, publish] = production.steps.slice(-4);
	expect(download).toMatchObject({
		if: "github.event.workflow_run.event == 'push'",
		uses: expect.stringMatching(/^actions\/download-artifact@[a-f0-9]{40}$/),
		with: {
			"run-id": `\${{ github.event.workflow_run.id }}`,
			name: `\${{ needs.release-please.outputs.artifact }}`,
			path: "dist",
			"digest-mismatch": "error",
		},
	});
	expect(stable).toMatchObject({
		if: "github.event.workflow_run.event == 'workflow_dispatch'",
		uses: download.uses,
		with: {
			"artifact-ids": `\${{ needs.refresh.outputs.artifact }}`,
			path: "dist",
			"digest-mismatch": "error",
		},
	});
	expect(verify.run).toBe("node scripts/production.ts deploy");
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

it("selects only new stable releases of the current SHA", ({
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
		execFileSync("bash", ["-ec", run], {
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
	expect(selection("")).toBe("");
	expect(selection("", { CREATED: "true", RELEASE_SHA: sha })).toBe("");
	expect(selection("v0.8.0")).toBe("artifact=landing");
	expect(selection("v0.99.99")).toBe("artifact=landing");
	expect(selection("v0.9.9", { CREATED: "false" })).toBe("");
	expect(selection("v1.0.0-rc.1")).toBe("");
	expect(selection("v1.0.0", { CREATED: "false" })).toBe("");
	expect(selection("v1.0.0", { RELEASE_SHA: "other" })).toBe("");
	expect(selection("v1.0.0")).toBe("artifact=site");
	expect(selection("v2.0.0")).toBe("artifact=site");
});

it("keeps registry dispatches out of production until the first stable major release", () => {
	for (const tag of ["v0.8.0", "v0.8.1", "v0.99.99"]) {
		expect(deploymentArtifact(tag, "push")).toBe("landing");
		expect(deploymentArtifact(tag, "workflow_dispatch")).toBeUndefined();
	}
	for (const tag of ["v1.0.0", "v10.2.0"]) {
		expect(deploymentArtifact(tag, "push")).toBe("site");
		expect(deploymentArtifact(tag, "workflow_dispatch")).toBe("site");
	}
	expect(() => deploymentArtifact("v1.0.0-rc.1", "workflow_dispatch")).toThrow(
		"stable",
	);
});

function candidate(event = "push") {
	const pr = {
		merged: true,
		merge_commit_sha: sha,
		base: { ref: "main" },
		head: { ref: "release-please--branches--main--components--brechas-cl" },
		user: { login: "github-actions[bot]" },
		merged_by: { type: "User" },
	};
	const run = {
		event,
		path: ".github/workflows/ci.yml",
		head_repository: { full_name: "brechas-cl/brechas.cl" },
		head_branch: "main",
		head_sha: sha,
		run_attempt: 1,
		conclusion: "success",
	};
	const site = {
		name: "site",
		workflow_run: { id: 42, head_sha: sha },
		expired: false,
		digest: `sha256:${"b".repeat(64)}`,
	};
	const ref = { type: "commit", sha };
	const latest = {
		tag_name: "v0.8.0",
		target_commitish: sha,
		draft: false,
		prerelease: false,
	};
	const responses: Record<string, unknown> = {
		[`${repo}/releases/latest`]: latest,
		[`${repo}/commits/${sha}/pulls`]: [{ number: 1 }],
		[`${repo}/pulls/1`]: pr,
		[`${repo}/actions/runs/42`]: run,
		[`${repo}/actions/runs/42/artifacts?name=site`]: {
			artifacts: [site],
		},
	};
	const build = { event, id: 42, run_attempt: 1, head_sha: sha };
	function check() {
		responses[`${repo}/git/ref/tags/${latest.tag_name}`] = { object: ref };
		const get = (path: string) => responses[path];
		verifyBuild(build, get);
		return currentRelease(get);
	}
	return { check, ref, pr, run, site, latest, build };
}

it("requires a human-merged Release Please PR even on editorial refresh", () => {
	const { pr, check } = candidate("workflow_dispatch");
	pr.merged_by.type = "Bot";
	expect(check).toThrow("human merge");
	pr.merged_by.type = "User";
	pr.head.ref = "delivery";
	expect(check).toThrow("human merge");
	pr.head.ref = "release-please--branches--main--components--brechas-cl";
	pr.user.login = "maintainer";
	expect(check).toThrow("human merge");
});

it("requires a compatible stable release and rejects demos and pre-reader software", () => {
	const { check, latest, site } = candidate();
	expect(check()).toEqual({ tag: "v0.8.0", sha });
	latest.prerelease = true;
	expect(check).toThrow("stable release");
	latest.prerelease = false;
	latest.tag_name = "v10.2.1";
	check();
	for (const tag of ["v0.7.0", "v1.0.0-rc.1", "v2.01.1", "v1.1", "v1.0.0+x"]) {
		latest.tag_name = tag;
		expect(check).toThrow("stable release");
	}
	site.name = "demo";
	expect(check).toThrow("CI artifact");
});

it("refreshes the stable checkout even when the site main has advanced", () => {
	const { build, check, latest } = candidate("workflow_dispatch");
	latest.tag_name = "v1.0.0";
	const release = check();
	const main = "d".repeat(64);
	build.head_sha = main;
	const checkout = { ...release, main, version: "1.0.0" };
	verifyCheckout(build, release, checkout);
	for (const changed of [
		{ sha: main },
		{ version: "0.9.0" },
		{ tag: "v0.9.0" },
	])
		expect(() =>
			verifyCheckout(build, release, { ...checkout, ...changed }),
		).toThrow("checkout");
	build.event = "push";
	expect(() => verifyCheckout(build, release, checkout)).toThrow("checkout");
	build.head_sha = sha;
	verifyCheckout(build, release, { ...checkout, main: sha });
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

const revision = "c".repeat(40);

it("requires the current registry push's successful validate job before building", () => {
	const registry = "repos/brechas-cl/registro";
	const run = {
		id: 12,
		head_repository: { full_name: "brechas-cl/registro" },
		path: ".github/workflows/validate.yml",
		event: "push",
		head_branch: "main",
		head_sha: revision,
	};
	const job = { name: "validate", conclusion: "success" };
	const get = (path: string) => {
		if (path === `${registry}/git/ref/heads/main`)
			return { object: { type: "commit", sha: revision } };
		if (
			path ===
			`${registry}/actions/workflows/validate.yml/runs?event=push&branch=main&head_sha=${revision}`
		)
			return { workflow_runs: [run] };
		if (path === `${registry}/actions/runs/12/jobs`)
			return { jobs: [job, { name: "refresh", conclusion: null }] };
		throw new Error("Unexpected request");
	};
	const dispatch = (sha?: string) =>
		selectRevision("workflow_dispatch", sha, get);
	expect(selectRevision("push", undefined, get)).toBe(revision);
	expect(dispatch(revision)).toBe(revision);
	for (const input of [undefined, "main", sha, "b".repeat(40)])
		expect(() => dispatch(input)).toThrow("current registry commit");
	expect(() => selectRevision("pull_request", revision, get)).toThrow(
		"current registry commit",
	);
	job.conclusion = "failure";
	expect(() => dispatch(revision)).toThrow("not passed");
	job.conclusion = "success";
	job.name = "proposal";
	expect(() => dispatch(revision)).toThrow("not passed");
	job.name = "validate";
	run.head_sha = "d".repeat(40);
	expect(() => dispatch(revision)).toThrow("Missing registry validation");
});

it("blocks stale or unavailable editorial snapshots and newer software pushes", () => {
	const marker = `${revision}\n`;
	const main = { type: "commit", sha };
	const editorial = { type: "commit", sha: revision };
	const get = (path: string) => {
		if (path === `${repo}/git/ref/heads/main`) return { object: main };
		if (path.endsWith("/git/ref/heads/main")) return { object: editorial };
		throw new Error("Unexpected request");
	};
	const check = () => verifyCurrent(marker, revision, sha, get);
	check();
	for (const bad of ["", revision, `${marker}\n`, `${"b".repeat(40)}\n`])
		expect(() => verifyCurrent(bad, revision, sha, get)).toThrow("marker");
	editorial.type = "tag";
	expect(check).toThrow("Invalid main revision");
	editorial.type = "commit";
	main.sha = "d".repeat(64);
	expect(check).toThrow("Main changed");
	verifyCurrent(marker, revision, undefined, get);
	editorial.sha = "d".repeat(40);
	expect(() => verifyCurrent(marker, revision, undefined, get)).toThrow(
		"Stale editorial revision",
	);
	expect(() =>
		verifyCurrent(marker, revision, undefined, () => {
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
