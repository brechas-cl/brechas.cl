import { execFileSync } from "node:child_process";
import {
	lstatSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PublicGuide } from "../domain/guides.ts";
import type { PublicRegistry } from "../domain/publication.ts";
import { type Registry, registrySchema } from "../domain/validation.ts";
import { productionRevision, registryFiles } from "./contract.ts";
import { generationTime } from "./feeds.ts";
import { readProduction } from "./production.ts";

const remote = "https://github.com/brechas-cl/registro.git";
const pin = "c5c62daf5c519a67d75833697e0961b6d851a237";
export type Archive = Registry & {
	production?: PublicRegistry;
	guides?: PublicGuide[];
};

function repository(cwd: string) {
	function git(args: string[], input?: string | Buffer) {
		return execFileSync("git", args, {
			cwd,
			input,
			stdio: "pipe",
			maxBuffer: 16 * 1024 * 1024,
			timeout: 60000,
			env: {
				PATH: process.env.PATH,
				HOME: cwd,
				GIT_CONFIG_NOSYSTEM: "1",
				GIT_TERMINAL_PROMPT: "0",
				GIT_ALLOW_PROTOCOL: "https",
			},
		});
	}
	git(["init", "--bare", "--template=", "--object-format=sha1"]);
	return git;
}

function fetchPin(git: ReturnType<typeof repository>, revision?: string) {
	git([
		"-c",
		"http.followRedirects=false",
		"-c",
		"fetch.fsckObjects=true",
		"fetch",
		"--no-tags",
		"--no-recurse-submodules",
		"--depth=1",
		remote,
		revision ? "refs/heads/main" : pin,
	]);
	const head = git(["rev-parse", "--verify", "FETCH_HEAD^{commit}"]);
	if (head.toString() !== `${revision ?? pin}\n`) throw new Error();
}

function readBlobs(
	git: ReturnType<typeof repository>,
	blobs: [string, string][],
) {
	const files = new Map<string, Buffer>();
	for (let i = 0; i < blobs.length; i += 128) {
		const batch = blobs.slice(i, i + 128);
		const input = batch.map(([id]) => `${id}\n`).join("");
		const data = git(["cat-file", "--batch"], input);
		let offset = 0;
		for (const [id, name] of batch) {
			const end = data.indexOf(10, offset);
			const header = data.toString("utf8", offset, end);
			const size = Number(header.split(" ")[2]);
			if (
				end < 0 ||
				!Number.isSafeInteger(size) ||
				size < 0 ||
				header !== `${id} blob ${size}`
			)
				throw new Error();
			offset = end + 1 + size;
			if (data[offset] !== 10 || files.has(name)) throw new Error();
			files.set(name, data.subarray(end + 1, offset));
			offset++;
		}
		if (offset !== data.length) throw new Error();
	}
	return files;
}

function acquire(cwd: string, cache: URL, asOf: string): Archive {
	const git = repository(cwd);
	const revision = productionRevision();
	if (revision) {
		fetchPin(git, revision);
		const blobs: [string, string][] = [];
		const tree = git([
			"ls-tree",
			"-rz",
			revision,
			"--",
			"v1",
			"v3",
			"fichas",
			"guias",
			"organizaciones",
		]).toString();
		for (const entry of tree.split("\0").slice(0, -1)) {
			const match =
				/^100644 blob ([a-f0-9]{40})\t(v1\/(?:(?:guide\.)?(?:schema\.json|validation\.mts)|organization\.schema\.json)|v3\/schema\.json|(?:fichas|guias|organizaciones)\/[a-z0-9-]+\.json)$/.exec(
					entry,
				);
			if (!match) throw new Error();
			if (match[2].endsWith(".mts")) continue;
			blobs.push([match[1], match[2]]);
		}
		return {
			organizations: [],
			sources: [],
			incidents: [],
			...readProduction(readBlobs(git, blobs), asOf),
		};
	}
	const cached = lstatSync(cache, { throwIfNoEntry: false });
	if (cached) {
		if (!cached.isFile() || cached.size > 1024 * 1024) throw new Error();
		git(["unpack-objects"], readFileSync(cache));
	} else {
		fetchPin(git);
	}
	if (git(["cat-file", "-t", pin]).toString() !== "commit\n") {
		throw new Error();
	}
	const objects = [pin, `${pin}^{tree}`];
	const files = new Map<string, Buffer>();
	for (const [name, bytes] of Object.entries(registryFiles())) {
		const entry = git(["ls-tree", pin, "--", name]).toString();
		if (!entry.startsWith("100644 blob ")) throw new Error();
		const object = `${pin}:${name}`;
		const blob = git(["cat-file", "blob", object]);
		if (!blob.equals(Buffer.from(bytes))) throw new Error();
		objects.push(object);
		files.set(name, blob);
	}
	const snapshot = files.get("registry.json");
	if (!snapshot) throw new Error();
	const { organizations, sources, incidents } = JSON.parse(snapshot.toString());
	const registry = registrySchema.parse({ organizations, sources, incidents });
	if (!cached) {
		const ids = git(["rev-parse", ...objects]);
		const pack = git(["pack-objects", "--stdout"], ids);
		writeFileSync(cache, pack, { flag: "wx", mode: 0o600 });
	}
	return registry;
}

export function loadArchive(
	root: URL,
	generatedAt = process.env.BRECHAS_FEED_GENERATED_AT ?? generationTime(),
): Archive {
	try {
		if (root.protocol !== "file:" || !root.pathname.endsWith("/")) {
			throw new Error();
		}
		const cwd = mkdtempSync(join(tmpdir(), "registry-"));
		try {
			return acquire(
				cwd,
				new URL(`.registry-${pin}.pack`, root),
				generatedAt.slice(0, 10),
			);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	} catch {
		throw new Error("Cannot load public registry");
	}
}
