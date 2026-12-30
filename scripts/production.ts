import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { registryFiles } from "../src/registry/contract.ts";
import { checkLanding } from "./check-landing.ts";

const repo = "repos/brechas-cl/brechas.cl";
const registry = "repos/brechas-cl/registro";
const ci = ".github/workflows/ci.yml";
const commit = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/;
const preLaunch = /^v0\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const stable = /^v[1-9]\d*\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function api(path: string) {
	return JSON.parse(
		execFileSync("gh", ["api", path], {
			encoding: "utf8",
			stdio: "pipe",
			timeout: 15000,
		}),
	);
}

type Delivery = {
	artifact: string;
	tag: string;
	version: string;
	sha: string;
	runId: number;
	attempt: number;
};

function uploadsLanding(source: string) {
	return parse(source).jobs.verify.steps.some(
		(step: { uses?: string; with?: { name?: string } }) =>
			step.uses?.startsWith("actions/upload-artifact@") &&
			step.with?.name === "landing",
	);
}

export function verifyDelivery(delivery: Delivery, get = api) {
	const { artifact, tag, version, sha, runId, attempt } = delivery;
	if (
		(artifact !== "site" && artifact !== "landing") ||
		!(artifact === "site" ? stable : preLaunch).test(`v${version}`) ||
		(tag !== `v${version}` && !(artifact === "landing" && tag === "")) ||
		!commit.test(sha) ||
		!Number.isSafeInteger(runId) ||
		runId < 1 ||
		!Number.isSafeInteger(attempt) ||
		attempt < 1
	)
		throw new Error("Invalid release");

	const latest = get(`${repo}/releases/latest`);
	if (
		latest.tag_name !== `v${version}` ||
		latest.prerelease !== false ||
		latest.draft !== false
	)
		throw new Error("Expected the current stable release");
	if (tag) {
		const ref = get(`${repo}/git/ref/tags/${tag}`).object;
		if (ref.type !== "commit" || ref.sha !== sha)
			throw new Error("Tag does not match release commit");
	} else {
		const [parent] = get(`${repo}/commits/${sha}`).parents;
		if (!commit.test(parent?.sha)) throw new Error("Invalid parent commit");
		const prior = get(`${repo}/contents/${ci}?ref=${parent.sha}`);
		if (
			prior.encoding !== "base64" ||
			uploadsLanding(Buffer.from(prior.content, "base64").toString()) ||
			!uploadsLanding(readFileSync(ci, "utf8"))
		)
			throw new Error("Not the initial landing rollout");
	}
	const pulls = get(`${repo}/commits/${sha}/pulls`);
	if (pulls.length !== 1) throw new Error("Ambiguous delivery PR");
	const pr = get(`${repo}/pulls/${pulls[0].number}`);
	if (
		!pr.merged ||
		pr.merge_commit_sha !== sha ||
		pr.base.ref !== "main" ||
		pr.merged_by?.type !== "User" ||
		(tag &&
			(pr.head.ref !==
				"release-please--branches--main--components--brechas-cl" ||
				pr.user.login !== "github-actions[bot]"))
	)
		throw new Error("Expected a human merge of the delivery PR");

	const path = `${repo}/actions/runs/${runId}`;
	const run = get(path);
	if (
		run.event !== "push" ||
		run.path !== ci ||
		run.head_repository.full_name !== "brechas-cl/brechas.cl" ||
		run.head_branch !== "main" ||
		run.head_sha !== sha ||
		run.run_attempt !== attempt ||
		run.conclusion !== "success"
	)
		throw new Error("Stale or invalid CI run");
	const { artifacts } = get(`${path}/artifacts?name=${artifact}`);
	const [site] = artifacts;
	if (
		artifacts.length !== 1 ||
		site.name !== artifact ||
		site.expired !== false ||
		site.workflow_run.id !== runId ||
		site.workflow_run.head_sha !== sha ||
		!/^sha256:[a-f0-9]{64}$/.test(site.digest)
	)
		throw new Error("Invalid CI artifact");
}

export function verifyCurrent(sha: string, get = api) {
	function head(repository: string) {
		const ref = get(`${repository}/git/ref/heads/main`).object;
		if (ref?.type !== "commit" || !commit.test(ref.sha))
			throw new Error("Invalid software or editorial revision");
		return ref.sha;
	}
	const revision = head(registry);
	for (const [name, expected] of Object.entries(registryFiles())) {
		const file = get(`${registry}/contents/${name}?ref=${revision}`);
		if (
			file.type !== "file" ||
			file.encoding !== "base64" ||
			!Buffer.from(file.content, "base64").equals(Buffer.from(expected))
		)
			throw new Error("Editorial snapshot is not current");
	}
	if (head(registry) !== revision || head(repo) !== sha)
		throw new Error("Main changed during verification");
}

if (import.meta.main) {
	const { GITHUB_EVENT_PATH, GITHUB_SHA, RELEASE_TAG, ARTIFACT } = process.env;
	if (
		!GITHUB_EVENT_PATH ||
		!GITHUB_SHA ||
		!ARTIFACT ||
		RELEASE_TAG === undefined
	)
		throw new Error("Missing release context");
	const { workflow_run: run } = JSON.parse(
		readFileSync(GITHUB_EVENT_PATH, "utf8"),
	);
	const { version } = JSON.parse(readFileSync("package.json", "utf8"));
	verifyDelivery({
		artifact: ARTIFACT,
		tag: RELEASE_TAG,
		version,
		sha: GITHUB_SHA,
		runId: run.id,
		attempt: run.run_attempt,
	});
	if (ARTIFACT === "landing") checkLanding("dist");
	else if (
		!readFileSync("dist/_headers").equals(readFileSync("public/_headers")) ||
		!readFileSync("dist/index.html").length ||
		!readFileSync("dist/brechas/index.html").length
	)
		throw new Error("Missing static site or invalid headers");
	verifyCurrent(GITHUB_SHA);
}
