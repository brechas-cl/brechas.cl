import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitForNavigation } from "./browser-navigation.ts";
import { checkpoint } from "./browser-progress.ts";
import { waitForDevTools } from "./browser-startup.ts";

const [, , address] = process.argv;
assert(address && process.argv.length === 3, "Uso: pnpm test:visual URL");
const base = new URL(address);
assert(
	["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) &&
		base.href === `${base.origin}/` &&
		base.protocol === "http:",
	"Usa la raíz HTTP de la demo local",
);
const response = await fetch(base, {
	redirect: "error",
	signal: AbortSignal.timeout(5000),
});
assert(
	response.ok && (await response.text()).includes("/brechas/demo-"),
	"Se requiere la demo sintética",
);

async function connect(endpoint: string) {
	checkpoint("socket");
	const socket = new WebSocket(endpoint);
	await once(socket, "open", { signal: AbortSignal.timeout(10000) });
	let sequence = 0;
	let sessionId: string | undefined;
	async function send<T = unknown>(
		method: string,
		params: object = {},
	): Promise<T> {
		const id = ++sequence;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(
				() => finish(new Error(`Tiempo agotado: ${method}`)),
				sessionId ? 10000 : 30000,
			);
			function finish(error?: Error) {
				clearTimeout(timer);
				socket.removeEventListener("message", receive);
				if (error) reject(error);
			}
			function receive(event: MessageEvent) {
				const packet = JSON.parse(event.data);
				if (packet.id !== id) return;
				if (packet.error)
					return finish(new Error(`${method}: ${packet.error.message}`));
				finish();
				resolve(packet.result);
			}
			socket.addEventListener("message", receive);
			socket.send(JSON.stringify({ id, sessionId, method, params }));
		});
	}
	checkpoint("create-target");
	const { targetId } = await send<{ targetId: string }>("Target.createTarget", {
		url: "about:blank",
	});
	checkpoint("attach-target");
	sessionId = (
		await send<{ sessionId: string }>("Target.attachToTarget", {
			targetId,
			flatten: true,
		})
	).sessionId;
	async function evaluate<T>(expression: string) {
		const { result, exceptionDetails } = await send<{
			result: { value: T };
			exceptionDetails?: unknown;
		}>("Runtime.evaluate", {
			expression,
			awaitPromise: true,
			returnByValue: true,
		});
		assert(!exceptionDetails, "Falló la evaluación en Chrome");
		return result.value;
	}
	const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40 };
	async function press(key: keyof typeof codes) {
		for (const type of [key === "Enter" ? "keyDown" : "rawKeyDown", "keyUp"])
			await send("Input.dispatchKeyEvent", {
				type,
				text: type === "keyDown" ? "\r" : undefined,
				key,
				code: key,
				windowsVirtualKeyCode: codes[key],
			});
	}
	async function waitForPage(path: string, exact = true) {
		const url = new URL(path, base);
		const destination = exact
			? `location.href===${JSON.stringify(url.href)}`
			: `location.origin===${JSON.stringify(base.origin)} && location.pathname===${JSON.stringify(url.pathname)}`;
		await waitForNavigation(
			() =>
				evaluate<boolean>(
					`${destination} && document.readyState==='complete' && !!document.querySelector('main#contenido h1')`,
				),
			path,
		);
	}
	return { send, evaluate, press, socket, waitForPage };
}

