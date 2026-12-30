import { projectPublicRegistry } from "../../src/domain/publication.ts";
import { incidentSchema } from "../../src/domain/schemas/incident.ts";
import { type Registry, registrySchema } from "../../src/domain/validation.ts";
import demo from "../../tests/fixtures/demo.json" with { type: "json" };
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "../../tests/fixtures/registry.ts";

export const sizes = [2, 300, 3000] as const;
export type BatchSize = (typeof sizes)[number];
export const target = { path: "/brechas/demo-acceso/", term: "orbita" };
export const control = { path: "/brechas/demo-pagos/", term: "tombola" };

export function performanceRegistry(size: BatchSize, withdrawn: boolean) {
	const baseline = registrySchema.parse(demo);
	const incidents = baseline.incidents.filter(({ id }) =>
		[target, control].some(({ path }) => path === `/brechas/${id}/`),
	);
	const data: Registry = {
		organizations: [...baseline.organizations],
		sources: [...baseline.sources],
		incidents: incidents.map((item) =>
			withdrawn && `/brechas/${item.id}/` === target.path
				? {
						...item,
						publicationDecision: {
							decision: "withdrawn",
							withdrawnBy: "synthetic-publisher",
							withdrawnOn: "2026-03-01",
							rationale: "Retiro ficticio para la medición local.",
							revision:
								item.publicationDecision?.decision === "authorized"
									? item.publicationDecision.revision
									: "",
						},
					}
				: item,
		),
	};
	if (size > 2) {
		const references = registrySchema.parse(registry);
		data.organizations.push(...references.organizations);
		data.sources.push(...references.sources);
		for (let number = 3; number <= size; number++) {
			const label = String(number).padStart(4, "0");
			const context = ["cuentas", "pedidos", "reservas"][number % 3];
			data.incidents.push(
				syntheticAuthorization(
					incidentSchema.parse({
						...incident,
						id: `synthetic-performance-${label}`,
						summary: `Ejemplo ficticio ${label}: acceso imprevisto al sistema de ${context} en un ensayo en Chile.`,
						publicCopy: {
							...publicCopy,
							title: `Ejemplo ficticio ${label}: acceso al sistema de ${context}`,
						},
					}),
					references,
				),
			);
		}
	}
	const parsed = registrySchema.parse(data);
	if (
		projectPublicRegistry(parsed).incidents.length !==
		size - Number(withdrawn)
	)
		throw new Error("Unexpected projected batch size");
	return parsed;
}
