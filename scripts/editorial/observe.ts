import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { downloadFiles } from "../../src/registry/downloads.ts";
import { feedFiles } from "../../src/registry/feeds.ts";
import { labelOrganizations } from "../../src/registry/presentation.ts";
import { searchFiles } from "../../src/registry/search-files.ts";
import { decodeExchange, type Exchange } from "./exchange.ts";
import { createRenderer } from "./render.ts";

function requireMatch(condition: boolean) {
	if (!condition) throw new Error("Invalid artifact");
}

function plain(html: string) {
	return html
		.replace(/<[^>]+>/g, "")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&amp;", "&")
		.replace(/\s+/g, " ")
		.trim();
}

function checkHistory(
	html: string,
	{ notices, indicator }: Exchange["transparency"],
) {
	const labels = {
		publication: "Publicación",
		correction: "Corrección",
		update: "Actualización",
		withdrawal: "Retiro definitivo",
		republication: "Republicación",
	};
	const formatter = new Intl.DateTimeFormat("es-CL", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
	const history = [
		...html.matchAll(
			/<section [^>]*aria-labelledby="publicHistory"[^>]*>(.*?)<\/section>/gs,
		),
	];
	requireMatch(history.length === 1);
	const ordered = notices.toSorted((a, b) => b.month.localeCompare(a.month));
	const times = [...history[0][1].matchAll(/<time\b[^>]* datetime="([^"]+)"/g)];
	requireMatch(
		times.length === ordered.length &&
			ordered.every(({ month }, i) => times[i][1] === month),
	);
	const expected = ordered.map(
		({ kind, month }) =>
			`${labels[kind]} · ${formatter.format(new Date(`${month}-01`))}`,
	);
	const balance = indicator
		? `Balance de ${indicator.period}: ${indicator.total} fichas con cambios editoriales.`
		: "Sin un balance público no se puede determinar cuántas fichas cambiaron.";
	const list =
		expected.join(" ") ||
		"No hay constancias públicas de cambios individuales.";
	requireMatch(
		plain(history[0][1].replaceAll("</", " </")) ===
			`Historial público ${list} ${balance}`,
	);
}

function pagesFor({ registry, transparency }: Exchange) {
	const pages = new Map<string, (html: string) => void>();
	function page(
		path: string,
		links: string[] = [],
		title?: string,
		summary?: string,
	) {
		requireMatch(!pages.has(path));
		pages.set(path, (html) => {
			const headings = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)];
			requireMatch(headings.length === 1);
			if (title)
				requireMatch(
					plain(headings[0][1]) === title.replace(/\s+/g, " ").trim(),
				);
			if (summary) {
				const leads = [...html.matchAll(/<p class="lead"[^>]*>(.*?)<\/p>/gs)];
				requireMatch(
					leads.length === 1 &&
						plain(leads[0][1]) === summary.replace(/\s+/g, " ").trim(),
				);
			}
			const remaining = new Set(links);
			requireMatch(remaining.size === links.length);
			for (const [, href] of html.matchAll(
				/\shref=["'](\/(?:brechas|organizaciones)\/[^"']+)["']/g,
			)) {
				requireMatch(remaining.delete(href));
			}
			requireMatch(!remaining.size);
			if (path === "transparencia/index.html") checkHistory(html, transparency);
		});
	}
	const { incidents, organizations } = registry;
	const incidentLink = ({ id }: { id: string }) => `/brechas/${id}/`;
	const organizationLink = (id: string) => `/organizaciones/${id}/`;
	page("index.html", incidents.slice(0, 3).map(incidentLink));
	page("404.html");
	for (const section of [
		"datos",
		"estadisticas",
		"metodologia",
		"proyecto",
		"transparencia",
	])
		page(`${section}/index.html`);
	page("brechas/index.html", incidents.map(incidentLink));
	page(
		"organizaciones/index.html",
		organizations.map(({ id }) => organizationLink(id)),
	);
	for (const incident of incidents) {
		page(
			`brechas/${incident.id}/index.html`,
			incident.organizationIds.map(organizationLink),
			incident.title,
			incident.summary,
		);
	}
	for (const { id, displayName } of labelOrganizations(organizations)) {
		page(
			`organizaciones/${id}/index.html`,
			incidents
				.filter(({ organizationIds }) => organizationIds.includes(id))
				.map(incidentLink),
			displayName,
		);
	}
	return pages;
}

