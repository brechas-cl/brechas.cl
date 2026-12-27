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

test("accepts literal markers and skips generated files in a Git-free copy", () => {
	const { status, stderr } = run({
		"literal.cjs": "const s = '<!-- -->'; const t = `<!--\n -->`;",
		"pattern.cjs": "const pattern = /<!--|-->/;",
		"comparison.cjs": "let x = 2; x-->0; x --> 0;",
		"module.mjs": "let x = 2; 1<!--x;",
		"src/a.ts": `const pattern = /[/*]/; const url = 'https://example.invalid';`,
		"tests/a.test.js": "const glob = `**/*.astro`;",
		"a.astro": `<p title="<!-- -->">// example</p><script>const s = '/*';</script>`,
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
