import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../src/services/transferRoute.js", import.meta.url), "utf8");
const { getRouteAddress, getRouteDestination } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);

test("reservation addresses override stale master locations for both route ends", () => {
  const transfer = {
    pickup: "The Omiya Hotel, Pertev Pasa Sk. No:27",
    dropoff: "Istanbul Airport (IST), Terminal",
    pickup_location: { name: "Different Hotel", latitude: 40, longitude: 28 },
    dropoff_location: { name: "Wrong Airport", latitude: 39, longitude: 27 },
  };
  for (const type of ["pickup", "dropoff"]) {
    assert.equal(getRouteAddress(transfer, type), transfer[type]);
    assert.equal(getRouteDestination(transfer, type), transfer[type]);
  }
});

test("reservation coordinates take precedence over master coordinates", () => {
  const transfer = { pickup: "Reservation Hotel", pickup_lat: "41.01", pickup_lng: "28.97",
    pickup_location: { name: "Old Hotel", latitude: 40, longitude: 29 } };
  assert.equal(getRouteDestination(transfer, "pickup"), "41.01,28.97");
  assert.equal(getRouteAddress(transfer, "pickup"), "Reservation Hotel");
});

test("missing or invalid coordinates never become zero or use mismatched master coordinates", () => {
  for (const [lat, lng] of [[null, null], ["", ""], [undefined, undefined], [41, null], ["bad", 29], [91, 29], [41, 181]]) {
    assert.equal(getRouteDestination({ pickup: "Actual Address", pickup_lat: lat, pickup_lng: lng,
      pickup_location: { latitude: 40, longitude: 28 } }, "pickup"), "Actual Address");
  }
  assert.equal(getRouteDestination({pickup_lat: 0, pickup_lng: 0}, "pickup"), "0,0");
});

test("master location is used only when reservation location is missing", () => {
  const transfer = { pickup: "  ", pickup_location: { name: "Fallback Hotel", latitude: 41, longitude: 29 } };
  assert.equal(getRouteAddress(transfer, "pickup"), "Fallback Hotel");
  assert.equal(getRouteDestination(transfer, "pickup"), "41,29");
  assert.equal(getRouteAddress({}, "dropoff"), "Belirtilmedi");
  assert.equal(getRouteDestination({}, "dropoff"), "");
});
