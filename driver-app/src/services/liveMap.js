export { loadGoogleMaps } from "../../../shared/googleMaps.js";

export const LIVE_LOCATION_MAX_AGE = 30000;

export function liveMapPosition(location, enabled, now = Date.now()) {
  if (!enabled || !location || location.latitude == null || location.longitude == null
      || String(location.latitude).trim() === "" || String(location.longitude).trim() === "") return null;
  const lat = Number(location.latitude);
  const lng = Number(location.longitude);
  const timestamp = Date.parse(location.recordedAt);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180
      || !Number.isFinite(timestamp) || timestamp > now + 5000 || now - timestamp > LIVE_LOCATION_MAX_AGE) return null;
  return { lat, lng };
}
