import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parse } from "@astrojs/compiler-rs";
import { tokenize } from "@csstools/css-tokenizer";
import { visit as visitJson } from "jsonc-parser";
import {
	type DefaultTreeAdapterMap,
	html,
	parseFragment,
	defaultTreeAdapter as tree,
} from "parse5";
import ts from "typescript";
import { Parser } from "yaml";

const scriptBreak = /\r\n?|[\n\u2028\u2029]/;

function script(source: string, path: string, classic = path.endsWith(".cjs")) {
	const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
	function inspect(node: ts.Node): number | undefined {
		if (node.kind <= ts.SyntaxKind.LastToken) {
			if (ts.isJsxText(node)) return;
			const comment =
				ts.getTrailingCommentRanges(source, node.pos)?.[0]?.pos ??
				ts.getLeadingCommentRanges(source, node.pos)?.[0]?.pos;
			if (comment !== undefined || !classic) return comment;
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

type Span = { start: number; end: number };

function rawHtml(source: string, start: number, name: string, scripts: Span[]) {
	const context = tree.createElement(
		name === "noscript" ? "div" : name,
		name === "svg" ? html.NS.SVG : html.NS.HTML,
		[],
	);
	const fragment = parseFragment(context, source, {
		scriptingEnabled: false,
		sourceCodeLocationInfo: true,
	});
	function inspect(node: DefaultTreeAdapterMap["node"]): number | undefined {
		if (tree.isCommentNode(node) && node.sourceCodeLocation)
			return start + node.sourceCodeLocation.startOffset;
		if ("childNodes" in node) {
			const parent = "content" in node ? node.content : node;
			for (const child of parent.childNodes) {
				const result = inspect(child);
				if (result !== undefined) return result;
			}
		}
		if (!tree.isElementNode(node)) return;
		const location = node.sourceCodeLocation;
		if (!location?.startTag) return;
		const from = location.startTag.endOffset;
		const to = location.endTag?.startOffset ?? location.endOffset;
		const body = source.slice(from, to);
		let offset: number | undefined;
		if (node.tagName === "style") offset = css(body);
		if (node.tagName === "script") {
			const type = node.attrs
				.find((attr) => attr.name === "type")
				?.value.trim()
				.toLowerCase();
			scripts.push({ start: start + from, end: start + to });
			offset = script(body, "inline.js", type !== "module");
		}
		if (offset !== undefined) return start + from + offset;
	}
	return inspect(fragment);
}

function astro(source: string) {
	const { ast, diagnostics } = parse(source);
	if (diagnostics.some((item) => item.severity === "error")) {
		throw new Error("Invalid Astro source");
	}
	const scripts: Span[] = [];
	function finding(offset: number) {
		return { offset, scripts };
	}
	for (const node of nodes(ast)) {
		if (
			node.type === "AstroComment" ||
			node.type === "Block" ||
			node.type === "Line"
		) {
			return finding(Number(node.start));
		}
		if (
			node.type === "AstroFrontmatter" ||
			node.type === "JSXExpressionContainer" ||
			node.type === "JSXSpreadAttribute"
		) {
			scripts.push({ start: Number(node.start), end: Number(node.end) });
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
		if (name === "script") {
			scripts.push({ start: opening.end, end: closing.start });
		} else if (name === "style") {
			const offset = css(source.slice(opening.end, closing.start));
			if (offset !== undefined) return finding(opening.end + offset);
		} else if (
			opening.attributes.some((attr) => attr.name?.name === "is:raw")
		) {
			const result = rawHtml(
				source.slice(opening.end, closing.start),
				opening.end,
				name,
				scripts,
			);
			if (result !== undefined) return finding(result);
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
				const { offset, scripts } =
					typeof result === "object" ? result : { offset: result, scripts: [] };
				const prefix = source.slice(0, offset);
				let line = prefix.split(
					check === script ? scriptBreak : /\r\n?|\n/,
				).length;
				if (scripts.length) {
					for (const match of prefix.matchAll(/[\u2028\u2029]/g)) {
						if (
							scripts.some(
								({ start, end }) => start <= match.index && match.index < end,
							)
						)
							line++;
					}
				}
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