function inspect(dist: string, exchange: Exchange, generatedAt: string) {
	const pages = pagesFor(exchange);
	const data = new Map(
		Object.entries({
			...feedFiles(exchange.registry, generatedAt),
			...searchFiles(exchange.registry, []),
		}),
	);
	data.set(
		"_headers",
		readFileSync(new URL("../../public/_headers", import.meta.url), "utf8"),
	);
	for (const [file, body] of Object.entries(downloadFiles(exchange.registry))) {
		data.set(`data/v1/${file}`, body);
	}
	const directories = new Set(["_astro"]);
	for (const path of [...pages.keys(), ...data.keys()]) {
		for (const match of path.matchAll(/\//g))
			directories.add(path.slice(0, match.index));
	}
	const assets = new Set([
		"favicon.svg",
		"huella-digital.svg",
		"dm-sans-OFL.txt",
		"lucide-LICENSE.txt",
	]);
	const hash = createHash("sha256");
	const references = new Set<string>();
	const compiled = new Set<string>();
	function scan(directory: string, prefix: string) {
		for (const name of readdirSync(directory).sort()) {
			const path = join(directory, name);
			const relative = prefix + name;
			const stat = lstatSync(path);
			if (stat.isDirectory()) {
				requireMatch(directories.delete(relative));
				scan(path, `${relative}/`);
				continue;
			}
			requireMatch(stat.isFile() && stat.nlink === 1);
			const bytes = readFileSync(path);
			const page = pages.get(relative);
			const body = data.get(relative);
			if (page) {
				const html = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
				page(html);
				for (const [, asset] of html.matchAll(
					/\s(?:href|src)="\/(_astro\/[^"?#]+)/g,
				))
					references.add(asset);
				pages.delete(relative);
			} else if (body !== undefined) {
				requireMatch(bytes.equals(Buffer.from(body)));
				data.delete(relative);
			} else {
				if (prefix === "_astro/") {
					compiled.add(relative);
					if (name.endsWith(".css")) {
						for (const [, file] of bytes
							.toString()
							.matchAll(/url\(["']?\/_astro\/([\w.-]+)/g))
							references.add(`_astro/${file}`);
					}
				}
				requireMatch(
					assets.delete(relative) ||
						/^_astro\/[\w.-]+\.(css|js|svg|woff2)$/.test(relative),
				);
			}
			hash.update(`${Buffer.byteLength(relative)}:`).update(relative);
			hash.update(`${bytes.length}:`).update(bytes);
		}
	}
	const root = resolve(dist);
	requireMatch(lstatSync(root).isDirectory());
	scan(root, "");
	requireMatch(compiled.size > 0 && references.isSubsetOf(compiled));
	requireMatch(!pages.size && !data.size && !assets.size && !directories.size);
	return hash.digest("hex");
}

export function measureArtifact(
	dist: string,
	text: string,
	generatedAt: string,
): string {
	try {
		return inspect(dist, decodeExchange(text, generatedAt), generatedAt);
	} catch {
		throw new Error("Invalid artifact");
	}
}

export function createInspection(text: string, generatedAt: string) {
	const clean = createRenderer();
	try {
		const { dist } = clean.render(text, generatedAt);
		const reference = measureArtifact(dist, text, generatedAt);
		return (path: string) => {
			const measured = measureArtifact(path, text, generatedAt);
			requireMatch(measured === reference);
			return measured;
		};
	} finally {
		clean.dispose();
	}
}
