import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { createRenderer } from "../scripts/editorial/render";
import { openRehearsal, startRehearsal } from "../scripts/editorial/session";
import { discardStore } from "../scripts/editorial/storage";
import {
	authorize,
	clock,
	empty,
	expires,
	ids,
	material,
	retain,
} from "./fixtures/rehearsal";
import { restrictedSite } from "./fixtures/restricted-site";

test("withdrawal and expiry require purging a stale HTTP sitemap before confirmation", async () => {
	const root = startRehearsal(retain, clock);
	onTestFinished(() => discardStore(root));
	const renderer = createRenderer();
	onTestFinished(() => renderer.dispose());
	const data = material(1);
	const deadline = expires - 3_600_000;
	const atExpiry = () => deadline;
	const a = authorize(root, data, ids[0], "publication");
	const b = authorize(root, data, ids[1], "publication", deadline);
	const removed = [
		...ids.map((id) => `/brechas/${id}/`),
		`/organizaciones/${data.organizations[0].id}/`,
	];
	const site = await restrictedSite();
	const sitemap = "/sitemap.xml";
	await site.standby(removed);
	const initial = openRehearsal(root, clock);
	let original: Buffer | undefined;
	await initial.publish(data, empty, renderer, async (copy) => {
		original = readFileSync(join(copy, sitemap));
		for (const path of removed) expect(original.toString()).toContain(path);
		await site.serve(copy);
		await site.seed(sitemap);
		await site.verify(copy, [], sitemap);
	});
	const before = initial.confirmed();
	expect(before.active).toEqual(ids);

	const session = openRehearsal(root, atExpiry);
	session.stop("privacy", a, "preventive_withdrawal");
	await site.standby(removed);
	let failure: unknown;
	await expect(
		session.publish(data, empty, renderer, async (copy) => {
			await site.serve(copy);
			try {
				await site.verify(copy, removed, sitemap);
			} catch (error) {
				failure = error;
				throw error;
			}
		}),
	).rejects.toThrow();
	expect(failure).toMatchObject({
		message: "Unexpected bytes: /sitemap.xml",
		cause: original,
	});
	await site.standby(removed);
	await site.purge(sitemap);

	const retry = openRehearsal(root, atExpiry);
	expect(retry.confirmed().receipt).toBe(before.receipt);
	const diff = await retry.publish(data, empty, renderer, async (copy) => {
		await site.serve(copy);
		await site.verify(copy, removed);
	});
	expect(diff).toMatchObject({ withdrawals: [a.id], expired: [b.id] });
	expect(retry.confirmed().active).toEqual([]);
	expect(retry.confirmed().receipt).not.toBe(before.receipt);
}, 180_000);
