import type { APIRoute } from "astro";
import { downloadFiles } from "../../../registry/downloads.ts";
import { getPublicRegistry } from "../../../registry/public.ts";

export async function getStaticPaths() {
	const files = downloadFiles(await getPublicRegistry());
	return Object.entries(files).map(([file, body]) => ({
		params: { file },
		props: { body },
	}));
}

export const GET: APIRoute = ({ params, props }) => {
	const type =
		params.file === "incidents.csv" ? "text/csv" : "application/json";
	return new Response(props.body, {
		headers: { "Content-Type": `${type}; charset=utf-8` },
	});
};
