/* eslint-disable react/only-export-components -- provider module intentionally exports helpers and its hook */
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "skyfleet_language";

export const LANGUAGES = [
  { code: "tr", label: "Türkçe" },
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "es", label: "Español" },
];

const phrases = {
  "İş Havuzu": {"en": "Job pool", "ar": "مجموعة الرحلات", "es": "Bolsa de viajes"},
  "Transferlerim": {"en": "My transfers", "ar": "رحلاتي", "es": "Mis traslados"},
  "Transferlerime dön": {"en": "Back to my transfers", "ar": "العودة إلى رحلاتي", "es": "Volver a mis traslados"},
  "Uygun transferleri inceleyin ve kendi aracınızla alın.": {"en": "Review available transfers and take them with your own vehicle.", "ar": "راجع الرحلات المتاحة ونفذها بمركبتك.", "es": "Revisa los traslados disponibles y acéptalos con tu propio vehículo."},
  "Havuz yüklenemedi. Lütfen yenileyin.": {"en": "The job pool could not load. Please refresh.", "ar": "تعذر تحميل مجموعة الرحلات. يرجى التحديث.", "es": "No se pudo cargar la bolsa de viajes. Actualiza."},
  "İş reddedildi.": {"en": "Job declined.", "ar": "تم رفض الرحلة.", "es": "Viaje rechazado."},
  "Bu iş artık havuzda olmayabilir. Liste güncellendi.": {"en": "This job may no longer be available. The list was refreshed.", "ar": "قد لا تكون هذه الرحلة متاحة بعد الآن. تم تحديث القائمة.", "es": "Es posible que el viaje ya no esté disponible. Lista actualizada."},
  "İşlem sonucu doğrulanamadı. Tekrar işlem yapmadan listeyi kontrol edin.": {"en": "The result could not be verified. Check the list before trying again.", "ar": "تعذر التحقق من النتيجة. تحقق من القائمة قبل المحاولة مجددًا.", "es": "No se pudo verificar el resultado. Revisa la lista antes de volver a intentarlo."},
  "Havuz yükleniyor...": {"en": "Loading job pool…", "ar": "جارٍ تحميل مجموعة الرحلات…", "es": "Cargando bolsa de viajes…"},
  "Şu anda açık iş yok.": {"en": "There are no available jobs right now.", "ar": "لا توجد رحلات متاحة الآن.", "es": "No hay viajes disponibles ahora."},
  "Kazancınız": {"en": "Your earnings", "ar": "أرباحك", "es": "Tus ingresos"},
  "Ret nedeni": {"en": "Reason for declining", "ar": "سبب الرفض", "es": "Motivo del rechazo"},
  "İşlemi onayla": {"en": "Confirm action", "ar": "تأكيد الإجراء", "es": "Confirmar acción"},
  "Bu işi kendi aracınızla kabul edin": {"en": "Accept this job with your own vehicle", "ar": "اقبل هذه الرحلة بمركبتك", "es": "Acepta este viaje con tu propio vehículo"},
  "Bu işi reddedin": {"en": "Decline this job", "ar": "ارفض هذه الرحلة", "es": "Rechaza este viaje"},
  "Havuz erişimi şu anda kullanılamıyor.": {"en": "Job pool access is currently unavailable.", "ar": "الوصول إلى مجموعة الرحلات غير متاح الآن.", "es": "El acceso a la bolsa de viajes no está disponible."},
  "Kabul kaydı alındı ancak transfer listesi henüz doğrulanamadı. Lütfen yenileyin.": {"en": "Acceptance was recorded but the transfer list could not yet be verified. Please refresh.", "ar": "تم تسجيل القبول ولكن لم يتم التحقق من قائمة الرحلات بعد. يرجى التحديث.", "es": "Se registró la aceptación, pero aún no se pudo verificar la lista. Actualiza."},
  "Transfer kendi aracınıza atandı.": {"en": "Transfer assigned to your own vehicle.", "ar": "تم تعيين الرحلة إلى مركبتك.", "es": "Traslado asignado a tu vehículo."},
  "Transferin güncel durumu sunucudan yenilendi.": {"en": "The current transfer status was refreshed from the server.", "ar": "تم تحديث حالة الرحلة من الخادم.", "es": "Se actualizó el estado del traslado desde el servidor."},
  "Hesabımı sil": {"en":"Delete my account","ar":"حذف حسابي","es":"Eliminar mi cuenta"},
  "Başvurumu ve hesabımı sil": {"en":"Delete my application and account","ar":"حذف طلبي وحسابي","es":"Eliminar mi solicitud y mi cuenta"},
  "Hesap silme": {"en":"Account deletion","ar":"حذف الحساب","es":"Eliminación de cuenta"},
  "Bu işlem hesabınızın ve ilgili kişisel verilerinizin kalıcı olarak silinmesini başlatır. Yasal olarak saklanması zorunlu olan işlem ve mali kayıtlar yalnızca gerekli süre boyunca saklanabilir.": {"en":"This starts permanent deletion of your account and associated personal data. Transaction and financial records that must be retained by law may be kept only for the required period.","ar":"يبدأ هذا حذف حسابك والبيانات الشخصية المرتبطة به نهائياً. قد تُحفظ سجلات المعاملات والسجلات المالية المطلوبة قانونياً للمدة اللازمة فقط.","es":"Esto inicia la eliminación definitiva de tu cuenta y datos personales asociados. Los registros financieros y de transacciones exigidos por ley solo podrán conservarse durante el período obligatorio."},
  "Talebinizi en geç 30 gün içinde tamamlayacağız ve tamamlandığında sizi kayıtlı iletişim bilgileriniz üzerinden bilgilendireceğiz.": {"en":"We will complete your request within 30 days and notify you using your registered contact details when it is complete.","ar":"سنكمل طلبك خلال 30 يوماً ونبلغك عبر بيانات الاتصال المسجلة عند اكتماله.","es":"Completaremos tu solicitud en un plazo de 30 días y te avisaremos mediante tus datos de contacto registrados cuando finalice."},
  "Bağlı bireysel tedarikçi hesabınız ve başvuru verileriniz de incelenir. Başka kişilerin hesapları ve ortak şirket kayıtları silinmez.": {"en":"Any linked individual supplier account and application data will also be reviewed for deletion. Other people's accounts and shared company records are not deleted.","ar":"تُراجع أيضاً بيانات طلبك وحساب المورد الفردي المرتبط للحذف. لا تُحذف حسابات الآخرين أو سجلات الشركة المشتركة.","es":"También revisaremos para su eliminación la cuenta individual de proveedor y la solicitud vinculadas. No se borrarán cuentas de otras personas ni registros empresariales compartidos."},
  "Başvuru numarası": {"en":"Application reference number","ar":"رقم مرجع الطلب","es":"Número de solicitud"},
  "Başvuru e-postası": {"en":"Application email","ar":"البريد الإلكتروني للطلب","es":"Correo de la solicitud"},
  "Mevcut şifreniz": {"en":"Current password","ar":"كلمة المرور الحالية","es":"Contraseña actual"},
  "Hesabımın ve ilgili kişisel verilerimin kalıcı olarak silinmesini istiyorum.": {"en":"I want my account and associated personal data permanently deleted.","ar":"أريد حذف حسابي والبيانات الشخصية المرتبطة به نهائياً.","es":"Quiero eliminar definitivamente mi cuenta y los datos personales asociados."},
  "Silme talebini gönder": {"en":"Submit deletion request","ar":"إرسال طلب الحذف","es":"Enviar solicitud de eliminación"},
  "Silme talebiniz alındı.": {"en":"Your deletion request has been received.","ar":"تم استلام طلب الحذف.","es":"Se ha recibido tu solicitud de eliminación."},
  "Talep referansı": {"en":"Request reference","ar":"مرجع الطلب","es":"Referencia de solicitud"},
  "Bilgiler veya şifre doğrulanamadı.": {"en":"The details or password could not be verified.","ar":"تعذر التحقق من البيانات أو كلمة المرور.","es":"No se pudieron verificar los datos o la contraseña."},
  "Talep gönderilemedi. Tekrar deneyin; aynı talep ikinci kez oluşturulmaz.": {"en":"We could not submit the request. Please try again; duplicate requests will not be created.","ar":"تعذر إرسال الطلب. حاول مجدداً؛ لن يتم إنشاء طلب مكرر.","es":"No pudimos enviar la solicitud. Inténtalo de nuevo; no se crearán solicitudes duplicadas."},
  "Çok fazla deneme. Bir dakika sonra tekrar deneyin.": {"en":"Too many attempts. Try again in a minute.","ar":"محاولات كثيرة جداً. حاول مجدداً بعد دقيقة.","es":"Demasiados intentos. Vuelve a intentarlo en un minuto."},
  "Geri dön": {"en":"Go back","ar":"رجوع","es":"Volver"},
  "İptal": {"en":"Cancel","ar":"إلغاء","es":"Cancelar"},
  "Talep gönderiliyor…": {"en":"Submitting request…","ar":"جارٍ إرسال الطلب…","es":"Enviando solicitud…"},
  "Dil": { en: "Language", ar: "اللغة", es: "Idioma" },
  "SÜRÜCÜ": { en: "DRIVER", ar: "السائق", es: "CONDUCTOR" },
  "CANLI TAKİP": { en: "LIVE TRACKING", ar: "التتبع المباشر", es: "SEGUIMIENTO EN VIVO" },
  "GPS Paylaşımı": { en: "GPS Sharing", ar: "مشاركة GPS", es: "Compartir GPS" },
  "Konum Paylaşılıyor": { en: "Sharing location", ar: "جارٍ مشاركة الموقع", es: "Compartiendo ubicación" },
  "GPS Kapalı": { en: "GPS Off", ar: "GPS متوقف", es: "GPS desactivado" },
  "Takip Tamamlandı": { en: "Tracking Finished", ar: "اكتمل التتبع", es: "Seguimiento finalizado" },
  "GPS takibi tamamlandı": { en: "GPS tracking finished", ar: "اكتمل تتبع GPS", es: "Seguimiento GPS finalizado" },
  "Konum izni bekleniyor": { en: "Waiting for location permission", ar: "بانتظار إذن الموقع", es: "Esperando permiso de ubicación" },
  "Konum izni reddedildi": { en: "Location permission denied", ar: "تم رفض إذن الموقع", es: "Permiso de ubicación denegado" },
  "Konum izni verildi": { en: "Location permission granted", ar: "تم منح إذن الموقع", es: "Permiso de ubicación concedido" },
  "GPS kullanılamıyor": { en: "GPS unavailable", ar: "GPS غير متاح", es: "GPS no disponible" },
  "GPS aktif": { en: "GPS active", ar: "GPS نشط", es: "GPS activo" },
  "GPS'i Başlat": { en: "Start GPS", ar: "ابدأ GPS", es: "Iniciar GPS" },
  "Konum İzni": { en: "Location Permission", ar: "إذن الموقع", es: "Permiso de ubicación" },
  "Enlem": { en: "Latitude", ar: "خط العرض", es: "Latitud" },
  "Boylam": { en: "Longitude", ar: "خط الطول", es: "Longitud" },
  "Hassasiyet": { en: "Accuracy", ar: "الدقة", es: "Precisión" },
  "Hız": { en: "Speed", ar: "السرعة", es: "Velocidad" },
  "Son Gönderim": { en: "Last Sent", ar: "آخر إرسال", es: "Último envío" },
  "Henüz gönderilmedi": { en: "Not sent yet", ar: "لم يُرسل بعد", es: "Aún no enviado" },
  "Bekleniyor": { en: "Waiting", ar: "بانتظار", es: "Esperando" },
  "Bilinmiyor": { en: "Unknown", ar: "غير معروف", es: "Desconocido" },
  "Konum sunucuya gönderilemedi.": { en: "Could not send location to the server.", ar: "تعذر إرسال الموقع إلى الخادم.", es: "No se pudo enviar la ubicación al servidor." },
  "Konum alınamadı.": { en: "Could not obtain location.", ar: "تعذر الحصول على الموقع.", es: "No se pudo obtener la ubicación." },
  "Konum alınırken bilinmeyen bir hata oluştu.": { en: "An unknown location error occurred.", ar: "حدث خطأ غير معروف في الموقع.", es: "Se produjo un error de ubicación desconocido." },
  "Konum alınırken zaman aşımı oluştu.": { en: "Location request timed out.", ar: "انتهت مهلة طلب الموقع.", es: "La solicitud de ubicación agotó el tiempo." },
  "Konum alınırken zaman aşımı oluştu. Tekrar deneyin.": { en: "Location request timed out. Try again.", ar: "انتهت مهلة طلب الموقع. حاول مجدداً.", es: "La solicitud de ubicación agotó el tiempo. Inténtalo de nuevo." },
  "Konum izni verilmedi. Tarayıcı ayarlarından konum iznini açın.": { en: "Location permission was denied. Enable it in browser settings.", ar: "لم يُمنح إذن الموقع. فعّله من إعدادات المتصفح.", es: "Permiso de ubicación denegado. Actívalo en los ajustes del navegador." },
  "Cihaz konumu belirlenemedi. GPS servisinin açık olduğundan emin olun.": { en: "Could not locate the device. Make sure GPS is enabled.", ar: "تعذر تحديد موقع الجهاز. تأكد من تشغيل GPS.", es: "No se pudo localizar el dispositivo. Comprueba que GPS esté activado." },
  "Cihaz konumu belirlenemedi. Telefonun GPS hizmetini kontrol edin.": { en: "Could not locate the device. Check the phone's GPS.", ar: "تعذر تحديد موقع الجهاز. تحقق من GPS الهاتف.", es: "No se pudo localizar el dispositivo. Comprueba el GPS del teléfono." },
  "Bu cihaz konum hizmetlerini desteklemiyor.": { en: "This device does not support location services.", ar: "هذا الجهاز لا يدعم خدمات الموقع.", es: "Este dispositivo no admite servicios de ubicación." },
  "Arka plan konum izni alınamadı.": { en: "Background location permission could not be obtained.", ar: "تعذر الحصول على إذن الموقع في الخلفية.", es: "No se pudo obtener el permiso de ubicación en segundo plano." },
  "Arka plan konum takibi başlatılamadı.": { en: "Could not start background location tracking.", ar: "تعذر بدء تتبع الموقع في الخلفية.", es: "No se pudo iniciar el seguimiento en segundo plano." },
  "Arka plan konum takibi durdurulamadı.": { en: "Could not stop background location tracking.", ar: "تعذر إيقاف تتبع الموقع في الخلفية.", es: "No se pudo detener el seguimiento en segundo plano." },
  "Arka planda konum için bildirim izni gereklidir.": { en: "Notification permission is required for background location.", ar: "إذن الإشعارات مطلوب للموقع في الخلفية.", es: "Se requiere permiso de notificaciones para la ubicación en segundo plano." },
  "Konum kontrol ediliyor": { en: "Checking location", ar: "جارٍ التحقق من الموقع", es: "Comprobando ubicación" },
  "Konum servisi gerekli": { en: "Location service required", ar: "خدمة الموقع مطلوبة", es: "Se requiere el servicio de ubicación" },
  "Konum servisi doğrulanamadı.": { en: "Could not verify location service.", ar: "تعذر التحقق من خدمة الموقع.", es: "No se pudo comprobar el servicio de ubicación." },
  "Aktif transferiniz için konumunuz paylaşılıyor.": { en: "Your location is being shared for your active transfer.", ar: "تتم مشاركة موقعك لرحلتك النشطة.", es: "Se comparte tu ubicación para el traslado activo." },
  "SÜRÜCÜ UYARILARI": { en: "DRIVER ALERTS", ar: "تنبيهات السائق", es: "AVISOS DEL CONDUCTOR" },
  "Bildirimleri Aç": { en: "Enable Notifications", ar: "تفعيل الإشعارات", es: "Activar notificaciones" },
  "Bildirimler açık": { en: "Notifications enabled", ar: "الإشعارات مفعلة", es: "Notificaciones activadas" },
  "Bildirim açılıyor...": { en: "Enabling notifications...", ar: "جارٍ تفعيل الإشعارات...", es: "Activando notificaciones..." },
  "Bildirim açılamadı.": { en: "Could not enable notifications.", ar: "تعذر تفعيل الإشعارات.", es: "No se pudieron activar las notificaciones." },
  "Bildirim kaydı yenilenemedi": { en: "Could not renew notification registration", ar: "تعذر تجديد تسجيل الإشعارات", es: "No se pudo renovar el registro de notificaciones" },
  "Tümünü Okundu Yap": { en: "Mark All as Read", ar: "تحديد الكل كمقروء", es: "Marcar todo como leído" },
  "Yeni bildirim yok": { en: "No new notifications", ar: "لا توجد إشعارات جديدة", es: "No hay notificaciones nuevas" },
  "Alış saatine 60 dakika kalan transferler burada görünecek.": { en: "Transfers with pickup in 60 minutes will appear here.", ar: "ستظهر هنا الرحلات التي تبقى على موعدها 60 دقيقة.", es: "Aquí aparecerán traslados con recogida en 60 minutos." },
  "Alış saatine 60 dakika kaldı": { en: "Pickup is in 60 minutes", ar: "بقيت 60 دقيقة على الاستلام", es: "Faltan 60 minutos para la recogida" },
  "Aktif transfer bulunamadı.": { en: "No active transfer found.", ar: "لم يتم العثور على رحلة نشطة.", es: "No se encontró un traslado activo." },
  "Transferler yüklenemedi.": { en: "Could not load transfers.", ar: "تعذر تحميل الرحلات.", es: "No se pudieron cargar los traslados." },
  "Transferlere Dön": { en: "Back to Transfers", ar: "العودة للرحلات", es: "Volver a traslados" },
  "Transfer listesine dön": { en: "Back to transfer list", ar: "العودة لقائمة الرحلات", es: "Volver a la lista de traslados" },
  "Alış": { en: "Pickup", ar: "الاستلام", es: "Recogida" },
  "Bırakış": { en: "Dropoff", ar: "الوصول", es: "Destino" },
  "Alış Zamanı": { en: "Pickup Time", ar: "وقت الاستلام", es: "Hora de recogida" },
  "Alış Noktasına Git": { en: "Navigate to Pickup", ar: "اذهب إلى نقطة الاستلام", es: "Ir a recogida" },
  "Bırakış Noktasına Git": { en: "Navigate to Dropoff", ar: "اذهب إلى نقطة الوصول", es: "Ir al destino" },
  "Transferi Kabul Et": { en: "Accept Transfer", ar: "قبول الرحلة", es: "Aceptar traslado" },
  "Transfer durumu güncellendi.": { en: "Transfer status updated.", ar: "تم تحديث حالة الرحلة.", es: "Estado del traslado actualizado." },
  "İşlem tamamlanamadı.": { en: "Could not complete the operation.", ar: "تعذر إكمال العملية.", es: "No se pudo completar la operación." },
  "Yolcu telefon bilgisi bulunmuyor.": { en: "Passenger phone number is missing.", ar: "رقم هاتف الراكب غير متوفر.", es: "Falta el teléfono del pasajero." },
  "Arama açıldı ancak iletişim kaydı oluşturulamadı.": { en: "Call opened, but the contact attempt could not be recorded.", ar: "تم فتح الاتصال ولكن تعذر تسجيل المحاولة.", es: "Se abrió la llamada, pero no se pudo registrar el intento." },
  "WhatsApp açıldı ancak iletişim kaydı oluşturulamadı.": { en: "WhatsApp opened, but the contact attempt could not be recorded.", ar: "تم فتح واتساب ولكن تعذر تسجيل المحاولة.", es: "Se abrió WhatsApp, pero no se pudo registrar el intento." },
  "Navigasyon için konum bilgisi bulunmuyor.": { en: "No location is available for navigation.", ar: "لا يوجد موقع للملاحة.", es: "No hay ubicación disponible para navegar." },
  "Takip Bağlantısı": { en: "Tracking Link", ar: "رابط التتبع", es: "Enlace de seguimiento" },
  "Takip bağlantısı alınamadı.": { en: "Could not obtain tracking link.", ar: "تعذر الحصول على رابط التتبع.", es: "No se pudo obtener el enlace de seguimiento." },
  "Takip bağlantısı bulunamadı.": { en: "Tracking link not found.", ar: "لم يتم العثور على رابط التتبع.", es: "No se encontró el enlace de seguimiento." },
  "Takip bağlantısı hazırlanamadı.": { en: "Could not prepare tracking link.", ar: "تعذر إعداد رابط التتبع.", es: "No se pudo preparar el enlace de seguimiento." },
  "Takip bağlantısı henüz hazır değil.": { en: "Tracking link is not ready yet.", ar: "رابط التتبع غير جاهز بعد.", es: "El enlace de seguimiento aún no está listo." },
  "Takip bağlantısı kopyalandı.": { en: "Tracking link copied.", ar: "تم نسخ رابط التتبع.", es: "Enlace de seguimiento copiado." },
  "Bağlantı kopyalanamadı.": { en: "Could not copy link.", ar: "تعذر نسخ الرابط.", es: "No se pudo copiar el enlace." },
  "Yolcu takip mesajı WhatsApp'ta hazırlandı.": { en: "Passenger tracking message prepared in WhatsApp.", ar: "تم إعداد رسالة تتبع الراكب في واتساب.", es: "Mensaje de seguimiento preparado en WhatsApp." },
  "Linki Kopyala": { en: "Copy Link", ar: "نسخ الرابط", es: "Copiar enlace" },
  "WhatsApp ile Gönder": { en: "Send via WhatsApp", ar: "إرسال عبر واتساب", es: "Enviar por WhatsApp" },
  "OPERASYON KANITI": { en: "OPERATION EVIDENCE", ar: "دليل العملية", es: "PRUEBA OPERATIVA" },
  "Yolcu Gelmedi Kaydı": { en: "No Show Record", ar: "تسجيل عدم الحضور", es: "Registro de ausencia" },
  "Yolcu Gelmedi Kaydet": { en: "Record No Show", ar: "تسجيل عدم الحضور", es: "Registrar ausencia" },
  "Yolcu gelmedi kanıtı": { en: "No show evidence", ar: "دليل عدم الحضور", es: "Prueba de ausencia" },
  "Fotoğraf Çek": { en: "Take Photo", ar: "التقاط صورة", es: "Tomar foto" },
  "Fotoğrafı değiştirmek için dokunun": { en: "Tap to change photo", ar: "اضغط لتغيير الصورة", es: "Toca para cambiar la foto" },
  "Telefonun arka kamerası açılacaktır": { en: "The phone's rear camera will open", ar: "ستفتح الكاميرا الخلفية للهاتف", es: "Se abrirá la cámara trasera" },
  "Fotoğraf, GPS, bekleme süresi ve iletişim denemeleri kanıt kaydına eklenecektir.": { en: "Photo, GPS, waiting time and contact attempts will be added to the evidence.", ar: "ستُضاف الصورة وGPS ومدة الانتظار ومحاولات الاتصال إلى الدليل.", es: "Se añadirán foto, GPS, espera e intentos de contacto a la prueba." },
  "GPS Durumu": { en: "GPS Status", ar: "حالة GPS", es: "Estado GPS" },
  "Konum alınıyor...": { en: "Obtaining location...", ar: "جارٍ الحصول على الموقع...", es: "Obteniendo ubicación..." },
  "Konum hazır": { en: "Location ready", ar: "الموقع جاهز", es: "Ubicación lista" },
  "Konum alınamadı": { en: "Location unavailable", ar: "الموقع غير متاح", es: "Ubicación no disponible" },
  "GPS Yenile": { en: "Refresh GPS", ar: "تحديث GPS", es: "Actualizar GPS" },
  "Bekleyin": { en: "Please wait", ar: "يرجى الانتظار", es: "Espera" },
  "Kayıt Saati": { en: "Recorded At", ar: "وقت التسجيل", es: "Hora de registro" },
  "Bekleme Süresi": { en: "Waiting Time", ar: "مدة الانتظار", es: "Tiempo de espera" },
  "Arama Denemesi (Sistem Kaydı)": { en: "Call Attempts (System Record)", ar: "محاولات الاتصال (سجل النظام)", es: "Intentos de llamada (registro del sistema)" },
  "İletişim Sonucu": { en: "Contact Result", ar: "نتيجة الاتصال", es: "Resultado del contacto" },
  "Ulaşılamadı": { en: "Unreachable", ar: "تعذر الوصول", es: "No localizable" },
  "Telefon kapalı": { en: "Phone switched off", ar: "الهاتف مغلق", es: "Teléfono apagado" },
  "Numara hatalı": { en: "Wrong number", ar: "رقم خاطئ", es: "Número incorrecto" },
  "Cevap verdi, süre istedi": { en: "Answered, requested more time", ar: "أجاب وطلب وقتاً إضافياً", es: "Respondió y pidió más tiempo" },
  "Diğer": { en: "Other", ar: "أخرى", es: "Otro" },
  "Yolcu arandı (sistem)": { en: "Passenger called (system)", ar: "تم الاتصال بالراكب (النظام)", es: "Pasajero llamado (sistema)" },
  "WhatsApp açıldı (sistem)": { en: "WhatsApp opened (system)", ar: "تم فتح واتساب (النظام)", es: "WhatsApp abierto (sistema)" },
  "Sürücü Açıklaması": { en: "Driver Description", ar: "وصف السائق", es: "Descripción del conductor" },
  "Örnek: Yolcu 25 dakika beklendi. Telefon ve WhatsApp üzerinden ulaşılamadı.": { en: "Example: Waited 25 minutes. Passenger unreachable by phone and WhatsApp.", ar: "مثال: تم الانتظار 25 دقيقة. تعذر الوصول عبر الهاتف وواتساب.", es: "Ejemplo: Espera de 25 minutos. Pasajero no localizable por teléfono ni WhatsApp." },
  "Vazgeç": { en: "Cancel", ar: "إلغاء", es: "Cancelar" },
  "Kapat": { en: "Close", ar: "إغلاق", es: "Cerrar" },
  "Kanıt yükleniyor...": { en: "Uploading evidence...", ar: "جارٍ رفع الدليل...", es: "Subiendo prueba..." },
  "İletişim kayıtları kontrol ediliyor...": { en: "Checking contact records...", ar: "جارٍ التحقق من سجلات الاتصال...", es: "Comprobando registros de contacto..." },
  "İletişim kayıtları kontrol edilemedi.": { en: "Could not check contact records.", ar: "تعذر التحقق من سجلات الاتصال.", es: "No se pudieron comprobar los registros de contacto." },
  "Kanıtı Kaydet ve Yolcu Gelmedi İşaretle": { en: "Save Evidence and Mark No Show", ar: "حفظ الدليل وتسجيل عدم الحضور", es: "Guardar prueba y marcar ausencia" },
  "Lütfen geçerli bir fotoğraf çekin veya seçin.": { en: "Take or select a valid photo.", ar: "التقط أو اختر صورة صالحة.", es: "Toma o selecciona una foto válida." },
  "Fotoğraf en fazla 10 MB olabilir.": { en: "Photo must be no larger than 10 MB.", ar: "يجب ألا تتجاوز الصورة 10 ميغابايت.", es: "La foto no debe superar 10 MB." },
  "Yolcu gelmedi kanıtı için fotoğraf çekmelisiniz.": { en: "A photo is required as no show evidence.", ar: "الصورة مطلوبة لإثبات عدم الحضور.", es: "Se requiere una foto como prueba de ausencia." },
  "Yolcu gelmedi kanıtı yüklenemedi.": { en: "Could not upload no show evidence.", ar: "تعذر رفع دليل عدم الحضور.", es: "No se pudo subir la prueba de ausencia." },
  "GPS konumu alınmadan kanıt kaydedilemez.": { en: "Evidence cannot be saved without GPS location.", ar: "لا يمكن حفظ الدليل بدون موقع GPS.", es: "No se puede guardar la prueba sin ubicación GPS." },
  "Yolcuyu aradığınızı onaylamalısınız.": { en: "Confirm that you called the passenger.", ar: "أكد أنك اتصلت بالراكب.", es: "Confirma que llamaste al pasajero." },
  "En az bir arama denemesi girilmelidir.": { en: "At least one call attempt is required.", ar: "مطلوبة محاولة اتصال واحدة على الأقل.", es: "Se requiere al menos un intento de llamada." },
  "Bekleme süresi girilmelidir.": { en: "Waiting time is required.", ar: "مدة الانتظار مطلوبة.", es: "Se requiere el tiempo de espera." },
  "Yeni Şifre Belirle": { en: "Set New Password", ar: "تعيين كلمة مرور جديدة", es: "Establecer nueva contraseña" },
  "Yeni şifre en az 8 karakter olmalıdır.": { en: "New password must have at least 8 characters.", ar: "يجب ألا تقل كلمة المرور عن 8 أحرف.", es: "La nueva contraseña debe tener al menos 8 caracteres." },
  "Şifreler birbiriyle eşleşmiyor.": { en: "Passwords do not match.", ar: "كلمتا المرور غير متطابقتين.", es: "Las contraseñas no coinciden." },
  "Şifre sıfırlama bağlantısı eksik veya geçersiz.": { en: "Password reset link is missing or invalid.", ar: "رابط إعادة تعيين كلمة المرور مفقود أو غير صالح.", es: "Falta el enlace de recuperación o no es válido." },
  "Şifre güncelleniyor...": { en: "Updating password...", ar: "جارٍ تحديث كلمة المرور...", es: "Actualizando contraseña..." },
  "Şifre güncellenemedi.": { en: "Could not update password.", ar: "تعذر تحديث كلمة المرور.", es: "No se pudo actualizar la contraseña." },
  "Şifreniz başarıyla güncellendi.": { en: "Password updated successfully.", ar: "تم تحديث كلمة المرور بنجاح.", es: "Contraseña actualizada correctamente." },
  "Şifreyi Göster": { en: "Show Password", ar: "إظهار كلمة المرور", es: "Mostrar contraseña" },
  "Şifreyi Güncelle": { en: "Update Password", ar: "تحديث كلمة المرور", es: "Actualizar contraseña" },
  "Tedarikçi girişi / Açık işler": { en: "Supplier Login / Available Jobs", ar: "دخول المورد / المهام المتاحة", es: "Acceso de proveedor / Trabajos disponibles" },
  "Girişe dön": { en: "Back to login", ar: "العودة لتسجيل الدخول", es: "Volver al acceso" },
  "Bireysel Tedarikçi Başvurusu": { en: "Individual Supplier Application", ar: "طلب مورد فردي", es: "Solicitud de proveedor individual" },
  "Kendi aracınızla tedarikçi ağımıza katılın. Hesaplarınız yönetici onayından sonra açılır. Açık işleri almak için hizmet alanlarınızı tedarikçi panelinden tanımlayın.": { en: "Join our supplier network with your own vehicle. Your accounts are activated after admin approval. Configure your coverage in the supplier portal to receive available jobs.", ar: "انضم إلى شبكة الموردين بمركبتك. تُفعّل حساباتك بعد موافقة الإدارة. حدد مناطق خدمتك في بوابة المورد لتلقي المهام المتاحة.", es: "Únete a nuestra red con tu vehículo. Las cuentas se activan tras aprobación. Configura tu cobertura en el portal para recibir trabajos." },
  "Başvurunuz alındı": { en: "Application received", ar: "تم استلام طلبك", es: "Solicitud recibida" },
  "Başvuru numarası alınamadı.": { en: "Application reference was not returned.", ar: "لم يتم الحصول على رقم الطلب.", es: "No se recibió la referencia de la solicitud." },
  "Başvuru gönderilemedi.": { en: "Application could not be submitted.", ar: "تعذر إرسال الطلب.", es: "No se pudo enviar la solicitud." },
  "Başvuruyu gönder": { en: "Submit application", ar: "إرسال الطلب", es: "Enviar solicitud" },
  "Onaydan sonra: tedarikçi paneline e-posta adresinizle, sürücü uygulamasına telefon numaranızla ve oluşturduğunuz şifreyle giriş yapın.": { en: "After approval: sign in to the supplier portal with your email and to the driver app with your phone number, using the password you created.", ar: "بعد الموافقة، ادخل إلى بوابة المورد بالبريد وإلى تطبيق السائق برقم الهاتف وكلمة المرور التي أنشأتها.", es: "Tras la aprobación, accede al portal con tu correo y a la app con tu teléfono y la contraseña creada." },
  "Tedarikçi paneli": { en: "Supplier portal", ar: "بوابة المورد", es: "Portal del proveedor" },
  "İletişim ve hizmet bölgesi": { en: "Contact and service area", ar: "التواصل ومنطقة الخدمة", es: "Contacto y zona de servicio" },
  "Ad soyad": { en: "Full name", ar: "الاسم الكامل", es: "Nombre completo" },
  "E-posta (tedarikçi girişi)": { en: "Email (supplier login)", ar: "البريد (دخول المورد)", es: "Correo (acceso del proveedor)" },
  "Telefon (sürücü girişi, ülke koduyla)": { en: "Phone (driver login, with country code)", ar: "الهاتف (دخول السائق، مع رمز البلد)", es: "Teléfono (acceso del conductor, con prefijo)" },
  "Ülke kodu": { en: "Country code", ar: "رمز البلد", es: "Código de país" },
  "Ülke": { en: "Country", ar: "البلد", es: "País" },
  "Şehir": { en: "City", ar: "المدينة", es: "Ciudad" },
  "Hizmet verdiğiniz bölgeler": { en: "Service regions", ar: "مناطق الخدمة", es: "Zonas de servicio" },
  "Havalimanları": { en: "Airports", ar: "المطارات", es: "Aeropuertos" },
  "Saat dilimi": { en: "Timezone", ar: "المنطقة الزمنية", es: "Zona horaria" },
  "Para birimi": { en: "Currency", ar: "العملة", es: "Moneda" },
  "Aracınız": { en: "Your vehicle", ar: "مركبتك", es: "Tu vehículo" },
  "Plaka": { en: "Plate", ar: "لوحة المركبة", es: "Matrícula" },
  "Marka": { en: "Brand", ar: "العلامة التجارية", es: "Marca" },
  "Model": { en: "Model", ar: "الطراز", es: "Modelo" },
  "Araç tipi": { en: "Vehicle type", ar: "نوع المركبة", es: "Tipo de vehículo" },
  "Yolcu kapasitesi (sürücü hariç)": { en: "Passenger capacity (excluding driver)", ar: "سعة الركاب (بدون السائق)", es: "Capacidad de pasajeros (sin conductor)" },
  "Belgeler (PDF veya fotoğraf, her biri en fazla 10 MB)": { en: "Documents (PDF or image, up to 10 MB each)", ar: "المستندات (PDF أو صورة، حتى 10 ميغابايت لكل ملف)", es: "Documentos (PDF o foto, hasta 10 MB cada uno)" },
  "Araç ruhsatı": { en: "Vehicle registration", ar: "تسجيل المركبة", es: "Permiso de circulación" },
  "Vergi belgesi": { en: "Tax document", ar: "المستند الضريبي", es: "Documento fiscal" },
  "Sigorta belgesi": { en: "Insurance certificate", ar: "شهادة التأمين", es: "Certificado de seguro" },
  "Ehliyet ve taşıma yetki belgesi": { en: "Driver and transport licence", ar: "رخصة القيادة وتصريح النقل", es: "Licencia de conducción y transporte" },
  "Hesap ve onay": { en: "Account and consent", ar: "الحساب والموافقة", es: "Cuenta y consentimiento" },
  "Şifre (en az 8 karakter, harf ve rakam)": { en: "Password (at least 8 characters, letters and numbers)", ar: "كلمة المرور (8 أحرف على الأقل، حروف وأرقام)", es: "Contraseña (mínimo 8 caracteres, letras y números)" },
  "Şifre tekrar": { en: "Confirm password", ar: "تأكيد كلمة المرور", es: "Confirmar contraseña" },
  "Gizlilik Politikası": { en: "Privacy Policy", ar: "سياسة الخصوصية", es: "Política de privacidad" },
  "Bilgilerimin doğruluğunu, belgelerimin incelenmesini ve yönetici onayından önce iş alamayacağımı kabul ediyorum.": { en: "I confirm that my information is accurate, consent to document review and understand that I cannot accept work before admin approval.", ar: "أؤكد صحة بياناتي وأوافق على مراجعة مستنداتي وأفهم أنه لا يمكنني قبول العمل قبل موافقة الإدارة.", es: "Confirmo la exactitud de mis datos, acepto la revisión y entiendo que no puedo trabajar antes de la aprobación." },
  "Şifreyi Gizle": { en: "Hide Password", ar: "إخفاء كلمة المرور", es: "Ocultar contraseña" },
  "Kendi aracımla tedarikçi olmak istiyorum": { en: "I want to become a supplier with my own vehicle", ar: "أريد أن أصبح مورداً بمركبتي", es: "Quiero ser proveedor con mi propio vehículo" },
  "Yeni şifre": { en: "New password", ar: "كلمة مرور جديدة", es: "Nueva contraseña" },
  "Yeni şifre tekrar": { en: "Confirm new password", ar: "تأكيد كلمة المرور الجديدة", es: "Confirmar nueva contraseña" },
  "Sürücü Girişine Dön": { en: "Back to Driver Login", ar: "العودة لدخول السائق", es: "Volver al acceso del conductor" },
  "Sürücü hesabınız için yeni bir şifre oluşturun. Bağlantı tek kullanımlıktır.": { en: "Create a new password for your driver account. The link is single-use.", ar: "أنشئ كلمة مرور جديدة لحساب السائق. الرابط للاستخدام مرة واحدة.", es: "Crea una nueva contraseña para tu cuenta. El enlace es de un solo uso." },
  "Operasyona devam edebilmeniz için konum servisleri doğrulanıyor.": { en: "Checking location services so you can continue operations.", ar: "جارٍ التحقق من خدمات الموقع لمتابعة العمل.", es: "Comprobando los servicios de ubicación para continuar." },
  "Transfer detaylarını görüntülemek ve operasyona başlamak için cihazınızın konum servisini açmanız gerekir.": { en: "Enable your device's location service to view transfer details and start operations.", ar: "فعّل خدمة الموقع لعرض تفاصيل الرحلة وبدء العمل.", es: "Activa la ubicación del dispositivo para ver los detalles y comenzar." },
  "Canlı araç takibi": { en: "Live vehicle tracking", ar: "تتبع المركبة المباشر", es: "Seguimiento del vehículo en vivo" },
  "Alış noktası varış doğrulaması": { en: "Pickup arrival verification", ar: "التحقق من الوصول للاستلام", es: "Verificación de llegada a recogida" },
  "Operasyon güvenliği": { en: "Operational safety", ar: "سلامة العمليات", es: "Seguridad operativa" },
  "GPS ve zaman kanıtı": { en: "GPS and time evidence", ar: "دليل GPS والوقت", es: "Prueba de GPS y hora" },
  "Konum izni reddedilmiş. Tarayıcı ayarlarından bu site için konum iznini etkinleştirin.": { en: "Location permission denied. Enable this site's permission in browser settings.", ar: "تم رفض إذن الموقع. فعّل إذن هذا الموقع من إعدادات المتصفح.", es: "Permiso de ubicación denegado. Actívalo para este sitio en el navegador." },
  "Bu cihaz veya tarayıcı konum servislerini desteklemiyor.": { en: "This device or browser does not support location services.", ar: "هذا الجهاز أو المتصفح لا يدعم خدمات الموقع.", es: "Este dispositivo o navegador no admite servicios de ubicación." },
  "Konum Servisini Aç": { en: "Enable Location Service", ar: "تفعيل خدمة الموقع", es: "Activar servicio de ubicación" },
  "İzni Tekrar Kontrol Et": { en: "Check Permission Again", ar: "التحقق من الإذن مجدداً", es: "Volver a comprobar permiso" },
  "Yola Çıktı": { en: "En Route", ar: "في الطريق", es: "En camino" },
  "Yolcu Araçta": { en: "Passenger On Board", ar: "الراكب في المركبة", es: "Pasajero a bordo" },
  "Transfer Başladı": { en: "Trip Started", ar: "بدأت الرحلة", es: "Viaje iniciado" },
  "Sağa kaydırarak onayla": { en: "Slide right to confirm", ar: "اسحب لليمين للتأكيد", es: "Desliza a la derecha para confirmar" },
  "Onaylamak için tekrar Enter tuşuna basın.": { en: "Press Enter again to confirm.", ar: "اضغط Enter مرة أخرى للتأكيد.", es: "Pulsa Enter otra vez para confirmar." },
  "Onaylamak için sağa kaydırın veya Enter tuşuna iki kez basın.": { en: "Slide right or press Enter twice to confirm.", ar: "اسحب لليمين أو اضغط Enter مرتين للتأكيد.", es: "Desliza a la derecha o pulsa Enter dos veces para confirmar." },
  "Yalnızca araç güvenli şekilde dururken kullanın.": { en: "Use only when the vehicle is safely stopped.", ar: "استخدم فقط عندما تكون المركبة متوقفة بأمان.", es: "Úsalo solo con el vehículo detenido de forma segura." },
  "GPS Ayrıntıları": { en: "GPS Details", ar: "تفاصيل GPS", es: "Detalles GPS" },
  "Şifremi Unuttum": { en: "Forgot Password", ar: "نسيت كلمة المرور", es: "Olvidé mi contraseña" },
  "Göster": { en: "Show", ar: "إظهار", es: "Mostrar" },
  "Gizle": { en: "Hide", ar: "إخفاء", es: "Ocultar" },
  "Sıfırlama Bağlantısı Gönder": { en: "Send Reset Link", ar: "إرسال رابط إعادة التعيين", es: "Enviar enlace" },
  "Gönderiliyor...": { en: "Sending...", ar: "جارٍ الإرسال...", es: "Enviando..." },
  "Giriş ekranına dön": { en: "Back to Sign In", ar: "العودة لتسجيل الدخول", es: "Volver al inicio" },
  "Bilgileriniz aktif bir sürücü hesabına bağlıysa sıfırlama bağlantısı kayıtlı e-postanıza gönderildi. Kayıtlı e-postanız yoksa tedarikçinizden veya yönetimden WhatsApp sıfırlama bağlantısı isteyin.": { en: "If your details match an active driver account, a reset link was sent to your registered email. Without a registered email, ask your supplier or management for a WhatsApp reset link.", ar: "إذا كانت بياناتك مرتبطة بحساب سائق نشط، تم إرسال رابط إلى بريدك المسجل. إذا لم يكن لديك بريد مسجل، اطلب رابط واتساب من المورد أو الإدارة.", es: "Si tus datos corresponden a una cuenta activa, se envió un enlace al correo registrado. Sin correo, pide un enlace de WhatsApp al proveedor o a la administración." },
  "Lütfen yeni bağlantı istemeden önce bir dakika bekleyin.": { en: "Wait one minute before requesting another link.", ar: "انتظر دقيقة قبل طلب رابط آخر.", es: "Espera un minuto antes de solicitar otro enlace." },
  "WhatsApp buluşma bildirimleri": { en: "WhatsApp meeting notifications", ar: "إشعارات اللقاء عبر واتساب", es: "Avisos de encuentro por WhatsApp" },
  "Yolcunun onayladığı buluşma notlarını kayıtlı telefonuma WhatsApp üzerinden almayı kabul ediyorum. İznimi buradan kaldırabilirim. Meta onayı tamamlanmadan mesaj gönderilmez.": { en: "I agree to receive passenger-approved meeting notes on my registered phone via WhatsApp. I can withdraw consent here. No messages are sent until Meta approval is complete.", ar: "أوافق على تلقي ملاحظات اللقاء التي وافق عليها الراكب عبر واتساب على هاتفي المسجل. يمكنني سحب موافقتي هنا. لن تُرسل رسائل قبل اكتمال موافقة ميتا.", es: "Acepto recibir las notas de encuentro aprobadas por el pasajero en mi teléfono registrado por WhatsApp. Puedo retirar mi consentimiento aquí. No se envían mensajes hasta completar la aprobación de Meta." },
  "WhatsApp bildirimlerine izin ver": { en: "Allow WhatsApp notifications", ar: "السماح بإشعارات واتساب", es: "Permitir avisos por WhatsApp" },
  "WhatsApp tercihi yüklenemedi.": { en: "Could not load WhatsApp preference.", ar: "تعذر تحميل تفضيل واتساب.", es: "No se pudo cargar la preferencia de WhatsApp." },
  "WhatsApp tercihi kaydedilemedi.": { en: "Could not save WhatsApp preference.", ar: "تعذر حفظ تفضيل واتساب.", es: "No se pudo guardar la preferencia de WhatsApp." },
  "Sürücü Girişi": { en: "Driver Login", ar: "تسجيل دخول السائق", es: "Acceso del conductor" },
  "Atanmış transferlerinizi yönetin ve canlı konum paylaşın.": { en: "Manage your assigned transfers and share live location.", ar: "أدر التحويلات المعيّنة لك وشارك موقعك المباشر.", es: "Gestiona tus traslados asignados y comparte tu ubicación en vivo." },
  "Telefon veya e-posta": { en: "Phone or email", ar: "الهاتف أو البريد الإلكتروني", es: "Teléfono o correo" },
  "Şifre": { en: "Password", ar: "كلمة المرور", es: "Contraseña" },
  "Giriş Yap": { en: "Sign In", ar: "تسجيل الدخول", es: "Iniciar sesión" },
  "Giriş yapılıyor...": { en: "Signing in...", ar: "جارٍ تسجيل الدخول...", es: "Iniciando sesión..." },
  "Giriş yapılamadı.": { en: "Unable to sign in.", ar: "تعذر تسجيل الدخول.", es: "No se pudo iniciar sesión." },
  "Merhaba": { en: "Hello", ar: "مرحباً", es: "Hola" },
  "Bildirimler": { en: "Notifications", ar: "الإشعارات", es: "Notificaciones" },
  "Çıkış": { en: "Logout", ar: "تسجيل الخروج", es: "Salir" },
  "Atanmış": { en: "Assigned", ar: "المعيّنة", es: "Asignados" },
  "Devam Eden": { en: "In Progress", ar: "قيد التنفيذ", es: "En curso" },
  "Bekleyen": { en: "Waiting", ar: "قيد الانتظار", es: "Pendientes" },
  "Tamamlanan": { en: "Completed", ar: "المكتملة", es: "Completados" },
  "Bu Ay Tamamlanan": { en: "Completed This Month", ar: "المكتملة هذا الشهر", es: "Completados este mes" },
  "Tamamlandı": { en: "Completed", ar: "مكتمل", es: "Completado" },
  "Bekliyor": { en: "Waiting", ar: "قيد الانتظار", es: "Pendiente" },
  "Kabul Edildi": { en: "Accepted", ar: "تم القبول", es: "Aceptado" },
  "Yola Çıktım": { en: "En Route", ar: "في الطريق", es: "En camino" },
  "Konumdayım": { en: "I'm at the pickup point", ar: "أنا في موقع الاستلام", es: "Estoy en el punto de recogida" },
  "Alış Noktasında": { en: "At Pickup", ar: "في نقطة الاستلام", es: "En recogida" },
  "Yolcu Arandı": { en: "Passenger Contacted", ar: "تم التواصل مع الراكب", es: "Pasajero contactado" },
  "Yolcu Geldi": { en: "Passenger On Board", ar: "الراكب في المركبة", es: "Pasajero a bordo" },
  "Yolculuk Başladı": { en: "Trip Started", ar: "بدأت الرحلة", es: "Viaje iniciado" },
  "İptal Edildi": { en: "Cancelled", ar: "ملغى", es: "Cancelado" },
  "Yenile": { en: "Refresh", ar: "تحديث", es: "Actualizar" },
  "Aktif Transferler": { en: "Active Transfers", ar: "التحويلات النشطة", es: "Traslados activos" },
  "Tamamlananlar": { en: "Completed", ar: "المكتملة", es: "Completados" },
  "Aktif transfer yok": { en: "No active transfers", ar: "لا توجد تحويلات نشطة", es: "No hay traslados activos" },
  "Tamamlanan transfer yok": { en: "No completed transfers", ar: "لا توجد تحويلات مكتملة", es: "No hay traslados completados" },
  "Yeni transfer atandığında burada görünecek.": { en: "Newly assigned transfers will appear here.", ar: "ستظهر التحويلات الجديدة المعيّنة هنا.", es: "Los nuevos traslados asignados aparecerán aquí." },
  "Tamamlanan işler burada arşivlenecek.": { en: "Completed jobs will be archived here.", ar: "ستتم أرشفة المهام المكتملة هنا.", es: "Los servicios completados se archivarán aquí." },
  "Transferler yükleniyor...": { en: "Loading transfers...", ar: "جارٍ تحميل التحويلات...", es: "Cargando traslados..." },
  "Transferleri Aç": { en: "Open Transfers", ar: "فتح التحويلات", es: "Abrir traslados" },
  "Transferi Aç": { en: "Open Transfer", ar: "فتح التحويل", es: "Abrir traslado" },
  "Transfer Detayı": { en: "Transfer Details", ar: "تفاصيل التحويل", es: "Detalles del traslado" },
  "Yolcu": { en: "Passenger", ar: "الراكب", es: "Pasajero" },
  "Ad Soyad": { en: "Full Name", ar: "الاسم الكامل", es: "Nombre completo" },
  "Telefon": { en: "Phone", ar: "الهاتف", es: "Teléfono" },
  "Bagaj": { en: "Luggage", ar: "الأمتعة", es: "Equipaje" },
  "Yolcuyu Ara": { en: "Call Passenger", ar: "اتصل بالراكب", es: "Llamar al pasajero" },
  "Uçuş": { en: "Flight", ar: "الرحلة", es: "Vuelo" },
  "Uçuş yok": { en: "No flight", ar: "لا توجد رحلة", es: "Sin vuelo" },
  "Havayolu": { en: "Airline", ar: "شركة الطيران", es: "Aerolínea" },
  "Terminal": { en: "Terminal", ar: "المبنى", es: "Terminal" },
  "Alış Saati": { en: "Pickup Time", ar: "وقت الاستلام", es: "Hora de recogida" },
  "Rezervasyon": { en: "Booking", ar: "الحجز", es: "Reserva" },
  "Referans": { en: "Reference", ar: "المرجع", es: "Referencia" },
  "Araç Tipi": { en: "Vehicle Type", ar: "نوع المركبة", es: "Tipo de vehículo" },
  "Buluşma Noktası": { en: "Meeting Point", ar: "نقطة الالتقاء", es: "Punto de encuentro" },
  "Notlar": { en: "Notes", ar: "ملاحظات", es: "Notas" },
  "Sürücü Notu": { en: "Driver Note", ar: "ملاحظة السائق", es: "Nota del conductor" },
  "Yolcu Notu": { en: "Passenger Note", ar: "ملاحظة الراكب", es: "Nota del pasajero" },
  "Belirtilmedi": { en: "Not Provided", ar: "غير محدد", es: "No indicado" },
  "Alış noktası": { en: "Pickup point", ar: "نقطة الاستلام", es: "Punto de recogida" },
  "Bırakış noktası": { en: "Dropoff point", ar: "نقطة الوصول", es: "Punto de destino" },
  "Tarih yok": { en: "No date", ar: "لا يوجد تاريخ", es: "Sin fecha" },
  "Sonraki Operasyon Adımı": { en: "Next Operation Step", ar: "خطوة التشغيل التالية", es: "Siguiente paso operativo" },
  "Yola Çık": { en: "Start Driving", ar: "ابدأ القيادة", es: "Iniciar trayecto" },
  "Konumdayım ama yolcu gelmedi": { en: "I'm at the pickup point, but the passenger hasn't arrived", ar: "أنا في موقع الاستلام لكن الراكب لم يصل", es: "Estoy en el punto de recogida, pero el pasajero no ha llegado" },
  "Alış Noktasındayım": { en: "I've Arrived at Pickup", ar: "وصلت إلى نقطة الاستلام", es: "He llegado al punto de recogida" },
  "Yolcuyu Aradım": { en: "Passenger Contacted", ar: "تم التواصل مع الراكب", es: "Pasajero contactado" },
  "Yolculuğu Başlat": { en: "Start Trip", ar: "ابدأ الرحلة", es: "Iniciar viaje" },
  "Transferi Tamamla": { en: "Complete Trip", ar: "إكمال الرحلة", es: "Completar viaje" },
  "Transfer Tamamlandı": { en: "Transfer Completed", ar: "اكتمل التحويل", es: "Traslado completado" },
  "Canlı Konum": { en: "Live Location", ar: "الموقع المباشر", es: "Ubicación en vivo" },
  "Konum paylaşımı aktif": { en: "Location sharing active", ar: "مشاركة الموقع مفعلة", es: "Ubicación en vivo activa" },
  "Yolcu Gelmedi": { en: "No Show", ar: "لم يصل الراكب", es: "No se presentó el pasajero" },
  "Canlı Harita": { en: "Live Map", ar: "الخريطة المباشرة", es: "Mapa en vivo" },
  "Konum güncelleniyor": { en: "Location updating", ar: "يتم تحديث الموقع", es: "Ubicación actualizándose" },
  "Google Haritalar'da Aç": { en: "Open in Google Maps", ar: "افتح في خرائط Google", es: "Abrir en Google Maps" },
  "Canlı konum henüz alınamadı. GPS'i başlatıp birkaç saniye bekleyin.": { en: "Live location is not available yet. Start GPS and wait a few seconds.", ar: "الموقع المباشر غير متاح بعد. ابدأ GPS وانتظر بضع ثوانٍ.", es: "La ubicación en vivo aún no está disponible. Inicia el GPS y espera unos segundos." },
};

