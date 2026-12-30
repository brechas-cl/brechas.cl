import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { registryFiles } from "../src/registry/contract.ts";

const repo = "repos/brechas-cl/brechas.cl";
const registry = "repos/brechas-cl/registro";
const commit = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/;

function api(path: string) {
	return JSON.parse(
		execFileSync("gh", ["api", path], {
			encoding: "utf8",
			stdio: "pipe",
			timeout: 15000,
		}),
	);
}

export function verifyRelease(
	tag: string,
	version: string,
	sha: string,
	runId: number,
	attempt: number,
	get = api,
) {
	if (
		!/^v[1-9]\d*\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag) ||
		tag !== `v${version}` ||
		!commit.test(sha) ||
		!Number.isSafeInteger(runId) ||
		!Number.isSafeInteger(attempt)
	)
		throw new Error("Invalid release");

	const ref = get(`${repo}/git/ref/tags/${tag}`).object;
	if (ref.type !== "commit" || ref.sha !== sha)
		throw new Error("Tag does not match release commit");
	const pulls = get(`${repo}/commits/${sha}/pulls`);
	if (pulls.length !== 1) throw new Error("Ambiguous release PR");
	const pr = get(`${repo}/pulls/${pulls[0].number}`);
	if (
		!pr.merged ||
		pr.merge_commit_sha !== sha ||
		pr.base.ref !== "main" ||
		pr.head.ref !== "release-please--branches--main--components--brechas-cl" ||
		pr.user.login !== "github-actions[bot]" ||
		pr.merged_by?.type !== "User"
	)
		throw new Error("Expected a human merge of the release PR");

	const path = `${repo}/actions/runs/${runId}`;
	const run = get(path);
	if (
		run.event !== "push" ||
		run.path !== ".github/workflows/ci.yml" ||
		run.head_repository.full_name !== "brechas-cl/brechas.cl" ||
		run.head_branch !== "main" ||
		run.head_sha !== sha ||
		run.run_attempt !== attempt ||
		run.conclusion !== "success"
	)
		throw new Error("Stale or invalid CI run");
	const { artifacts } = get(`${path}/artifacts?name=site`);
	const [site] = artifacts;
	if (
		artifacts.length !== 1 ||
		site.name !== "site" ||
		site.expired !== false ||
		site.workflow_run.id !== runId ||
		site.workflow_run.head_sha !== sha ||
		!/^sha256:[a-f0-9]{64}$/.test(site.digest)
	)
		throw new Error("Invalid CI artifact");
}

export function verifyCurrent(sha: string, get = api) {
	const head = () => get(`${registry}/git/ref/heads/main`).object.sha;
	const revision = head();
	if (!commit.test(revision)) throw new Error("Missing editorial revision");
	for (const [name, expected] of Object.entries(registryFiles())) {
		const file = get(`${registry}/contents/${name}?ref=${revision}`);
		if (
			file.type !== "file" ||
			file.encoding !== "base64" ||
			!Buffer.from(file.content, "base64").equals(Buffer.from(expected))
		)
			throw new Error("Editorial snapshot is not current");
	}
	if (
		head() !== revision ||
		get(`${repo}/git/ref/heads/main`).object.sha !== sha
	)
		throw new Error("Main changed during verification");
}

if (import.meta.main) {
	const { GITHUB_EVENT_PATH, GITHUB_SHA, RELEASE_TAG } = process.env;
	if (!GITHUB_EVENT_PATH || !GITHUB_SHA || !RELEASE_TAG)
		throw new Error("Missing release context");
	const { workflow_run: run } = JSON.parse(
		readFileSync(GITHUB_EVENT_PATH, "utf8"),
	);
	const { version } = JSON.parse(readFileSync("package.json", "utf8"));
	verifyRelease(RELEASE_TAG, version, GITHUB_SHA, run.id, run.run_attempt);
	if (
		!readFileSync("dist/_headers").equals(readFileSync("public/_headers")) ||
		!readFileSync("dist/index.html").length
	)
		throw new Error("Missing static site or invalid headers");
	verifyCurrent(GITHUB_SHA);
}
