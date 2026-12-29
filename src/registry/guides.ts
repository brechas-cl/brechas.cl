import { type PublicGuide, projectPublicGuides } from "../domain/guides.ts";
import { generationTime } from "./feeds.ts";
import collection from "./guide-data.json" with { type: "json" };
import type { PublicIncident } from "./public.ts";

export function getPublicGuides(
	generatedAt = process.env.BRECHAS_FEED_GENERATED_AT ?? generationTime(),
) {
	return projectPublicGuides(collection, generatedAt.slice(0, 10));
}

export function situationId(index: number) {
	return `situacionGuia${index + 1}`;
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
	if (categories.size) paths.add("/guias/que-hacer-ante-una-filtracion/");
	return [...paths].flatMap((path) =>
		guides.filter((guide) => guide.path === path),
	);
}
