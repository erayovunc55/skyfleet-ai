# Skyfleet Driver: tek hesaplı tedarikçi/sürücü (gelecek sürüm, taslak)

**Durum:** Android/iOS ortak React arayüzü ve istemci sözleşmesi taslak olarak hazırlanmıştır. Üretim API'si bu yeni uçları henüz sağlamaz. Özellik build-time `VITE_OWNER_POOL_ENABLED=true` verilmedikçe kapalıdır; ayrıca sunucu doğrulanmış sahiplik ve anlık havuz erişimi vermedikçe arayüz görünmez. Aktif iOS Build 6 ve Android 1.1.9'a dokunulmaz. Ayrı geliştirme dalı kullanılır. Yeni mobil sürümün mağazaya gönderimi veya üretim kurulumu bu taslağın parçası değildir.

## Hedef akış

1. Bireysel, tek araçlı tedarikçinin mevcut sürücü kullanıcı hesabı uygulamada tek giriş olarak kalır.
2. Sunucuda ana tedarikçi hesabının sahibi ile gerçek sürücü hesabı arasında yönetici tarafından doğrulanmış tekil sahip-sürücü bağlantısı kurulur. Sırf aynı şirket, aynı ad/telefon/e-posta ya da tek kayıtlı araç/sürücü olması yetki vermez. Birden fazla araçlı tedarikçiler ve çalışan sürücüler ayrı roller kullanmaya devam eder. Şirket sözleşmesi ve hesap yönetimi mevcut ana tedarikçi portalında kalır. Yeni bireysel başvurularda doğrulanmış başvuru verilerinden otomasyon değerlendirilebilir, geriye dönük tahmini bağlantı yapılmaz.
3. Yetkili sürücü uygulamasında Transferlerim ve İş Havuzu sekmelerini görür. Açık işte yolcu kimliği veya brüt müşteri ücreti olmadan tarih/saat, güzergâh, araç, kapasite ve tedarikçi net kazancı görünür.
4. Kabul bir kez açıkça doğrulanır ve sunucuda aynı transaction içinde işi şirkete, bu sürücüye ve kendi aktif aracına atar. Başka tedarikçi işi almışsa 409; ikinci atama, tekrar mail/olay ve yanlış sürücü yok.
5. Ret nedeni zorunlu; ilgili iş tedarikçi için gizlenir. Durumu sunucudan yenilenir.
6. Transferlerim ekranından yerleşik canlı konum, navigasyon, yolcu iletişimi, Yola çıktım > Konumdayım > Yolcu araçta > Tamamlandı kullanılır. 300 m varış kontrolü, açık uyarı/onay ve kanıt mantığı değişmez.
7. İş havuzu erişimini kullanıcı yönetim panelinden tek tek belirler; yeni kayıt otomatik açılmaz. Hesap silme talebi işlevi korunur; sahip-sürücü bağlantısı iptal edilirken iki ayrı hesabın verileri ve ticari kayıtların saklama gereklilikleri ayrıca değerlendirilir.

## Sunucu sözleşmesi (vNext, mevcut üretim API'si DEĞİL)

Tüm endpoint'ler Sanctum kullanır, mevcut driver token ile kimlik doğrulanır. Client tarafından supplier_id, driver_id, vehicle_id, fiyat veya rol kabul edilmez.

| Method | Route relative to current API root | Success |
|---|---|---|
| GET | /driver/owner-pool/context | {data:{linked:true,can_view_pool:true}} |
| GET | /driver/owner-pool/jobs | {data:[{id,pickup,dropoff,pickup_time,supplier_amount,currency,vehicle_type,passengers,luggage_count}]} |
| POST | /driver/owner-pool/jobs/{id}/accept | body {confirm:true}; {data:{id,assigned_to_self:true}} after verified durable assignment |
| POST | /driver/owner-pool/jobs/{id}/reject | body {reason:string}; {data:{id,rejected:true}} |

