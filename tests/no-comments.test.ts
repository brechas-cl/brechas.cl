import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { expect, test } from "vitest";

function run(files: Record<string, string>) {
	const cwd = mkdtempSync("tests/.policy-");
	try {
		for (const [path, source] of Object.entries(files)) {
			const name = join(cwd, path);
			mkdirSync(dirname(name), { recursive: true });
			writeFileSync(name, source);
		}
		return spawnSync(process.execPath, [resolve("scripts/no-comments.ts")], {
			cwd,
			encoding: "utf8",
		});
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}

test("rejects comments in source and configuration without printing content", () => {
	const files = {
		"tests/sample.test.ts": "const x = 1; // marker",
		"config.mjs": "/* marker */",
		"src/a.ts": `const x = \`\${/* marker */ 1}\`;`,
		"src/b.ts": "const x = 1;\n// marker",
		"src/a.astro": "---\n// marker\n---\n<p />",
		"src/b.astro": "<div><!-- marker --></div>",
		"src/c.astro": "<script is:inline>// marker\n</script>",
		"src/d.astro": "<style>p { color: red/**/blue }</style>",
		"src/e.astro": "<div>{/* marker */}</div>",
		"src/f.astro": "<p id={/* marker */ id} />",
		"src/g.astro": "<script>const x = 1; // marker\n</script>",
		"base.css": "a/**/ { color: blue }",
		"tsconfig.json": "{ /* marker */ }",
		".github/workflows/a.yml": "name: test\n# marker",
		".github/workflows/b.yaml": "run: | # marker\n  true",
	};
	const { status, stderr } = run(files);
	expect(status).toBe(1);
	expect(stderr).not.toContain("marker");
	for (const path of Object.keys(files)) {
		expect(stderr).toContain(`${join(path)}:`);
	}
	expect(stderr).toContain("b.ts:2: comments are not allowed");
	expect(stderr).not.toContain("unable to check");
});

test("rejects legacy HTML line comments in CommonJS", () => {
	const { status, stderr } = run({
		"open.cjs": "<!-- marker",
		"inline.cjs": "const x = 1;<!-- marker",
		"close.cjs": "--> marker",
		"indented.cjs": "const x = 1;\u2028 \t--> marker",
	});
	expect(status).toBe(1);
	expect(stderr).toContain("open.cjs:1: comments are not allowed");
	expect(stderr).toContain("inline.cjs:1: comments are not allowed");
	expect(stderr).toContain("close.cjs:1: comments are not allowed");
	expect(stderr).toContain("indented.cjs:2: comments are not allowed");
	expect(stderr).not.toContain("marker");
});

test("counts JavaScript line terminators, treating CRLF as one", () => {
	const { status, stderr } = run({
		"line.js": "const x = 1;\u2028// marker",
		"block.mjs": "const x = 1;\r\n\n\r\u2029/* marker */",
	});
	expect(status).toBe(1);
	expect(stderr).toContain("line.js:2: comments are not allowed");
	expect(stderr).toContain("block.mjs:5: comments are not allowed");
});

test("checks raw Astro content in its own language", () => {
	const { status, stderr } = run({
		"raw.astro": "<div is:raw><!-- marker --></div>",
		"nested.astro": `<div is:raw><b title="> <!-- literal -->">á</b>\n<!-- marker --></div>`,
		"style.astro": "<style is:raw>\np { color: red/**/blue }</style>",
		"script.astro": "<script is:raw>\n// marker\n</script>",
	});
	expect(status).toBe(1);
	expect(stderr).toContain("raw.astro:1: comments are not allowed");
	for (const name of ["nested", "style", "script"]) {
		expect(stderr).toContain(`${name}.astro:2: comments are not allowed`);
	}
	expect(stderr).not.toContain("marker");
});

test("distinguishes classic scripts and SVG markup in raw fragments", () => {
	const files = {
		"classic.astro":
			"<div is:raw><script><!-- marker\nconst x=1;</script></div>",
		"close.astro": "<div is:raw><script> --> marker\n</script></div>",
		"svg.astro": "<div is:raw><svg><title><!-- marker --></title></svg></div>",
		"root.astro": "<svg is:raw><title><!-- marker --></title></svg>",
		"template.astro": "<div is:raw><template><!-- marker --></template></div>",
	};
	const { status, stderr } = run(files);
	expect(status).toBe(1);
	for (const path of Object.keys(files)) {
		expect(stderr).toContain(`${path}:1: comments are not allowed`);
	}
});

test("checks raw noscript markup with scripting disabled", () => {
	const { status, stderr } = run({
		"html.astro": "<div is:raw><noscript>\n<!-- marker --></noscript></div>",
		"css.astro":
			"<div is:raw><noscript><style>\np/**/ { color: red }</style></noscript></div>",
		"root.astro": "<noscript is:raw>\n<!-- marker --></noscript>",
	});
	expect(status).toBe(1);
	for (const name of ["html", "css", "root"]) {
		expect(stderr).toContain(`${name}.astro:2: comments are not allowed`);
	}
	expect(stderr).not.toContain("marker");
});

test("counts Unicode line breaks in Astro JavaScript only", () => {
	const { status, stderr } = run({
		"front.astro": "---\r\nconst x = 1;\u2028\u2029// marker\n---\n<p />",
		"embedded.astro": "<script>const x = 1;\u2029/* marker */</script>",
		"raw.astro": "<script is:raw>\r\n\u2028// marker\n</script>",
		"nested.astro": "<div is:raw><script>\u2029// marker\n</script></div>",
		"text.astro": "<div is:raw>\u2028<!-- marker --></div>",
		"before.astro": "<p>\u2028</p>\n<script>// marker\n</script>",
		"mixed.astro": "<div is:raw>\u2029<script>\u2028// marker\n</script></div>",
	});
	expect(status).toBe(1);
	expect(stderr).toContain("front.astro:4: comments are not allowed");
	expect(stderr).toContain("embedded.astro:2: comments are not allowed");
	expect(stderr).toContain("raw.astro:3: comments are not allowed");
	expect(stderr).toContain("nested.astro:2: comments are not allowed");
	expect(stderr).toContain("text.astro:1: comments are not allowed");
	expect(stderr).toContain("before.astro:2: comments are not allowed");
	expect(stderr).toContain("mixed.astro:2: comments are not allowed");
});

test("accepts literal markers and skips generated files in a Git-free copy", () => {
	const { status, stderr } = run({
		"literal.cjs": "const s = '<!-- -->'; const t = `<!--\n -->`;",
		"pattern.cjs": "const pattern = /<!--|-->/;",
		"comparison.cjs": "let x = 2; x-->0; x --> 0;",
		"module.mjs": "let x = 2; 1<!--x;",
		"src/a.ts": `const pattern = /[/*]/; const url = 'https://example.invalid';`,
		"tests/a.test.js": "const glob = `**/*.astro`;",
		"a.astro": `<p title="<!-- -->">// example</p><script>const s = '/*';</script>`,
		"raw.astro": `<div is:raw><b title="<!-- -->">&lt;!-- --> {/* text */}</b><textarea><!-- text --></textarea></div>`,
		"noscript.astro":
			"<div is:raw><noscript><textarea><!-- text --><style>/**/</style></textarea></noscript></div>",
		"style.astro": `<style is:raw>p{content:'<!-- --> /**/'}</style>`,
		"script.astro": `<script is:raw>const s = '<!-- --> //';</script>`,
		"module.astro": `<div is:raw><script TYPE="MoDuLe">let x=2;1<!--x;</script></div>`,
		"classic.astro": `<div is:raw><script>const s='<!-- -->'; const r=/<!--|-->/;</script></div>`,
		"title.astro": `<div is:raw><title><!-- text --></title><svg><foreignObject><title><!-- text --></title></foreignObject></svg></div>`,
		"base.css": `a{content:'/**/'; background:url(https://example.invalid/*)}`,
		".github/workflows/a.yml": `name: '# text'\nurl: https://example.invalid/#a\nrun: |\n  echo "# text"`,
		"README.md": "<!-- example -->",
		LICENSE: "// example",
		"pnpm-lock.yaml": "# generated",
		"coverage/result.js": "// generated",
		".astro/types.d.ts": "// generated",
		"dist/output.css": "/* generated */",
		"node_modules/sample/index.js": "// external",
	});
	expect(stderr).toBe("");
	expect(status).toBe(0);
});
