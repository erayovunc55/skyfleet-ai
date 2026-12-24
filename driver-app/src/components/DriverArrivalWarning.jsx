import { useEffect, useRef } from 'react';
export default function DriverArrivalWarning({check, language='tr', busy, confirmDisabled = false, onCancel, onConfirm}) {
  const cancel = useRef(null); const tr = language === 'tr';
  useEffect(()=>{ const previous=document.activeElement; cancel.current?.focus(); return ()=>previous?.focus?.(); },[]);
  const text = check.kind === 'outside'
    ? (tr ? `Alış noktasından yaklaşık ${check.distance_m} metre uzaktasınız. İzin verilen yakınlık 300 metre.` : `You are approximately ${check.distance_m} metres from pickup. Pickup radius is 300 metres.`)
    : (tr ? 'Alış konumu veya GPS doğruluğu nedeniyle doğru noktada olduğunuz doğrulanamadı.' : 'Your pickup position could not be verified because pickup coordinates or accurate GPS are unavailable.');
  return <section role="alert" style={{maxHeight:'45vh',overflowY:'auto',padding:16,border:'2px solid #ffca62',borderRadius:12,background:'#302819',color:'#fff',marginBottom:12}}>
    <strong>{tr ? 'Konum uyarısı' : 'Location warning'}</strong><p>{text}</p>
    {check.accuracy_m != null && <p>{tr ? 'GPS doğruluğu' : 'GPS accuracy'}: ±{Math.round(check.accuracy_m)} m</p>}
    <p>{tr ? 'Alış adresini kontrol edin. Devam ederseniz uyarıyı onayladığınız operasyon kaydına yazılır.' : 'Check the pickup address. Continuing records your acknowledgement in the operation history.'}</p>
    <div style={{display:'flex',gap:12,flexWrap:'wrap'}}><button ref={cancel} disabled={busy} type="button" onClick={onCancel}>{tr ? 'Vazgeç / konumu kontrol et' : 'Cancel / check location'}</button><button disabled={busy || confirmDisabled} type="button" onClick={onConfirm}>{tr ? 'Uyarıyı gördüm, konumdayım' : 'Acknowledge warning, I am at pickup'}</button></div>
  </section>;
}
