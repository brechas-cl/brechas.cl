import { createHash } from "node:crypto";
import {
	closeSync,
	constants,
	fstatSync,
	fsyncSync,
	ftruncateSync,
	mkdtempSync,
	openSync,
	readdirSync,
	readFileSync,
	rmdirSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { isDeepStrictEqual } from "node:util";

type State = { vault: unknown; control: unknown };

const prefix = "/tmp/editorial-";
const exclusive = constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY;

function ensure(valid: boolean): asserts valid {
	if (!valid) throw new Error();
}

function guarded<T>(action: () => T): T {
	try {
		return action();
	} catch {
		throw new Error("Editorial store operation failed");
	}
}

function access<T>(path: string, flags: number, action: (fd: number) => T): T {
	const fd = openSync(
		path,
		flags | constants.O_NOFOLLOW | constants.O_NONBLOCK,
		0o600,
	);
	try {
		const info = fstatSync(fd);
		const directory = Boolean(flags & constants.O_DIRECTORY);
		ensure(info.uid === process.geteuid?.());
		ensure(directory ? info.isDirectory() : info.isFile() && info.nlink === 1);
		ensure((info.mode & 0o7777) === (directory ? 0o700 : 0o600));
		return action(fd);
	} finally {
		closeSync(fd);
	}
}

function encode(value: unknown): string {
	const text = JSON.stringify(value);
	ensure(isDeepStrictEqual(value, JSON.parse(text)));
	return text;
}

function digest(text: string) {
	return createHash("sha256").update(text).digest("hex");
}

function records(identity: string, state: State) {
	const vault = encode(state.vault);
	const expected = digest(vault);
	const checksum = digest(
		JSON.stringify([identity, expected, encode(state.control)]),
	);
	return {
		vault,
		control: JSON.stringify({ expected, checksum, value: state.control }),
	};
}

function load(dir: string, identity: string) {
	const read = (fd: number) => readFileSync(fd);
	const vault = access(`${dir}/vault.json`, constants.O_RDONLY, read);
	const control = access(`${dir}/control.json`, constants.O_RDONLY, read);
	const state: State = {
		vault: JSON.parse(vault.toString()),
		control: JSON.parse(control.toString()).value,
	};
	const original = records(identity, state);
	ensure(vault.equals(Buffer.from(original.vault)));
	ensure(control.equals(Buffer.from(original.control)));
	return { state, original };
}

function save(dir: string, data: ReturnType<typeof records>, create: boolean) {
	for (const [name, text] of Object.entries(data)) {
		access(
			`${dir}/${name}.json`,
			create ? exclusive : constants.O_WRONLY,
			(fd) => {
				ftruncateSync(fd);
				writeFileSync(fd, text);
				fsyncSync(fd);
			},
		);
	}
}

function locked<T>(
	root: string,
	create: boolean,
	action: (dir: string, identity: string) => T,
): T {
	ensure(
		typeof root === "string" &&
			/^\/tmp\/editorial-[a-zA-Z0-9_-]{6}$/.test(root),
	);
	return access(root, constants.O_DIRECTORY, (fd) => {
		const dir = `/proc/self/fd/${fd}`;
		const { dev, ino } = fstatSync(fd, { bigint: true });
		const identity = `${root}:${dev}:${ino}`;
		if (!create) load(dir, identity);
		const lock = `${dir}/pending`;
		access(lock, exclusive, fsyncSync);
		fsyncSync(fd);
		ensure(readdirSync(dir).length === (create ? 1 : 3));
		const result = action(dir, identity);
		fsyncSync(fd);
		unlinkSync(lock);
		fsyncSync(fd);
		return result;
	});
}

export function createStore(vault: unknown, control: unknown): string {
	return guarded(() => {
		const root = mkdtempSync(prefix);
		locked(root, true, (dir, identity) => {
			save(dir, records(identity, { vault, control }), true);
		});
		return root;
	});
}

export function transact<T>(root: string, operation: (state: State) => T): T {
	return guarded(() => {
		const outcome = locked(root, false, (dir, identity) => {
			const { state, original } = load(dir, identity);
			let result: { value: T } | undefined;
			try {
				result = { value: operation(state) };
			} catch {
				result = undefined;
			}
			ensure(!(result?.value instanceof Promise));
			const next = records(identity, state);
			ensure(isDeepStrictEqual(load(dir, identity).original, original));
			save(dir, next, false);
			return result;
		});
		ensure(outcome !== undefined);
		return outcome.value;
	});
}

export function discardStore(root: string): void {
	guarded(() => {
		locked(root, false, (dir, identity) => {
			load(dir, identity);
			unlinkSync(`${dir}/vault.json`);
			unlinkSync(`${dir}/control.json`);
		});
		rmdirSync(root);
	});
}
