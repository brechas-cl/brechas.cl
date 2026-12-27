import { Buffer } from "node:buffer";
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { describe, expect, it } from "vitest";

type Manifest = Readonly<{ version: number; reference: string }>;

const current = { version: 2, reference: "fixture-b" } satisfies Manifest;

function encodeManifest({ version, reference }: Manifest): Buffer {
	return Buffer.from(JSON.stringify({ version, reference }), "utf8");
}

describe("synthetic manifest integrity with Ed25519", () => {
	it("verifies the signed manifest with the corresponding public key", () => {
		const { privateKey, publicKey } = generateKeyPairSync("ed25519");
		const bytes = encodeManifest(current);
		const signature = sign(null, bytes, privateKey);

		expect(verify(null, bytes, publicKey, signature)).toBe(true);
	});

	it.each([
		{ field: "version", manifest: { ...current, version: 3 } },
		{ field: "reference", manifest: { ...current, reference: "fixture-c" } },
	])("rejects an altered $field", ({ manifest }) => {
		const { privateKey, publicKey } = generateKeyPairSync("ed25519");
		const signature = sign(null, encodeManifest(current), privateKey);
		const alteredBytes = encodeManifest(manifest);

		expect(verify(null, alteredBytes, publicKey, signature)).toBe(false);
	});

	it("rejects the signature under a different public key", () => {
		const { privateKey } = generateKeyPairSync("ed25519");
		const { publicKey } = generateKeyPairSync("ed25519");
		const bytes = encodeManifest(current);
		const signature = sign(null, bytes, privateKey);

		expect(verify(null, bytes, publicKey, signature)).toBe(false);
	});

	it("verifies an older signature but rejects that version against trusted state", () => {
		const { privateKey, publicKey } = generateKeyPairSync("ed25519");
		const previous = { version: 1, reference: "fixture-a" } satisfies Manifest;
		const trustedCurrentVersion = 2;

		for (const [manifest, isCurrent] of [
			[previous, false],
			[current, true],
		] as const) {
			const bytes = encodeManifest(manifest);
			const signature = sign(null, bytes, privateKey);
			const isValid = verify(null, bytes, publicKey, signature);
			const isAccepted = isValid && manifest.version === trustedCurrentVersion;

			expect(isValid).toBe(true);
			expect(isAccepted).toBe(isCurrent);
		}
	});
});
