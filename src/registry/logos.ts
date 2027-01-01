import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "astro/zod";
import type { PublicRegistry } from "../domain/publication.ts";

const licenses = {
	"CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
	"CC BY 3.0 CL": "https://creativecommons.org/licenses/by/3.0/cl/",
};
const text = z
	.string()
	.trim()
	.min(1)
	.regex(/^[\p{L}\p{N} ,.:()×-]+$/u);
const metadata = z.strictObject({
	title: text,
	author: text,
	source: z
		.string()
		.regex(
			/^https:\/\/commons\.wikimedia\.org\/wiki\/File:[A-Za-z0-9_-]+\.(svg|png)$/,
		),
	license: z.enum(["CC BY-SA 4.0", "CC BY 3.0 CL"]),
	changes: text,
	sha256: z.string().regex(/^[a-f0-9]{64}$/),
});

export function readLogos(
	directory = "src/assets/logos",
	visible?: ReadonlySet<string>,
) {
	const files = readdirSync(directory, { withFileTypes: true });
	const ids = new Set<string>();
	for (const file of files) {
		if (file.isFile() && file.name === "LICENSE.md") continue;
		const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.(webp|license\.json)$/.exec(
			file.name,
		);
		if (!file.isFile() || !match) throw new Error("Unexpected logo file");
		if (!visible || visible.has(match[1])) ids.add(match[1]);
	}
	return [...ids].sort().map((id) => {
		const credit = metadata.parse(
			JSON.parse(readFileSync(join(directory, `${id}.license.json`), "utf8")),
		);
		const bytes = readFileSync(join(directory, `${id}.webp`));
		const flags = bytes.readUInt32LE(21);
		if (
			bytes.toString("latin1", 0, 4) !== "RIFF" ||
			bytes.readUInt32LE(4) !== bytes.length - 8 ||
			bytes.toString("latin1", 8, 16) !== "WEBPVP8L" ||
			bytes[20] !== 47 ||
			flags !== (255 | (255 << 14) | (1 << 28)) ||
			createHash("sha256").update(bytes).digest("hex") !== credit.sha256
		)
			throw new Error(`Invalid logo: ${id}`);
		return { id, ...credit, url: licenses[credit.license], bytes };
	});
}

export function visibleLogos({
	incidents,
	organizations,
}: Pick<PublicRegistry, "incidents" | "organizations">) {
	const ids = new Set(
		incidents.flatMap(({ organizationIds }) =>
			organizationIds.length === 1 ? organizationIds : [],
		),
	);
	const visible = new Set(
		organizations
			.filter(({ id, ownership }) => ownership === "public" && ids.has(id))
			.map(({ id }) => id),
	);
	return readLogos(undefined, visible);
}
