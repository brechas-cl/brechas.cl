import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import {
	type DefaultTreeAdapterMap,
	parseFragment,
	serializeOuter,
	defaultTreeAdapter as tree,
} from "parse5";

type Element = DefaultTreeAdapterMap["element"];

function elements(parent: DefaultTreeAdapterMap["parentNode"]) {
	return parent.childNodes.filter(tree.isElementNode);
}

function validate(node: Element) {
	const { tagName, attrs } = node;
	if (tagName === "a") {
		if (
			attrs.length !== 1 ||
			attrs[0].name !== "href" ||
			!/^https:\/\/github\.com\/brechas-cl\/brechas\.cl\/blob\/main\/docs\/[\w-]+\.md(?:#[\w%-]+)?$/.test(
				attrs[0].value,
			)
		) {
			throw new Error("Unexpected methodology link");
		}
	} else if (/^h[123]$/.test(tagName)) {
		if (attrs.length !== 1 || attrs[0].name !== "id")
			throw new Error("Unexpected heading attributes");
	} else if (
		attrs.length ||
		!/^(p|strong|code|ol|ul|li|table|thead|tbody|tr|th|td)$/.test(tagName)
	) {
		throw new Error("Unsupported methodology markup");
	}
	elements(node).forEach(validate);
}

export async function generateMethodology(markdown: string) {
	if (!markdown.startsWith("# ") || markdown.includes("<")) {
		throw new Error("Expected plain Markdown without frontmatter or HTML");
	}
	const processor = await createSatteriMarkdownProcessor({
		syntaxHighlight: false,
	});
	const { code, metadata } = await processor.render(markdown);
	const blocks = elements(parseFragment(code));
	blocks.forEach(validate);
	const tables = blocks.filter((block) => block.tagName === "table");
	if (
		metadata.headings.filter(({ depth }) => depth === 1).length !== 1 ||
		tables.length !== 1
	) {
		throw new Error("Expected one methodology title and one risk matrix");
	}
	const matrix = elements(tables[0])
		.flatMap(elements)
		.map((row) =>
			elements(row).map(({ childNodes }) => {
				if (childNodes.length !== 1 || !tree.isTextNode(childNodes[0]))
					throw new Error("Expected plain risk labels");
				return childNodes[0].value;
			}),
		);
	if (matrix.length !== 4 || matrix.some((row) => row.length !== 4))
		throw new Error("Expected a 3×3 risk matrix with headers");
	const position = blocks.indexOf(tables[0]);
	return {
		generatedBy: "pnpm methodology:sync",
		source:
			"https://github.com/brechas-cl/registro/blob/main/docs/metodologia.md",
		sha256: createHash("sha256").update(markdown).digest("hex"),
		headings: metadata.headings,
		introduction: blocks
			.slice(1, position)
			.map((block) => serializeOuter(block)),
		matrix,
		explanation: blocks
			.slice(position + 1)
			.map((block) => serializeOuter(block)),
	};
}

if (import.meta.main) {
	const { values, positionals } = parseArgs({
		options: { check: { type: "boolean" } },
		allowPositionals: true,
	});
	if (positionals.length !== 1)
		throw new Error("Usage: pnpm methodology:sync [--check] <metodologia.md>");
	const data = await generateMethodology(readFileSync(positionals[0], "utf8"));
	const result = `${JSON.stringify(data, null, "\t")}\n`;
	const output = new URL("../src/generated/methodology.json", import.meta.url);
	if (values.check) {
		if (readFileSync(output, "utf8") !== result)
			throw new Error("Generated methodology does not match the document");
	} else {
		mkdirSync(new URL(".", output), { recursive: true });
		writeFileSync(output, result);
	}
}
