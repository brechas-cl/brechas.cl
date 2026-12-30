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
			const asset = await env.ASSETS.fetch(request.url);
			const entry = new Response(asset.body, asset);
			entry.headers.set(
				"X-Original-Cache-Control",
				asset.headers.get("Cache-Control"),
			);
			entry.headers.set("Cache-Control", "max-age=600");
			await cache.put(request.url, entry);
			return new Response(null, { status: 204, headers });
		}
		const cached = await cache.match(request.url);
		const asset = cached ?? (await env.ASSETS.fetch(request));
		const response = new Response(asset.body, asset);
		if (cached) {
			response.headers.set(
				"Cache-Control",
				cached.headers.get("X-Original-Cache-Control"),
			);
			response.headers.delete("X-Original-Cache-Control");
			response.headers.set("X-Test-Cache", "HIT");
		}
		response.headers.set("X-Robots-Tag", headers["X-Robots-Tag"]);
		return response;
	},
};