function inspectContent() {
	const failures: string[] = [];
	if (document.documentElement.lang !== "es-CL" || !document.title.trim())
		failures.push("Idioma o título ausente");
	if (
		document.querySelectorAll("h1").length !== 1 ||
		!document.querySelector("main#contenido h1")?.checkVisibility()
	)
		failures.push("Título principal inválido");
	const ids = Array.from(document.querySelectorAll("[id]"), (node) => node.id);
	if (new Set(ids).size !== ids.length)
		failures.push("Identificadores repetidos");
	for (const attribute of [
		"aria-labelledby",
		"aria-describedby",
		"aria-controls",
	]) {
		for (const node of document.querySelectorAll(`[${attribute}]`)) {
			if (
				node
					.getAttribute(attribute)
					?.split(/\s+/)
					.some((id) => !document.getElementById(id))
			)
				failures.push(`${attribute} sin destino`);
		}
	}
	const links = Array.from(
		document.querySelectorAll<HTMLAnchorElement>("a[href]"),
		(link) => link.href,
	);
	for (const link of document.querySelectorAll("#incidents tbody a")) {
		const name = link.querySelector(".name");
		const title = link.querySelector(".title");
		if (
			!name ||
			!title?.textContent.trim() ||
			!title.checkVisibility({
				visibilityProperty: true,
				opacityProperty: true,
			}) ||
			title.getBoundingClientRect().top < name.getBoundingClientRect().bottom
		)
			failures.push("El título de la ficha no se ve bajo la organización");
	}
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	const visible = [];
	while (walker.nextNode()) {
		const node = walker.currentNode;
		if (
			node.parentElement?.checkVisibility({
				visibilityProperty: true,
				opacityProperty: true,
			})
		)
			visible.push(node.textContent);
	}
	if (
		/\ben (?:preparación|desarrollo|construcción)\b|próximamente|cuando se habilite|en esta etapa solo usamos|todavía no está abierto|vista previa local|muestra de diseño|zona de desarrollo/i.test(
			visible.join(" ").replace(/\s+/g, " "),
		) ||
		Array.from(
			document.querySelectorAll(
				'astro-dev-toolbar, [data-dev], a[href^="/dev/"]',
			),
		).some((node) => node.checkVisibility())
	)
		failures.push("Zona o aviso de desarrollo visible");
	return { failures, ids, links };
}

