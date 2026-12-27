import { expect, test, vi } from "vitest";
import {
	decodeExchange,
	type Exchange,
	encodeExchange,
} from "../scripts/editorial/exchange";
import { projectPublicRegistry } from "../src/domain/publication";
import { loadRegistry } from "../src/registry/load";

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
		r.incidents[0].facts.push(r.incidents[0].facts[0]),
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

test("the session clock controls annual balances and notice months independently", () => {
	const january = "2025-01-31T23:59:59Z";
	const february = "2025-02-01T00:00:00Z";
	const { registry } = demo();
	vi.useFakeTimers();
	try {
		for (const transparency of [
			{ notices: [], indicator: { period: "2024", total: 5 } },
			{ notices: [{ kind: "publication", month: "2025-02" }], indicator: null },
		] satisfies Exchange["transparency"][]) {
			vi.setSystemTime(new Date("2024-12-01T00:00:00Z"));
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
		vi.setSystemTime(new Date("2025-01-31T23:59:59Z"));
		for (const indicator of [
			{ period: "2024", total: 5 },
			{ period: "2025", total: 5 },
			{ period: "2022", total: 4 },
			{ period: "2022", total: 5.5 },
			{ period: "2022-03", total: 5 },
		])
			reject((x) => {
				x.transparency.indicator = indicator;
			});
		for (const month of ["2022-01", "2024-13", "2025-02"])
			reject((x) => {
				x.transparency.notices[0].month = month;
			});
		reject((x) =>
			Object.assign(x.transparency.notices[0], { kind: "preventive" }),
		);
		vi.setSystemTime(new Date("2025-02-01T00:00:00Z"));
		const { registry, transparency } = demo();
		transparency.indicator = { period: "2024", total: 5 };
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
