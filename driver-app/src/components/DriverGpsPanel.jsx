import { openDriverLocationSettings } from "../services/currentLocation";
import { Capacitor } from "@capacitor/core";
import { useEffect } from "react";
import useDriverLocation from "../hooks/useDriverLocation";
import { useLanguage } from "../i18n";

export default function DriverGpsPanel({
  transferId,
  enabled = false,
  sendInterval = 5000,
  onLocationChange = null,
}) {
  const { t, language } = useLanguage();
  const {
    location,
    permissionState,
    tracking,
    error,
    lastSentAt,
    startTracking,
    foregroundOnly,
  } = useDriverLocation({
    transferId,
    enabled,
    sendInterval,
  });

  useEffect(() => {
    if (typeof onLocationChange === "function") {
      onLocationChange(location || null);
    }
  }, [location, onLocationChange]);

  return (
    <section className="driver-gps-card">
      <div className="driver-gps-header">
        <div>
          <span>CANLI TAKİP</span>
          <h2>GPS Paylaşımı</h2>
        </div>

        <div
          className={
            tracking
              ? "driver-gps-status active"
              : "driver-gps-status"
          }
        >
          <span />

          {tracking
            ? "Konum Paylaşılıyor"
            : enabled
              ? "GPS Kapalı"
              : "Takip Tamamlandı"}
        </div>
      </div>

      <div className="driver-gps-actions">
        <div className={
          tracking
            ? "driver-gps-status active"
            : "driver-gps-status"
        } aria-hidden="true">
          <span />
          {!enabled
            ? "GPS takibi tamamlandı"
            : permissionState === "prompt" || permissionState === "unknown"
            ? "Konum izni bekleniyor"
            : permissionState === "services_off"
            ? "Telefonun konum servisi kapalı"
            : permissionState === "denied"
            ? "Konum izni reddedildi"
            : (!Capacitor.isNativePlatform() && !navigator.geolocation) || permissionState === "unsupported"
            ? "GPS kullanılamıyor"
            : tracking
            ? "GPS aktif"
            : "GPS Kapalı"}
        </div>

        {enabled && (
          <button
            type="button"
            className="driver-gps-action-button"
            onClick={startTracking}
          >
            GPS’i Yeniden Kontrol Et
          </button>
        )}
      </div>
      {enabled && foregroundOnly && <p role="status">Bildirim izni kapalı: konum yalnızca uygulama açıkken paylaşılır. Arka plan takibi için telefon ayarlarından bildirimlere izin verin.</p>}
      {enabled && Capacitor.isNativePlatform() && <button type="button" className="driver-gps-action-button" onClick={() => openDriverLocationSettings().catch(() => {})}>Konum ve İzin Ayarları</button>}
      <details className="driver-gps-details">
        <summary>{t("GPS Ayrıntıları")} · {t("Son Gönderim")}: {formatTime(lastSentAt, language)}</summary>
        <div className="driver-gps-summary">
        <GpsRow
          label="Konum İzni"
          value={getPermissionLabel(
            permissionState,
          )}
        />

        <GpsRow
          label="Enlem"
          value={
            location?.latitude != null
              ? location.latitude
                  .toFixed(7)
              : "Bekleniyor"
          }
        />

        <GpsRow
          label="Boylam"
          value={
            location?.longitude != null
              ? location.longitude
                  .toFixed(7)
              : "Bekleniyor"
          }
        />

        <GpsRow
          label="Hassasiyet"
          value={
            location?.accuracy
              ? `${Math.round(
                  location.accuracy,
                )} metre`
              : "Bekleniyor"
          }
        />

        <GpsRow
          label="Hız"
          value={
            Number.isFinite(
              location?.speed,
            ) &&
            location.speed >= 0
              ? `${(
                  location.speed *
                  3.6
                ).toFixed(1)} km/s`
              : "Bilinmiyor"
          }
        />

        <GpsRow
          label="Son Gönderim"
          value={formatTime(
            lastSentAt,
            language,
          )}
        />
      </div>
      </details>

      {error && (
        <div className="driver-action-message error">
          {error}
        </div>
      )}
    </section>
  );
}

function GpsRow({
  label,
  value,
}) {
  return (
    <div className="driver-gps-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getPermissionLabel(
  state,
) {
  const labels = {
    unknown: "Konum izni bekleniyor",
    prompt: "Konum izni bekleniyor",
    granted: "Konum izni verildi",
    denied: "Konum izni reddedildi",
    services_off: "Telefonun konum servisi kapalı",
  };

  return labels[state] || state;
}

function formatTime(value, language) {
  if (!value) {
    return "Henüz gönderilmedi";
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "Bilinmiyor";
  }

  return date.toLocaleTimeString(
    language,
    {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    },
  );
}
