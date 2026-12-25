import { z } from "astro/zod";

export const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const text = z
	.string()
	.trim()
	.regex(/[^\s\p{Default_Ignorable_Code_Point}\p{Cc}]/u, "Text is required");
