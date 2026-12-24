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
			return !url?.username && !url?.password;
		}, "Source URLs must not contain credentials"),
	publishedOn: z.iso.date(),
	kind: z.enum(["original", "secondary", "information_request"]),
});

export type Source = z.infer<typeof sourceSchema>;
