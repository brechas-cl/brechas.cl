// Only copied into a disposable build. Never render the editorial data.
import { getEvaluatedRegistry } from "../../src/registry/build";

export async function GET() {
	const { organizations, sources, incidents } = await getEvaluatedRegistry();
	const current = incidents.find(
		({ incident }) => incident.id === "synthetic-incident",
	);
	const stale = incidents.find(
		({ incident }) => incident.id === "another-incident",
	);
	if (
		organizations.length !== 1 ||
		sources.length !== 4 ||
		incidents.length !== 2 ||
		current?.verification.status !== "verified" ||
		current.verification.review.decision !== "confirmed" ||
		stale?.verification.status !== "in_review" ||
		stale.verification.review.decision !== "pending" ||
		!incidents.every(
			({ incident, risk }) =>
				incident.evidence[0].sourceId === "notice" && risk.level === "medium",
		)
	) {
		throw new Error("Unexpected registry evaluation");
	}
	return new Response("ok");
}
