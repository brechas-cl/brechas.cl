import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test, vi } from "vitest";
import { encodeExchange } from "../scripts/editorial/exchange";
import { createRenderer } from "../scripts/editorial/render";
import { projectPublicRegistry } from "../src/domain/publication";
import { loadRegistry } from "../src/registry/load";

function demo() {
	const registry = loadRegistry(
		new URL("./fixtures/demo.json", import.meta.url),
	);
	return encodeExchange(projectPublicRegistry(registry), {
		notices: [{ kind: "publication", month: "2024-03" }],
		indicator: { period: "2022", total: 5 },
	});
}

function expectAbsent(dist: string, pattern: RegExp) {
	const files = readdirSync(dist, { recursive: true, withFileTypes: true });
	for (const file of files) {
		if (file.isFile()) {
			const bytes = readFileSync(join(file.parentPath, file.name));
			expect(pattern.test(bytes.toString())).toBe(false);
		}
	}
}

test("Astro renders public incidents and approved history from the exchange", () => {
	const renderer = createRenderer();
	let root: string;
	try {
		const text = demo();
		const sessionTime = "2026-04-01T00:00:00Z";
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2024-02-29T23:59:59Z"));
		expect(() => renderer.render(text, "2026-04-01")).toThrow(
			"Invalid exchange",
		);
		const { dist, generatedAt } = renderer.render(text, sessionTime);
		expect(generatedAt).toBe(sessionTime);
		expect(readFileSync(join(dist, "atom.xml"), "utf8")).toContain(
			`<updated>${sessionTime}</updated>`,
		);
		expect(readFileSync(join(dist, "rss.xml"), "utf8")).toContain(
			`<lastBuildDate>${new Date(sessionTime).toUTCString()}</lastBuildDate>`,
		);
		root = dirname(dist);
		const incident = readFileSync(
			join(dist, "brechas/demo-permisos/index.html"),
			"utf8",
		);
		expect(incident).toContain("Caso ficticio: error de permisos en Núbula");
		expect(incident).toContain('href="https://demo.example/informe"');
		const history = readFileSync(
			join(dist, "transparencia/index.html"),
			"utf8",
		);
		expect(history).toContain("Publicación ·");
		expect(history).toContain("marzo de 2024");
		expect(history).toContain("Balance de 2022: 5 fichas");
		expectAbsent(
			dist,
			/demo-interno|demo-pendiente|"transparency":|recordIds|eventId/,
		);
	} finally {
		vi.useRealTimers();
		renderer.dispose();
	}
	expect(existsSync(root)).toBe(false);
}, 60_000);

test("withdrawal replaces the artifact and invalid bytes leave no previous build", () => {
	const renderer = createRenderer();
	try {
		const previous = renderer.render(demo());
		const withdrawn = encodeExchange(
			{ incidents: [], organizations: [], sources: [] },
			{ notices: [], indicator: null },
		);
		const { dist, generatedAt } = renderer.render(withdrawn);
		expect(dist).toBe(previous.dist);
		expect(existsSync(join(dist, "brechas/demo-permisos"))).toBe(false);
		expect(existsSync(join(dist, "organizaciones/demo-nubula"))).toBe(false);
		expectAbsent(
			dist,
			/demo-|demo\.example|Núbula|Balance de 2022|marzo de 2024/,
		);
		const atom = readFileSync(join(dist, "atom.xml"), "utf8");
		expect(atom).toContain(`<updated>${generatedAt}</updated>`);
		expect(() => renderer.render(`${withdrawn}\n`)).toThrow();
		expect(existsSync(dist)).toBe(false);
	} finally {
		renderer.dispose();
	}
}, 60_000);
