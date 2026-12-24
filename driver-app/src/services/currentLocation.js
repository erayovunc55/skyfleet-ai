import { Capacitor, registerPlugin } from '@capacitor/core';

export const BackgroundGeolocation = registerPlugin('BackgroundGeolocation');
export const MAX_FIX_AGE = 30000;

export function isFreshFix(fix, now = Date.now(), maxAge = MAX_FIX_AGE) {
  if (!fix || fix.latitude == null || fix.longitude == null) return false;
  const latitude = Number(fix.latitude), longitude = Number(fix.longitude);
  const time = Date.parse(fix.recordedAt);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    && Number.isFinite(time) && time <= now + 5000 && now - time <= maxAge;
}

export function browserFix(position) {
  const c = position.coords;
  const fix = { latitude: c.latitude, longitude: c.longitude, accuracy: c.accuracy,
    speed: c.speed ?? null, heading: c.heading ?? null,
    recordedAt: new Date(position.timestamp ?? Date.now()).toISOString() };
  if (!isFreshFix(fix)) throw Object.assign(new Error('Konum kaydı güncel değil.'), {code: 3});
  return fix;
}

export function nativeFix(position) {
  return browserFix({ coords: { ...position, heading: position.bearing }, timestamp: position.time ?? Date.now() });
}

export function locationErrorMessage(error) {
  if (/location services disabled/i.test(error?.message || '')) return 'Telefonun konum servisi kapalı. Konumu açın ve Skyfleet Driver uygulamasına geri dönün.';
  if (error?.code === 1 || error?.code === 'NOT_AUTHORIZED') {
    return 'Konum izni verilmedi. Telefon ayarlarında Skyfleet Driver için konuma izin verin.';
  }
  if (error?.code === 3 || error?.code === 'TIMEOUT') {
    return 'GPS yanıtı gecikti. Konum servislerini kontrol edin ve tekrar deneyin; transfer durumunuz değişmedi.';
  }
  return 'GPS konumu alınamadı. Telefonun konum servisini açın, uygulamaya dönüp tekrar deneyin.';
}

// Use the installed native plugin inside Android; WebView geolocation is a
// different permission/provider path and may fail while native GPS is working.
// A foreground-only, short-lived watcher needs no background notification.
export function getCurrentDriverLocation({ timeout = 20000, requestPermissions = true, signal } = {}) {
  if (signal?.aborted) return Promise.reject(new DOMException('Cancelled', 'AbortError'));
  if (!Capacitor.isNativePlatform()) {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error('GPS_UNAVAILABLE')); return; }
      let done = false;
      const end = (error, result) => {
        if (done) return;
        done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort);
        error ? reject(error) : resolve(result);
      };
      const abort = () => end(new DOMException('Cancelled', 'AbortError'));
      const timer = setTimeout(() => end(Object.assign(new Error('GPS_TIMEOUT'), {code: 3})), timeout + 100);
      signal?.addEventListener('abort', abort, { once: true });
      navigator.geolocation.getCurrentPosition(p => {
        try { end(null, browserFix(p)); } catch (error) { end(error); }
      }, error => end(error), { enableHighAccuracy: true, maximumAge: 0, timeout });
    });
  }
  return new Promise((resolve, reject) => {
    let done = false, id = null;
    const remove = () => { if (id !== null) { const current = id; id = null; void BackgroundGeolocation.removeWatcher({ id: current }).catch(() => {}); } };
    const end = (error, result) => {
      if (done) return;
      done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); remove();
      error ? reject(error) : resolve(result);
    };
    const abort = () => end(new DOMException('Cancelled', 'AbortError'));
    const timer = setTimeout(() => end(Object.assign(new Error('GPS_TIMEOUT'), {code: 3})), timeout);
    signal?.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(() => {
      if (done) return null;
      return BackgroundGeolocation.addWatcher({ requestPermissions, stale: false, distanceFilter: 0 }, (position, error) => {
        if (done) return;
        if (error) { end(error); return; }
        if (position) {
          try { end(null, nativeFix(position)); } catch { /* wait for a fresh fix */ }
        }
      });
    }).then(watcherId => { if (watcherId !== null) { id = watcherId; if (done) remove(); } }).catch(error => end(error));
  });
}

export async function openDriverLocationSettings() {
  if (Capacitor.isNativePlatform()) await BackgroundGeolocation.openSettings();
}
