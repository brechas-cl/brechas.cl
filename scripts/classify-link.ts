export function classifyLink(
	outcome: number | Error,
): "available" | "review" | "retry" {
	if (typeof outcome === "number") {
		if (outcome === 200) return "available";
		return outcome === 429 || outcome >= 500 ? "retry" : "review";
	}
	const cause = outcome.cause as NodeJS.ErrnoException | undefined;
	return cause?.code === "ERR_INVALID_URL" ? "review" : "retry";
}
