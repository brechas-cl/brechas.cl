import { svgoOptimizer } from "astro/config";
import { expect, test } from "vitest";

test("Astro applies SVG styles only to elements matching nested CSS selectors", async () => {
	const optimizer = svgoOptimizer({
		plugins: ["inlineStyles", "convertStyleToAttrs"],
	});
	const svg = `<svg xmlns="http://www.w3.org/2000/svg">
		<style>g > rect.mark[data-state="on"] {fill: red}</style>
		<g>
			<rect class="mark" data-state="on" width="4" height="4"/>
			<rect class="mark" data-state="off" width="2" height="2"/>
		</g>
	</svg>`;
	const result = await optimizer.optimize(svg, "sample.svg");
	expect(result).toMatch(/<rect[^>]*data-state="on"[^>]*fill="red"/);
	expect(result).toMatch(/<rect[^>]*data-state="off"/);
	expect(result.match(/fill=/g)).toHaveLength(1);
});
