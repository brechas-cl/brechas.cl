import { spawnSync } from "node:child_process";
import {
	chmodSync,
	cpSync,
	existsSync,
	linkSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import {
	createStore,
	discardStore,
	transact,
} from "../scripts/editorial/storage.ts";

const roots: string[] = [];
const failure = /^Editorial store operation failed$/;

function fixture() {
	const root = createStore({ revision: 1 }, { blocked: false });
	roots.push(root);
	return root;
}

afterEach(() => {
	for (const root of roots.splice(0))
		rmSync(root, { recursive: true, force: true });
});

function denied(root: string) {
	const operation = vi.fn();
	expect(() => transact(root, operation)).toThrow(failure);
	expect(operation).not.toHaveBeenCalled();
	expect(() => discardStore(root)).toThrow(failure);
}

function child(root: string, script: string) {
	return spawnSync(process.execPath, [
		"--input-type=module",
		"-e",
		`import { transact } from './scripts/editorial/storage.ts';
		const root = process.argv[1];
		${script}`,
		root,
	]).status;
}

it("keeps preventive changes across rejection and process boundaries", () => {
	const root = fixture();
	expect(() =>
		transact(root, (state) => {
			state.vault = { revision: 2 };
			state.control = { blocked: true };
			throw new Error(`private ${root}`);
		}),
	).toThrow(failure);
	expect(
		child(
			root,
			`transact(root, state => {
		if (state.vault.revision !== 2 || !state.control.blocked) process.exit(2);
		state.control = null;
	});`,
		),
	).toBe(0);
	expect(transact(root, (state) => state)).toEqual({
		vault: { revision: 2 },
		control: null,
	});
	discardStore(root);
	expect(existsSync(root)).toBe(false);
});

it("refuses an old vault before running the operation", () => {
	const root = fixture();
	const file = `${root}/vault.json`;
	const old = readFileSync(file);
	transact(root, (state) => {
		state.vault = { revision: 2 };
	});
	writeFileSync(file, old);
	denied(root);
	expect(readFileSync(file)).toEqual(old);
});

it("excludes concurrent use and discard", () => {
	const root = fixture();
	transact(root, () => {
		denied(root);
		expect(
			child(
				root,
				`try { transact(root, () => process.exit(2)); } catch { process.exit(3); }`,
			),
		).toBe(3);
	});
	discardStore(root);
});

it("stays locked after a process dies even before changing the files", () => {
	const root = fixture();
	expect(child(root, "transact(root, () => process.exit(7))")).toBe(7);
	denied(root);
});

it("keeps the marker if the second write fails", () => {
	const root = fixture();
	const status = child(
		root,
		`
		import fs from 'node:fs';
		import { syncBuiltinESMExports } from 'node:module';
		const write = fs.writeFileSync;
		let writes = 0;
		fs.writeFileSync = (...args) => {
			if (++writes === 2) throw new Error('synthetic');
			return write(...args);
		};
		syncBuiltinESMExports();
		try { transact(root, state => { state.vault = null; }); }
		catch { process.exit(writes === 2 ? 4 : 5); }
	`,
	);
	expect(status).toBe(4);
	expect(existsSync(`${root}/pending`)).toBe(true);
	denied(root);
});

function failDirectorySync(root: string, whilePending: boolean) {
	return child(
		root,
		`
		import fs from 'node:fs';
		import { syncBuiltinESMExports } from 'node:module';
		const sync = fs.fsyncSync;
		let injected = false;
		fs.fsyncSync = fd => {
			if (fs.fstatSync(fd).isDirectory() && fs.existsSync(root + '/pending') === ${whilePending}) {
				injected = true;
				throw new Error('synthetic');
			}
			sync(fd);
		};
		try {
			transact(root, state => {
				state.vault = { revision: 2 };
				state.control = { blocked: true };
				syncBuiltinESMExports();
			});
		} catch (error) {
			process.exit(injected && error.message === 'Editorial store operation failed' ? 4 : 5);
		}
		if (injected) process.exit(6);
	`,
	);
}

it("keeps the store closed if the final directory sync fails", () => {
	const root = fixture();
	expect(failDirectorySync(root, true)).toBe(4);
	expect(existsSync(`${root}/pending`)).toBe(true);
	denied(root);
});

it("commits both files without another directory sync after unlocking", () => {
	const root = fixture();
	expect(failDirectorySync(root, false)).toBe(0);
	expect(transact(root, (state) => state)).toEqual({
		vault: { revision: 2 },
		control: { blocked: true },
	});
});

it("blocks on failed persistence even after restoring matching bytes", () => {
	const root = fixture();
	const path = `${root}/control.json`;
	const bytes = readFileSync(path);
	expect(() => transact(root, () => unlinkSync(path))).toThrow(failure);
	writeFileSync(path, bytes, { mode: 0o600 });
	denied(root);
});

it.each(["vault.json", "control.json"])(
	"never recreates missing %s",
	(name) => {
		const root = fixture();
		const path = `${root}/${name}`;
		unlinkSync(path);
		denied(root);
		expect(existsSync(path)).toBe(false);
	},
);

it.each(["", "/control.json", "/vault.json"])(
	"requires private modes: root%s",
	(suffix) => {
		const root = fixture();
		const path = root + suffix;
		expect(statSync(path).mode & 0o777).toBe(suffix ? 0o600 : 0o700);
		chmodSync(path, suffix ? 0o640 : 0o750);
		denied(root);
	},
);

it.each([linkSync, symlinkSync])("rejects linked vaults via %s", (link) => {
	const root = fixture();
	const other = fixture();
	unlinkSync(`${root}/vault.json`);
	link(`${other}/vault.json`, `${root}/vault.json`);
	denied(root);
	expect(existsSync(`${other}/vault.json`)).toBe(true);
});

it("rejects copied stores, indirect paths and unrelated files", () => {
	const root = fixture();
	const copy = mkdtempSync("/tmp/editorial-");
	roots.push(copy);
	cpSync(root, copy, { recursive: true });
	denied(copy);
	denied(`${root}/.`);
	writeFileSync(`${root}/other`, "synthetic");
	denied(root);
	expect(existsSync(`${root}/other`)).toBe(true);
});
