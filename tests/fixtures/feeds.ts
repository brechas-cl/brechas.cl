import type { Incident } from "../../src/domain/schemas/incident.ts";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./registry.ts";

export const xmlTitle = {
	raw: "Árbol 🛰️ & <ficticio> \"cita\" 'texto' ]]>\t\n\r\u0000\u000B\uD800\uFFFE\uFFFF",
	escaped:
		"Árbol 🛰️ &amp; &lt;ficticio&gt; &quot;cita&quot; &apos;texto&apos; ]]&gt;\t\n&#xD;",
};

const change = {
	date: "2026-01-23",
	kind: "correction",
	reason: "Synthetic correction reason omitted from feeds.",
	scope: "Synthetic correction scope omitted from feeds.",
} as const;

const revisionDay = "2026-01-24";

export const original = syntheticAuthorization(
	{ ...incident, publicCopy },
	registry,
);

export const correction = syntheticAuthorization(
	{
		...incident,
		changes: [change, { ...change, date: "2026-01-22", kind: "update" }],
		publicCopy: {
			...publicCopy,
			title: xmlTitle.raw,
			publishedOn: revisionDay,
		},
	},
	registry,
);

export const update = syntheticAuthorization(
	{
		...incident,
		id: "synthetic-account-update",
		changes: [{ ...change, kind: "update" }],
		publicCopy: {
			...publicCopy,
			title: "Synthetic updated account notice",
			publishedOn: revisionDay,
		},
	},
	registry,
);

export const sameDayKinds = syntheticAuthorization(
	{
		...correction,
		changes: [{ ...change, kind: "update" }, change, change],
	},
	registry,
);

export const pending = { ...incident, id: "synthetic-pending", publicCopy };

export const withdrawn: Incident = {
	...correction,
	publicationDecision: {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-25",
		rationale: "Synthetic withdrawal from both feeds.",
		revision: correction.publicationDecision.revision,
	},
};

export const omittedCopy = [
	incident.summary,
	publicCopy.title,
	publicCopy.uncertainty,
	publicCopy.recommendedActions[0],
	change.reason,
	change.scope,
	pending.id,
	registry.organizations[0].id,
	registry.sources[0].url,
];
