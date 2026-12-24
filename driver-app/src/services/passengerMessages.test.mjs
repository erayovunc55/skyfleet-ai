import assert from "node:assert/strict";
import test from "node:test";
import { createTrackingWhatsAppMessage, createWhatsAppMessage } from "./passengerMessages.js";

test("on-the-way passenger message is English and preserves tracking and internal reference", () => {
  const message = createTrackingWhatsAppMessage({
    passenger_name: "Synthetic Guest", booking_reference: "SF-2026-TEST", ota_booking_reference: "HEYTRIP-PRIVATE",
  }, "https://example.test/tracking/test");
  for (const value of ["Hello Synthetic Guest", "Your driver is on the way", "https://example.test/tracking/test", "Booking reference: SF-2026-TEST"]) {
    assert.ok(message.includes(value), value);
  }
  for (const value of ["Merhaba", "Aracınız", "Rezervasyon", "HEYTRIP-PRIVATE"]) assert.ok(!message.includes(value));
  assert.equal(new URL(`https://wa.me/905321234567?text=${encodeURIComponent(message)}`).searchParams.get("text"), message);
});

test("driver passenger contact message is also English, with safe missing-name text", () => {
  const message = createWhatsAppMessage({ passenger_name: "Guest", booking_reference: "SF-TEST", driver: { name: "Synthetic Driver" } });
  assert.ok(message.includes("I am your SkyTrip Transfer driver, Synthetic Driver."));
  assert.ok(message.includes("Booking reference: SF-TEST"));
  assert.ok(!message.includes("sürücünüz"));
  for (const builder of [createWhatsAppMessage, transfer => createTrackingWhatsAppMessage(transfer, "https://example.test/track")]) {
    const fallback = builder({});
    assert.ok(fallback.startsWith("Hello Guest,"));
    assert.ok(!fallback.includes("undefined"));
  }
});
