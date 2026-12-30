import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type DefaultTreeAdapterMap, parse } from "parse5";

const origin = "https://brechas.cl";

type Link = { href: string; line: number; column: number };

function readPage(file: string) {
	const document = parse(readFileSync(file, "utf8"), {
		sourceCodeLocationInfo: true,
	});
	const targets = new Set<string>();
	const links: Link[] = [];
	let base: string | undefined;
	function visit(node: DefaultTreeAdapterMap["node"]) {
		if ("tagName" in node) {
			const attr = (name: string) =>
				node.attrs.find((a) => a.name === name)?.value;
			const id = attr("id");
			if (id) targets.add(id);
			const name = attr("name");
			if (node.tagName === "a" && name) targets.add(name);
			const href = attr("href");
			if (node.tagName === "base") base ??= href;
			if (
				(node.tagName === "a" || node.tagName === "area") &&
				href !== undefined
			) {
				const location = node.sourceCodeLocation?.attrs?.href;
				links.push({
					href,
					line: location?.startLine ?? 1,
					column: location?.startCol ?? 1,
				});
			}
		}
		if ("childNodes" in node) for (const child of node.childNodes) visit(child);
	}
	visit(document);
	return { targets, links, base };
}

function indexSite(directory: string) {
	const files = new Set<string>();
	const pages = new Map<string, ReturnType<typeof readPage>>();
	function walk(folder: string, prefix: string) {
		for (const entry of readdirSync(folder, { withFileTypes: true })) {
			const path = join(folder, entry.name);
			const route = prefix + encodeURIComponent(entry.name);
			if (entry.isDirectory()) walk(path, `${route}/`);
			if (!entry.isFile()) continue;
			files.add(route);
			if (entry.name.endsWith(".html")) pages.set(route, readPage(path));
		}
	}
	walk(directory, "/");
	return { files, pages };
}

export function checkLinks(directory: string) {
	const { files, pages } = indexSite(directory);
	if (!pages.size) throw new Error("No HTML pages found");
	const errors: string[] = [];
	let checked = 0;
	for (const [file, page] of pages) {
		const route = file.replace(/\/index\.html$/, "/");
		const url = new URL(route, origin);
		const base =
			page.base === undefined ? url : (URL.parse(page.base, url) ?? url);
		for (const link of page.links) {
			const report = (reason: string) =>
				errors.push(`${file}:${link.line}:${link.column} ${reason}`);
			const target = URL.parse(link.href, base);
			if (!target) {
				report("Invalid URL");
				continue;
			}
			if (target.origin !== origin || target.protocol !== "https:") continue;
			checked++;
			try {
				const path = target.pathname
					.split("/")
					.map((part) => encodeURIComponent(decodeURIComponent(part)))
					.join("/");
				const index = path.endsWith("/")
					? `${path}index.html`
					: `${path}/index.html`;
				const destination = files.has(path) ? path : index;
				if (!files.has(destination)) {
					report("Missing local destination");
					continue;
				}
				const html = pages.get(destination);
				if (!html || !target.hash) continue;
				if (
					destination === "/brechas/index.html" &&
					target.hash.startsWith("#q=")
				)
					continue;
				const fragment = decodeURIComponent(target.hash.slice(1));
				if (fragment.toLowerCase() !== "top" && !html.targets.has(fragment))
					report("Missing fragment");
			} catch {
				report("Invalid URL encoding");
			}
		}
	}
	return { pages: pages.size, checked, errors };
}

if (import.meta.main) {
	try {
		const result = checkLinks("dist");
		console.log(
			`Checked ${result.checked} internal links across ${result.pages} pages.`,
		);
		for (const error of result.errors) console.error(error);
		if (result.errors.length) process.exitCode = 1;
	} catch {
		console.error("Cannot check dist/. Run pnpm build first.");
		process.exitCode = 1;
	}
}
