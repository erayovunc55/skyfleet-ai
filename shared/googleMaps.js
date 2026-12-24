let mapsPromise;
let authorizationFailed = false;

export function loadGoogleMaps(apiKey, language) {
  if (!apiKey) return Promise.reject(new Error("Google Maps API key is missing."));
  if (authorizationFailed) return Promise.reject(new Error("Google Maps authorization failed."));
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callback = "skyfleetGoogleMapsReady";
    let settled = false;
    const previousAuthFailure = window.gm_authFailure;
    const cleanup = (restoreAuth = true) => {
      clearTimeout(timeout);
      delete window[callback];
      if (restoreAuth) window.gm_authFailure = previousAuthFailure;
      script.onerror = null;
    };
    const fail = (message) => {
      if (settled) return;
      settled = true;
      cleanup();
      script.remove();
      mapsPromise = undefined;
      reject(new Error(message));
    };
    window.gm_authFailure = () => {
      authorizationFailed = true;
      window.dispatchEvent(new Event("skyfleet:maps-auth-failure"));
      fail("Google Maps authorization failed.");
      previousAuthFailure?.();
    };
    window[callback] = () => {
      if (!window.google?.maps?.Map) {
        fail("Google Maps did not initialize.");
        return;
      }
      settled = true;
      cleanup(false);
      resolve(window.google.maps);
    };
    const timeout = setTimeout(() => fail("Google Maps loading timed out."), 20000);
    script.onerror = () => fail("Google Maps could not be loaded.");
    const params = new URLSearchParams({ key: apiKey, callback, language, v: "weekly", loading: "async" });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    document.head.appendChild(script);
  });
  return mapsPromise;
}
