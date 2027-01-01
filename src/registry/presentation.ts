import type { PublicIncident, PublicOrganization } from "./public";

const date = new Intl.DateTimeFormat("es-CL", {
	dateStyle: "long",
	timeZone: "UTC",
});

export function formatDate(iso: string) {
	return date.format(new Date(iso));
}

export function editionLabel({
	publishedOn,
	changes,
}: Pick<PublicIncident, "publishedOn" | "changes">) {
	const edition = changes.filter(({ date }) => date === publishedOn);
	const corrected = edition.some(({ kind }) => kind === "correction");
	const updated = edition.some(({ kind }) => kind === "update");
	if (corrected && updated) return "Ficha corregida y actualizada el";
	if (corrected) return "Ficha corregida el";
	if (updated) return "Ficha actualizada el";
	return "Ficha publicada el";
}

export type OrganizationPresentation = PublicOrganization & {
	displayName?: string;
};

export function labelKey(text: string) {
	return text.normalize().replace(/\s+/g, " ");
}

export function labelOrganizations(
	organizations: readonly PublicOrganization[],
) {
	const qualifiers = new Map<string, string[]>();
	let groups = [organizations];
	for (const [field, qualifier] of [
		["name", "country"],
		["country", "sector"],
		["sector", "id"],
	] as const) {
		groups = groups.flatMap((group) => {
			const matches = Map.groupBy(group, (item) => labelKey(item[field]));
			return [...matches.values()].filter((items) => items.length > 1);
		});
		for (const group of groups) {
			for (const item of group) {
				const parts = qualifiers.get(item.id) ?? [];
				parts.push(item[qualifier]);
				qualifiers.set(item.id, parts);
			}
		}
	}
	const directory = organizations.map((organization) => {
		const { name, id } = organization;
		const qualifier = qualifiers.get(id) ?? [];
		const displayName = qualifier.length
			? `${name} (${qualifier.join(", ")})`
			: name;
		return { ...organization, displayName };
	});

	const byLabel = Map.groupBy(directory, ({ displayName }) =>
		labelKey(displayName),
	);
	for (const matches of byLabel.values()) {
		if (matches.length < 2) continue;
		for (const item of matches) {
			do {
				item.displayName += ` (${item.id})`;
			} while (byLabel.has(labelKey(item.displayName)));
		}
	}
	return directory;
}

export const categoryLabels = {
	identity: "Datos de identificación",
	contact: "Datos de contacto",
	account: "Datos de cuenta",
	financial: "Datos financieros",
	health: "Datos de salud",
	biometric: "Datos biométricos",
	location: "Datos de ubicación",
	employment: "Datos laborales",
	education: "Datos educacionales",
	legal: "Datos legales",
	communications: "Datos de comunicaciones",
	activity: "Datos de actividad",
	other: "Otros datos",
} satisfies Record<
	PublicIncident["dataCategories"][number]["category"],
	string
>;

export const responseLabels = {
	statement: "Declaración",
	announcement: "Anuncio",
	implementation: "Medida ejecutada",
	outcome: "Resultado acreditado",
	update: "Actualización",
	denial: "Desmentido",
} satisfies Record<PublicIncident["responses"][number]["kind"], string>;

type Proceeding = PublicIncident["proceedings"][number];

const proceedingKinds = {
	information_request: "Solicitud de antecedentes",
	investigation: "Investigación",
	resolution: "Resolución",
	appeal: "Recurso",
	final_sanction: "Sanción firme",
	closure: "Cierre del procedimiento",
} satisfies Record<Proceeding["kind"], string>;

const proceedingStatuses = {
	issued: "Emitida",
	open: "Abierta",
	closed_without_sanction: "Cierre sin sanción",
	closed: "Cerrada",
	appealed: "Impugnada",
	final: "Firme",
	pending: "Pendiente",
	upheld: "Acogido",
	dismissed: "Rechazado",
} satisfies Record<Proceeding["status"], string>;

export function proceedingLabels({ kind, status }: Proceeding) {
	let label = proceedingStatuses[status];
	if (kind === "investigation" && status === "closed_without_sanction")
		label = "Cerrada sin sanción";
	if (kind === "closure" && status === "closed") label = "Cerrado";
	return {
		kind: { value: kind, label: proceedingKinds[kind] },
		status: { value: `${kind}:${status}`, label },
	};
}
