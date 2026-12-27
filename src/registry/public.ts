import type { PublicTransparency } from "../domain/disclosure";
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

// Archive v1 only admits an empty history. Never derive withdrawals from
// missing incidents or infer permission to disclose from a public copy.
export function getPublicTransparency(): PublicTransparency {
	return { notices: [], indicator: null };
}
