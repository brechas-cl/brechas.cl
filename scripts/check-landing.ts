import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkLinks } from "./check-links.ts";

const assets = new Set([
	"_headers",
	"dm-sans-OFL.txt",
	"favicon.svg",
	"huella-digital.svg",
	"lucide-LICENSE.txt",
]);
const generated =
	/^_astro\/(?:dm-sans-(?:extra|latin|latin-ext)-wght-normal\.[\w-]+\.woff2|huella-(?:animada|de-alerta)\.[\w-]+\.svg|index\.[\w-]+\.css)$/;

export function checkLanding(directory: string) {
	for (const entry of readdirSync(directory, {
		recursive: true,
		withFileTypes: true,
	})) {
		const path = join(entry.parentPath, entry.name);
		const name = relative(directory, path).split(sep).join("/");
		if (entry.isDirectory() && name === "_astro") continue;
		if (
			!entry.isFile() ||
			(name !== "index.html" && !assets.has(name) && !generated.test(name))
		)
			throw new Error("Unexpected landing asset");
	}
	for (const file of assets) {
		const expected = readFileSync(join("public", file));
		if (!readFileSync(join(directory, file)).equals(expected))
			throw new Error("Invalid landing asset");
	}
	const html = readFileSync(join(directory, "index.html"), "utf8");
	if (
		!html.includes("En preparación") ||
		!html.includes('href="https://github.com/brechas-cl/brechas.cl"') ||
		!html.includes('href="https://github.com/brechas-cl/registro"') ||
		checkLinks(directory).errors.length
	)
		throw new Error("Invalid landing page");
}

if (import.meta.main) checkLanding("landing/dist");
