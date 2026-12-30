import type { PublicGuide } from "../domain/guides.ts";
import type { PublicRegistry } from "../domain/publication.ts";

const home = "https://brechas.cl";
const sections = [
	"/",
	"/brechas/",
	"/organizaciones/",
	"/datos/",
	"/estadisticas/",
	"/metodologia/",
	"/transparencia/",
	"/proyecto/",
];

export function searchFiles(
	{ incidents, organizations }: PublicRegistry,
	guides: PublicGuide[],
): Record<string, string> {
	const pages = [
		...sections.map((path) => ({ path, lastmod: "" })),
		...(guides.length ? [{ path: "/guias/", lastmod: "" }] : []),
		...guides.map(({ path }) => ({ path, lastmod: "" })),
		...organizations.map(({ id }) => ({
			path: `/organizaciones/${id}/`,
			lastmod: "",
		})),
		...incidents.map(({ id, publishedOn }) => ({
			path: `/brechas/${id}/`,
			lastmod: `<lastmod>${publishedOn}</lastmod>`,
		})),
	];
	return {
		"robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${home}/sitemap.xml\n`,
		"sitemap.xml": [
			'<?xml version="1.0" encoding="UTF-8"?>',
			'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
			...pages.map(
				({ path, lastmod }) =>
					`  <url><loc>${home}${path}</loc>${lastmod}</url>`,
			),
			"</urlset>",
			"",
		].join("\n"),
	};
}
