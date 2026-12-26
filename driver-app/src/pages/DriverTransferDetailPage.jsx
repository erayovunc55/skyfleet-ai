import { getCurrentDriverLocation, locationErrorMessage } from "../services/currentLocation";
import DriverJourneySteps from "../components/DriverJourneySteps";
import DriverArrivalWarning from "../components/DriverArrivalWarning";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import DriverGpsPanel from "../components/DriverGpsPanel";
import DriverLiveMap from "../components/DriverLiveMap";
import SlideToConfirm from "../components/SlideToConfirm";
import NoShowEvidencePanel from "../components/NoShowEvidencePanel";
import transferService from "../services/transferService";
import { reconcileStatusConflict } from "../services/ownerPoolApi.mjs";
import { createTrackingWhatsAppMessage, createWhatsAppMessage } from "../services/passengerMessages";
import { getRouteAddress, getRouteDestination } from "../services/transferRoute";
import { useLanguage } from "../i18n";

const STATUS_FLOW = [
  { current: "pending", next: "on_the_way", label: "Yola çıktım", icon: "✓" },
  { current: "accepted", next: "on_the_way", label: "Yola çıktım", icon: "🚐" },
  { current: "on_the_way", next: "arrived", label: "Konumdayım", icon: "📍" },
  { current: "arrived", next: "passenger_on_board", label: "Yolcu geldi", icon: "👤" },
  { current: "passenger_called", next: "passenger_on_board", label: "Yolcu geldi", icon: "👤" },
  { current: "passenger_on_board", next: "completed", label: "Transfer tamamlandı", icon: "🏁" },
  { current: "trip_started", next: "completed", label: "Transfer tamamlandı", icon: "🏁" },
];

const NO_SHOW_ALLOWED_STATUSES = ["arrived"];
const GPS_ACTIVE_STATUSES = ["accepted", "on_the_way", "arrived", "passenger_called", "passenger_on_board", "trip_started"];
const TRACKING_SHARE_STATUSES = ["on_the_way", "arrived", "passenger_called", "passenger_on_board", "trip_started", "completed", "no_show"];

