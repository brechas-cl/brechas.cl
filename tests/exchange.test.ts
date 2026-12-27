import { expect, test, vi } from "vitest";
import {
	decodeExchange,
	type Exchange,
	encodeExchange,
} from "../scripts/editorial/exchange";
import {
	type DisclosureInput,
	projectTransparency,
} from "../src/domain/disclosure";
import { createEditorialVault } from "../src/domain/editorial";
import { projectPublicRegistry } from "../src/domain/publication";
import { registrySchema } from "../src/domain/validation";
import { loadRegistry } from "../src/registry/load";
import {
	incident,
	publicCopy,
	registry as synthetic,
	syntheticAuthorization,
} from "./fixtures/registry";

function demo(): Exchange {
	return {
		version: 2,
		registry: projectPublicRegistry(
			loadRegistry(new URL("./fixtures/demo.json", import.meta.url)),
		),
		transparency: {
			notices: [{ kind: "publication", month: "2024-03" }],
			indicator: { period: "2022", total: 5 },
		},
	};
}

test("empty exchange has a fixed compact representation", () => {
	const text = encodeExchange(
		{ sources: [], organizations: [], incidents: [] },
		{ indicator: null, notices: [] },
	);
	expect(text).toBe(
		'{"version":2,"registry":{"incidents":[],"organizations":[],"sources":[]},"transparency":{"notices":[],"indicator":null}}',
	);
	expect(decodeExchange(text).registry.incidents).toEqual([]);
});

test("all five synthetic public cases round trip without review material", () => {
	const { registry, transparency } = demo();
	const text = encodeExchange(registry, transparency);
	const decoded = decodeExchange(text);
	expect(decoded.registry.incidents).toHaveLength(5);
	expect(decoded).toEqual(demo());
	expect(encodeExchange(decoded.registry, decoded.transparency)).toBe(text);
	expect(text).not.toMatch(
		/documentVersion|evidence|position|Review|Decision|revision|cycle|eventId|demo-interno/,
	);
});

function approvedEvent(
	eventId: string,
	kind: "update" | "publication",
): DisclosureInput["events"][number] {
	const event = { eventId, kind, month: "2024-03", revision: "synthetic" };
	const review = {
		...event,
		approved: true,
		permanentRetention: true,
		mode: "notice",
	} as const;
	return {
		...event,
		status: "final",
		editorial: { ...review, role: "editorial" },
		privacy: { ...review, role: "privacy" },
	};
}

test("distinct approved events share one public notice without reviving ambiguous events", () => {
	const events = [
		approvedEvent("one", "update"),
		approvedEvent("two", "publication"),
		approvedEvent("three", "update"),
	];
	const input: DisclosureInput = {
		currentMonth: "2024-03",
		historyByPeriod: { 2024: "none" },
		balance: null,
		events,
	};
	const { registry } = demo();
	for (const event of events) {
		const single = projectTransparency({ ...input, events: [event] });
		expect(single.notices).toHaveLength(1);
		const text = encodeExchange(registry, single);
		expect(decodeExchange(text).transparency).toEqual(single);
	}
	const transparency = projectTransparency(input);
	const { notices } = transparency;
	expect(notices).toHaveLength(3);
	const value = decodeExchange(encodeExchange(registry, transparency));
	expect(value.transparency.notices).toEqual(notices.slice(0, 2));
	expect(transparency).toStrictEqual(projectTransparency(input));
	value.transparency.notices.push(notices[0]);
	expect(() => decodeExchange(JSON.stringify(value))).toThrow(
		"Invalid exchange",
	);
	Object.assign(notices[2], { eventId: "three" });
	expect(() => encodeExchange(registry, transparency)).toThrow(
		"Invalid exchange",
	);
	const blocked = projectTransparency({
		...input,
		events: [events[0], events[0], { ...events[1], privacy: null }],
	});
	const text = encodeExchange(registry, blocked);
	expect(decodeExchange(text).transparency.notices).toEqual([]);
});

