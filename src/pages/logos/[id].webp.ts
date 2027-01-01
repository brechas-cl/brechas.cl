import type { APIRoute } from "astro";
import { visibleLogos } from "../../registry/logos";
import { getPublicRegistry } from "../../registry/public";

export async function getStaticPaths() {
	return visibleLogos(await getPublicRegistry()).map(({ id, bytes }) => ({
		params: { id },
		props: { bytes },
	}));
}

export const GET: APIRoute = ({ props }) =>
	new Response(props.bytes, { headers: { "Content-Type": "image/webp" } });