export default function DriverTransferDetailPage({ initialTransfer, onBack, onTransferUpdated }) {
  const { language } = useLanguage();
  const [transfer, setTransfer] = useState(initialTransfer);
  const [showNoShowEvidence, setShowNoShowEvidence] = useState(false);
  const shouldEnableGps = Boolean(transfer?.id && GPS_ACTIVE_STATUSES.includes(transfer.status));
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [arrivalWarning, setArrivalWarning] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [trackingUrl, setTrackingUrl] = useState(initialTransfer?.tracking_url || "");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [driverLocation, setDriverLocation] = useState(null);
  const canShareTracking = !transfer.is_supplier_external && TRACKING_SHARE_STATUSES.includes(transfer.status);

  useEffect(() => {
    if (!canShareTracking) { setTrackingUrl(""); return; }
    if (transfer?.tracking_url && transfer.tracking_url !== trackingUrl) { setTrackingUrl(transfer.tracking_url); return; }
    if (trackingUrl) return;
    let active = true;
    async function loadTrackingLink() {
      setTrackingLoading(true);
      try {
        const data = await transferService.getTrackingLink(transfer.id);
        if (active) setTrackingUrl(data?.tracking_url || "");
      } catch (requestError) {
        if (active && ![409, 410].includes(requestError?.response?.status)) {
          setError(requestError?.response?.data?.message || "Takip bağlantısı alınamadı.");
        }
      } finally { if (active) setTrackingLoading(false); }
    }
    loadTrackingLink();
    return () => { active = false; };
  }, [canShareTracking, transfer.id, transfer?.tracking_url, trackingUrl]);

  const nextAction = useMemo(() => STATUS_FLOW.find((item) => item.current === transfer.status) || null, [transfer.status]);
  const canCreateNoShowEvidence = NO_SHOW_ALLOWED_STATUSES.includes(transfer.status);

  async function updateStatus(status, note = null, acknowledged = false) {
    if (savingRef.current) return null;
    savingRef.current = true;
    setSaving(true); setError(""); setMessage("");
    try {
      let coords = {};
      if (status === "arrived") {
        try { coords = await getCurrentDriverLocation(); }
        catch (gpsError) { setError(locationErrorMessage(gpsError)); return null; }
      }
      const response = await transferService.updateStatus(transfer.id, status, note, { ...coords, arrival_warning_ack: acknowledged });
      setArrivalWarning(null);
      const updatedTransfer = response?.data || transfer;
      if (updatedTransfer?.tracking_url) setTrackingUrl(updatedTransfer.tracking_url);
      setTransfer(updatedTransfer);
      onTransferUpdated?.(updatedTransfer);
      setMessage(response?.message || "Transfer durumu güncellendi.");
      return updatedTransfer;
    } catch (requestError) {
      if (requestError?.response?.data?.code === "arrival_warning") { setArrivalWarning(requestError.response.data.arrival_check); return null; }
      if (requestError?.response?.status === 409) {
        try {
          const authoritative = await reconcileStatusConflict(requestError, transfer.id, () => transferService.getAssignedTransfers());
          if (authoritative && authoritative.status !== transfer.status) {
            setTransfer(authoritative);
            setTrackingUrl(authoritative.tracking_url || "");
            setArrivalWarning(null);
            onTransferUpdated?.(authoritative);
            setMessage("Transferin güncel durumu sunucudan yenilendi.");
            return authoritative;
          }
        } catch { /* Keep the original error; no blind retry. */ }
      }
      const validationErrors = requestError?.response?.data?.errors;
      const validationMessage = validationErrors ? Object.values(validationErrors).flat().find(Boolean) : null;
      setError(validationMessage || requestError?.response?.data?.message || requestError?.message || "İşlem tamamlanamadı.");
      return null;
    } finally { savingRef.current = false; setSaving(false); }
  }

  async function callPassenger() {
    setError(""); setMessage("");
    const phone = normalizePhone(transfer.passenger_phone);
    if (!phone) { setError("Yolcu telefon bilgisi bulunmuyor."); return; }
    const location = await getContactLocation();
    try {
      const response = await transferService.recordContactEvent(transfer.id, "passenger_call_attempted", location, "Sürücü yolcu arama düğmesine bastı.");
      appendContactEvent(response?.data?.event);
    } catch { setError("Arama açıldı ancak iletişim kaydı oluşturulamadı."); }
    window.location.href = `tel:${phone}`;
  }

  async function openWhatsApp() {
    setError(""); setMessage("");
    const phone = normalizePhone(transfer.passenger_phone);
    if (!phone) { setError("Yolcu telefon bilgisi bulunmuyor."); return; }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(createWhatsAppMessage(transfer))}`;
    window.open(url, "_blank", "noopener,noreferrer");
    const location = await getContactLocation();
    try {
      const response = await transferService.recordContactEvent(transfer.id, "passenger_whatsapp_opened", location, "Sürücü yolcu için WhatsApp görüşmesini açtı.");
      appendContactEvent(response?.data?.event);
    } catch { setError("WhatsApp açıldı ancak iletişim kaydı oluşturulamadı."); }
  }

  async function shareTrackingWithPassenger() {
    setError(""); setMessage("");
    const phone = normalizePhone(transfer.passenger_phone);
    if (!phone) { setError("Yolcu telefon bilgisi bulunmuyor."); return; }
    let resolvedTrackingUrl = trackingUrl;
    if (!resolvedTrackingUrl) {
      setTrackingLoading(true);
      try {
        const data = await transferService.getTrackingLink(transfer.id);
        resolvedTrackingUrl = data?.tracking_url || "";
        setTrackingUrl(resolvedTrackingUrl);
      } catch (requestError) {
        setError(requestError?.response?.data?.message || "Takip bağlantısı hazırlanamadı."); return;
      } finally { setTrackingLoading(false); }
    }
    if (!resolvedTrackingUrl) { setError("Takip bağlantısı bulunamadı."); return; }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(createTrackingWhatsAppMessage(transfer, resolvedTrackingUrl))}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setMessage("Yolcu takip mesajı WhatsApp'ta hazırlandı.");
  }

  async function copyTrackingLink() {
    setError(""); setMessage("");
    if (!trackingUrl) { setError("Takip bağlantısı henüz hazır değil."); return; }
    try { await navigator.clipboard.writeText(trackingUrl); setMessage("Takip bağlantısı kopyalandı."); }
    catch { setError("Bağlantı kopyalanamadı."); }
  }

  function appendContactEvent(event) {
    if (!event) return;
    const updatedTransfer = { ...transfer, events: [...(Array.isArray(transfer.events) ? transfer.events : []), event] };
    setTransfer(updatedTransfer); onTransferUpdated?.(updatedTransfer);
  }

  function openNavigation(type) {
    setError(""); setMessage("");
    const destination = getRouteDestination(transfer, type);
    if (!destination) { setError("Navigasyon için konum bilgisi bulunmuyor."); return; }
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`, "_blank", "noopener,noreferrer");
  }

  function openNoShowEvidence() { setError(""); setMessage(""); setShowNoShowEvidence(true); }

  async function handleEvidenceSaved() {
    setShowNoShowEvidence(false);
    await updateStatus("no_show", "No Show fotoğraf kanıtı yüklenerek sürücü tarafından kaydedildi.");
  }

  function handlePrimaryAction() { if (!nextAction || saving) return; return updateStatus(nextAction.next); }

  return (
    <main className={`driver-detail-page driver-detail-compact${nextAction ? " has-status-dock" : ""}`}>
      <header className="driver-detail-header">
        <button type="button" onClick={onBack} aria-label="Transfer listesine dön">←</button>
        <div><small>{transfer.booking_reference || `TRANSFER #${transfer.id}`}</small><h1>Transfer Detayı</h1></div>
        <StatusPill status={transfer.status} />
      </header>

      <section className="driver-route-card">
        <RoutePoint tone="pickup" label="Alış" value={getPickupLabel(transfer)} secondary={transfer.pickup_point?.name || transfer.meet_point} />
        <div className="driver-route-line" />
        <RoutePoint tone="dropoff" label="Bırakış" value={getDropoffLabel(transfer)} secondary={transfer.dropoff_point?.name} />
        <div className="driver-route-actions">
          <button type="button" onClick={() => openNavigation("pickup")}>📍 Alış Noktasına Git</button>
          <button type="button" onClick={() => openNavigation("dropoff")}>🏁 Bırakış Noktasına Git</button>
        </div>
      </section>

      <section className="driver-detail-grid">
        <InfoCard title="Yolcu">
          <InfoRow label="Ad Soyad" value={transfer.passenger_name || "Belirtilmedi"} />
          <InfoRow label="Telefon" value={transfer.passenger_phone || "Belirtilmedi"} />
          <InfoRow label="Yolcu" value={`${getPassengerCount(transfer)} kişi`} />
          <InfoRow label="Bagaj" value={`${Number(transfer.luggage_count || 0)} adet`} />
          <div className="driver-contact-actions"><button type="button" onClick={callPassenger}>☎ Yolcuyu Ara</button><button type="button" onClick={openWhatsApp}>💬 WhatsApp</button></div>
        </InfoCard>
        <details className="driver-info-card driver-flight-details">
          <summary>Uçuş · {transfer.flight_number || "Belirtilmedi"} · {formatDateTime(transfer.pickup_time, language)}</summary>
          <InfoRow label="Uçuş" value={transfer.flight_number || "Belirtilmedi"} />
          <InfoRow label="Havayolu" value={transfer.airline || "Belirtilmedi"} />
          <InfoRow label="Terminal" value={transfer.terminal || "Belirtilmedi"} />
          <InfoRow label="Alış Zamanı" value={formatDateTime(transfer.pickup_time, language)} />
        </details>
      </section>

      <DriverJourneySteps status={transfer.status} language={language} />
      <DriverGpsPanel transferId={transfer.id} enabled={shouldEnableGps} onLocationChange={setDriverLocation} />

      <DriverLiveMap location={driverLocation} enabled={shouldEnableGps} />

      {canShareTracking && (
        <section className="driver-tracking-share-card">
          <h2>Takip Bağlantısı</h2>
          <div className="driver-tracking-share-actions">
            <button type="button" disabled={trackingLoading || !trackingUrl} onClick={shareTrackingWithPassenger}>💬 WhatsApp ile Gönder</button>
            <button type="button" disabled={!trackingUrl} onClick={copyTrackingLink}>🔗 Linki Kopyala</button>
          </div>
        </section>
      )}

      {!nextAction && error && <div className="driver-action-message error" role="alert">{error}</div>}
      {!nextAction && message && <div className="driver-action-message success" role="status">{message}</div>}

      {nextAction && !showNoShowEvidence && (
        <section className="driver-status-dock">
          {arrivalWarning && <DriverArrivalWarning check={arrivalWarning} language={language} busy={saving} onCancel={() => setArrivalWarning(null)} onConfirm={() => updateStatus("arrived", null, true)} />}
          {error && <div className="driver-action-message error" role="alert">{error}</div>}
          {message && <div className="driver-action-message success" role="status">{message}</div>}
          <SlideToConfirm key={`${transfer.id}-${transfer.status}`} label={nextAction.label} icon={nextAction.icon} disabled={saving || Boolean(arrivalWarning)} onConfirm={handlePrimaryAction} />
          <p>Yalnızca araç güvenli şekilde dururken kullanın.</p>
        </section>
      )}

      {canCreateNoShowEvidence && (
        <section className="driver-no-show-card"><button type="button" disabled={saving} onClick={openNoShowEvidence}>⚠ Konumdayım ama yolcu gelmedi</button></section>
      )}

      {showNoShowEvidence && (
        <NoShowEvidencePanel transfer={transfer} onEvidenceSaved={handleEvidenceSaved} onCancel={() => setShowNoShowEvidence(false)} />
      )}
    </main>
  );
}

