import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { productionRevision } from "../src/registry/contract.ts";

const repo = "repos/brechas-cl/brechas.cl";
const registry = "repos/brechas-cl/registro";
const ci = ".github/workflows/ci.yml";
const commit = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/;
const stable = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function api(path: string) {
	return JSON.parse(
		execFileSync("gh", ["api", path], {
			encoding: "utf8",
			stdio: "pipe",
			timeout: 15000,
		}),
	);
}

function head(repository: string, get: typeof api) {
	const ref = get(`${repository}/git/ref/heads/main`).object;
	if (ref?.type !== "commit" || !commit.test(ref.sha))
		throw new Error("Invalid main revision");
	return ref.sha as string;
}

export function selectRevision(event: string, requested?: string, get = api) {
	const revision = head(registry, get);
	if (
		!/^[a-f0-9]{40}$/.test(revision) ||
		!(
			event === "push" ||
			(event === "workflow_dispatch" && requested === revision)
		)
	)
		throw new Error("Expected the current registry commit");
	const path = `${registry}/actions/workflows/validate.yml/runs?event=push&branch=main&head_sha=${revision}`;
	const [run] = get(path).workflow_runs;
	if (
		run?.head_repository?.full_name !== "brechas-cl/registro" ||
		run.path !== ".github/workflows/validate.yml" ||
		run.event !== "push" ||
		run.head_branch !== "main" ||
		run.head_sha !== revision ||
		!Number.isSafeInteger(run.id)
	)
		throw new Error("Missing registry validation");
	const { jobs } = get(`${registry}/actions/runs/${run.id}/jobs`);
	if (
		!jobs.some(
			(job: { name: string; conclusion: string }) =>
				job.name === "validate" && job.conclusion === "success",
		)
	)
		throw new Error("Registry validation has not passed");
	return revision;
}

export function currentRelease(get = api) {
	const latest = get(`${repo}/releases/latest`);
	const tag: string = latest.tag_name;
	const match = stable.exec(tag);
	if (
		!match ||
		(match[1] === "0" && Number(match[2]) < 8) ||
		latest.prerelease !== false ||
		latest.draft !== false
	)
		throw new Error("Expected a compatible stable release");
	const ref = get(`${repo}/git/ref/tags/${tag}`).object;
	const sha: string = ref.sha;
	if (
		ref.type !== "commit" ||
		!commit.test(sha) ||
		latest.target_commitish !== sha
	)
		throw new Error("Tag does not match release commit");
	const pulls = get(`${repo}/commits/${sha}/pulls`);
	if (pulls.length !== 1) throw new Error("Ambiguous delivery PR");
	const pr = get(`${repo}/pulls/${pulls[0].number}`);
	if (
		!pr.merged ||
		pr.merge_commit_sha !== sha ||
		pr.base.ref !== "main" ||
		pr.merged_by?.type !== "User" ||
		pr.head.ref !== "release-please--branches--main--components--brechas-cl" ||
		pr.user.login !== "github-actions[bot]"
	)
		throw new Error("Expected a human merge of the delivery PR");
	return { tag, sha };
}

type Build = {
	event: string;
	head_sha: string;
	id: number;
	run_attempt: number;
};

export function deploymentArtifact(tag: string, event: string) {
	if (!stable.test(tag)) throw new Error("Expected a stable release");
	if (event === "push") return tag.startsWith("v0.") ? "landing" : "site";
	if (event === "workflow_dispatch" && !tag.startsWith("v0.")) return "site";
	return undefined;
}

export function verifyBuild(
	build: Build,
	get = api,
	name: "site" | "landing" = "site",
) {
	const { event, head_sha: sha, id: runId, run_attempt: attempt } = build;
	if (
		(event !== "push" && event !== "workflow_dispatch") ||
		!commit.test(sha) ||
		!Number.isSafeInteger(runId) ||
		runId < 1 ||
		!Number.isSafeInteger(attempt) ||
		attempt < 1
	)
		throw new Error("Invalid CI context");
	const path = `${repo}/actions/runs/${runId}`;
	const run = get(path);
	if (
		run.event !== event ||
		run.path !== ci ||
		run.head_repository.full_name !== "brechas-cl/brechas.cl" ||
		run.head_branch !== "main" ||
		run.head_sha !== sha ||
		run.run_attempt !== attempt ||
		run.conclusion !== "success"
	)
		throw new Error("Stale or invalid CI run");
	const { artifacts } = get(`${path}/artifacts?name=${name}`);
	const [artifact] = artifacts;
	if (
		artifacts.length !== 1 ||
		artifact.name !== name ||
		artifact.expired !== false ||
		artifact.workflow_run.id !== runId ||
		artifact.workflow_run.head_sha !== sha ||
		!/^sha256:[a-f0-9]{64}$/.test(artifact.digest)
	)
		throw new Error("Invalid CI artifact");
}

