import { expect } from "vitest";

// Static content pages share one inline preference script. Reject any other script.
export function expectOnlyThemeScript(html: string) {
	const tags = html.match(/<script\b[^>]*>/gi);
	expect(tags).toHaveLength(1);
	expect(tags?.[0]).toBe('<script id="themeInit">');
	expect(html.split("</head>")[0]).toContain("brechas:theme");
}