function StatusPill({ status }) { return <span className={`driver-status-pill status-${status}`}>{statusLabel(status)}</span>; }
function RoutePoint({ tone, label, value, secondary }) { return <div className={`driver-route-point ${tone}`}><span>{label}</span><strong>{value}</strong>{secondary && <small>{secondary}</small>}</div>; }
function InfoCard({ title, children }) { return <article className="driver-info-card"><h2>{title}</h2>{children}</article>; }
function InfoRow({ label, value }) { return <div className="driver-info-row"><span>{label}</span><strong>{value}</strong></div>; }
function normalizePhone(value) { if (!value) return ""; let phone = String(value).replace(/\D/g, ""); if (phone.startsWith("00")) phone = phone.slice(2); if (phone.length === 10 && phone.startsWith("5")) phone = `90${phone}`; if (phone.length === 11 && phone.startsWith("0")) phone = `90${phone.slice(1)}`; return phone; }
function getPassengerCount(transfer) { return Number(transfer.adult || 0) + Number(transfer.child || 0) + Number(transfer.baby || 0); }
function getPickupLabel(transfer) { return getRouteAddress(transfer, "pickup"); }
function getDropoffLabel(transfer) { return getRouteAddress(transfer, "dropoff"); }
function formatDateTime(value, language) { if (!value) return "Belirtilmedi"; const date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toLocaleString(language, { dateStyle: "short", timeStyle: "short", hour12: false }); }
function statusLabel(status) { const labels = { pending:"Bekliyor", accepted:"Kabul Edildi", on_the_way:"Yola Çıktım", arrived:"Konumdayım", passenger_called:"Yolcu Arandı", passenger_on_board:"Yolcu Geldi", trip_started:"Yolculuk Başladı", completed:"Tamamlandı", no_show:"Yolcu Gelmedi", cancelled:"İptal Edildi" }; return labels[status] || status; }
async function getContactLocation() {
  try { return await getCurrentDriverLocation({ timeout: 10000 }); }
  catch { return {}; }
}

