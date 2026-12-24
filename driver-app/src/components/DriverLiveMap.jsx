import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import { liveMapPosition, loadGoogleMaps } from "../services/liveMap";
import minivanIcon from "../../../shared/black-minivan.svg";

const TEXT = {
  tr: {
    title: "Canlı Harita", live: "Güncel GPS konumu", loading: "Google Haritalar yükleniyor...",
    waiting: "Güncel konum bekleniyor. Konum iznini ve GPS paylaşımını kontrol edin.",
    missing: "Google Haritalar henüz yapılandırılmadı.", failed: "Google Haritalar açılamadı. Ağ bağlantısını ve harita API ayarlarını kontrol edin.",
    follow: "Aracı takip et", open: "Google Haritalar'da Aç", marker: "Siyah minivan",
  },
  en: {
    title: "Live Map", live: "Current GPS position", loading: "Loading Google Maps...",
    waiting: "Waiting for a current location. Check location permission and GPS sharing.",
    missing: "Google Maps is not configured yet.", failed: "Google Maps could not open. Check the network and map API settings.",
    follow: "Follow vehicle", open: "Open in Google Maps", marker: "Black minivan",
  },
  ar: {
    title: "الخريطة المباشرة", live: "موقع GPS الحالي", loading: "جارٍ تحميل خرائط Google...",
    waiting: "بانتظار موقع حديث. تحقق من إذن الموقع ومشاركة GPS.",
    missing: "لم يتم إعداد خرائط Google بعد.", failed: "تعذر فتح خرائط Google. تحقق من الشبكة وإعدادات API.",
    follow: "تتبع المركبة", open: "افتح في خرائط Google", marker: "ميني فان سوداء",
  },
  es: {
    title: "Mapa en vivo", live: "Posición GPS actual", loading: "Cargando Google Maps...",
    waiting: "Esperando una ubicación actual. Comprueba los permisos y el GPS.",
    missing: "Google Maps aún no está configurado.", failed: "No se pudo abrir Google Maps. Comprueba la red y la configuración de la API.",
    follow: "Seguir vehículo", open: "Abrir en Google Maps", marker: "Minivan negra",
  },
};

export default function DriverLiveMap({ location, enabled }) {
  const { language } = useLanguage();
  const text = TEXT[language] || TEXT.tr;
  const container = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(Date.now());
  const position = liveMapPosition(location, enabled, now);
  const lat = position?.lat;
  const lng = position?.lng;
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!key) return;
    let active = true;
    let dragListener;
    const authFailure = () => {
      if (!active) return;
      console.error("Driver Google Maps authorization failed");
      marker.current?.setMap(null);
      setError(true);
    };
    window.addEventListener("skyfleet:maps-auth-failure", authFailure);
    setReady(false);
    setError(false);
    loadGoogleMaps(key, language).then((maps) => {
      if (!active) return;
      map.current = new maps.Map(container.current, {
        center: { lat: 41.0082, lng: 28.9784 }, zoom: 15,
        streetViewControl: false, mapTypeControl: false, fullscreenControl: false,
      });
      marker.current = new maps.Marker({
        title: text.marker,
        icon: { url: minivanIcon, scaledSize: new maps.Size(32, 56), anchor: new maps.Point(16, 28) },
      });
      dragListener = map.current.addListener("dragstart", () => setFollow(false));
      setReady(true);
    }).catch((cause) => {
      if (!active) return;
      console.error("Driver Google Maps initialization failed", cause);
      setError(true);
    });
    return () => {
      active = false;
      window.removeEventListener("skyfleet:maps-auth-failure", authFailure);
      dragListener?.remove();
      marker.current?.setMap(null);
      marker.current = null;
      map.current = null;
    };
  }, [key, language, text.marker]);

  useEffect(() => {
    if (!ready || !marker.current) return;
    if (error) {
      marker.current.setMap(null);
      return;
    }
    if (lat == null || lng == null) {
      marker.current.setMap(null);
      return;
    }
    const next = { lat, lng };
    marker.current.setPosition(next);
    marker.current.setMap(map.current);
    if (follow) map.current.panTo(next);
  }, [ready, lat, lng, follow, error]);

  return <section className="driver-live-map-card">
    <div className="driver-live-map-header">
      <h2>{text.title}</h2>
      {position && ready && !error && <span>{text.live}</span>}
    </div>
    {!key ? <p role="alert">{text.missing}</p> : <>
      <div className="driver-live-map-canvas" ref={container} aria-label={text.title} />
      {error ? <p role="alert">{text.failed}</p> : !ready ? <p role="status">{text.loading}</p>
        : !position ? <p role="status">{text.waiting}</p> : <>
          <button type="button" className="driver-live-map-open" onClick={() => setFollow(true)}>{text.follow}</button>
          <a className="driver-live-map-open" href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank" rel="noopener noreferrer">{text.open}</a>
        </>}
    </>}
  </section>;
}