const LanguageContext = createContext(null);

function canonicalFor(value) {
  const normalized = String(value || "").trim();
  if (phrases[normalized]) return normalized;
  for (const [canonical, variants] of Object.entries(phrases)) {
    if (Object.values(variants).includes(normalized)) return canonical;
  }
  return null;
}

function translateDynamic(value, language) {
  const text = String(value || "").trim();
  if (!text) return text;

  const decorated = text.match(/^([^\p{L}\p{N}]+\s*)(.+)$/u);
  if (decorated) {
    const canonical = canonicalFor(decorated[2]);
    if (canonical) return `${decorated[1]}${language === "tr" ? canonical : phrases[canonical][language]}`;
  }

  const unit = text.match(/^(±?\d+(?:[.,]\d+)?)\s+(.+)$/);
  if (unit) {
    const units = {
      metre: { tr: "metre", en: "m", ar: "م", es: "m" },
      dakika: { tr: "dakika", en: "minutes", ar: "دقائق", es: "minutos" },
      "km/s": { tr: "km/s", en: "km/h", ar: "كم/س", es: "km/h" },
      kişi: { tr: "kişi", en: "passengers", ar: "ركاب", es: "pasajeros" },
      adet: { tr: "adet", en: "items", ar: "قطع", es: "unidades" },
    };
    const variants = Object.values(units).find((variants) => Object.values(variants).includes(unit[2]));
    if (variants) return `${unit[1]} ${variants[language] || variants.tr}`;
  }
  if (language === "tr") return text;
  const greeting = text.match(/^Merhaba,\s*(.+)$/i);
  if (greeting) {
    const prefix = language === "en" ? "Hello" : language === "ar" ? "مرحباً" : "Hola";
    return `${prefix}, ${greeting[1]}`;
  }

  const notification = text.match(/^(🔔\s*)Bildirimler$/i);
  if (notification) {
    return `${notification[1]}${phrases["Bildirimler"][language]}`;
  }

  const logout = text.match(/^(🚪\s*)?Çıkış$/i);
  if (logout) {
    return `${logout[1] || ""}${phrases["Çıkış"][language]}`;
  }

  return text;
}

