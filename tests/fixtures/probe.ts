// Only copied into a disposable build. Never render the editorial data.
import { getEvaluatedRegistry } from "../../src/registry/build";

export async function GET() {
	const { organizations, sources, incidents } = await getEvaluatedRegistry();
	if (
		organizations.length !== 1 ||
		sources.length !== 4 ||
		incidents.length !== 2 ||
		!incidents.every(
			({ incident, verification, risk }) =>
				incident.evidence[0].sourceId === "notice" &&
				verification.status === "in_review" &&
				risk.level === "medium",
		)
	) {
		throw new Error("Unexpected registry evaluation");
	}
	return new Response("ok");
}
