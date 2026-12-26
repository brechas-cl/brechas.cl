import { z } from "astro/zod";
import { id, text } from "./common.ts";

export const organizationSchema = z.strictObject({
	id,
	name: text,
	sector: text,
	ownership: z.enum(["public", "private"]),
	country: text,
});

export type Organization = z.infer<typeof organizationSchema>;
