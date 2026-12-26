import { verifyIncident } from "../domain/verification.ts";
import { loadRegistry } from "./load.ts";

// Read-only: report the same material version used by the static build.
const registry = loadRegistry(
	new URL("../content/registry.json", import.meta.url),
);
for (const [index, incident] of registry.incidents.entries()) {
	const { review, status } = verifyIncident(incident, registry);
	console.log(
		`registry.incidents[${index}] ${review.revision} ${review.decision} ${status}`,
	);
}