function inspectPage() {
	const canvas = document
		.createElement("canvas")
		.getContext("2d", { willReadFrequently: true });
	if (!canvas) throw new Error("Canvas");
	function luminance() {
		if (!canvas) throw new Error("Canvas");
		const [r, g, b] = Array.from(
			canvas.getImageData(0, 0, 1, 1).data,
			(byte) => {
				const c = byte / 255;
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
			},
		);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	const failures: string[] = [];
	const root = document.documentElement;
	if (root.scrollWidth > root.clientWidth)
		failures.push(`Desborde: ${root.scrollWidth}px`);
	const main = document.querySelector("main");
	if (!main) throw new Error("Contenido principal");
	const box = main.getBoundingClientRect();
	const padding = getComputedStyle(main);
	const left = box.left + Number.parseFloat(padding.paddingLeft);
	const right = box.right - Number.parseFloat(padding.paddingRight);
	const top = box.top + Number.parseFloat(padding.paddingTop);
	for (const selector of [
		"body > header a[href='/']",
		"main h1",
		"body > footer svg",
	]) {
		const rect = document.querySelector(selector)?.getBoundingClientRect();
		if (!rect || Math.abs(rect.left - left) > 1)
			failures.push(`${selector}: margen izquierdo distinto al del contenido`);
	}
	const header = main
		.querySelector("h1")
		?.closest("header")
		?.getBoundingClientRect();
	if (
		!header ||
		Math.abs(header.right - right) > 1 ||
		Math.abs(header.top - top) > 1
	)
		failures.push("Encabezado fuera de los márgenes del contenido");
	let samples = 0;
	for (const element of document.querySelectorAll(
		"h1,h2,h3,p,a,li,label,td,th,summary,button,dt,dd",
	)) {
		if (
			!element.checkVisibility() ||
			!Array.from(element.childNodes).some(
				(node) => node.nodeType === 3 && node.textContent?.trim(),
			)
		)
			continue;
		const style = getComputedStyle(element);
		if (style.clipPath !== "none") continue;
		const backgrounds: string[] = [];
		for (
			let parent: Element | null = element;
			parent;
			parent = parent.parentElement
		)
			backgrounds.unshift(getComputedStyle(parent).backgroundColor);
		for (const color of ["white", ...backgrounds]) {
			canvas.fillStyle = color;
			canvas.fillRect(0, 0, 1, 1);
		}
		const background = luminance();
		canvas.fillStyle = style.color;
		canvas.fillRect(0, 0, 1, 1);
		const text = luminance();
		const ratio =
			(Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
		const size = Number.parseFloat(style.fontSize);
		const large =
			size >= 24 || (size >= 56 / 3 && Number(style.fontWeight) >= 700);
		if (ratio < (large ? 3 : 4.5))
			failures.push(`${element.tagName}: contraste ${ratio.toFixed(2)}:1`);
		samples++;
	}
	return {
		samples,
		failures,
		bounds: [left, right, top].map(Math.round),
		background: getComputedStyle(document.body).backgroundColor,
	};
}

type Browser = Awaited<ReturnType<typeof connect>>;
const exposureGuide = "/guias/que-hacer-ante-una-filtracion/";
const accountsGuide = "/guias/recuperar-proteger-cuentas/";
const fraudGuide = "/guias/fraude-financiero/";

async function accessibleNodes({ send }: Browser) {
	const { nodes } = await send<{
		nodes: {
			ignored: boolean;
			role: { value: string };
			name?: { value: string };
			description?: { value: string };
		}[];
	}>("Accessibility.getFullAXTree");
	return nodes.filter((node) => !node.ignored);
}

async function checkNames(browser: Browser, label: string) {
	const exposed = await accessibleNodes(browser);
	for (const role of ["main", "banner", "contentinfo"]) {
		assert.equal(
			exposed.filter((node) => node.role.value === role).length,
			1,
			`${label}: ${role}`,
		);
	}
	assert(
		exposed.some(
			(node) =>
				node.role.value === "navigation" && node.name?.value === "Principal",
		),
		`${label}: navegación principal`,
	);
	for (const node of exposed) {
		if (
			[
				"navigation",
				"link",
				"heading",
				"button",
				"searchbox",
				"textbox",
				"combobox",
				"DisclosureTriangle",
			].includes(node.role.value)
		)
			assert(
				node.name?.value.trim(),
				`${label}: ${node.role.value} sin nombre accesible`,
			);
	}
}

async function interactions(browser: Browser) {
	const { send, evaluate, press } = browser;
	async function expect(expression: string, message: string) {
		assert(await evaluate(expression), message);
	}
	async function ready(path: string) {
		await browser.waitForPage(path, false);
	}
	async function visit(path: string) {
		await send("Page.navigate", { url: new URL(path, base).href });
		await ready(path);
	}
	async function waitForGuideHeading(id: string, label: string) {
		await waitForNavigation(
			() =>
				evaluate<boolean>(`document.activeElement.matches('h2#${id}:target')`),
			label,
		);
	}
	async function tabTo(selector: string) {
		for (let i = 0; i < 60; i++) {
			await press("Tab");
			if (
				await evaluate(
					`document.activeElement.matches(${JSON.stringify(`${selector}:focus-visible`)})`,
				)
			)
				return;
		}
		assert.fail(`Sin foco de teclado: ${selector}`);
	}
	async function theme(value: string) {
		await expect(
			`document.querySelectorAll('#themeSwitcher button[aria-pressed=true]').length===1 && document.querySelector('#themeSwitcher button[aria-pressed=true]').value==='${value}' && document.querySelectorAll('#themeSwitcher button[aria-pressed=false]').length===2 && localStorage.getItem('brechas:theme')===${value === "system" ? "null" : JSON.stringify(value)}`,
			`Tema: ${value}`,
		);
	}
	const trigger = "#themeSwitcher summary";
	checkpoint("theme");
	const closed = `document.activeElement.matches('${trigger}:focus-visible') && !document.querySelector('#themeSwitcher').open`;
	await visit("/");
	await theme("system");
	const background = "getComputedStyle(document.body).backgroundColor";
	const fingerprints =
		"Array.from(document.querySelectorAll('body > header .fingerprint, body > footer .fingerprint'))";
	const ink = `${fingerprints}.map(icon=>getComputedStyle(icon.querySelector('.ink')).stroke)`;
	const animated = `${fingerprints}.map(icon=>getComputedStyle(icon.querySelector('[pathLength]')).animationName !== 'none')`;
	const dark = await evaluate(background);
	const darkInk = await evaluate<string[]>(ink);
	assert.deepEqual(
		await evaluate(animated),
		[false, false],
		"Huella con movimiento reducido",
	);
	await tabTo(trigger);
	await press("Enter");
	await expect(
		"document.querySelector('#themeSwitcher').open",
		"Apertura del tema",
	);
	await checkNames(browser, "Opciones de tema");
	await press("ArrowDown");
	await expect("document.activeElement.value==='light'", "Primera opción");
	await press("ArrowUp");
	await expect("document.activeElement.value==='system'", "Última opción");
	await press("Escape");
	await expect(closed, "Escape no devolvió el foco");
	await theme("system");
	await press("ArrowDown");
	await press("Enter");
	await expect(closed, "Selección no devolvió el foco");
	await theme("light");
	assert.notEqual(await evaluate(background), dark);
	const lightInk = await evaluate<string[]>(ink);
	assert(
		lightInk.length === 2 && lightInk.every((color, i) => color !== darkInk[i]),
		"Huella sin cambio de tema",
	);
	await visit("/brechas/");
	await theme("light");
	assert.notEqual(await evaluate(background), dark);
	await tabTo(trigger);
	await press("ArrowUp");
	await press("Enter");
	await theme("system");
	assert.equal(await evaluate(background), dark);
	await send("Emulation.setEmulatedMedia", {
		features: [
			{ name: "prefers-color-scheme", value: "dark" },
			{ name: "prefers-reduced-motion", value: "no-preference" },
		],
	});
	assert.deepEqual(
		await evaluate(animated),
		[true, true],
		"Huella sin animación",
	);
	await send("Emulation.setEmulatedMedia", {
		features: [
			{ name: "prefers-color-scheme", value: "dark" },
			{ name: "prefers-reduced-motion", value: "reduce" },
		],
	});

	async function results(count: number) {
		await expect(
			`document.querySelector('#count[role=status]').innerText.trim()==='${count} ${count === 1 ? "incidente" : "incidentes"}' && Array.from(document.querySelectorAll('#results tbody tr')).filter(row=>row.checkVisibility()).length===${count} && document.querySelector('#no-matches').checkVisibility()===${!count}`,
			`Resultados esperados: ${count}`,
		);
	}
	async function checkFilterDescription(expected = "") {
		const button = (await accessibleNodes(browser)).find(
			(node) =>
				node.role.value === "button" && node.name?.value.startsWith("Filtros"),
		);
		assert(button, "Botón Filtros en el árbol de accesibilidad");
		assert.equal(
			button.description?.value ?? "",
			expected,
			"Descripción de Filtros",
		);
	}
	async function checkSort(
		column: number,
		ascending: string[],
		descending: string[],
	) {
		const header = `#incidents thead th:nth-child(${column})`;
		await tabTo(`${header} button`);
		for (const [direction, expected] of Object.entries({
			ascending,
			descending,
		})) {
			await press("Enter");
			await expect(
				`document.activeElement.matches('${header}[aria-sort="${direction}"] button') && document.querySelectorAll('#incidents [aria-sort]').length===1`,
				`Foco y sentido de orden en columna ${column}: ${direction}`,
			);
			await results(expected.length);
			assert.deepEqual(
				await evaluate(
					`Array.from(document.querySelectorAll('#incidents tbody a')).filter(link=>link.checkVisibility()).map(link=>link.pathname)`,
				),
				expected.map((id) => `/brechas/demo-${id}/`),
				`Fichas visibles en columna ${column}: ${direction}`,
			);
		}
	}
	checkpoint("filters");
	await visit("/");
	await tabTo("#home-search #query");
	await send("Input.insertText", { text: "nubula" });
	await press("Enter");
	await ready("/brechas/");
	await expect(
		`!location.search && location.hash==='#q=nubula' && document.querySelector('#filters #query').value==='nubula'`,
		"Traspaso local de búsqueda",
	);
	await results(2);
	await tabTo('#filters button[aria-expanded="false"]');
	await checkFilterDescription();
	await press("Enter");
	await tabTo("#sector");
	await evaluate(
		`(()=>{const sector=document.querySelector('#sector');sector.value=Array.from(sector.options).find(option=>option.text==='Tecnología').value;sector.dispatchEvent(new Event('change'))})()`,
	);
	await results(1);
	await expect(
		`document.querySelector('#results a[href="/brechas/demo-acceso/"]').checkVisibility()`,
		"Filtro por sector",
	);
	for (const filter of ["risk", "category"]) {
		await tabTo(`#${filter}`);
		await evaluate(`(()=>{
			const select=document.activeElement;
			const row=document.querySelector('#results tbody tr:not([hidden])');
			const values=select.id==='risk' ? [row.querySelector('[data-risk]').dataset.risk] : row.dataset.categories.split(' ');
			select.value=Array.from(select.options).find(option=>option.value && !values.includes(option.value)).value;
			select.dispatchEvent(new Event('change'));
		})()`);
		await results(0);
		await evaluate(
			`document.activeElement.value='';document.activeElement.dispatchEvent(new Event('change'))`,
		);
		await results(1);
	}
	await tabTo('#filters button[aria-expanded="true"]');
	await press("Enter");
	await expect(
		`document.querySelector('#options').hidden && document.querySelector('#active-filters').textContent==='1' && document.querySelector('#selection').innerText==='Tecnología'`,
		"Filtros activos al cerrar el panel",
	);
	await checkFilterDescription("Tecnología");
	await results(1);
	await press("Enter");
	await checkFilterDescription();
	await tabTo("#clear");
	await press("Enter");
	await expect(
		`!location.hash && document.activeElement.matches('#query') && !document.activeElement.value && Array.from(document.querySelectorAll('#filters select')).every(select=>!select.value)`,
		"Limpiar filtros y recuperar foco",
	);
	await results(5);
	await send("Input.insertText", { text: "zzzzzzz" });
	await results(0);
	await tabTo("#clear");
	await press("Enter");
	await results(5);

	await checkSort(
		1,
		["envio", "permisos", "pagos", "respaldo", "acceso"],
		["acceso", "respaldo", "pagos", "permisos", "envio"],
	);
	await checkSort(
		2,
		["permisos", "acceso", "respaldo", "envio", "pagos"],
		["pagos", "respaldo", "envio", "acceso", "permisos"],
	);
	await checkSort(
		4,
		["envio", "permisos", "acceso", "pagos", "respaldo"],
		["pagos", "acceso", "permisos", "envio", "respaldo"],
	);
	await tabTo("#category");
	await evaluate(
		`document.activeElement.value='contact';document.activeElement.dispatchEvent(new Event('change'))`,
	);
	await results(2);
	await checkSort(2, ["permisos", "acceso"], ["acceso", "permisos"]);
	await checkSort(4, ["permisos", "acceso"], ["acceso", "permisos"]);

	await tabTo('header a[href="/guias/"]');
	await press("Enter");
	await ready("/guias/");
	await tabTo("#guideQuery");
	await evaluate("performance.clearResourceTimings()");
	await send("Input.insertText", { text: "CLAVEUNICA" });
	await expect(
		`document.querySelector('#guideCount[role=status]').innerText==='1 guía' && document.querySelector('#guideResults a[href="${accountsGuide}"]').checkVisibility() && !document.querySelector('#guideResults a[href="${fraudGuide}"]').checkVisibility()`,
		"Filtro de situaciones sin tildes",
	);
	await send("Input.insertText", { text: "zzz" });
	await press("Enter");
	await expect(
		`!document.querySelector('#guideResults section:not([hidden])') && document.querySelector('#guideCount').innerText.startsWith('No hay guías')`,
		"Sin coincidencias en guías",
	);
	await press("Escape");
	await expect(
		`document.querySelectorAll('#guideResults section:not([hidden])').length===3 && !document.querySelector('#guideQuery').value && location.pathname==='/guias/' && !location.search && !location.hash && !localStorage.length && !sessionStorage.length && !performance.getEntriesByType('resource').length`,
		"Limpiar la consulta de guías sin solicitudes, URL ni almacenamiento",
	);

	await send("Emulation.setScriptExecutionDisabled", { value: true });
	checkpoint("no-script");
	await visit("/");
	await expect(
		`document.querySelector('#home-search').hidden && document.querySelector('#themeSwitcher').hidden`,
		"Controles sin JavaScript",
	);
	await tabTo('main a[href="/brechas/"]');
	await press("Enter");
	await ready("/brechas/");
	await expect(
		`document.querySelector('#filters').hidden`,
		"Filtros sin JavaScript",
	);
	await results(5);
	await tabTo('main a[href="/brechas/demo-acceso/"]');
	await press("Enter");
	await ready("/brechas/demo-acceso/");
	checkpoint("details");
	const details = await evaluate<number>(
		"document.querySelectorAll('main details').length",
	);
	assert(details >= 3, "Faltan detalles de la ficha");
	await expect(
		`document.querySelectorAll('main details summary').length===${details}`,
		"Se espera un resumen por detalle",
	);
	for (let i = 0; i < details; i++) {
		const detail = `document.querySelectorAll('main details')[${i}]`;
		const focused = `document.activeElement===${detail}.querySelector(':scope > summary') && document.activeElement.matches(':focus-visible')`;
		await tabTo("main details summary");
		await expect(
			`${focused} && !${detail}.open`,
			`Foco de teclado en el detalle ${i + 1} cerrado`,
		);
		await press("Enter");
		await expect(
			`${focused} && ${detail}.open && document.activeElement.nextElementSibling.checkVisibility()`,
			`Desplegar detalle ${i + 1} sin JavaScript`,
		);
		await press("Enter");
		await expect(
			`${focused} && !${detail}.open`,
			`Cerrar detalle ${i + 1} sin JavaScript`,
		);
	}
	checkpoint("guide-navigation");
	await tabTo(`main a[href="${accountsGuide}"]`);
	await press("Enter");
	await ready(accountsGuide);
	for (const width of [1280, 320]) {
		await send("Emulation.setDeviceMetricsOverride", {
			width,
			height: 800,
			deviceScaleFactor: 1,
			mobile: false,
		});
		await visit("/");
		await tabTo(`main a[href="${exposureGuide}"]`);
		await press("Enter");
		await ready(exposureGuide);
		await tabTo('main a[href="/guias/"]');
		await press("Enter");
		await ready("/guias/");
		await expect(
			`document.querySelector('#guideSearch').hidden && Array.from(document.querySelectorAll('#guideResults section')).filter(section=>section.checkVisibility()).length===3`,
			"Acceso a las tres guías sin JavaScript",
		);
		const anchor = "situacionGuia-tarjeta-bloqueada";
		const section = `section[aria-labelledby=${anchor}]`;
		await tabTo(`main a[href="${fraudGuide}#${anchor}"]`);
		await press("Enter");
		await browser.waitForPage(`${fraudGuide}#${anchor}`);
		await waitForGuideHeading(anchor, "Foco de la situación elegida");
		await tabTo(`${section} summary`);
		await press("Enter");
		await expect(
			`document.querySelector('${section} details[open] a[rel~=external]').checkVisibility()`,
			"Fuente oficial sin JavaScript",
		);
		await tabTo(`${section} a[href="#situaciones"]`);
		await press("Enter");
		await waitForGuideHeading("situaciones", "Volver al menú de situaciones");
	}
}

async function run(browser: Browser) {
	const { send, evaluate, press } = browser;
	const routes = [
		"/",
		"/guias/",
		exposureGuide,
		accountsGuide,
		fraudGuide,
		"/brechas/",
		"/brechas/demo-acceso/",
		"/organizaciones/",
		"/organizaciones/demo-red/",
		"/metodologia/",
		"/proyecto/",
		"/datos/",
		"/estadisticas/",
		"/transparencia/",
		"/404.html",
	];
	checkpoint("routes");
	for (const path of routes) {
		const page = await fetch(new URL(path, base), {
			method: "HEAD",
			redirect: "error",
			signal: AbortSignal.timeout(5000),
		});
		assert(page.ok, `${path}: HTTP ${page.status}`);
	}
	const destinations = new Map<string, Set<string>>();
	const anchors = new Map<string, string[]>();
	async function inspect(path: string) {
		const content = await evaluate<ReturnType<typeof inspectContent>>(
			`(${inspectContent})()`,
		);
		assert(!content.failures.length, `${path}: ${content.failures.join(", ")}`);
		anchors.set(path, content.ids);
		for (const href of content.links) {
			const url = new URL(href);
			if (url.origin !== base.origin || url.protocol !== "http:") continue;
			const target = url.pathname;
			assert(!target.startsWith("/dev/"), `${path}: enlace de desarrollo`);
			if (!destinations.has(target)) destinations.set(target, new Set());
			if (url.hash)
				destinations.get(target)?.add(decodeURIComponent(url.hash.slice(1)));
		}
	}
	const backgrounds = new Map<string, string>();
	for (const width of [320, 768, 1280]) {
		let bounds: number[] | undefined;
		await send("Emulation.setDeviceMetricsOverride", {
			width,
			height: 800,
			deviceScaleFactor: 1,
			mobile: false,
		});
		for (const theme of ["light", "dark"]) {
			await send("Emulation.setEmulatedMedia", {
				features: [
					{ name: "prefers-color-scheme", value: theme },
					{ name: "prefers-reduced-motion", value: "reduce" },
				],
			});
			for (const path of routes) {
				checkpoint("navigation");
				const label = `${width} ${theme} ${path}`;
				const url = new URL(path, base).href;
				await send("Page.navigate", { url });
				await browser.waitForPage(path);
				await evaluate(
					"document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))",
				);
				checkpoint("content");
				await inspect(path);
				if (width === 1280 && theme === "light") {
					checkpoint("accessibility");
					await checkNames(browser, path);
					if (path === "/organizaciones/") {
						assert.deepEqual(
							await evaluate(`(() => {
							const controls = document.querySelector('#directoryFilters');
							if (!controls.checkVisibility()) return [];
							const state = () => [document.querySelector('#count').textContent.trim(),
								[...document.querySelectorAll('li[data-sector]')].filter(row => row.checkVisibility()).length];
							const choose = (id, label) => {
								const select = controls.querySelector(id);
								select.value = [...select.options].find(option => option.label === label).value;
								select.dispatchEvent(new Event('change', { bubbles: true }));
								return state();
							};
							const states = [choose('#sector', 'Cultura'), choose('#ownership', 'Privada'), choose('#ownership', 'Pública')];
							controls.querySelector('button').click();
							return [...states, state()];
						})()`),
							[
								["1 organización", 1],
								["No hay organizaciones con esos filtros.", 0],
								["1 organización", 1],
								["4 organizaciones", 4],
							],
						);
					}
				}
				checkpoint("layout");
				const audit = await evaluate<ReturnType<typeof inspectPage>>(
					`(${inspectPage})()`,
				);
				assert(
					audit.samples > 0 && !audit.failures.length,
					`${label}: ${audit.failures.join(", ")}`,
				);
				bounds ??= audit.bounds;
				assert.deepEqual(
					audit.bounds,
					bounds,
					`${label}: márgenes distintos a la portada`,
				);
				if (theme === "light") backgrounds.set(path, audit.background);
				else
					assert.notEqual(
						audit.background,
						backgrounds.get(path),
						`${label}: fondo sin cambio`,
					);
				checkpoint("screenshot");
				let hash = "";
				for (let i = 0; ; i++) {
					assert(i < 5, `${label}: captura inestable`);
					const { data } = await send<{ data: string }>(
						"Page.captureScreenshot",
						{ format: "png", captureBeyondViewport: false },
					);
					const next = createHash("sha256")
						.update(Buffer.from(data, "base64"))
						.digest("hex");
					if (next === hash) break;
					hash = next;
				}
				checkpoint("skip-link");
				await press("Tab");
				assert(
					await evaluate(`(()=>{
      const link=document.activeElement;
      const rect=link.getBoundingClientRect();
      const style=getComputedStyle(link);
      return link.matches('a[href="#contenido"]:focus-visible') && parseFloat(style.outlineWidth)>0 && style.outlineColor!=='rgba(0, 0, 0, 0)' && link.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    })()`),
					`${label}: foco del enlace de salto`,
				);
				await press("Enter");
				await waitForNavigation(
					() =>
						evaluate<boolean>(
							`location.hash==='#contenido' && document.activeElement===document.querySelector('main#contenido')`,
						),
					`${label}: salto al contenido`,
				);
				if (path === "/") {
					checkpoint("incident-link");
					const target = new URL("/brechas/demo-acceso/", base).href;
					for (let i = 0; ; i++) {
						assert(i < 30, `${label}: ficha inaccesible con Tab`);
						await press("Tab");
						if ((await evaluate("document.activeElement.href")) === target)
							break;
					}
					await press("Enter");
					await browser.waitForPage(target);
				}
				console.log(`${hash}  ${label}`);
			}
		}
	}
	checkpoint("destinations");
	for (const path of destinations.keys()) {
		if (!anchors.has(path)) {
			const url = new URL(base);
			url.pathname = path;
			const result = await fetch(url, {
				method: "HEAD",
				redirect: "error",
				signal: AbortSignal.timeout(5000),
			});
			assert(result.ok, `${path}: HTTP ${result.status}`);
			if (result.headers.get("content-type")?.includes("text/html")) {
				await send("Page.navigate", { url: url.href });
				await browser.waitForPage(path);
				await inspect(path);
				await checkNames(browser, path);
			}
		}
	}
	checkpoint("fragments");
	for (const [path, fragments] of destinations) {
		for (const fragment of fragments)
			assert(
				anchors.get(path)?.includes(fragment),
				`${path}#${fragment}: fragmento sin destino`,
			);
	}
	await interactions(browser);
}

const profile = await mkdtemp(join(tmpdir(), "brechas-visual-"));
checkpoint("chrome");
const chrome = spawn(
	process.env.CHROME_BIN || "google-chrome",
	[
		"--headless",
		"--disable-gpu",
		"--force-color-profile=srgb",
		"--disable-background-networking",
		"--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE [::1]",
		"--disable-extensions",
		"--no-first-run",
		"--no-default-browser-check",
		"--remote-debugging-address=127.0.0.1",
		"--remote-debugging-port=0",
		`--user-data-dir=${profile}`,
		"about:blank",
	],
	{ stdio: ["ignore", "ignore", "pipe"] },
);
const closed = new Promise<void>((resolve) =>
	chrome.once("close", () => resolve()),
);
try {
	const endpoint = await Promise.race([
		waitForDevTools(chrome.stderr),
		new Promise<never>((_, reject) => chrome.once("error", reject)),
	]);
	const client = await connect(endpoint);
	try {
		await run(client);
	} finally {
		client.socket.close();
	}
} finally {
	chrome.kill();
	await closed;
	await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
