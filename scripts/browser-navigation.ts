import { setTimeout as wait } from "node:timers/promises";

const navigationErrors = new Set([
	"Runtime.evaluate: Execution context was destroyed.",
	"Runtime.evaluate: Cannot find context with specified id",
]);

export async function waitForNavigation(
	check: () => Promise<boolean>,
	label: string,
) {
	const { promise, reject } = Promise.withResolvers<never>();
	const deadline = setTimeout(
		() => reject(new Error(`${label}: navigation timed out`)),
		5000,
	);
	try {
		while (true) {
			try {
				if (await Promise.race([check(), promise])) return;
			} catch (error) {
				if (!(error instanceof Error && navigationErrors.has(error.message)))
					throw error;
			}
			await Promise.race([wait(50), promise]);
		}
	} finally {
		clearTimeout(deadline);
	}
}
