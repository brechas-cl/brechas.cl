import { expect, test, vi } from "vitest";
import workflow from "../.github/workflows/labeler.yml?raw";

const repo = { owner: "base", repo: "example" };
const source = { id: 2, owner: { login: "fork" } };
const head = { repo: source, ref: "fix/links", sha: "a".repeat(40) };
const pr = { number: 1, state: "open", head, base: { ref: "main" } };
const run = {
	head_repository: source,
	head_branch: head.ref,
	head_sha: head.sha,
};

function script(job: string) {
	const jobs = workflow.split("\njobs:")[1];
	const block = jobs.split(`\n  ${job}:`)[1].split(/\n {2}\S/)[0];
	const source = block.split("script: |\n")[1];
	if (!source) throw new Error(`Missing script for ${job}`);
	const AsyncFunction = Object.getPrototypeOf(async () => null).constructor;
	return new AsyncFunction("github", "context", source);
}

const labelIssue = script("issues");
const labelPull = script("pull-requests");

test.each([
	["Task", "Tarea", "task"],
	["Bug", "Error", "bug"],
	["Enhancement", "Mejora", "enhancement"],
	["Question", "Pregunta", "question"],
])("[%s] and [%s] add the same issue label", async (prefix, alias, label) => {
	for (const title of [`[${prefix}] Ejemplo`, `[${alias}] Ejemplo`]) {
		const addLabels = vi.fn();
		const issue = { number: 3, title, labels: [{ name: "manual" }] };
		await labelIssue(
			{ rest: { issues: { addLabels } } },
			{ repo, payload: { issue } },
		);
		expect(addLabels).toHaveBeenCalledWith({
			...repo,
			issue_number: 3,
			labels: [label],
		});
	}
});

function api(pulls = [pr], current = pr) {
	const addLabels = vi.fn();
	const files = {
		nodes: [{ path: "docs/example.md" }],
		pageInfo: { hasNextPage: false },
	};
	const github = {
		paginate: async () => pulls,
		graphql: async () => ({
			repository: { pullRequest: { headRefOid: head.sha, files } },
		}),
		rest: {
			pulls: { get: async () => ({ data: current }) },
			issues: { addLabels },
		},
	};
	return { github, addLabels };
}

test("a fork without PR links gets branch and path labels on the base repository", async () => {
	const { github, addLabels } = api();
	await labelPull(github, { repo, payload: { workflow_run: run } });
	expect(addLabels).toHaveBeenCalledWith({
		...repo,
		issue_number: 1,
		labels: ["bug", "documentation"],
	});
});

test("shared heads need an unambiguous PR link", async () => {
	const other = { ...pr, number: 2, base: { ref: "other" } };
	const { github, addLabels } = api([pr, other]);
	for (const links of [[], [other], [pr]]) {
		const workflow_run = { ...run, pull_requests: links };
		await labelPull(github, { repo, payload: { workflow_run } });
	}
	expect(addLabels).toHaveBeenCalledExactlyOnceWith({
		...repo,
		issue_number: 1,
		labels: ["bug", "documentation"],
	});
});

test("a push during file lookup invalidates the run", async () => {
	const { github, addLabels } = api([pr], {
		...pr,
		head: { ...head, sha: "b".repeat(40) },
	});
	await labelPull(github, { repo, payload: { workflow_run: run } });
	expect(addLabels).not.toHaveBeenCalled();
});
