import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { visit as visitJson } from "jsonc-parser";
import { themeScript } from "../components/theme-script.ts";
import type { PublicGuide } from "../domain/guides.ts";
import {
	type PublicRegistry,
	projectPublicRegistry,
} from "../domain/publication.ts";
import type { Registry } from "../domain/validation.ts";
import type { Archive } from "./archive.ts";
import { downloadFiles } from "./downloads.ts";
import { feedFiles } from "./feeds.ts";
import { situationId, suggestedGuides } from "./guides.ts";
import { visibleLogos } from "./logos.ts";
import {
	categoryLabels,
	labelOrganizations,
	proceedingLabels,
	responseLabels,
} from "./presentation.ts";
import { searchFiles } from "./search-files.ts";

const internalField =
	/\b(?:editorialReview|privacyReview|publicationDecision|publicCopy|documentVersion|reviewedOn|factsChecked|publicSourcesChecked|combinationRisk|authorizedBy|authorizedOn|withdrawnBy|withdrawnOn|otherScenario|unresolvedConflict|riskExplanation|ownerRole|backupRole|nextReviewOn|checkedOn)\b/;
const internalKey =
	/[{,]\s*["']?(?:reviewer|decision|revision|rationale|evidence|harm)["']?\s*:/;

const fields = new Set([
	"id",
	"name",
	"sector",
	"country",
	"title",
	"url",
	"publisher",
	"summary",
	"detail",
	"authority",
	"reason",
	"scope",
	"uncertainty",
	"recommendedActions",
	"riskExplanation",
	"explanation",
	"unresolvedConflict",
	"rationale",
	"reviewer",
	"authorizedBy",
	"withdrawnBy",
	"revision",
]);
const simple = /^(?:\p{L}+|\d+)$/u;
const categories = new Map<string, string>(
	Object.entries(categoryLabels).map(([key, label]) => [label, key]),
);

function maskCategory(text: string, marker: string) {
	const key = categories.get(marker);
	if (!key) return text;
	return text.replace(
		/(<(data|option)\b[^>]*\svalue="([a-z]+)"[^>]*>)([^<]+)<\/\2>/g,
		(match, open, tag, value, label) =>
			value === key && label.trim() === marker
				? `${open}\uFFFC</${tag}>`
				: match,
	);
}

function markers(snapshot: unknown) {
	const values = new Set<string>();
	function visit(value: unknown, key: string) {
		if (typeof value === "string" && fields.has(key)) {
			if ((key === "country" || key === "sector") && simple.test(value)) return;
			values.add(value);
		} else if (Array.isArray(value)) {
			for (const item of value) visit(item, key);
		} else if (value && typeof value === "object") {
			for (const [field, item] of Object.entries(value)) {
				if (key === "scope" && field === "name") continue;
				visit(item, field);
			}
		}
	}
	visit(snapshot, "");
	return values;
}

function routePath(path: string) {
	return new RegExp(`/${path}(?:/|(?:\\.html)?(?=["'?#<>\\s]|$))`);
}

const repository = "https://github.com/brechas-cl/brechas.cl";
const docs = `${repository}/blob/main/docs/`;
const contract = `${docs}contrato-datos.md`;
const license = "https://creativecommons.org/licenses/by/4.0/deed.es";
type PortalContext =
	| "directory"
	| "navigation"
	| "brechas"
	| "organizaciones"
	| "home"
	| "transparencia"
	| "missing"
	| "metodologia"
	| "datos"
	| "estadisticas";

function portalContexts(
	html: string,
	page: PortalContext,
	downloads: ReadonlySet<string>,
) {
	const current =
		page === "datos"
			? "page"
			: page === "estadisticas"
				? "location"
				: undefined;
	let navigation = true;
	let transparencyNav = true;
	let policyLink = page === "brechas" || page === "missing";
	let detail = page === "brechas" || page === "organizaciones";
	let badge = page === "datos";
	const alternates = new Set([
		'<link rel="alternate" type="application/rss+xml" title="brechas.cl · RSS" href="/rss.xml">',
		'<link rel="alternate" type="application/atom+xml" title="brechas.cl · Atom" href="/atom.xml">',
	]);
	const references = new Set<string>();
	if (page === "home") {
		references.add(repository);
		references.add(`${docs}fundamentos.md`);
	} else if (page === "transparencia") {
		references.add("https://github.com/brechas-cl/registro");
	} else if (page === "metodologia") {
		references.add(`${docs}fundamentos.md`);
		references.add(`${docs}repositorio.md#condiciones-de-apertura`);
		references.add(
			`${docs}registro.md#c%C3%B3mo-registrar-o-renovar-la-revisi%C3%B3n-editorial`,
		);
	}
	const links = new Set(
		page === "datos"
			? [contract, license, "/estadisticas/", ...downloads]
			: page === "estadisticas"
				? ["/datos/"]
				: [],
	);
	return html.replace(
		/<script\b[^>]*>.*?<\/script>|(<span class="badge" data-astro-cid-\w+>Contrato v1<\/span>)|(<a href="\/datos\/"(?: aria-current="(location|page)")? data-astro-cid-\w+>Datos<\/a>)|<a href="\/(brechas|organizaciones)\/" aria-current="location" data-astro-cid-\w+>(Brechas|Organizaciones)<\/a>|<[a-z][^>]*>/gis,
		(tag, version, nav, active, section, label) => {
			if (
				transparencyNav &&
				/^<a href="\/transparencia\/"( aria-current="page")? data-astro-cid-\w+>$/.test(
					tag,
				) &&
				tag.includes("aria-current") === (page === "transparencia")
			) {
				transparencyNav = false;
				return tag.replace("/transparencia/", "");
			}
			if (
				policyLink &&
				/^<a href="\/transparencia\/"( data-astro-cid-\w+)?>$/.test(tag)
			) {
				policyLink = false;
				return tag.replace("/transparencia/", "");
			}
			if (detail && section === page && label.toLowerCase() === page) {
				detail = false;
				return tag.replace('"location"', '""');
			}
			if (alternates.delete(tag)) return tag.replace('rel="alternate"', "");
			if (badge && version) {
				badge = false;
				return tag.replace("Contrato v1", "Contrato \uFFFC");
			}
			if (navigation && nav && active === current) {
				navigation = false;
				return tag.replace("/datos/", "").replace('"location"', '""');
			}
			if (references.size) {
				const anchor = /^<a href="([^"]+)"( data-astro-cid-\w+)?>$/.exec(tag);
				if (
					anchor &&
					Boolean(anchor[2]) ===
						(page === "home" || page === "transparencia") &&
					references.delete(anchor[1])
				)
					return tag.replace(anchor[1], "");
			}
			const link =
				/^<a href="([^"]+)"( download)? data-astro-cid-\w+="true" data-astro-cid-\w+>$/.exec(
					tag,
				);
			if (!link) return tag;
			const [, href, download] = link;
			return Boolean(download) === downloads.has(href) && links.delete(href)
				? tag.replace(href, "")
				: tag;
		},
	);
}

