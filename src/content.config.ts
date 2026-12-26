import { defineCollection } from "astro:content";
import { incidentSchema } from "./domain/schemas/incident";
import { organizationSchema } from "./domain/schemas/organization";
import { sourceSchema } from "./domain/schemas/source";
import { loadRegistry } from "./registry/load";

// Validate inside the loaders, before Astro indexes entries by ID. Every
// collection in this build must use the same complete snapshot.
let snapshot: ReturnType<typeof loadRegistry> | undefined;
function registry() {
	snapshot ??= loadRegistry(
		new URL("./content/registry.json", import.meta.url),
	);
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
