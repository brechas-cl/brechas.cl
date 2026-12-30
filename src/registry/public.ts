import { getEntry } from "astro:content";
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

export async function getPublicRegistry(): Promise<PublicRegistry> {
	const current = await getEntry("edition", "current");
	if (!current) throw new Error("Missing edition");
	if (current.data.snapshot) return current.data.snapshot;
	return projectPublicRegistry(await getRegistry());
}

export function getPublicTransparency(): PublicTransparency {
	return { notices: [], indicator: null };
}
