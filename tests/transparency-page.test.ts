import { readFileSync } from "node:fs";
import { join } from "node:path";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import PublicHistory from "../src/components/PublicHistory.astro";
import { projectTransparency } from "../src/domain/disclosure";
import { createAstroSite } from "./helpers/astro-site";
import { expectOnlyThemeScript } from "./helpers/theme";

test("only the reviewed month, type and separate annual balance reach the reader", async () => {
	const container = await AstroContainer.create();
	const notice = {
		eventId: "synthetic-private-event",
		month: "2025-02",
		kind: "withdrawal",
	} as const;
	const balance = {
		period: "2024",
		recordIds: ["one", "two", "three", "four", "five"],
	};
	const decision = {
		approved: true,
		permanentRetention: true,
		revision: "internal-version",
	} as const;
	const approved = <T extends object>(
		candidate: T,
		mode: "notice" | "indicator",
	) => ({
		...candidate,
		revision: decision.revision,
		status: "final" as const,
		editorial: { ...candidate, ...decision, mode, role: "editorial" as const },
		privacy: { ...candidate, ...decision, mode, role: "privacy" as const },
	});
	const props = projectTransparency({
		currentMonth: "2025-03",
		historyByPeriod: { "2024": "none", "2025": "none" },
		events: [
			approved(notice, "notice"),
			{
				...approved(
					{ ...notice, eventId: "restricted", month: "2025-03" },
					"notice",
				),
				status: "restricted",
			},
		],
		balance: {
			...approved(balance, "indicator"),
			priorBalances: "none",
			inferenceRisk: "cleared",
		},
	});
	const html = await container.renderToString(PublicHistory, { props });
	expect(html).toContain("Retiro definitivo");
	expect(html).toContain("febrero de 2025");
	expect(html).toContain("Balance de 2024: 5 fichas");
	expect(html).not.toMatch(
		/marzo|private-event|internal-version|three|href=|2025-02-01/,
	);
});

test("the static transparency portal explains the empty history without reporting a zero balance", () => {
	const { dist, build } = createAstroSite();
	build({ organizations: [], incidents: [], sources: [] });
	const html = readFileSync(join(dist, "transparencia", "index.html"), "utf8");
	const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
	const text = main.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

	expect(html).toContain('lang="es-CL"');
	expect(main.match(/<h1\b/g)).toHaveLength(1);
	expect(text).toContain("Transparencia editorial");
	expectOnlyThemeScript(html);

	expect(text).toContain("No hay constancias públicas");
	expect(text).toContain(
		"Sin un balance público no se puede determinar cuántas fichas cambiaron",
	);
	expect(main).not.toMatch(/<time\b|<form\b|mailto:/i);

	expect(text).toContain("revisión editorial y de privacidad");
	expect(text).toContain("retiro preventivo");
	expect(text).toContain("historial público de Git ni las copias de terceros");
	expect(text).toContain("deben quedar fuera de Git");
	expect(text).toContain("aclaración y rectificación del proyecto");
	expect(text).not.toMatch(/canal privado|no recibimos|registro vacío/i);
	const links = [...main.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].map(
		([, href]) => href,
	);
	expect(links).toContain("/proyecto/");
	expect(links).toContain("/metodologia/");
	expect(links.filter((href) => !href.startsWith("/"))).toEqual([
		"https://github.com/brechas-cl/registro",
	]);
}, 60_000);
