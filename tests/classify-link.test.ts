import { expect, test } from "vitest";
import { classifyLink } from "../scripts/classify-link.ts";

function fetchError(code: string) {
	return new TypeError("fetch failed", {
		cause: Object.assign(new Error("Synthetic failure"), { code }),
	});
}

test.each([
	[200, "available"],
	[404, "review"],
	[410, "review"],
	[429, "retry"],
	[503, "retry"],
])("classifies HTTP %i as %s", (status, expected) => {
	expect(classifyLink(status)).toBe(expected);
});

test.each([
	[301, "review"],
	[403, "review"],
	[500, "retry"],
	[504, "retry"],
])("classifies unlisted HTTP %i as %s", (status, expected) => {
	expect(classifyLink(status)).toBe(expected);
});

test("retries after a connection error", () => {
	expect(classifyLink(fetchError("ECONNREFUSED"))).toBe("retry");
});

test("retries after a timeout", () => {
	expect(classifyLink(new DOMException("Timed out", "TimeoutError"))).toBe(
		"retry",
	);
});

test("sends an invalid URL to review because retrying cannot fix it", () => {
	expect(classifyLink(fetchError("ERR_INVALID_URL"))).toBe("review");
});

test("sends a direct URL parsing error to review", () => {
	const error = Object.assign(new TypeError("Invalid URL"), {
		code: "ERR_INVALID_URL",
	});
	expect(classifyLink(error)).toBe("review");
});
