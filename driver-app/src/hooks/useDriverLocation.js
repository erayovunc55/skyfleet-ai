import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import driverLocationService from '../services/driverLocationService';
import { BackgroundGeolocation, browserFix, nativeFix, isFreshFix,
  getCurrentDriverLocation, locationErrorMessage } from '../services/currentLocation';

const initial = { location: null, permissionState: 'unknown', tracking: false,
  sending: false, error: '', lastSentAt: null, foregroundOnly: false };

export default function useDriverLocation({ transferId, enabled = false, sendInterval = 5000 }) {
  const [state, setState] = useState(initial);
  const actions = useRef({});
  useEffect(() => {
    let wanted = enabled;
    let alive = true, epoch = 0, watcher = null, starting = false, sending = false;
    let latest = null, lastSend = 0, abortFresh = null, foregroundOnly = false;
    const update = values => { if (alive) setState(previous => ({ ...previous, ...values })); };
    setState(initial);

    function removeWatcher() {
      const old = watcher; watcher = null;
      if (!old) return;
      if (old.native) void BackgroundGeolocation.removeWatcher({ id: old.id }).catch(() => {});
      else navigator.geolocation?.clearWatch(old.id);
    }
    function stop(preserveWanted = false) {
      if (!preserveWanted) wanted = false;
      epoch++; starting = false; latest = null;
      abortFresh?.abort(); abortFresh = null; removeWatcher();
      update({ tracking: false, location: null });
    }
    async function send(fix, force = false, ticket = epoch) {
      if (!alive || !enabled || !wanted || !transferId || ticket !== epoch || !isFreshFix(fix) || sending) return;
      if (!force && Date.now() - lastSend < sendInterval) return;
      sending = true; update({ sending: true });
      try {
        // Keep the measurement timestamp; a heartbeat is not a new GPS fix.
        await driverLocationService.sendLocation(transferId, fix);
        if (alive && ticket === epoch) {
          lastSend = Date.now(); update({ lastSentAt: new Date().toISOString() });
        }
      } catch (error) {
        if (ticket === epoch) update({ error: error?.response?.data?.message || 'Konum sunucuya gönderilemedi. İnternet bağlantısını kontrol edin.' });
      } finally { sending = false; update({ sending: false }); }
    }
    function accept(fix, ticket) {
      if (!alive || ticket !== epoch || !isFreshFix(fix)) return;
      latest = fix;
      update({ location: fix, permissionState: 'granted', tracking: true, error: '' });
      void send(fix, false, ticket);
    }
    function failed(error, ticket) {
      if (!alive || ticket !== epoch) return;
      if (error?.code === 1 || error?.code === 'NOT_AUTHORIZED') {
        stop(true); update({ permissionState: /location services disabled/i.test(error?.message || '') ? 'services_off' : 'denied', error: locationErrorMessage(error) });
      } else {
        // A timeout is not permission denial. Keep the watch for recovery.
        update({ error: locationErrorMessage(error), tracking: Boolean(latest && isFreshFix(latest)) });
      }
    }
    async function refresh(requestPermissions = false) {
      if (!alive || !enabled || !wanted || !transferId || abortFresh) return;
      const ticket = epoch, controller = new AbortController(); abortFresh = controller;
      try {
        const fix = await getCurrentDriverLocation({ requestPermissions, signal: controller.signal });
        accept(fix, ticket);
      } catch (error) { if (error.name !== 'AbortError') failed(error, ticket); }
      finally { if (abortFresh === controller) abortFresh = null; }
    }
    async function start(requestPermissions = true) {
      if (!alive || !enabled || !wanted || !transferId || starting) return;
      if (watcher) { void refresh(requestPermissions); return; }
      starting = true; const ticket = ++epoch;
      update({ error: '', tracking: false });
      try {
        if (Capacitor.isNativePlatform()) {
          foregroundOnly = false;
          if (Capacitor.getPlatform() === 'android') {
            try {
              let permission = await LocalNotifications.checkPermissions();
              if (permission.display !== 'granted' && requestPermissions) permission = await LocalNotifications.requestPermissions();
              foregroundOnly = permission.display !== 'granted';
            } catch { foregroundOnly = true; }
          }
          if (!alive || ticket !== epoch) return;
          update({ foregroundOnly });
          const options = { requestPermissions, stale: false, distanceFilter: 0 };
          if (!foregroundOnly) Object.assign(options, { backgroundTitle: 'Skyfleet Driver', backgroundMessage: 'Aktif transferiniz için konumunuz paylaşılıyor.' });
          const id = await BackgroundGeolocation.addWatcher(options, (position, error) => {
            if (error) { failed(error, ticket); return; }
            if (position) { try { accept(nativeFix(position), ticket); } catch (invalid) { failed(invalid, ticket); } }
          });
          if (!alive || ticket !== epoch) { await BackgroundGeolocation.removeWatcher({ id }); return; }
          watcher = { native: true, id };
        } else {
          if (!navigator.geolocation) throw new Error('GPS_UNAVAILABLE');
          const id = navigator.geolocation.watchPosition(position => {
            try { accept(browserFix(position), ticket); } catch (error) { failed(error, ticket); }
          }, error => failed(error, ticket), { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
          if (alive && ticket === epoch) watcher = { native: false, id };
          else navigator.geolocation.clearWatch(id);
        }
      } catch (error) { failed(error, ticket); }
      finally { if (ticket === epoch) starting = false; }
    }
    function resume() {
      if (!wanted || document.visibilityState === 'hidden') return;
      // Return from Settings can restore permission without reloading the app.
      if (!watcher && !starting) void start(false);
      else void refresh(false);
    }
    actions.current = { start: () => { stop(true); wanted = true; return start(true); }, stop, sendNow: () => refresh(true) };
    if (enabled && transferId) void start(true);
    const heartbeat = setInterval(() => {
      if (!enabled || !wanted || !transferId) return;
      if (latest && !isFreshFix(latest)) update({ tracking: false });
      if (document.visibilityState !== 'hidden') {
        if (watcher) void refresh(false);
        else if (!starting) void start(false);
      }
    }, 10000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('online', resume);
    return () => {
      alive = false; stop(); clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', resume);
      actions.current = {};
    };
  }, [transferId, enabled, sendInterval]);
  const startTracking = useCallback(() => actions.current.start?.(), []);
  const stopTracking = useCallback(() => actions.current.stop?.(), []);
  const sendNow = useCallback(() => actions.current.sendNow?.(), []);
  return { ...state, startTracking, stopTracking, sendNow };
}
