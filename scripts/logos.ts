import { readFileSync, writeFileSync } from "node:fs";
import { readLogos } from "../src/registry/logos.ts";

const path = "src/assets/logos/LICENSE.md";
const rows = readLogos().map(
	({ id, title, author, source, license, url, changes }) =>
		`- [${title}](${source}), de ${author}. [${license}](${url}). ${changes} [WebP](${id}.webp) · [Metadatos](${id}.license.json)`,
);
const markdown = `# Licencias de los logos y escudos

Estos recursos de Wikimedia Commons identifican a las instituciones sin implicar su respaldo. Las marcas pertenecen a sus titulares. Las representaciones heráldicas pueden diferir de las versiones institucionales.

Cada adaptación conserva la licencia indicada. CC BY-SA exige compartir las adaptaciones bajo la misma licencia o una compatible.

${rows.join("\n")}
`;
if (process.argv.includes("--write")) writeFileSync(path, markdown);
else if (readFileSync(path, "utf8") !== markdown)
	throw new Error("Run node scripts/logos.ts --write");
