import { useRef, useState } from "react";
import apiClient from "../services/apiClient";
import { useLanguage } from "../i18n";

export default function DriverAccountDeletionPage({ applicant = false, applicationId, onBack }) {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || !confirmed) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = { password: data.get("password"), confirm: true };
    if (applicant) {
      payload.application_id = data.get("application_id");
      payload.email = data.get("email");
    }
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      const { data: result } = await apiClient.post(
        applicant ? "/public/driver-application-account-deletion" : "/driver/account-deletion",
        payload,
      );
      if (result?.status !== "pending" || typeof result.reference !== "string" || !result.reference) {
        throw new Error("Invalid deletion response");
      }
      setReference(result.reference);
    } catch (err) {
      setError(err.response?.data?.code === "invalid_credentials"
        ? "Bilgiler veya şifre doğrulanamadı."
        : err.response?.status === 429
          ? "Çok fazla deneme. Bir dakika sonra tekrar deneyin."
          : "Talep gönderilemedi. Tekrar deneyin; aynı talep ikinci kez oluşturulmaz.");
    } finally {
      const password = form.elements.namedItem("password");
      if (password) password.value = "";
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section className="driver-login-card driver-application-card" style={{ width: "100%", boxSizing: "border-box", margin: "16px auto", maxWidth: 600 }}>
      <button type="button" onClick={onBack} disabled={submitting}>{t("Geri dön")}</button>
      <h1>{t("Hesap silme")}</h1>
      {reference ? (
        <div role="status">
          <h2>{t("Silme talebiniz alındı.")}</h2>
          <p>{t("Talep referansı")}: <strong>{reference}</strong></p>
          <p>{t("Talebinizi en geç 30 gün içinde tamamlayacağız ve tamamlandığında sizi kayıtlı iletişim bilgileriniz üzerinden bilgilendireceğiz.")}</p>
        </div>
      ) : (
        <>
          <p>{t("Bu işlem hesabınızın ve ilgili kişisel verilerinizin kalıcı olarak silinmesini başlatır. Yasal olarak saklanması zorunlu olan işlem ve mali kayıtlar yalnızca gerekli süre boyunca saklanabilir.")}</p>
          <p>{t("Bağlı bireysel tedarikçi hesabınız ve başvuru verileriniz de incelenir. Başka kişilerin hesapları ve ortak şirket kayıtları silinmez.")}</p>
          <p>{t("Talebinizi en geç 30 gün içinde tamamlayacağız ve tamamlandığında sizi kayıtlı iletişim bilgileriniz üzerinden bilgilendireceğiz.")}</p>
          <form onSubmit={submit}>
            <fieldset disabled={submitting}>
              {applicant && <>
                <label>{t("Başvuru numarası")}<input name="application_id" type="number" inputMode="numeric" min="1" step="1" required defaultValue={applicationId || ""} /></label>
                <label>{t("Başvuru e-postası")}<input name="email" type="email" autoComplete="username" required maxLength={255} /></label>
              </>}
              <label>{t("Mevcut şifreniz")}<input name="password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
              <label className="driver-application-consent">
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required />
                {t("Hesabımın ve ilgili kişisel verilerimin kalıcı olarak silinmesini istiyorum.")}
              </label>
            </fieldset>
            {error && <div className="driver-login-error" role="alert">{t(error)}</div>}
            <button type="submit" disabled={submitting || !confirmed} style={{ background: "#b91c1c", color: "#fff" }}>
              {t(submitting ? "Talep gönderiliyor…" : "Silme talebini gönder")}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
