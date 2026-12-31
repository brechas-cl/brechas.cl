import { guideReviewDeadlines } from "../src/domain/guides.ts";
import collection from "../src/registry/guide-data.json" with { type: "json" };

const asOf = new Date().toISOString().slice(0, 10);
const reviews = guideReviewDeadlines(collection, asOf);

console.log(`Revisiones de guías al ${asOf} (UTC)`);
if (!reviews.length) console.log("No hay guías publicadas para revisar.");
for (const { path, status, daysLeft } of reviews) {
	const days = Math.abs(daysLeft);
	const interval = `${days} ${days === 1 ? "día" : "días"}`;
	if (status === "overdue") console.log(`${path} · Venció hace ${interval}`);
	else if (daysLeft === 0) console.log(`${path} · Vence hoy`);
	else if (status === "upcoming") console.log(`${path} · Vence en ${interval}`);
	else console.log(`${path} · Vigente`);
}
