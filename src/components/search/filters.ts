export const riskLevels = ["low", "medium", "high", "critical", "undetermined"];

interface Filters {
	query: string;
	sector?: string;
	risk?: string;
	category?: string;
}

interface Entry {
	text: string;
	sectors: string[];
	risk: string;
	categories: string[];
}

export function resultCount(count: number) {
	return count === 1 ? "1 incidente" : `${count} incidentes`;
}

export function queryFromHash(hash: string) {
	if (!hash.startsWith("#q=") || /%(?![0-9a-f]{2})/i.test(hash)) return "";
	const query = new URLSearchParams(hash.slice(1)).get("q") ?? "";
	return query.includes("\uFFFD") ? "" : query.trim();
}

function normalize(text: string) {
	return text
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[\t\p{Zs}]+/gu, " ");
}

export function matchesText(query: string) {
	const term = normalize(query.trim());
	return (text: string) => !term || normalize(text).includes(term);
}

export function matches({ query, sector, risk, category }: Filters) {
	const includesQuery = matchesText(query);
	return (entry: Entry) =>
		(!sector || entry.sectors.includes(sector)) &&
		(!risk || entry.risk === risk) &&
		(!category || entry.categories.includes(category)) &&
		includesQuery(entry.text);
}
