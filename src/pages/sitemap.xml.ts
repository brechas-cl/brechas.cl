import type { APIRoute } from "astro";
import { getPublicGuides, getPublicRegistry } from "../registry/public.ts";
import { searchFiles } from "../registry/search-files.ts";

export const prerender = true;

export const GET: APIRoute = async () =>
	new Response(
		searchFiles(await getPublicRegistry(), await getPublicGuides())[
			"sitemap.xml"
		],
		{ headers: { "Content-Type": "application/xml; charset=utf-8" } },
	);
