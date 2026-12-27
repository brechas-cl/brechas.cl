import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { registryFiles } from "../src/registry/contract.ts";

const output = process.argv[2];
if (!output) throw new Error("Choose a new directory for the public contract");
mkdirSync(output);
for (const [path, bytes] of Object.entries(registryFiles())) {
	writeFileSync(join(output, path), bytes, { flag: "wx" });
}
