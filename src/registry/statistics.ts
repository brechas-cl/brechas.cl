import { categoryLabels, labelKey } from "./presentation.ts";
import type { PublicIncident, PublicRegistry } from "./public.ts";

const riskLabels = {
	low: "Bajo",
	medium: "Medio",
	high: "Alto",
	critical: "Crítico",
	undetermined: "Indeterminado",
} satisfies Record<PublicIncident["risk"]["level"], string>;

function publishable(count: number, total: number) {
	return count >= 5 && (count === total || total - count >= 5);
}

function distribution(
	incidents: PublicIncident[],
	groups: (incident: PublicIncident) => (string | undefined)[],
) {
	const counts = new Map<string | undefined, number>();
	const combinations = new Map<string, number>();
	for (const incident of incidents) {
		const labels = new Set(groups(incident));
		if (!labels.size) labels.add(undefined);
		// JSON arrays keep missing labels (null) distinct from any sector text.
		const key = JSON.stringify([...labels].sort());
		combinations.set(key, (combinations.get(key) ?? 0) + 1);
		for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
	}
	for (const count of combinations.values()) {
		if (count < 5) return null;
	}
	if (
		!counts.size ||
		Array.from(counts.values()).some(
			(count) => !publishable(count, incidents.length),
		)
	)
		return null;
	return Array.from(counts, ([label, count]) => ({
		label: label ?? "Sin información",
		count,
	})).sort(
		(a, b) => b.count - a.count || a.label.localeCompare(b.label, "es-CL"),
	);
}

function exactDay(
	timeline: PublicIncident["timeline"],
	kind: "occurrence" | "detection",
) {
	let day: string | undefined;
	for (const event of timeline) {
		if (event.kind !== kind) continue;
		if (event.disputed || !event.claims.length) return;
		for (const { date, approximate } of event.claims) {
			if (
				approximate ||
				!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
				(day && day !== date)
			)
				return;
			day = date;
		}
	}
	// The public schema already validates calendar dates. ISO days parse as UTC.
	if (day) return Date.parse(day) / 86_400_000;
}

function detectionTime(incidents: PublicIncident[]) {
	const days: number[] = [];
	for (const { timeline } of incidents) {
		const start = exactDay(timeline, "occurrence");
		const end = exactDay(timeline, "detection");
		if (start !== undefined && end !== undefined && end >= start)
			days.push(end - start);
	}
	const count = days.length;
	if (!publishable(count, incidents.length)) return null;
	days.sort((a, b) => a - b);
	const middle = Math.floor(count / 2);
	const median =
		count % 2 ? days[middle] : (days[middle - 1] + days[middle]) / 2;
	return { count, median };
}

export function statistics(registry: PublicRegistry) {
	const sectors = new Map(
		registry.organizations.map(({ id, sector }) => [id, labelKey(sector)]),
	);
	const current = new Map<string, PublicIncident>();
	for (const item of registry.incidents) {
		const previous = current.get(item.id);
		if (!previous || previous.publishedOn < item.publishedOn)
			current.set(item.id, item);
	}
	const incidents = Array.from(current.values());
	return {
		total: incidents.length,
		years:
			distribution(incidents, ({ publishedOn }) => [
				publishedOn.slice(0, 4),
			])?.sort((a, b) => b.label.localeCompare(a.label)) ?? null,
		sectors: distribution(incidents, ({ organizationIds }) =>
			organizationIds.map((id) => sectors.get(id)),
		),
		categories: distribution(incidents, ({ dataCategories }) =>
			dataCategories.map(({ category }) => categoryLabels[category]),
		),
		risks: distribution(incidents, ({ risk }) => [riskLabels[risk.level]]),
		detection: detectionTime(incidents),
	};
}
