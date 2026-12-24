import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const env = { ...loadEnv("production", root, "VITE_"), ...process.env };
const api = env.VITE_API_URL;
if (!api || !/^https:\/\//.test(api) || !new URL(api).hostname) {
  throw new Error("Native build requires VITE_API_URL with an absolute HTTPS URL in .env.production (UTF-8 without BOM).");
}
const assets = new URL("../dist/assets/", import.meta.url);
const files = (await readdir(assets)).filter((name) => name.endsWith(".js"));
const bundles = await Promise.all(files.map((name) => readFile(new URL(name, assets), "utf8")));
if (!bundles.some((source) => source.includes(api))) {
  throw new Error("The HTTPS API URL is missing from the built native JavaScript assets.");
}
const mapsKey = env.VITE_GOOGLE_MAPS_API_KEY?.trim();
if (!mapsKey || !bundles.some((source) => source.includes(mapsKey))) {
  throw new Error("Native live-map release requires a dedicated VITE_GOOGLE_MAPS_API_KEY in .env.production and in the built assets. Configure and verify Maps JavaScript API authorization before packaging.");
}
console.log("Native HTTPS API and Google Maps key configuration verified. Device authorization and GPS movement still require a real-device check.");
