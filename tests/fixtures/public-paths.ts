// Only copied into a disposable build, to exercise paths as well as payloads.
import type { APIRoute } from "astro";
import { getPublicRegistry } from "../../src/registry/public";

export async function getStaticPaths() {
	const { incidents } = await getPublicRegistry();
	return incidents.map(({ id, title }) => ({
		params: { probe: id },
		props: { title },
	}));
}

export const GET: APIRoute = ({ props }) => new Response(props.title);
