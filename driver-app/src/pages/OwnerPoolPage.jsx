import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import ownerPoolService from "../services/ownerPoolService";
import { isPoolConflict, isPoolUnavailable } from "../services/ownerPoolApi.mjs";
import "../styles/owner-pool.css";

export default function OwnerPoolPage({ onBack, onAccepted, onUnavailable }) {
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selection, setSelection] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const sequence = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++sequence.current;
    setLoading(true); setError("");
    try {
      const context = await ownerPoolService.context();
      if (requestId !== sequence.current) return;
      if (!context.canView) { setJobs([]); onUnavailable(); return; }
      const next = await ownerPoolService.jobs();
      if (requestId === sequence.current) setJobs(next);
    } catch (e) {
      if (requestId !== sequence.current) return;
      setJobs([]);
      if (isPoolUnavailable(e)) onUnavailable();
      else setError("Havuz yüklenemedi. Lütfen yenileyin.");
    } finally {
      if (requestId === sequence.current) setLoading(false);
    }
  }, [onUnavailable]);

  useEffect(() => {
    refresh();
    return () => { sequence.current++; };
  }, [refresh]);

  function choose(job, action) {
    setSelection({ job, action }); setReason(""); setError(""); setNotice("");
  }
  async function confirmAction() {
    if (!selection || inFlight.current) return;
    if (selection.action === "reject" && reason.trim().length < 3) return;
    inFlight.current = true; setBusy(true); setError(""); setNotice("");
    ++sequence.current; // discard stale list requests
    try {
      if (selection.action === "accept") {
        const id = await ownerPoolService.accept(selection.job.id);
        setSelection(null);
        // Driver home reloads the authoritative assigned transfer list.
        await onAccepted(id);
        return;
      }
      await ownerPoolService.reject(selection.job.id, reason);
      setSelection(null);
      setNotice("İş reddedildi.");
      await refresh();
    } catch (e) {
      setSelection(null);
      if (isPoolUnavailable(e)) { setJobs([]); onUnavailable(); return; }
      await refresh();
      setError(isPoolConflict(e)
        ? "Bu iş artık havuzda olmayabilir. Liste güncellendi."
        : "İşlem sonucu doğrulanamadı. Tekrar işlem yapmadan listeyi kontrol edin.");
    } finally { inFlight.current = false; setBusy(false); }
  }

  return (
    <section className="owner-pool" aria-label={t("İş Havuzu")}>
      <div className="owner-pool-heading">
        <div><small>SKYFLEET AI</small><h2>{t("İş Havuzu")}</h2><p>{t("Uygun transferleri inceleyin ve kendi aracınızla alın.")}</p></div>
        <button type="button" disabled={busy} onClick={onBack}>{t("Transferlerime dön")}</button>
      </div>
      <button type="button" disabled={loading || busy || !!selection} onClick={refresh}>{t("Yenile")}</button>
      {error && <p role="alert" className="owner-pool-error">{t(error)}</p>}
      {notice && <p role="status">{t(notice)}</p>}
      {loading && <p role="status">{t("Havuz yükleniyor...")}</p>}
      {!loading && !jobs.length && !error && <p>{t("Şu anda açık iş yok.")}</p>}
      {!loading && jobs.map(job => (
        <article key={job.id} className="owner-pool-card">
          <div className="owner-pool-amount"><small>{t("Kazancınız")}</small><strong>{job.supplierAmount} {job.currency}</strong></div>
          <p className="owner-pool-time">{new Intl.DateTimeFormat(language, {dateStyle:"medium",timeStyle:"short"}).format(new Date(job.pickupTime))}</p>
          <div className="owner-pool-route"><div><small>{t("Alış noktası")}</small><strong>{job.pickup}</strong></div><div><small>{t("Bırakış noktası")}</small><strong>{job.dropoff}</strong></div></div>
          <p>{job.vehicleType}{job.passengers != null && (" · " + job.passengers + " " + t("Yolcu"))}{job.luggageCount != null && (" · " + job.luggageCount + " " + t("Bagaj"))}</p>
          <div className="owner-pool-actions">
            <button disabled={busy || !!selection} type="button" onClick={() => choose(job,"reject")}>{t("Reddet")}</button>
            <button disabled={busy || !!selection} type="button" className="owner-pool-primary" onClick={() => choose(job,"accept")}>{t("Kabul Et")}</button>
          </div>
        </article>
      ))}
      {selection && <section className="owner-pool-confirm" role="dialog" aria-modal="true" aria-label={t("İşlemi onayla")}>
        <h3>{t(selection.action === "accept" ? "Bu işi kendi aracınızla kabul edin" : "Bu işi reddedin")}</h3>
        <p>{selection.job.pickup} → {selection.job.dropoff}</p>
        <strong>{selection.job.supplierAmount} {selection.job.currency}</strong>
        {selection.action === "reject" && <label>{t("Ret nedeni")}<textarea value={reason} maxLength={500} onChange={e => setReason(e.target.value)} disabled={busy} /></label>}
        <div className="owner-pool-actions">
          <button type="button" disabled={busy} onClick={() => setSelection(null)}>{t("Vazgeç")}</button>
          <button type="button" className="owner-pool-primary" disabled={busy || (selection.action === "reject" && reason.trim().length < 3)} onClick={confirmAction}>{t("İşlemi onayla")}</button>
        </div>
      </section>}
    </section>
  );
}