function idContexts(
	html: string,
	publicCategories: ReadonlySet<string>,
	levels: ReadonlySet<string>,
) {
	let inThemeSwitcher = false;
	return html.replace(
		/<script\b[^>]*>.*?<\/script>|<code>#\/[^\s<]+<\/code>|<\/[a-z][\w-]*>|<([a-z][\w-]*)\b[^>]*>/gis,
		(tag, element) => {
			if (/^<script\b/i.test(tag))
				return tag === `<script id="themeInit">${themeScript}</script>`
					? ""
					: tag;
			if (element === "details" || tag === "</details>")
				inThemeSwitcher = /^<details id="themeSwitcher" hidden\b/.test(tag);
			if (inThemeSwitcher && element === "button")
				tag = tag.replace(
					/^<button type="button" value="(?:light|dark|system)"(?=[ >])/,
					"<button",
				);
			if (/^<code>#\//i.test(tag)) return "";
			if (tag.startsWith("</")) return "</>";
			return tag.replace(
				/\s([\w-]+)=(["'])([a-z0-9]+)\2/gi,
				(attribute, name, _, value) => {
					if (
						/^\d+$/.test(value) &&
						/^(?:(?:svg|img|pattern|rect):(?:width|height)|pattern:[xy]|circle:(?:cx|cy|r)|rect:r?[xy]|line:[xy][12]|(?:svg|path):stroke-width|path:pathLength)$/.test(
							`${element}:${name}`,
						)
					)
						return "";
					if (
						/^(id|for|class|role|tabindex|aria-describedby|aria-labelledby)$/i.test(
							name,
						)
					)
						return "";
					switch (`${element}:${name}`) {
						case "input:type":
						case "button:type":
							return "";
						case "tr:data-categories":
						case "option:value":
						case "data:value":
							return publicCategories.has(value) ? "" : attribute;
						case "span:data-risk":
							return levels.has(value) ? "" : attribute;
						default:
							return attribute;
					}
				},
			);
		},
	);
}

function contains(text: string, marker: string, incidentId: boolean) {
	if (simple.test(marker)) {
		if (
			incidentId &&
			(routePath(marker).test(text) ||
				text.includes(`"${marker}"`) ||
				new RegExp(`(?:^|\\t)${marker}\\t|\\t${marker}$`, "m").test(text))
		)
			return true;
		return (
			text === marker ||
			text.startsWith(`${marker}.`) ||
			text.includes(`>${marker}<`) ||
			text.includes(`<title>${marker} | brechas.cl</`) ||
			text.includes(`/${marker}/`) ||
			new RegExp(`["']${marker}["'](?!\\s*:)`).test(text)
		);
	}
	if (/^[a-z0-9-]+$/.test(marker)) {
		return new RegExp(`(?<![\\w-])${marker}(?![\\w-])`).test(text);
	}
	return text.includes(marker);
}

function mentionsName(text: string, name: string) {
	const word = new RegExp(
		`(?<![\\p{L}\\p{N}_])${name}(?![\\p{L}\\p{N}_])`,
		"u",
	);
	let inData = false;
	function checkValues(json: string) {
		visitJson(json, {
			onLiteralValue(value) {
				if (typeof value === "string" && word.test(value)) inData = true;
			},
		});
	}
	if (/^\s*(?:\{|\[|")/.test(text)) checkValues(text);
	const html = text.replace(
		/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi,
		(_, tag, attributes, body) => {
			if (
				tag.toLowerCase() === "script" &&
				/\stype\s*=\s*(["']?)application\/ld\+json\1(?=\s|$)/i.test(attributes)
			)
				checkValues(body);
			return "";
		},
	);
	if (inData) return true;
	const metadata =
		/<meta\b[^>]*?\scontent\s*=\s*(?:(["'])(.*?)\1|([^\s"'`=<>]+))/gis;
	for (const [, , quoted, unquoted] of html.matchAll(metadata)) {
		if (word.test(quoted ?? unquoted)) return true;
	}
	const copy = /(?:<\/?[a-z][^>]*>|<!--.*?-->)([^<]*)/gis;
	for (const [, visible] of html.matchAll(copy)) {
		if (word.test(visible)) return true;
	}
	return false;
}

function serialized(value: string) {
	return JSON.stringify(value).slice(1, -1);
}

function authorityNames({ incidents }: Registry | PublicRegistry) {
	return incidents.flatMap(({ proceedings }) =>
		(proceedings ?? []).map(({ authority }) => authority),
	);
}

function omittedMarkers(registry: Registry, projected: PublicRegistry) {
	const omitted = new Map<string, Set<string>>();
	const published = markers(projected);
	for (const value of markers(registry)) {
		if (published.has(value)) continue;
		omitted.set(value, new Set());
		omitted.set(serialized(value), new Set());
	}

	function allowComplete(marker: string, values: string[]) {
		const matches = omitted.get(marker);
		if (!matches) return;
		for (const value of values) {
			if (!value.startsWith(marker)) continue;
			matches.add(value);
			const escaped = value.replaceAll("&", "&amp;");
			matches.add(escaped);
			const attribute = escaped.replaceAll('"', "&quot;");
			matches.add(attribute);
			matches.add(
				attribute
					.replaceAll("'", "&#39;")
					.replaceAll("<", "&lt;")
					.replaceAll(">", "&gt;"),
			);
			omitted.get(serialized(marker))?.add(serialized(value));
		}
	}
	const publicNames = labelOrganizations(projected.organizations).flatMap(
		({ name, displayName }) => [name, displayName],
	);
	const publicTitles = [...projected.sources, ...projected.incidents].map(
		({ title }) => title,
	);
	const publicUrls = projected.sources.map(({ url }) => url);
	const publicAuthorities = authorityNames(projected);
	for (const authority of authorityNames(registry))
		allowComplete(authority, publicAuthorities);
	for (const { name } of registry.organizations)
		allowComplete(name, publicNames);
	for (const { url, title } of registry.sources) {
		allowComplete(url, publicUrls);
		allowComplete(title, publicTitles);
	}
	for (const { publicCopy } of registry.incidents) {
		if (publicCopy) allowComplete(publicCopy.title, publicTitles);
	}
	return omitted;
}

type OutputOptions =
	| { requireOpenData?: false }
	| { requireOpenData: true; generatedAt: string; guides?: PublicGuide[] };

function guidePages(
	dist: string,
	guides: PublicGuide[],
	projected: PublicRegistry,
) {
	const pages = new Map<string, string[]>();
	if (!guides.length) return pages;
	const paths = guides.map(({ path }) => path);
	pages.set(dist, paths);
	pages.set(
		join(dist, "guias"),
		guides.flatMap(({ path, situations }) => [
			path,
			...situations.map(({ id }) => `${path}#${situationId(id)}`),
		]),
	);
	for (const guide of guides)
		pages.set(join(dist, guide.path.slice(0, -1)), guide.relatedPaths);
	for (const incident of projected.incidents) {
		pages.set(
			join(dist, "brechas", incident.id),
			suggestedGuides(incident, guides).map(({ path }) => path),
		);
	}
	return pages;
}

function guideContexts(
	html: string,
	directory: string,
	root: string,
	pages: Map<string, string[]>,
) {
	const destinations = new Set(pages.get(directory));
	const index = directory === root;
	const detail = dirname(directory) === root && pages.has(directory);
	let breadcrumb = detail;
	let navigation = true;
	return html.replace(/<script\b[^>]*>.*?<\/script>|<[a-z][^>]*>/gis, (tag) => {
		const match =
			/^<a (?:class="(panel|kicker)" )?href="(\/guias\/[^" ]*)"(?: aria-current="(location|page)")? data-astro-cid-\w+>$/.exec(
				tag,
			);
		if (!match) return tag;
		const [, style, href, current] = match;
		if (href === "/guias/") {
			if (
				navigation &&
				!style &&
				current === (detail ? "location" : index ? "page" : undefined)
			) {
				navigation = false;
				return tag.replace(href, "").replace('"location"', '""');
			}
			if (breadcrumb && style === "kicker" && !current) {
				breadcrumb = false;
				return tag.replace(href, "");
			}
		} else if (!current && style !== "kicker" && destinations.delete(href))
			return tag.replace(href, "");
		return tag;
	});
}

function withoutOwnIndexing(html: string, dist: string, path: string) {
	const page = relative(dist, path).replaceAll("\\", "/");
	const tag =
		page === "404.html"
			? '<meta name="robots" content="noindex">'
			: `<link rel="canonical" href="https://brechas.cl/${page.replace(/index\.html$/, "")}">`;
	return html.replace(tag, "");
}

function inspect(registry: Archive, dist: string, options: OutputOptions) {
	const { requireOpenData } = options;
	const projected = registry.production ?? projectPublicRegistry(registry);
	const guideRoot = join(dist, "guias");
	const guides = guidePages(
		dist,
		requireOpenData ? (options.guides ?? []) : [],
		projected,
	);
	const expected = new Map<string, string | Buffer>();
	if (requireOpenData) {
		for (const { id, bytes } of visibleLogos(projected))
			expected.set(join(dist, "logos", `${id}.webp`), bytes);
	}
	const dataRoot = join(dist, "data");
	const downloads = new Set<string>();
	if (requireOpenData) {
		for (const [file, body] of Object.entries(downloadFiles(projected))) {
			expected.set(join(dataRoot, "v1", file), body);
			downloads.add(`/data/v1/${file}`);
		}
		for (const [file, body] of Object.entries({
			...feedFiles(projected, options.generatedAt),
			...searchFiles(projected, options.guides ?? []),
		}))
			expected.set(join(dist, file), body);
	}
	function omittedIds(collection: "incidents" | "organizations") {
		const ids = new Set(registry[collection].map(({ id }) => id));
		for (const { id } of projected[collection]) ids.delete(id);
		return ids;
	}
	const incidents = omittedIds("incidents");
	const details = new Map<string, PortalContext>();
	for (const { id } of projected.incidents)
		details.set(join(dist, "brechas", id), "brechas");
	for (const { id } of projected.organizations)
		details.set(join(dist, "organizaciones", id), "organizaciones");
	const pendingPages = new Set(registry.production ? details.keys() : []);
	if (registry.production && guides.size) {
		pendingPages.add(guideRoot);
		for (const path of guides.keys()) {
			if (dirname(path) === guideRoot) pendingPages.add(path);
		}
	}
	const collections = [
		["brechas", incidents],
		["organizaciones", omittedIds("organizations")],
	] as const;
	const omittedRoutes = collections.flatMap(([path, ids]) =>
		Array.from(ids, (id) => ({
			route: routePath(`${path}/${id}`),
			relative: new RegExp(`\\shref=(["'])${path}/${id}/\\1`),
		})),
	);
	const citations = new Set<string>();
	for (const { url } of projected.sources) {
		if (new URL(url).origin === "https://brechas.cl") continue;
		if (
			!internalField.test(url) &&
			!omittedRoutes.some(({ route }) => route.test(url))
		)
			continue;
		citations.add(JSON.stringify(url));
		citations.add(
			`"${url.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`,
		);
	}
	const singleWordNames = new Set(
		[
			...registry.organizations.map(({ name }) => name),
			...authorityNames(registry),
		].filter((name) => /^\p{L}+$/u.test(name)),
	);
	const omitted = omittedMarkers(
		{
			organizations: registry.organizations,
			sources: registry.sources,
			incidents: registry.incidents,
		},
		projected,
	);
	const publicCategories = new Set<string>(
		projected.incidents.flatMap(({ dataCategories }) =>
			dataCategories.map(({ category }) => category),
		),
	);
	const levels = new Set<string>(
		projected.incidents.map(({ risk }) => risk.level),
	);
	const publicLabels = new Map<string, string>();
	for (const { responses, proceedings } of projected.incidents) {
		for (const { kind } of responses)
			publicLabels.set(kind, responseLabels[kind]);
		for (const action of proceedings ?? []) {
			const { kind, status } = proceedingLabels(action);
			publicLabels.set(kind.value, kind.label);
			publicLabels.set(status.value, status.label);
		}
	}
	function check(
		text: string,
		pageDirectory?: string,
		context?: PortalContext,
	) {
		if (pageDirectory && publicLabels.size) {
			text = text.replace(
				/<data value="([a-z_]+(?::[a-z_]+)?)"( data-astro-cid-\w+)?>([^<]+)<\/data>/g,
				(match, value, scope, label) =>
					publicLabels.get(value) === label
						? `<data${scope ?? ""}>\uFFFC</data>`
						: match,
			);
		}
		let links = text;
		for (const citation of citations) links = links.replaceAll(citation, '""');
		if (internalField.test(links) || internalKey.test(text)) {
			throw new Error("Unsafe static output");
		}
		if (
			omittedRoutes.some(
				({ route, relative }) =>
					route.test(links) || (pageDirectory === dist && relative.test(links)),
			)
		)
			throw new Error("Unsafe static output");
		if (context && context !== "directory" && omitted.size) {
			if (pageDirectory && guides.size)
				links = guideContexts(links, pageDirectory, guideRoot, guides);
			links = portalContexts(links, context, downloads);
		}
		for (const [marker, overlaps] of omitted) {
			if (!text.includes(marker)) continue;
			const isId = collections.some(([, ids]) => ids.has(marker));
			if (context === "directory" && isId && marker === text) continue;
			let candidate = maskCategory(isId ? links : text, marker);
			for (const complete of overlaps)
				candidate = candidate.replaceAll(complete, "\uFFFC");
			if (pageDirectory && isId && simple.test(marker))
				candidate = idContexts(candidate, publicCategories, levels);
			if (
				contains(candidate, marker, incidents.has(marker)) ||
				(singleWordNames.has(marker) && mentionsName(candidate, marker))
			)
				throw new Error("Unsafe static output");
		}
	}
	let files = 0;
	function scan(directory: string) {
		const ids = collections.find(
			([path]) => directory === join(dist, path),
		)?.[1];
		for (const file of readdirSync(directory, { withFileTypes: true })) {
			if (
				ids?.has(
					file.isFile() && file.name !== "index.html"
						? basename(file.name, ".html")
						: file.name,
				)
			)
				throw new Error("Unsafe static output");
			const path = join(directory, file.name);
			if (registry.production) {
				const index = file.name === "index.html" && file.isFile();
				if (path === guideRoot && (!guides.size || !file.isDirectory()))
					throw new Error("Unexpected guide index");
				if (
					directory === guideRoot &&
					!index &&
					!(file.isDirectory() && guides.has(path))
				)
					throw new Error("Unexpected guide route");
				if (directory === guideRoot || dirname(directory) === guideRoot) {
					if (index) pendingPages.delete(directory);
					else if (directory !== guideRoot)
						throw new Error("Unexpected guide file");
				}
				if (ids && !index && !(file.isDirectory() && details.has(path)))
					throw new Error("Unexpected detail route");
				if (details.has(directory)) {
					if (!index) throw new Error("Unexpected detail file");
					pendingPages.delete(directory);
				}
			}
			const body = expected.get(path);
			if (body !== undefined) {
				if (!file.isFile() || !readFileSync(path).equals(Buffer.from(body)))
					throw new Error("Unexpected public data");
				expected.delete(path);
				files++;
				continue;
			}
			if (/\.webp$/i.test(file.name) || directory === join(dist, "logos"))
				throw new Error("Unexpected logo");
			if (file.name === "404.html") {
				if (directory !== dist || !file.isFile())
					throw new Error("Unsafe static output");
			} else if (
				requireOpenData &&
				(directory === dataRoot || directory === join(dataRoot, "v1"))
			) {
				if (directory !== dataRoot || file.name !== "v1" || !file.isDirectory())
					throw new Error("Unexpected download");
			} else if (!requireOpenData || path !== dataRoot) {
				const guideDirectory =
					file.isDirectory() &&
					guides.has(path) &&
					(path === guideRoot || directory === guideRoot);
				const portalDirectory =
					requireOpenData &&
					directory === dist &&
					file.isDirectory() &&
					["datos", "estadisticas", "transparencia"].includes(file.name);
				check(
					file.name,
					undefined,
					portalDirectory || guideDirectory ? "directory" : undefined,
				);
			}
			if (file.isDirectory()) scan(path);
			else if (file.isFile()) {
				if (file.name.endsWith(".woff2")) {
					const match =
						/^(dm-sans-(?:latin|latin-ext|extra)-wght-normal)\.[\w-]+\.woff2$/.exec(
							file.name,
						);
					if (!match || directory !== join(dist, "_astro"))
						throw new Error("Unexpected font");
					const source = import.meta.resolve(
						`@fontsource-variable/dm-sans/files/${match[1]}.woff2`,
					);
					if (!readFileSync(path).equals(readFileSync(new URL(source))))
						throw new Error("Unexpected font");
					continue;
				}
				const source = readFileSync(path, "utf8");
				const text = file.name.endsWith(".html")
					? withoutOwnIndexing(source, dist, path)
					: source;
				const pageDirectory = /\.(?:html|svg)$/.test(file.name)
					? directory
					: undefined;
				let context: PortalContext | undefined;
				if (requireOpenData && directory === dist && file.name === "404.html")
					context = "missing";
				if (requireOpenData && file.name === "index.html") {
					context =
						directory === dist
							? "home"
							: (details.get(directory) ?? "navigation");
					for (const section of [
						"datos",
						"estadisticas",
						"metodologia",
						"transparencia",
					] as const) {
						if (directory === join(dist, section)) context = section;
					}
				}
				check(text, pageDirectory, context);
				const decoded = text
					.replace(/\\u003[cC]/g, "<")
					.replaceAll("&quot;", '"')
					.replaceAll("&#39;", "'")
					.replaceAll("&lt;", "<")
					.replaceAll("&gt;", ">")
					.replaceAll("&amp;", "&");
				if (decoded !== text) check(decoded, pageDirectory, context);
				files++;
			} else throw new Error("Unexpected output type");
		}
	}
	if (lstatSync(dist).isDirectory()) scan(dist);
	if (!files || expected.size || pendingPages.size)
		throw new Error("Missing output");
}

export function assertPublicOutput(
	registry: Archive,
	dist: string,
	options: OutputOptions = {},
) {
	try {
		inspect(registry, dist, options);
	} catch {
		throw new Error("Unsafe static output");
	}
}
