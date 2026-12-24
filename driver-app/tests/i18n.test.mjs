import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";

const bundle = await build({
  configFile: false,
  logLevel: "silent",
  plugins: [react()],
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL("../src/i18n.jsx", import.meta.url)),
      formats: ["es"],
    },
    rollupOptions: { external: ["react", "react/jsx-runtime"] },
  },
});
const result = Array.isArray(bundle) ? bundle[0] : bundle;
const module = new vm.SourceTextModule(result.output.find((item) => item.type === "chunk").code);
await module.link((name) => {
  assert.ok(["react", "react/jsx-runtime"].includes(name));
  const exports = name === "react" ? React : jsxRuntime;
  return new vm.SyntheticModule(Object.keys(exports), function () {
    for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
  });
});
await module.evaluate();
const { translate } = module.namespace;

test("driver operation and GPS phrases have all selected-language variants", () => {
  for (const phrase of [
    "GPS Paylaşımı", "GPS'i Başlat", "Konum izni reddedildi", "Hassasiyet",
    "Bildirimleri Aç", "Yolcu Gelmedi Kaydı", "Kanıtı Kaydet ve Yolcu Gelmedi İşaretle",
    "Arama Denemesi (Sistem Kaydı)", "Şifreyi Güncelle", "Bireysel Tedarikçi Başvurusu",
    "Belgeler (PDF veya fotoğraf, her biri en fazla 10 MB)",
  ]) {
    for (const language of ["en", "ar", "es"]) {
      assert.notEqual(translate(phrase, language), phrase, `${language}: ${phrase}`);
    }
    assert.equal(translate(phrase, "tr"), phrase);
  }
});

test("decorated navigation and no-show controls switch back to Turkish", () => {
  for (const phrase of ["📍 Alış Noktasına Git", "⚠ Yolcu Gelmedi Kaydet", "🔗 Linki Kopyala"]) {
    const english = translate(phrase, "en");
    assert.notEqual(english, phrase);
    assert.equal(translate(english, "tr"), phrase);
    assert.notEqual(translate(english, "ar"), english);
  }
  assert.equal(translate("DRIVER", "tr"), "SÜRÜCÜ");
});

test("GPS and passenger units translate reversibly without altering numbers", () => {
  for (const [turkish, english] of [
    ["±12 metre", "±12 m"], ["20 dakika", "20 minutes"],
    ["43.2 km/s", "43.2 km/h"], ["3 kişi", "3 passengers"], ["2 adet", "2 items"],
  ]) {
    assert.equal(translate(turkish, "en"), english);
    assert.equal(translate(english, "tr"), turkish);
    assert.equal(translate(translate(turkish, "ar"), "tr"), turkish);
  }
});

test("unknown addresses, personal data and brand names remain unchanged", () => {
  for (const phrase of ["SKYFLEET AI", "Jane Example", "12 Example Avenue", "34 ABC 123"]) {
    for (const language of ["tr", "en", "ar", "es"]) assert.equal(translate(phrase, language), phrase);
  }
});
