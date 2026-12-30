export default {
	async fetch(request, env) {
		const headers = {
			"X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet, noimageindex",
			"Cache-Control": "private, no-store, no-transform",
		};
		if (request.headers.get("Authorization") !== env.PASS)
			return new Response(null, { status: 403, headers });
		const cache = caches.default;
		if (request.method === "DELETE") {
			const removed = await cache.delete(request.url);
			return new Response(null, { status: removed ? 204 : 404, headers });
		}
		if (!env.ASSETS) return new Response(null, { status: 503, headers });
		if (request.method === "PUT") {
			const { body } = await env.ASSETS.fetch(request.url);
			await cache.put(
				request.url,
				new Response(body, { headers: { "Cache-Control": "max-age=600" } }),
			);
			return new Response(null, { status: 204, headers });
		}
		const stale = await cache.match(request.url);
		if (stale) return new Response(stale.body, { headers });
		const asset = await env.ASSETS.fetch(request);
		const response = new Response(asset.body, asset);
		response.headers.set("X-Robots-Tag", headers["X-Robots-Tag"]);
		return response;
	},
};
