import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parse } from "@astrojs/compiler-rs";
import { tokenize } from "@csstools/css-tokenizer";
import { visit as visitJson } from "jsonc-parser";
import ts from "typescript";
import { Parser } from "yaml";

const scriptBreak = /\r\n?|[\n\u2028\u2029]/;

function script(source: string, path: string) {
	const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
	const commonJs = path.endsWith(".cjs");
	function inspect(node: ts.Node): number | undefined {
		if (node.kind <= ts.SyntaxKind.LastToken) {
			if (ts.isJsxText(node)) return;
			const comment =
				ts.getTrailingCommentRanges(source, node.pos)?.[0]?.pos ??
				ts.getLeadingCommentRanges(source, node.pos)?.[0]?.pos;
			if (comment !== undefined || !commonJs) return comment;
			const start = node.getStart(file);
			if (source.startsWith("<!--", start)) return start;
			if (
				source.startsWith("-->", start) &&
				(node.pos === 0 || scriptBreak.test(source.slice(node.pos, start)))
			) {
				return start;
			}
			return;
		}
		for (const child of node.getChildren(file)) {
			const offset = inspect(child);
			if (offset !== undefined) return offset;
		}
	}
	return inspect(file);
}

function css(source: string) {
	return tokenize({ css: source }).find(([type]) => type === "comment")?.[2];
}

function json(source: string) {
	let result: number | undefined;
	visitJson(source, {
		onComment(offset) {
			result ??= offset;
		},
	});
	return result;
}

function* nodes(tree: unknown): Generator<Record<string, unknown>> {
	if (!tree || typeof tree !== "object") return;
	if ("type" in tree) yield tree;
	for (const child of Object.values(tree)) yield* nodes(child);
}

function yaml(source: string) {
	for (const token of new Parser().parse(source)) {
		for (const node of nodes(token)) {
			if (node.type === "comment") return Number(node.offset);
		}
	}
}

const textElement =
	/^(script|style|textarea|title|iframe|noembed|noframes|xmp)$/i;

function rawHtml(source: string, start: number) {
	const tags = /<!--|<([a-z][^\s/>]*)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
	let tag = tags.exec(source);
	while (tag) {
		if (tag[0] === "<!--") return start + tag.index;
		const name = tag[1];
		if (name && textElement.test(name)) {
			const end = new RegExp(`</${name}\\s*>`, "gi");
			end.lastIndex = tags.lastIndex;
			const closing = end.exec(source);
			const body = source.slice(tags.lastIndex, closing?.index);
			const bodyStart = start + tags.lastIndex;
			if (/^style$/i.test(name)) {
				const offset = css(body);
				if (offset !== undefined) return bodyStart + offset;
			} else if (/^script$/i.test(name)) {
				const offset = script(body, "inline.js");
				if (offset !== undefined) return { scriptOffset: bodyStart + offset };
			}
			if (!closing) return;
			tags.lastIndex = end.lastIndex;
		}
		tag = tags.exec(source);
	}
}

function astro(source: string) {
	const { ast, diagnostics } = parse(source);
	if (diagnostics.some((item) => item.severity === "error")) {
		throw new Error("Invalid Astro source");
	}
	for (const node of nodes(ast)) {
		if (node.type === "AstroComment") return Number(node.start);
		if (node.type === "Block" || node.type === "Line") {
			return { scriptOffset: Number(node.start) };
		}
		if (node.type !== "JSXElement") continue;
		const opening = node.openingElement as {
			name: { name: string };
			attributes: { name?: { name: string } }[];
			end: number;
		};
		const closing = node.closingElement as { start: number } | null;
		if (!closing) continue;
		const name = opening.name.name;
		const raw =
			!textElement.test(name) &&
			opening.attributes.some((attr) => attr.name?.name === "is:raw");
		if (name !== "style" && !raw) continue;
		const body = source.slice(opening.end, closing.start);
		if (raw) {
			const result = rawHtml(body, opening.end);
			if (result !== undefined) return result;
		} else {
			const offset = css(body);
			if (offset !== undefined) return opening.end + offset;
		}
	}
}

const excluded = new Set([
	"node_modules",
	".git",
	".astro",
	"dist",
	"coverage",
	".cache",
	"vendor",
]);

function parser(path: string) {
	if (basename(path) === "pnpm-lock.yaml") return;
	if (basename(path) === ".prettierrc") return json;
	const extension = extname(path);
	if (/^\.[cm]?[jt]sx?$/.test(extension)) return script;
	if (/^\.ya?ml$/.test(extension)) return yaml;
	if (extension === ".astro") return astro;
	if (extension === ".css") return css;
	if (extension === ".json" || extension === ".jsonc") return json;
}

function* violations(directory: string): Generator<string> {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory() && !excluded.has(entry.name)) {
			yield* violations(path);
		}
		if (!entry.isFile()) continue;
		const check = parser(path);
		if (!check) continue;
		try {
			const source = readFileSync(path, "utf8");
			const result = check(source, path);
			if (result !== undefined) {
				const embedded = typeof result === "object";
				const offset = embedded ? result.scriptOffset : result;
				const breaks = check === script || embedded ? scriptBreak : /\r\n?|\n/;
				const line = source.slice(0, offset).split(breaks).length;
				yield `${path}:${line}: comments are not allowed`;
			}
		} catch {
			yield `${path}: unable to check for comments`;
		}
	}
}

if (import.meta.main) {
	for (const issue of violations(".")) {
		console.error(issue);
		process.exitCode = 1;
	}
}
