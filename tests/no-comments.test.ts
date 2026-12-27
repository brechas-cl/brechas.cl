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

test("accepts literal markers and skips generated files in a Git-free copy", () => {
	const { status, stderr } = run({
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
