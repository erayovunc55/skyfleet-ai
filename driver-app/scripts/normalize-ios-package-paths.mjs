import { readFile, writeFile } from "node:fs/promises";

const packageFile = new URL("../ios/App/CapApp-SPM/Package.swift", import.meta.url);
const source = await readFile(packageFile, "utf8");
const normalized = source.replace(
  /(path:\s*")([^"]+)(")/g,
  (_, prefix, path, suffix) => `${prefix}${path.replaceAll("\\", "/")}${suffix}`,
);

if (normalized !== source) {
  await writeFile(packageFile, normalized);
}
