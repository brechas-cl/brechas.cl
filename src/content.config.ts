import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import type { PublicGuide } from "./domain/guides";
import type { PublicRegistry } from "./domain/publication";
import { incidentSchema } from "./domain/schemas/incident";
import { organizationSchema } from "./domain/schemas/organization";
import { sourceSchema } from "./domain/schemas/source";
import { loadArchive } from "./registry/archive";

let snapshot: ReturnType<typeof loadArchive> | undefined;
function registry() {
	snapshot ??= loadArchive(new URL("../", import.meta.url));
	return snapshot;
}

export const collections = {
	edition: defineCollection({
		loader: () => [
			{
				id: "current",
				snapshot: registry().production ?? null,
				guides: registry().guides ?? [],
			},
		],
		schema: z.strictObject({
			id: z.literal("current"),
			snapshot: z.custom<PublicRegistry>().nullable(),
			guides: z.array(z.custom<PublicGuide>()),
		}),
	}),
	organizations: defineCollection({
		loader: () => registry().organizations,
		schema: organizationSchema,
	}),
	sources: defineCollection({
		loader: () => registry().sources,
		schema: sourceSchema,
	}),
	incidents: defineCollection({
		loader: () => registry().incidents,
		schema: incidentSchema,
	}),
};
