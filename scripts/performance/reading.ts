import assert from "node:assert/strict";
import type { Browser } from "./chrome.ts";
import { control, target } from "./fixtures.ts";

export async function assertReadableRegistry(
	browser: Browser,
	scripts: boolean,
) {
	assert(
		await browser.evaluate<boolean>(`(() => {
			const rows = '#results li[data-sectors]';
			return document.querySelectorAll(rows).length === 2
				&& document.getElementById('filters')?.hidden === ${!scripts}
				&& ${JSON.stringify([target.path, control.path])}.every(path =>
					document.querySelector(rows + ' a[href=' + CSS.escape(path) + ']')
						?.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
		})()`),
		"Expected two readable registry entries",
	);
}
