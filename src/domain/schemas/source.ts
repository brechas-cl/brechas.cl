import { z } from "astro/zod";
import { id, text } from "./common";

const accessParameter =
	/^(?:auth|authorization|bearer|password|passwd|pwd|x?apikey|authkey|secret|clientsecret|session|sessionid|jsessionid|phpsessid)$/i;
const tokenParameter =
	/^(?:access|refresh|id|auth|session|oauth|api|private)?token$/i;
const signatureParameter =
	/^(?:sig|signature|x(?:amz|goog)(?:signature|credential|securitytoken))$/i;

function hasAccessParameter(params: URLSearchParams): boolean {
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
			// Check both #token=... and #/route?token=... without rewriting the URL.
			const fragment = new URLSearchParams(
				url.hash.slice(1).replaceAll("?", "&"),
			);
			return (
				!hasAccessParameter(url.searchParams) && !hasAccessParameter(fragment)
			);
		}, "Source URLs must not contain access credentials or signatures"),
	publishedOn: z.iso.date(),
	kind: z.enum(["original", "secondary", "information_request"]),
});

export type Source = z.infer<typeof sourceSchema>;
