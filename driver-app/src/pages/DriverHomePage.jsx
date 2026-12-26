import { useEffect, useMemo, useState } from "react";
import OwnerPoolPage from "./OwnerPoolPage";
import ownerPoolService from "../services/ownerPoolService";
import { canProbeOwnerPool } from "../services/ownerPoolApi.mjs";
import DriverAccountDeletionPage from "./DriverAccountDeletionPage";
import DriverTransferCard from "../components/DriverTransferCard";
import DriverMeetingPreference from "../components/DriverMeetingPreference";
import { useCallback } from "react";
import DriverTransferDetailPage from "./DriverTransferDetailPage";
import transferService from "../services/transferService";
import { createDriverHomeReads } from "../services/driverHomeReads.mjs";
import { useLanguage } from "../i18n";
import {
  listenForForegroundMessages,
  registerForPushNotifications,
} from "../services/firebaseMessagingService";

export default function DriverHomePage({ user, onLogout }) {
  const { t } = useLanguage();
  const storageKey = `skyfleet_driver_notifications_${user?.id || "driver"}`;
  const [transfers, setTransfers] = useState([]);
  const [dashboard, setDashboard] = useState({ assigned: 0, ongoing: 0, waiting: 0, completedToday: 0, completedThisMonth: 0 });
  const [notifications, setNotifications] = useState(() => readNotifications(storageKey));
  const [activeView, setActiveView] = useState("transfers");
  const [transferTab, setTransferTab] = useState("active");
  const [pushStatus, setPushStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [ownerContext, setOwnerContext] = useState({ linked: false, canView: false });
  const [poolNotice, setPoolNotice] = useState("");

  const ownerFeatureEnabled = import.meta.env.VITE_OWNER_POOL_ENABLED === "true";
  useEffect(() => {
    let disposed = false;
    if (!canProbeOwnerPool(user, ownerFeatureEnabled)) {
      setOwnerContext({ linked: false, canView: false });
      return;
    }
    async function loadOwnerContext() {
      try {
        const context = await ownerPoolService.context();
        if (!disposed) setOwnerContext(context);
      } catch {
        if (!disposed) setOwnerContext({ linked: false, canView: false });
      }
    }
    loadOwnerContext();
    const timer = window.setInterval(loadOwnerContext, 30000);
    return () => { disposed = true; window.clearInterval(timer); };
  }, [user?.id, user?.supplier_id, user?.role, ownerFeatureEnabled]);
  useEffect(() => {
    if (activeView === "pool" && !ownerContext.canView) setActiveView("transfers");
  }, [activeView, ownerContext.canView]);

  const onPoolUnavailable = useCallback(() => {
    setOwnerContext({ linked: false, canView: false });
    setActiveView("transfers");
    setPoolNotice("Havuz erişimi şu anda kullanılamıyor.");
  }, []);

  const addNotification = useCallback((item) => {
    setNotifications((current) => {
      if (current.some((existing) => existing.id === item.id)) return current;
      const updated = [item, ...current].slice(0, 100);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return updated;
    });
  }, [storageKey]);

  const createPickupReminders = useCallback((items) => {
    const now = Date.now();
    const eligibleStatuses = new Set(["pending", "assigned", "accepted"]);
    items.forEach((transfer) => {
      if (!eligibleStatuses.has(transfer.status)) return;
      const pickupDate = parseDate(transfer.pickup_time);
      if (!pickupDate) return;
      const minutesRemaining = Math.ceil((pickupDate.getTime() - now) / 60000);
      if (minutesRemaining <= 0 || minutesRemaining > 60) return;
      addNotification({
        id: `pickup-60-${transfer.id}`,
        transferId: transfer.id,
        title: "Alış saatine 60 dakika kaldı",
        message: `${transfer.booking_reference || `Transfer #${transfer.id}`} · ${transfer.pickup || "Alış noktası"}`,
        createdAt: new Date().toISOString(),
        read: false,
      });
    });
  }, [addNotification]);

  const homeReads = useMemo(() => createDriverHomeReads({
    getTransfers: () => transferService.getAssignedTransfers(),
    getDashboard: () => transferService.getDashboard(),
    onTransfers: items => {
      setTransfers(items);
      createPickupReminders(items);
    },
    onDashboard: dashboardData => setDashboard({
      assigned: dashboardData?.assigned ?? 0,
      ongoing: dashboardData?.ongoing ?? 0,
      waiting: dashboardData?.waiting ?? 0,
      completedToday: dashboardData?.completedToday ?? 0,
      completedThisMonth: dashboardData?.completedThisMonth ?? 0,
    }),
    onError: requestError => setError(requestError
      ? requestError?.response?.data?.message || requestError?.message || "Transferler yüklenemedi."
      : ""),
    onLoading: setLoading,
  }), [user?.id, createPickupReminders]);
  const loadData = homeReads.load;

  useEffect(() => {
    loadData(true);
    const intervalId = window.setInterval(() => loadData(false), 15000);
    return () => {
      window.clearInterval(intervalId);
      homeReads.cancel();
    };
  }, [homeReads, loadData]);

  useEffect(() => {
    let stopListening = () => {};

    listenForForegroundMessages((payload) => {
      const transferId = Number(payload?.data?.transfer_id || 0) || null;
      const item = {
        id: payload?.data?.type === "pickup_60_minutes" && transferId
          ? `pickup-60-${transferId}`
          : payload?.messageId || `firebase-${Date.now()}`,
        transferId,
        title: payload?.notification?.title || "Skyfleet bildirimi",
        message: payload?.notification?.body || "Yeni bildiriminiz var.",
        createdAt: new Date().toISOString(),
        read: false,
      };
      addNotification(item);
    }).then((unsubscribe) => { stopListening = unsubscribe; });

    if ("Notification" in window && Notification.permission === "granted") {
      registerForPushNotifications({ requestPermission: false })
        .then(() => setPushStatus("Bildirimler açık"))
        .catch(() => setPushStatus("Bildirim kaydı yenilenemedi"));
    }

    return () => stopListening();
  }, [addNotification]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  const activeTransfers = useMemo(
    () => transfers.filter((transfer) => !["completed", "no_show", "cancelled"].includes(transfer.status)),
    [transfers],
  );

  const completedTransfers = useMemo(
    () => transfers.filter((transfer) => transfer.status === "completed"),
    [transfers],
  );

  const visibleTransfers = transferTab === "completed"
    ? completedTransfers
    : activeTransfers;

  async function handlePoolAccepted(id) {
    setPoolNotice("");
    setActiveView("transfers");
    setTransferTab("active");
    const confirmed = await homeReads.refreshAccepted(id);
    if (confirmed === null) return;
    if (!confirmed) {
      setPoolNotice("Kabul kaydı alındı ancak transfer listesi henüz doğrulanamadı. Lütfen yenileyin.");
    } else {
      setPoolNotice("Transfer kendi aracınıza atandı.");
    }
  }

  function handleTransferUpdated(updatedTransfer) {
    homeReads.invalidateTransfers();
    setError("");
    setSelectedTransfer(updatedTransfer);
    setTransfers((current) => current.map((item) => item.id === updatedTransfer.id ? updatedTransfer : item));
  }

  function markAllRead() {
    setNotifications((current) => {
      const updated = current.map((item) => ({ ...item, read: true }));
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return updated;
    });
  }

  function openNotification(notification) {
    setNotifications((current) => {
      const updated = current.map((item) => item.id === notification.id ? { ...item, read: true } : item);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return updated;
    });
    const transfer = transfers.find((item) => item.id === notification.transferId);
    if (transfer) setSelectedTransfer(transfer);
  }

  async function enableBrowserNotifications() {
    setPushStatus("Bildirim açılıyor...");
    try {
      await registerForPushNotifications();
      setPushStatus("Bildirimler açık");
    } catch (requestError) {
      setPushStatus(requestError?.response?.data?.message || requestError?.message || "Bildirim açılamadı.");
    }
  }

  if (selectedTransfer) {
    return (
      <DriverTransferDetailPage
        user={user}
        initialTransfer={selectedTransfer}
        onBack={() => setSelectedTransfer(null)}
        onTransferUpdated={handleTransferUpdated}
      />
    );
  }

  return (
    <main className="driver-home-page">
      <header>
        <div><small>SKYFLEET AI</small><h1>{t("Merhaba")}, {user?.name}</h1></div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {!ownerContext.linked && user?.supplier_company?.application_type === "individual" && (
            <a href="https://skytriptransfer.com/supplier/" target="_blank" rel="noreferrer">
              {t("Tedarikçi girişi / Açık işler")}
            </a>
          )}
          <button type="button" onClick={() => setActiveView("notifications")} style={{ position: "relative" }}>
            🔔 {t("Bildirimler")}
            {unreadCount > 0 && <span style={{ marginLeft: "7px", padding: "2px 7px", borderRadius: "999px", background: "#dc2626", color: "#fff", fontWeight: 800 }}>{unreadCount}</span>}
          </button>
          <button type="button" onClick={onLogout}>{t("Çıkış")}</button>
        </div>
      </header>

      {ownerContext.canView && (
        <nav className="driver-transfer-tabs" aria-label={t("İş Havuzu")}>
          <button type="button" className={activeView === "transfers" ? "active" : ""} onClick={() => setActiveView("transfers")}>{t("Transferlerim")}</button>
          <button type="button" className={activeView === "pool" ? "active" : ""} onClick={() => { setPoolNotice(""); setActiveView("pool"); }}>{t("İş Havuzu")}</button>
        </nav>
      )}
      {poolNotice && <div className="driver-page-state" role="status">{t(poolNotice)}</div>}
      <button type="button" onClick={() => setActiveView("account-deletion")} style={{ margin: "12px 0", padding: "10px 14px", minHeight: 44 }}>
        {t("Hesabımı sil")}
      </button>
      {activeView === "account-deletion" ? (
        <DriverAccountDeletionPage onBack={() => setActiveView("transfers")} />
      ) : activeView !== "pool" ? <DriverMeetingPreference /> : null}

      {activeView === "pool" && ownerContext.canView && <OwnerPoolPage onBack={() => setActiveView("transfers")} onAccepted={handlePoolAccepted} onUnavailable={onPoolUnavailable} />}

      {activeView === "transfers" && (
        <>
          <section className="driver-home-summary">
            <div className="driver-summary-grid">
              <Summary label="Atanmış" value={activeTransfers.length} />
              <Summary label="Devam Eden" value={dashboard.ongoing} />
              <Summary label="Bekleyen" value={dashboard.waiting} />
              <Summary label={t("Bu Ay Tamamlanan")} value={dashboard.completedThisMonth} />
            </div>
            <button type="button" disabled={loading} onClick={() => loadData(true)}>Yenile</button>
          </section>

          <section className="driver-transfer-tabs">
            <button
              type="button"
              className={transferTab === "active" ? "active" : ""}
              onClick={() => setTransferTab("active")}
            >
              Aktif Transferler <span>{activeTransfers.length}</span>
            </button>
            <button
              type="button"
              className={transferTab === "completed" ? "active" : ""}
              onClick={() => setTransferTab("completed")}
            >
              Tamamlananlar <span>{completedTransfers.length}</span>
            </button>
          </section>

          {loading && <div className="driver-page-state">Transferler yükleniyor...</div>}
          {error && <div className="driver-page-state error">{error}</div>}
          {!loading && !error && visibleTransfers.length === 0 && (
            <div className="driver-empty-card">
              <strong>{transferTab === "completed" ? "Tamamlanan transfer yok" : "Aktif transfer yok"}</strong>
              <p>{transferTab === "completed" ? "Tamamlanan işler burada arşivlenecek." : "Yeni transfer atandığında burada görünecek."}</p>
            </div>
          )}
          {!loading && !error && visibleTransfers.length > 0 && (
            <section className="driver-transfer-list">
              {visibleTransfers.map((transfer) => <DriverTransferCard key={transfer.id} transfer={transfer} onOpen={setSelectedTransfer} />)}
            </section>
          )}
        </>
      )}

      {activeView === "notifications" && (
        <section style={{ display: "grid", gap: "14px", marginTop: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <div><small>SÜRÜCÜ UYARILARI</small><h2 style={{ margin: "5px 0 0" }}>Bildirimler</h2></div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {(!("Notification" in window) || Notification.permission !== "granted") && <button type="button" onClick={enableBrowserNotifications}>Bildirimleri Aç</button>}
              <button type="button" onClick={markAllRead}>Tümünü Okundu Yap</button>
              <button type="button" onClick={() => setActiveView("transfers")}>Transferlere Dön</button>
            </div>
          </div>
          {pushStatus && <div className="driver-page-state">{pushStatus}</div>}
          {notifications.length === 0 ? (
            <div className="driver-empty-card"><strong>Yeni bildirim yok</strong><p>Alış saatine 60 dakika kalan transferler burada görünecek.</p></div>
          ) : notifications.map((notification) => (
            <button key={notification.id} type="button" onClick={() => openNotification(notification)} style={{ textAlign: "left", padding: "16px", border: notification.read ? "1px solid #cbd5e1" : "2px solid #2563eb", borderRadius: "16px", background: notification.read ? "#fff" : "#eff6ff", color: "#0f172a" }}>
              <strong>{notification.title}</strong>
              <p style={{ margin: "6px 0" }}>{notification.message}</p>
              <small>{formatDateTime(notification.createdAt)}</small>
            </button>
          ))}
        </section>
      )}
    </main>
  );
}

function Summary({ label, value }) {
  return <div className="driver-summary-card"><span>{label}</span><strong>{value}</strong></div>;
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
}

function readNotifications(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

