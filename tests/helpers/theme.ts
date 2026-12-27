import { expect } from "vitest";

export function expectOnlyThemeScript(html: string) {
	const tags = html.match(/<script\b[^>]*>/gi);
	expect(tags).toHaveLength(1);
	expect(tags?.[0]).toBe('<script id="themeInit">');
	expect(html.split("</head>")[0]).toContain("brechas:theme");
}
