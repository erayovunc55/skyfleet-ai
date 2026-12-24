import assert from "node:assert/strict";
import test from "node:test";
import { liveMapPosition } from "../src/services/liveMap.js";

const now = Date.parse("2026-10-15T09:00:00Z");
const fix = { latitude: 41, longitude: 29, recordedAt: new Date(now).toISOString() };

test("live marker follows valid fresh GPS including zero coordinates", () => {
  assert.deepEqual(liveMapPosition(fix, true, now), { lat: 41, lng: 29 });
  assert.deepEqual(liveMapPosition({ ...fix, latitude: 0, longitude: 0 }, true, now), { lat: 0, lng: 0 });
  assert.deepEqual(liveMapPosition({ ...fix, latitude: 42 }, true, now), { lat: 42, lng: 29 });
});

test("disabled, stale and invalid fixes cannot look like live vehicle locations", () => {
  assert.equal(liveMapPosition(fix, false, now), null);
  assert.equal(liveMapPosition(null, true, now), null);
  assert.equal(liveMapPosition({ ...fix, recordedAt: new Date(now - 31000).toISOString() }, true, now), null);
  assert.equal(liveMapPosition({ ...fix, recordedAt: new Date(now + 6000).toISOString() }, true, now), null);
  for (const value of [null, "", " ", undefined, NaN, Infinity, 91, -91]) {
    assert.equal(liveMapPosition({ ...fix, latitude: value }, true, now), null);
  }
  assert.equal(liveMapPosition({ ...fix, longitude: 181 }, true, now), null);
  assert.equal(liveMapPosition({ ...fix, recordedAt: null }, true, now), null);
});
