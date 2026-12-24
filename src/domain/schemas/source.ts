import { z } from "astro/zod";
import { id, text } from "./common";

export const sourceSchema = z.strictObject({
	id,
	title: text,
	publisher: text,
	url: z
		.url({ protocol: /^https?$/, hostname: z.regexes.domain })
		.refine((value) => {
			const url = URL.parse(value);
			if (!url || url.username || url.password) return false;
			const fragment = new URLSearchParams(url.hash.slice(1));
			return [...url.searchParams.keys(), ...fragment.keys()].every(
				(key) =>
					!/^(?:(?:access_|refresh_|id_)?token|password|api[_-]?key)$/i.test(
						key,
					),
			);
		}, "Source URLs must not contain credentials"),
	publishedOn: z.iso.date(),
	kind: z.enum(["original", "secondary", "information_request"]),
});

export type Source = z.infer<typeof sourceSchema>;
