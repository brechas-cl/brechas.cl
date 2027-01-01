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

async function edition() {
	const current = await getEntry("edition", "current");
	if (!current) throw new Error("Missing edition");
	return current.data;
}

export async function getPublicGuides() {
	return (await edition()).guides;
}

export async function getPublicRegistry(): Promise<PublicRegistry> {
	const { snapshot } = await edition();
	if (snapshot) return snapshot;
	return projectPublicRegistry(await getRegistry());
}

export function getPublicTransparency(): PublicTransparency {
	return { notices: [], indicator: null };
}
