import type { APIRoute } from "astro";
import { feedFiles } from "../registry/feeds.ts";
import { getPublicRegistry } from "../registry/public.ts";

export const prerender = true;

export const GET: APIRoute = async () =>
	new Response(feedFiles(await getPublicRegistry())["rss.xml"], {
		headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
	});
