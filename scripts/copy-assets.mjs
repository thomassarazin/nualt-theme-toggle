import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const from = resolve(root, "src/styles.css");
const to = resolve(root, "dist/styles.css");

await mkdir(dirname(to), { recursive: true });
await copyFile(from, to);