Her işlemde yeniden kontrol: aktif sürücü, doğrulanmış ve iptal edilmemiş sahiplik bağlantısı, aynı aktif onaylı bireysel tedarikçi, aktif ana tedarikçi hesabı (personel değil), gerekli sözleşme onaylı, yöneticinin açtığı pool_access, aktif/operasyonel kendi aracı, güncel uygunluk. İş havuzundaki mevcut fiyat/komisyon/ret kuralları korunur; yeniden hesaplama mantığı ikinci kez yazılmaz. Tek araç/tek sürücünün durumu değişirse güvenli biçimde erişim durdurulur. İş kabulü içinde satır kilidi, idempotency, sahiplik ve araca uygunluk tekrar kontrol edilir; başarısız atama tüm işlemi geri alır.

### Uygulama önkoşulu
- GitHub'daki Build 6 backend kaynakları eski; ör. SupplierJobPoolController 175 satırlı eski coverage tabanlı uygulama, canlıdaki son 23–25 Aralık değişikliklerini içermiyor. Canlı SupplierJobPoolController, SupplierMatchingService, SupplierPortalAssignmentController, User/Supplier, ilgili route ve middleware, bireysel başvuru oluşturma/hesap eşleme akışının güncel kaynakları alınmadan backend birleştirilmemeli.
- Yeni owner-driver links tablosu: unique driver_user_id ve unique supplier_id, primary_supplier_user_id, verified_by, verified_at, revoked_at. Bağlantı veya rol değişikliğinde erişimi derhal durdur.
- Yetkilendirme güvenlik sınırını yalnızca istemci görünürlüğüne bırakma. Mevcut genel supplier uçlarına sürücü token erişimi verme; finans, çalışan şifreleri, başkasının transferi, belgeler ve sözleşme onayı bu dar kapsamda erişilemez.
- Canlı SupplierJobPoolController tek bir servis üzerinden seçim/ret/fiyat hesaplarıyla yeniden kullanılmalı. Atama transaction içinde aynı kurala göre doğrulanmalı; canlı integrasyonun gönderdiği event/notification varsa after-commit ve tekil olacak. Pilot yalnız doğrulanmış sentetik hesaplar ile, canlı yolcu transferine dokunmadan.

### Test matrisi (izole)
- 401 anonim, 403 normal sürücü/personel, başka şirket, yanlış araç, pasif hesap, kapalı havuz, sözleşme bekliyor, bağlı kayıt iptal.
- Yetkili sahip-sürücü sadece uygun açık işleri görür; yolcu iletişim bilgisi/brüt fiyat sızmaz.
- Başka tedarikçi ile aynı anda kabul: yalnız bir başarılı; çift tıklama/retry idempotent; atama hatası transferi havuzda bırakır; aktif iş yeniden atanmaz.
- Ret nedeni geçersiz/reddedilen iş tekrar listelenmez; sadece ilgili tedarikçiyi etkiler.
- 409 normal durumda istemci GET ile güncel durumu yeniler, varış uyarısında GPS onay gerekliliği korunur.
- Eski Android 1.1.9 ve yayına hazırlanmış iOS Build 6 regresyon testi; hesap silme, arkaplan GPS, push, cihaz API yolu, TR/EN/AR/ES.
- Yeni Android AAB ve iOS IPA ancak iOS mevcut başvuru yayımlandıktan ve gerçek Android + iOS simulator testleri başarıyla tamamlandıktan sonra mağaza onayı aşamasına alınır.

### Ek istemci regresyonları
- Ana ekranda transfer ve özet okumaları ayrı sıralanır. Kabulden önce başlatılmış eski polling cevabı güncel transfer listesinin üstüne yazamaz; eski hata ve özet cevapları da yok sayılır.
- Özet API'si beklese veya hata verse bile geçerli transfer listesi görünür. Yeni kabulden sonra listede iş bulunamazsa en fazla iki ek salt-okuma yenilemesi yapılır, kabul isteği tekrar gönderilmez. İş görünmezse doğrulanamadığı belirtilir.
- Oturum/ekran kapanışı bekleyen sonuçları ve doğrulama tekrarlarını geçersiz kılar; yerel durum güncellemesi de eski transfer okumalarını geçersiz kılar.
- Node testleri geciktirilmiş sentetik yanıtlarla regresyonları doğrular; cihaz ve gerçek backend entegrasyon testi hâlâ gereklidir.
