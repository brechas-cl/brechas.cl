import {
	copyFileSync,
	existsSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { assert, expect, test } from "vitest";
import { registrySchema } from "../src/domain/validation";
import { readLogos } from "../src/registry/logos";
import {
	incident,
	organization,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";
import { createAstroSite } from "./helpers/astro-site";

test("only a visible public organization gets a local logo and attribution", () => {
	const { dist, build } = createAstroSite();
	const directory = join(dist, "../src/assets/logos");
	const [logo] = readLogos(directory);
	const data = registrySchema.parse({
		...registry,
		organizations: [
			organization,
			{
				...organization,
				id: "synthetic-public",
				name: "Synthetic agency",
				ownership: "public" as const,
			},
		],
		incidents: [
			{ ...incident, publicCopy },
			{
				...incident,
				publicCopy,
				id: "synthetic-second",
				organizationIds: ["synthetic-public"],
			},
		],
	});
	for (const { id } of data.organizations) {
		for (const extension of ["webp", "license.json"])
			copyFileSync(
				join(directory, `${logo.id}.${extension}`),
				join(directory, `${id}.${extension}`),
			);
	}
	build({
		...data,
		incidents: data.incidents.map((item) => syntheticAuthorization(item, data)),
	});
	const html = readFileSync(join(dist, "brechas/index.html"), "utf8");
	expect(readdirSync(join(dist, "logos"))).toEqual(["synthetic-public.webp"]);
	expect(html).toContain('src="/logos/synthetic-public.webp"');
	expect(html).not.toContain("/logos/synthetic-organization.webp");
	expect(html).toContain(`href="${logo.source}"`);
	expect(html).toContain(`href="${logo.url}"`);
	expect(html).toContain('id="creditos-logos"');
	expect(html).toContain(logo.author);
	expect(readFileSync(join(dist, "logos/synthetic-public.webp"))).toEqual(
		logo.bytes,
	);
	const shared = registrySchema.parse({
		...data,
		incidents: [
			{
				...incident,
				publicCopy,
				organizationIds: data.organizations.map(({ id }) => id),
			},
		],
	});
	shared.incidents[0] = syntheticAuthorization(shared.incidents[0], shared);
	build(shared);
	expect(existsSync(join(dist, "logos"))).toBe(false);
	for (const page of [
		"brechas",
		"organizaciones",
		"organizaciones/synthetic-public",
	]) {
		const after = readFileSync(join(dist, page, "index.html"), "utf8");
		expect(after).not.toContain("/logos/synthetic-public.webp");
		expect(after).not.toContain("creditos-logos");
		expect(after).not.toContain(logo.source);
	}
	build({ organizations: [], incidents: [], sources: [] });
	expect(existsSync(join(dist, "logos"))).toBe(false);
	expect(existsSync(join(dist, "organizaciones/synthetic-public"))).toBe(false);
	writeFileSync(
		join(directory, "synthetic-public.webp"),
		Buffer.concat([logo.bytes, Buffer.from("extra")]),
	);
	expect(readLogos(directory, new Set([logo.id]))).toEqual([logo]);
	expect(() => readLogos(directory, new Set(["synthetic-public"]))).toThrow(
		"Invalid logo",
	);
	expect(() => readLogos(directory)).toThrow("Invalid logo");
}, 120000);

test("withdrawing one of two public cards removes only its image and credits", () => {
	const { dist, build } = createAstroSite();
	const directory = join(dist, "../src/assets/logos");
	const logos = readLogos(directory).slice(0, 2);
	const organizations = logos.map(({ id }, index) => {
		const key = `agency-${index}`;
		for (const extension of ["webp", "license.json"])
			copyFileSync(
				join(directory, `${id}.${extension}`),
				join(directory, `${key}.${extension}`),
			);
		return {
			...organization,
			id: key,
			name: `Synthetic agency ${index}`,
			ownership: "public" as const,
		};
	});
	const data = registrySchema.parse({
		...registry,
		organizations,
		incidents: organizations.map(({ id }) => ({
			...incident,
			publicCopy,
			id: `case-${id}`,
			organizationIds: [id],
		})),
	});
	data.incidents = data.incidents.map((item) =>
		syntheticAuthorization(item, data),
	);
	build(data);
	const pages = () =>
		["", "brechas"].map((route) =>
			readFileSync(join(dist, route, "index.html"), "utf8"),
		);
	for (const html of pages()) {
		expect(html).toContain(logos[0].source);
		expect(html).toContain(logos[1].source);
	}
	const first = data.incidents[0];
	assert(first.publicationDecision?.decision === "authorized");
	first.publicationDecision = {
		decision: "withdrawn",
		withdrawnBy: "synthetic-publisher",
		withdrawnOn: "2026-01-25",
		rationale: "Synthetic withdrawal.",
		revision: first.publicationDecision.revision,
	};
	build(data);
	expect(readdirSync(join(dist, "logos"))).toEqual(["agency-1.webp"]);
	for (const html of pages()) {
		expect(html).not.toContain(logos[0].source);
		expect(html).not.toContain("/logos/agency-0.webp");
		expect(html).toContain(logos[1].source);
		expect(html).toContain("/logos/agency-1.webp");
	}
}, 60_000);
