import type { APIRoute } from "astro";
import { getPublicGuides } from "../registry/guides.ts";
import { getPublicRegistry } from "../registry/public.ts";
import { searchFiles } from "../registry/search-files.ts";

export const prerender = true;

export const GET: APIRoute = async () =>
	new Response(
		searchFiles(await getPublicRegistry(), getPublicGuides())["robots.txt"],
		{ headers: { "Content-Type": "text/plain; charset=utf-8" } },
	);
