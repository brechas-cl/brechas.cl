import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { verifyCurrent, verifyRelease } from "../scripts/production.ts";
import { themeScript } from "../src/components/theme-script.ts";
import { registryFiles } from "../src/registry/contract.ts";

function workflow(name: string) {
	return parse(readFileSync(`.github/workflows/${name}.yml`, "utf8"));
}

it("archives only the verified site with read-only permissions", () => {
	const ci = workflow("ci");
	const { verify } = ci.jobs;
	expect(ci.permissions).toEqual({});
	expect(verify.permissions).toEqual({ contents: "read" });
	const site = verify.steps.find(
		(step: { with?: { name?: string } }) => step.with?.name === "site",
	);
	expect(site).toMatchObject({
		if: "github.repository == 'brechas-cl/brechas.cl'",
		uses: expect.stringMatching(/^actions\/upload-artifact@[a-f0-9]{40}$/),
		with: {
			path: "dist/",
			"retention-days": 1,
			"if-no-files-found": "error",
		},
	});
	expect(verify.steps.slice(0, verify.steps.indexOf(site))).toEqual(
		expect.arrayContaining([
			{ run: "pnpm check" },
			expect.objectContaining({ run: "pnpm build" }),
			{ run: "pnpm check:links" },
			{ run: "node scripts/browser-ci.ts" },
		]),
	);
});

const sha = "a".repeat(64);
const repo = "repos/brechas-cl/brechas.cl";

function candidate() {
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
		name: "site",
		workflow_run: { id: 42, head_sha: sha },
		expired: false,
		digest: `sha256:${"b".repeat(64)}`,
	};
	const ref = { type: "commit", sha };
	const responses: Record<string, unknown> = {
		[`${repo}/commits/${sha}/pulls`]: [{ number: 1 }],
		[`${repo}/pulls/1`]: pr,
		[`${repo}/actions/runs/42`]: run,
		[`${repo}/actions/runs/42/artifacts?name=site`]: { artifacts: [site] },
	};
	function check(tag = "v1.0.0") {
		responses[`${repo}/git/ref/tags/${tag}`] = { object: ref };
		verifyRelease(tag, tag.slice(1), sha, 42, 1, (path) => responses[path]);
	}
	return { check, ref, pr, run, site };
}

it("allows stable releases starting at v1.0.0 only", () => {
	const { check } = candidate();
	check();
	check("v10.2.1");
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
	run.run_attempt++;
	expect(check).toThrow("CI run");
	run.run_attempt--;
	site.workflow_run.id++;
	expect(check).toThrow("CI artifact");
	site.workflow_run.id--;
	site.digest = "";
	expect(check).toThrow("CI artifact");
});

it("blocks stale or unavailable editorial snapshots and newer main commits", () => {
	const files = registryFiles();
	const revision = "c".repeat(40);
	let main = sha;
	const get = (path: string) => {
		if (path === `${repo}/git/ref/heads/main`) return { object: { sha: main } };
		if (path.endsWith("/git/ref/heads/main"))
			return { object: { sha: revision } };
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
	main = "d".repeat(64);
	expect(() => verifyCurrent(sha, get)).toThrow("Main changed");
	main = sha;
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
