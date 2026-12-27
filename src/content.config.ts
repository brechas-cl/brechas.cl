import { defineCollection } from "astro:content";
import { incidentSchema } from "./domain/schemas/incident";
import { organizationSchema } from "./domain/schemas/organization";
import { sourceSchema } from "./domain/schemas/source";
import { loadArchive } from "./registry/archive";

// Validate inside the loaders, before Astro indexes entries by ID. Every
// collection in this build must use the same complete snapshot.
let snapshot: ReturnType<typeof loadArchive> | undefined;
function registry() {
	snapshot ??= loadArchive(new URL("../", import.meta.url));
	return snapshot;
}

export const collections = {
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
