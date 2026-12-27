import type { APIRoute } from "astro";
import { feedFiles } from "../registry/feeds.ts";
import { getPublicRegistry } from "../registry/public.ts";

export const prerender = true;

export const GET: APIRoute = async () =>
	new Response(feedFiles(await getPublicRegistry())["atom.xml"], {
		headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
	});
