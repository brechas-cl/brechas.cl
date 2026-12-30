import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { decodeExchange } from "../scripts/editorial/exchange";
import { createRenderer } from "../scripts/editorial/render";
import { openRehearsal, startRehearsal } from "../scripts/editorial/session";
import { discardStore } from "../scripts/editorial/storage";
import type { DisclosureInput } from "../src/domain/disclosure";
import { registrySchema } from "../src/domain/validation";
import {
	incident,
	publicCopy,
	registry,
	syntheticAuthorization,
} from "./fixtures/registry";

const february = Date.UTC(2026, 1, 1);
const january = february - 1000;
const expires = february + 60_000;
const balance = {
	period: "2025",
	recordIds: ["a", "b", "c", "d", "e"],
	revision: "synthetic-review",
};
const approval = {
	...balance,
	approved: true,
	permanentRetention: true,
	mode: "indicator" as const,
};
const reviews = {
	events: [],
	balance: {
		...balance,
		status: "final",
		priorBalances: "none",
		inferenceRisk: "cleared",
		editorial: { ...approval, role: "editorial" },
		privacy: { ...approval, role: "privacy" },
	},
} satisfies Pick<DisclosureInput, "events" | "balance">;

function setup() {
	const root = startRehearsal(expires + 60_000, () => january);
	onTestFinished(() => discardStore(root));
	const renderer = createRenderer();
	onTestFinished(() => renderer.dispose());
	const open = (clock: () => number) => openRehearsal(root, clock);
	return { open, renderer };
}

test("a single fractional February reading cannot disclose or consume the balance in January", {
	timeout: 120_000,
}, async () => {
	const { open, renderer } = setup();
	let reads = 0;
	const clock = () => (++reads === 2 ? february + 0.5 : january);
	const session = open(clock);
	const text = session.exchange(registry, reviews);
	expect(
		decodeExchange(text, "2026-02-01T00:00:00Z").transparency.indicator,
	).toBeNull();
	expect(reads).toBe(1);
	reads = 0;
	await expect(session.publish(registry, reviews, renderer)).rejects.toThrow();
	expect(reads).toBe(2);
	const reopened = open(() => february);
	expect(reopened.confirmed().receipt).toBeNull();
	expect(
		decodeExchange(reopened.exchange(registry, reviews), "2026-02-01T00:00:00Z")
			.transparency.indicator,
	).toEqual({ period: "2025", total: 5 });
});

test("a month change during observation that alters disclosure requires a fresh build", {
	timeout: 120_000,
}, async () => {
	const { open, renderer } = setup();
	let now = january;
	const session = open(() => now);
	await expect(
		session.publish(registry, reviews, renderer, async () => {
			await Promise.resolve();
			now = february;
		}),
	).rejects.toThrow();
	expect(now).toBe(february);
	expect(session.confirmed().receipt).toBeNull();
	const reopened = open(() => february);
	await reopened.publish(registry, reviews, renderer, (copy) => {
		expect(
			readFileSync(join(copy, "transparencia/index.html"), "utf8"),
		).toContain("Balance de 2025");
	});
	expect(reopened.confirmed().receipt).not.toBeNull();
});

test("elapsed time preserves feed dates but rollback and expiry prevent confirmation", {
	timeout: 180_000,
}, async () => {
	const { open, renderer } = setup();
	const data = registrySchema.parse({
		...registry,
		incidents: [{ ...incident, publicCopy }],
	});
	data.incidents[0] = syntheticAuthorization(data.incidents[0], data);
	let now = february;
	const session = open(() => now);
	const target = session.begin(
		"editor",
		data,
		incident.id,
		"publication",
		expires,
	);
	session.decide("editor", data, target, "confirm", "one");
	session.decide("privacy", data, target, "approve_privacy", "two");
	session.decide("publisher", data, target, "authorize", "three");
	const ticking = open(() => {
		now += 1000;
		return now;
	});
	await ticking.publish(
		data,
		{ events: [], balance: null },
		renderer,
		(copy) => {
			expect(readFileSync(join(copy, "atom.xml"), "utf8")).toContain(
				"<updated>2026-02-01T00:00:01Z</updated>",
			);
			expect(readFileSync(join(copy, "rss.xml"), "utf8")).toContain(
				"<lastBuildDate>Sun, 01 Feb 2026 00:00:01 GMT</lastBuildDate>",
			);
		},
	);
	expect(now).toBe(february + 3000);
	const confirmed = session.confirmed();
	expect(confirmed.active).toEqual([incident.id]);
	for (const invalid of [now - 1, now + 0.5, expires]) {
		let copied = false;
		await expect(
			session.publish(data, reviews, renderer, () => {
				copied = true;
				now = invalid;
			}),
		).rejects.toThrow();
		expect(copied).toBe(true);
		now = invalid === expires ? expires : february + 3000;
		expect(session.confirmed()).toEqual(confirmed);
		expect(
			decodeExchange(session.exchange(data, reviews), "2026-02-01T00:01:00Z")
				.transparency.indicator?.period,
		).toBe("2025");
	}
});
