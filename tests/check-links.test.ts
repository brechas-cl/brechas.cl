import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, expect, test } from "vitest";
import { checkLinks } from "../scripts/check-links.ts";

const roots: string[] = [];

function site(files: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "brechas-links-"));
	roots.push(root);
	for (const [path, body] of Object.entries(files)) {
		const file = join(root, "dist", path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, body);
	}
	return root;
}

afterEach(() => {
	for (const root of roots.splice(0))
		rmSync(root, { recursive: true, force: true });
});

test("resolves relative, absolute and encoded targets without contacting external sites", () => {
	const root = site({
		"index.html": `<a href="/guías/#secci%C3%B3n">Guía</a>
		<a href="https://brechas.cl/gu%C3%ADas/index.html?x=1#sección">Absoluto</a>
		<a href="//external.example/absent">Externo</a><a href="mailto:test@example.org">Correo</a>
		<template><a href="/absent">Inactivo</a></template>`,
		"guías/index.html": `<h1 id="sección">Ejemplo</h1>
		<a href="#sección">Volver</a><a href="#top">Inicio</a>
		<a download href="../datos/a%20b.csv">Descargar</a>
		<a href="../guías">Guía</a>`,
		"datos/a b.csv": "ejemplo",
	});
	expect(checkLinks(join(root, "dist"))).toEqual({
		pages: 2,
		checked: 6,
		errors: [],
	});
});

test("reports every broken target at its source location without logging href values", () => {
	const root = site({
		"index.html": `<a href="/missing/?q=private">Ruta</a>
<a href="other.html#unknown">Ancla</a>
<a download href="/missing.csv">Descarga</a>
<a href="#%FF">Inválida</a>
<a href="https://[">URL</a>`,
		"other.html": `<div id="known"></div>`,
	});
	const result = spawnSync(
		process.execPath,
		[resolve("scripts/check-links.ts")],
		{ cwd: root, encoding: "utf8" },
	);
	expect(result.status).toBe(1);
	expect(result.stderr.trim().split(/\r?\n/)).toEqual([
		"/index.html:1:4 Missing local destination",
		"/index.html:2:4 Missing fragment",
		"/index.html:3:13 Missing local destination",
		"/index.html:4:4 Invalid URL encoding",
		"/index.html:5:4 Invalid URL",
	]);
});

test("respects base URLs and limits the search fragment exception to the incident list", () => {
	const root = site({
		"index.html": `<base href="/brechas/"><a href="#q=demo">Buscar</a>
<a href="/#q=demo">Otro</a>
<a href="/missing/#q=demo">Ruta</a>
<a href="#missing">Ancla</a>`,
		"brechas/index.html": "<main>Lista</main>",
	});
	expect(checkLinks(join(root, "dist")).errors).toEqual([
		"/index.html:2:4 Missing fragment",
		"/index.html:3:4 Missing local destination",
		"/index.html:4:4 Missing fragment",
	]);
});

test("fails on empty output and never reads destinations outside the site", () => {
	const root = site({ "data.json": "[]" });
	const dist = join(root, "dist");
	expect(() => checkLinks(dist)).toThrow("No HTML pages found");
	writeFileSync(join(root, "outside.html"), "");
	writeFileSync(
		join(dist, "index.html"),
		`<a href="../outside.html">Fuera</a>`,
	);
	expect(checkLinks(dist).errors).toHaveLength(1);
});