test("approved evidence keeps distinct sources and figures in first appearance order", () => {
	const data = registrySchema.parse({
		...synthetic,
		incidents: [{ ...incident, publicCopy }],
	});
	const item = data.incidents[0];
	item.evidence.push(
		{ ...item.evidence[0], sourceId: "findings" },
		item.evidence[0],
	);
	item.figures.push({ ...item.figures[0], value: 101 }, item.figures[0]);
	data.incidents[0] = syntheticAuthorization(item, data);
	const vault = createEditorialVault(100, () => 1);
	const target = vault.begin("editor", data, item.id, "publication", 10);
	vault.decide("editor", data, target, "confirm", "one");
	vault.decide("privacy", data, target, "approve_privacy", "two");
	vault.decide("publisher", data, target, "authorize", "three");
	const registry = projectPublicRegistry(data);
	expect(vault.publicRegistry(data)).toStrictEqual(registry);
	const { facts, figures } = registry.incidents[0];
	expect(facts).toHaveLength(4);
	const { transparency } = demo();
	const value = decodeExchange(encodeExchange(registry, transparency));
	expect(value.registry.incidents[0].facts).toEqual(facts.slice(0, 3));
	expect(value.registry.incidents[0].figures).toEqual(figures.slice(0, 2));
	expect(registry).toStrictEqual(projectPublicRegistry(data));
	value.registry.incidents[0].facts.push(facts[0]);
	expect(() => decodeExchange(JSON.stringify(value))).toThrow(
		"Invalid exchange",
	);
	Object.assign(facts[3], { position: "supports" });
	expect(() => encodeExchange(registry, transparency)).toThrow(
		"Invalid exchange",
	);
});

test("only exact schema bytes are accepted", () => {
	const { registry, transparency } = demo();
	const text = encodeExchange(registry, transparency);
	for (const altered of [
		`${text}\n`,
		text.slice(1),
		text.replace('"version":2', '"version":1'),
		text.replace('"version":2', '"version":2.0'),
		text.replace('"version":2', '"extra":null,"version":2'),
		text.replace('"version":2', '"version":1,"version":2'),
		text.replace('"fact":', '"fact":"unknown","fact":'),
		text.replace('"fact":', '"f\\u0061ct":'),
		JSON.stringify({
			version: 2,
			transparency,
			registry: decodeExchange(text).registry,
		}),
	])
		expect(() => decodeExchange(altered)).toThrow("Invalid exchange");
});

function reject(edit: (value: Exchange) => void) {
	const fixture = demo();
	const value = decodeExchange(
		encodeExchange(fixture.registry, fixture.transparency),
	);
	edit(value);
	expect(() => encodeExchange(value.registry, value.transparency)).toThrow(
		"Invalid exchange",
	);
	expect(() => decodeExchange(JSON.stringify(value))).toThrow(
		"Invalid exchange",
	);
}

test("private fields fail closed at every depth", () => {
	const targets: ((value: Exchange) => object)[] = [
		(x) => x.registry,
		(x) => x.registry.organizations[0],
		(x) => x.registry.sources[0],
		(x) => x.registry.incidents[0],
		(x) => x.registry.incidents[0].facts[0],
		(x) => x.registry.incidents[0].figures[0].scope,
		(x) => x.registry.incidents[0].dataCategories[0],
		(x) => x.registry.incidents[0].risk,
		(x) => x.registry.incidents[1].risk,
		(x) => x.registry.incidents[0].timeline[0].claims[0],
		(x) => x.registry.incidents[0].responses[0],
		(x) => x.registry.incidents[1].proceedings[0],
		(x) => x.registry.incidents[0].changes[0],
		(x) => x.transparency,
		(x) => x.transparency.notices[0],
		(x) => x.transparency.indicator ?? {},
	];
	for (const target of targets)
		reject((value) => Object.assign(target(value), { eventId: "synthetic" }));
});

test("orphaned or duplicate lists and inconsistent citations fail", () => {
	reject(({ registry: r }) => r.sources.pop());
	reject(({ registry: r }) =>
		r.organizations.push({ ...r.organizations[0], id: "unused" }),
	);
	reject(({ registry: r }) =>
		r.sources.push({ ...r.sources[0], id: "unused" }),
	);
	reject(({ registry: r }) => r.incidents.push(r.incidents[0]));
	reject(({ registry: r }) => r.sources.push(r.sources[0]));
	reject(({ registry: r }) => r.organizations.pop());
	reject(({ registry: r }) => {
		r.sources[0].publishedOn = "9999-01-01";
	});
	reject(({ registry: r }) => {
		r.sources[0].url = "https://example.org/?token=synthetic";
	});
	reject(({ registry: r }) => {
		r.incidents[0].facts[0].sourceId = "demo-noticia";
	});
	reject(({ registry: r }) => {
		r.incidents[0].figures[0].sourceId = "demo-aviso";
	});
	reject(({ registry: r }) => {
		r.incidents[0].responses[0].organizationId = "unknown";
	});
	reject(({ registry: r }) => {
		r.incidents[0].timeline[0].claims[0].date = "9999";
	});
	reject(({ registry: r }) => {
		r.incidents[1].proceedings[0].sourceId = "demo-aviso";
	});
	reject(({ registry: r }) => {
		r.incidents[0].changes[0].date = "9999-01-01";
	});
});

