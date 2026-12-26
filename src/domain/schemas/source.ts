import { z } from "astro/zod";
import { id, text } from "./common.ts";

const accessParameter =
	/^(?:auth|authorization|bearer|samlresponse|password|passwd|pwd|x?apikey|authkey|secret|clientsecret|session|sessionid|jsessionid|phpsessid)$/i;
const tokenParameter =
	/^(?:access|refresh|id|x?auth|session|oauth|api|private)?token$/i;
const signatureParameter =
	/^(?:sig|signature|x(?:amz|goog)(?:signature|credential|securitytoken))$/i;

function hasAccessParameter(fields: string): boolean {
	const params = new URLSearchParams(fields.replaceAll(";", "&"));
	// URLSearchParams decodes percent escapes in names, including separators.
	for (const key of params.keys()) {
		const name = key.replace(/[-_]/g, "");
		if (
			accessParameter.test(name) ||
			tokenParameter.test(name) ||
			signatureParameter.test(name)
		) {
			return true;
		}
	}
	return false;
}

export const sourceSchema = z.strictObject({
	id,
	title: text,
	publisher: text,
	url: z
		.url({ protocol: /^https?$/, hostname: z.regexes.domain })
		.refine((value) => {
			const url = URL.parse(value);
			if (!url || url.username || url.password) return false;
			// A browser resolves /../ before exposing pathname, but the original
			// citation may still contain a session parameter in a removed segment.
			const [rawPath] = value.split(/[?#]/, 1);
			return (
				!hasAccessParameter(rawPath.replace(/[\t\n\r]/g, "")) &&
				!hasAccessParameter(url.search) &&
				!hasAccessParameter(url.hash.slice(1).replaceAll("?", "&"))
			);
		}, "Source URLs must not contain access credentials or signatures"),
	publishedOn: z.iso.date(),
	documentVersion: z.int().positive(),
	kind: z.enum(["original", "secondary", "information_request"]),
});

export type Source = z.infer<typeof sourceSchema>;
