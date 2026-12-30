import { expect, onTestFinished, test, vi } from "vitest";
import { createRenderer } from "../scripts/editorial/render";
import { openRehearsal, startRehearsal } from "../scripts/editorial/session";
import { discardStore } from "../scripts/editorial/storage";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

test("early publication leaves the authorization available on publication day", {
	timeout: 60_000,
}, async () => {
	const data = registrySchema.parse({
		...registry,
		incidents: [
			{ ...incident, publicCopy: { ...publicCopy, publishedOn: "2026-04-01" } },
		],
	});
	data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
	const march = Date.UTC(2026, 2, 1);
	const april = Date.UTC(2026, 3, 1);
	const root = startRehearsal(april + 120_000, () => march);
	onTestFinished(() => discardStore(root));
	const renderer = createRenderer();
	onTestFinished(() => renderer.dispose());
	const render = vi.spyOn(renderer, "render");
	const session = openRehearsal(root, () => march);
	const target = session.begin(
		"editor",
		data,
		incident.id,
		"publication",
		april + 60_000,
	);
	session.decide("editor", data, target, "confirm", "one");
	session.decide("privacy", data, target, "approve_privacy", "two");
	session.decide("publisher", data, target, "authorize", "three");
	const reviews = { events: [], balance: null };
	expect(() => session.exchange(data, reviews)).toThrow();
	await expect(session.publish(data, reviews, renderer)).rejects.toThrow();
	expect(render).not.toHaveBeenCalled();
	expect(session.confirmed()).toEqual({ active: [], receipt: null });

	const reopened = openRehearsal(root, () => april);
	await reopened.publish(data, reviews, renderer);
	expect(reopened.confirmed()).toEqual({
		active: [incident.id],
		receipt: expect.stringMatching(/^[0-9a-f]{64}$/),
	});
});