test("public assertions, dates, types and risk must agree", () => {
	reject(({ registry: r }) => r.incidents[0].facts.pop());
	reject(({ registry: r }) =>
		r.incidents[0].sourceIds.push(r.incidents[0].sourceIds[0]),
	);
	reject(({ registry: r }) =>
		r.incidents[1].proceedings.push(r.incidents[1].proceedings[0]),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0].facts[0], { position: "supports" }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0], { publishedOn: "2025-02-29" }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0], { title: " padded " }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0].figures[0], { value: "1" }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0].risk, { level: "low" }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[0].risk, { harmSourceId: "demo-noticia" }),
	);
	reject(({ registry: r }) =>
		Object.assign(r.incidents[1].risk, { reasons: ["harm"] }),
	);
});

test("every incident must reach its publication day in UTC", () => {
	const { registry, transparency } = demo();
	const before = "2026-02-09T23:59:59Z";
	const midnight = "2026-02-10T00:00:00Z";
	const text = encodeExchange(registry, transparency, midnight);
	expect(decodeExchange(text, midnight).registry).toEqual(registry);
	expect(() => encodeExchange(registry, transparency, before)).toThrow(
		"Invalid exchange",
	);
	expect(() => decodeExchange(text, before)).toThrow("Invalid exchange");
});

test("the session clock controls annual balances and notice months independently", () => {
	const january = "2027-01-31T23:59:59Z";
	const february = "2027-02-01T00:00:00Z";
	const { registry } = demo();
	vi.useFakeTimers();
	try {
		for (const transparency of [
			{ notices: [], indicator: { period: "2026", total: 5 } },
			{ notices: [{ kind: "publication", month: "2027-02" }], indicator: null },
		] satisfies Exchange["transparency"][]) {
			vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
			const text = encodeExchange(registry, transparency, february);
			expect(decodeExchange(text, february).transparency).toEqual(transparency);
			vi.setSystemTime(new Date(february));
			expect(() => encodeExchange(registry, transparency, january)).toThrow(
				"Invalid exchange",
			);
			expect(() => decodeExchange(text, january)).toThrow("Invalid exchange");
		}
	} finally {
		vi.useRealTimers();
	}
});

test("even empty exchanges require a canonical UTC instant", () => {
	const registry = { incidents: [], organizations: [], sources: [] };
	const transparency = { notices: [], indicator: null };
	const text = encodeExchange(registry, transparency);
	for (const time of [
		"",
		"2025-02-29T00:00:00Z",
		"2025-02-01T24:00:00Z",
		"2025-02-01T00:00Z",
		"2025-02-01T00:00:00.000Z",
		"2025-02-01T00:00:00+00:00",
	]) {
		expect(() => encodeExchange(registry, transparency, time)).toThrow(
			"Invalid exchange",
		);
		expect(() => decodeExchange(text, time)).toThrow("Invalid exchange");
	}
});

test("annual disclosure waits until February and cannot overlap notices", () => {
	vi.useFakeTimers();
	try {
		vi.setSystemTime(new Date("2027-01-31T23:59:59Z"));
		for (const indicator of [
			{ period: "2026", total: 5 },
			{ period: "2027", total: 5 },
			{ period: "2022", total: 4 },
			{ period: "2022", total: 5.5 },
			{ period: "2022-03", total: 5 },
		])
			reject((x) => {
				x.transparency.indicator = indicator;
			});
		for (const month of ["2022-01", "2026-13", "2027-02"])
			reject((x) => {
				x.transparency.notices[0].month = month;
			});
		reject((x) =>
			Object.assign(x.transparency.notices[0], { kind: "preventive" }),
		);
		vi.setSystemTime(new Date("2027-02-01T00:00:00Z"));
		const { registry, transparency } = demo();
		transparency.notices[0].month = "2026-03";
		transparency.indicator = { period: "2026", total: 5 };
		reject((x) => {
			x.transparency = transparency;
		});
		transparency.notices = [];
		expect(
			decodeExchange(encodeExchange(registry, transparency)).transparency,
		).toEqual(transparency);
	} finally {
		vi.useRealTimers();
	}
});
