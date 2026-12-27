import { execFileSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";
import { digest, registryFiles } from "../src/registry/contract.ts";

const pin = "c5c62daf5c519a67d75833697e0961b6d851a237";
const remote = "https://github.com/brechas-cl/registro.git";
const projection = { organizations: [], sources: [], incidents: [] };
let root: string;
let repo: string;

function git(args: string[], input?: string) {
	return execFileSync("git", args, {
		input,
		cwd: repo,
		encoding: "utf8",
		env: {
			PATH: process.env.PATH,
			HOME: root,
			GIT_CONFIG_NOSYSTEM: "1",
			GIT_ALLOW_PROTOCOL: "file",
		},
	}).trim();
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "archive-test-"));
	repo = join(root, "source");
	mkdirSync(repo);
	git(["init", "-q", "--bare", "--template=", "--object-format=sha1"]);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function revision(
	files: Record<string, string> = registryFiles(),
	message = "snapshot",
	mode = "100644",
) {
	const entries = Object.entries(files).map(([name, bytes]) => {
		const id = git(["hash-object", "-w", "--stdin"], bytes);
		return `${name === "registry.json" ? mode : "100644"} blob ${id}\t${name}\n`;
	});
	const tree = git(["mktree"], entries.join(""));
	const author = "Fixture <fixture@example.invalid> 1700000000 +0000";
	const id = git(
		["hash-object", "-w", "-t", "commit", "--stdin"],
		`tree ${tree}\nauthor ${author}\ncommitter ${author}\n\n${message}\n`,
	);
	git(["update-ref", "HEAD", id]);
	return id;
}

// Exercise a standalone Node copy with a synthetic compile-time pin. Only
// local transport is allowed; production has no runtime override for tests.
function load(id: string) {
	const module = new URL("../src/registry/archive.ts", import.meta.url);
	const source = readFileSync(module, "utf8")
		.replace(remote, pathToFileURL(repo).href)
		.replace(pin, id)
		.replace('GIT_ALLOW_PROTOCOL: "https"', 'GIT_ALLOW_PROTOCOL: "file"')
		.replace(/from "(\..*?)"/g, (_, path) => `from "${new URL(path, module)}"`);
	expect(source).not.toContain("https://");
	expect(source).toContain('GIT_ALLOW_PROTOCOL: "file"');
	writeFileSync(
		join(root, "run.mts"),
		`${source}\ntry {
			console.log(JSON.stringify(loadArchive(new URL('./', import.meta.url))));
		} catch (error) { console.log(JSON.stringify(error.message)); }`,
	);
	return JSON.parse(
		execFileSync(process.execPath, ["run.mts"], {
			cwd: root,
			encoding: "utf8",
		}),
	);
}

test("projects only software fields from the exact revision", () => {
	expect(load(revision())).toEqual(projection);
});

const failure = "Cannot load public registry";
const cache = (id: string) => join(root, `.registry-${id}.pack`);

test("rejects an unavailable pin even with a valid HEAD", () => {
	revision();
	expect(load(pin)).toBe(failure);
});

test("fails closed when acquisition fails", () => {
	const id = revision();
	rmSync(repo, { recursive: true });
	expect(load(id)).toBe(failure);
});

test.each(["100755", "120000"])("rejects mode %s", (mode) => {
	expect(load(revision(registryFiles(), "mode", mode))).toBe(failure);
});

const canonical = registryFiles();
for (const [name, bytes] of Object.entries(canonical)) {
	test(`rejects missing ${name}`, () => {
		const files: Record<string, string> = registryFiles();
		delete files[name];
		expect(load(revision(files))).toBe(failure);
	});

	test(`rejects byte changes in ${name}`, () => {
		const changed = { ...canonical, [name]: `${bytes}\n` };
		expect(load(revision(changed))).toBe(failure);
	});

	test(`rejects incompatible version in ${name}`, () => {
		const changed = bytes.replace('"version": 1', '"version": 2');
		expect(load(revision({ ...canonical, [name]: changed }))).toBe(failure);
	});
}

test("rejects extra fields even with a matching manifest digest", () => {
	const files = registryFiles();
	const original = files["registry.json"];
	files["registry.json"] = original.replace("{", '{\n  "extra": true,');
	files["manifest.json"] = files["manifest.json"].replace(
		digest(original),
		digest(files["registry.json"]),
	);
	expect(load(revision(files))).toBe(failure);
});

test("binds offline caches to distinct commits", { timeout: 20000 }, () => {
	const first = revision();
	expect(load(first)).toEqual(projection);
	const second = revision(registryFiles(), "independent");
	expect(load(second)).toEqual(projection);
	rmSync(repo, { recursive: true });
	expect(load(first)).toEqual(projection);
	expect(load(second)).toEqual(projection);
	writeFileSync(cache(second), readFileSync(cache(first)));
	expect(load(second)).toBe(failure);
	writeFileSync(cache(first), "damaged");
	expect(load(first)).toBe(failure);
});
