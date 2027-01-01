import type { PublicGuide } from "../domain/guides.ts";
import type { PublicIncident } from "./public.ts";

type Category = PublicIncident["dataCategories"][number]["category"];

export const dataTopics = new Map<
	string,
	{ label: string; category: Category }
>([
	["/guias/salud/", { label: "Datos de salud", category: "health" }],
	["/guias/rut/", { label: "RUT o cédula de identidad", category: "identity" }],
	["/guias/tarjeta/", { label: "Tarjeta bancaria", category: "financial" }],
	["/guias/contrasena/", { label: "Contraseña", category: "account" }],
	[
		"/guias/cuenta-bancaria/",
		{ label: "Cuenta bancaria", category: "financial" },
	],
	[
		"/guias/contacto/",
		{ label: "Teléfono, correo o dirección", category: "contact" },
	],
]);

export const firstSteps = "/guias/que-hacer-ante-una-filtracion/";

export function relatedIncidents(
	incidents: PublicIncident[],
	category: Category,
) {
	return incidents
		.filter(({ dataCategories }) =>
			dataCategories.some((item) => item.category === category),
		)
		.sort(
			(a, b) =>
				b.publishedOn.localeCompare(a.publishedOn) || a.id.localeCompare(b.id),
		);
}

export function situationId(id: string) {
	return `situacionGuia-${id}`;
}

export function suggestedGuides(
	incident: Pick<PublicIncident, "dataCategories">,
	guides: PublicGuide[],
) {
	const categories = new Set(
		incident.dataCategories.map(({ category }) => category),
	);
	const paths = new Set<string>();
	if (categories.has("financial")) paths.add("/guias/fraude-financiero/");
	if (categories.has("account"))
		paths.add("/guias/recuperar-proteger-cuentas/");
	for (const [path, { category }] of dataTopics) {
		if (categories.has(category)) paths.add(path);
	}
	if (categories.size) paths.add(firstSteps);
	return [...paths].flatMap((path) =>
		guides.filter((guide) => guide.path === path),
	);
}
