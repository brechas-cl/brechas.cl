import {
	type PublicRegistry,
	projectPublicRegistry,
} from "../domain/publication";
import { getRegistry } from "./build";

export type {
	PublicIncident,
	PublicOrganization,
	PublicRegistry,
	PublicRisk,
	PublicSource,
} from "../domain/publication";

// Build-only entry point for every public use, including paths and metadata.
export async function getPublicRegistry(): Promise<PublicRegistry> {
	return projectPublicRegistry(await getRegistry());
}