export function translate(value, language) {
  if (!value) return value;
  const canonical = canonicalFor(value);
  if (canonical) {
    if (language === "tr") return canonical;
    return phrases[canonical]?.[language] || canonical;
  }
  return translateDynamic(value, language);
}

function translateDocument(language) {
  const root = document.getElementById("root");
  if (!root) return;

  const translateElement = (element) => {
    if (!(element instanceof Element)) return;
    ["placeholder", "title", "aria-label", "alt"].forEach((attribute) => {
      if (!element.hasAttribute(attribute)) return;
      const current = element.getAttribute(attribute);
      const next = translate(current, language);
      if (next !== current) element.setAttribute(attribute, next);
    });
  };

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node) => {
    const raw = node.nodeValue || "";
    const trimmed = raw.trim();
    if (!trimmed) return;
    const translated = translate(trimmed, language);
    if (translated === trimmed) return;
    node.nodeValue = raw.replace(trimmed, translated);
  });
  root.querySelectorAll("*").forEach(translateElement);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((item) => item.code === saved) ? saved : "tr";
  });

  const setLanguage = (nextLanguage) => {
    if (!LANGUAGES.some((item) => item.code === nextLanguage)) return;
    localStorage.setItem(STORAGE_KEY, nextLanguage);
    setLanguageState(nextLanguage);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    translateDocument(language);
    const observer = new MutationObserver(() => translateDocument(language));
    const root = document.getElementById("root");
    if (root) observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t: (value) => translate(value, language) }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  return (
    <div
      dir="ltr"
      style={{
        position: "fixed",
        top: window.Capacitor?.getPlatform?.() === "ios"
          ? "calc(env(safe-area-inset-top, 0px) + 8px)"
          : 12,
        right: 12,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 7,
        padding: "7px 9px",
        border: "1px solid rgba(56,189,248,.28)",
        borderRadius: 12,
        background: "rgba(5,11,24,.92)",
        boxShadow: "0 10px 30px rgba(0,0,0,.24)",
      }}
    >
      <span aria-hidden="true">🌐</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={translate("Dil", language)}
        style={{
          border: 0,
          outline: 0,
          color: "#e5eefb",
          background: "transparent",
          fontWeight: 800,
        }}
      >
        {LANGUAGES.map((item) => <option key={item.code} value={item.code} style={{ color: "#0f172a" }}>{item.label}</option>)}
      </select>
    </div>
  );
}