export function verifyCurrent(
	marker: string,
	selected: string,
	main?: string,
	get = api,
) {
	if (!/^[a-f0-9]{40}$/.test(selected) || marker !== `${selected}\n`)
		throw new Error("Invalid registry marker");
	if (main && head(repo, get) !== main)
		throw new Error("Main changed during verification");
	if (head(registry, get) !== selected)
		throw new Error("Stale editorial revision");
}

export function verifyCheckout(
	build: Build,
	release: { tag: string; sha: string },
	checkout: { tag?: string; version: string; sha: string; main: string },
) {
	if (
		release.tag !== checkout.tag ||
		release.tag !== `v${checkout.version}` ||
		release.sha !== checkout.sha ||
		(build.event === "push" &&
			(release.sha !== build.head_sha || release.sha !== checkout.main))
	)
		throw new Error("Unexpected release checkout");
}

async function run(command: string) {
	const {
		GITHUB_EVENT_PATH,
		GITHUB_SHA,
		GITHUB_EVENT_NAME,
		GITHUB_OUTPUT,
		RELEASE_TAG,
	} = process.env;
	if (
		!GITHUB_EVENT_PATH ||
		!GITHUB_SHA ||
		!GITHUB_EVENT_NAME ||
		!GITHUB_OUTPUT ||
		process.env.GITHUB_REF !== "refs/heads/main"
	)
		throw new Error("Missing main context");
	const selected = productionRevision();
	if (command === "select") {
		const revision = selectRevision(GITHUB_EVENT_NAME, selected);
		appendFileSync(GITHUB_OUTPUT, `revision=${revision}\n`);
		return;
	}
	const marker = () => readFileSync("dist/registro.txt", "utf8");
	if (command === "check") {
		if (!selected) throw new Error("Missing registry commit");
		verifyCurrent(
			marker(),
			selected,
			GITHUB_EVENT_NAME === "push" ? GITHUB_SHA : undefined,
		);
		return;
	}
	const { workflow_run: build } = JSON.parse(
		readFileSync(GITHUB_EVENT_PATH, "utf8"),
	);
	const { tag, sha } = currentRelease();
	const artifact = deploymentArtifact(tag, build.event);
	if (!artifact) {
		if (command === "refresh" && build.event === "workflow_dispatch") return;
		throw new Error("No production delivery for this event");
	}
	verifyBuild(build, api, artifact);
	if (command === "refresh" && build.event === "workflow_dispatch") {
		const revision = selectRevision(build.event, marker().trim());
		verifyCurrent(marker(), revision);
		appendFileSync(
			GITHUB_OUTPUT,
			`tag=${tag}\nsha=${sha}\nrevision=${revision}\n`,
		);
		return;
	}
	if (command !== "deploy") throw new Error("Invalid delivery command");
	verifyCheckout(
		build,
		{ tag, sha },
		{
			tag: RELEASE_TAG,
			version: JSON.parse(readFileSync("package.json", "utf8")).version,
			sha: execFileSync("git", ["rev-parse", "HEAD"], {
				encoding: "utf8",
			}).trim(),
			main: GITHUB_SHA,
		},
	);
	if (artifact === "landing") {
		const { checkLanding } = await import("./check-landing.ts");
		checkLanding("dist");
		if (head(repo, api) !== sha)
			throw new Error("Main changed during verification");
		return;
	}
	if (
		!readFileSync("dist/_headers").equals(readFileSync("public/_headers")) ||
		!readFileSync("dist/index.html").length ||
		!readFileSync("dist/brechas/index.html").length
	)
		throw new Error("Missing static site or invalid headers");
	const revision = selectRevision(build.event, selected);
	verifyCurrent(marker(), revision, build.event === "push" ? sha : undefined);
}

if (import.meta.main) await run(process.argv[2]);
