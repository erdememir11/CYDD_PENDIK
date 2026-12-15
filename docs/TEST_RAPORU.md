# Kabul ve test raporu

## 15 Aralık 2026 güncellemesi (2): orta önemli bulgular

Görev iptali ve devri (gerekçe ve değişmez geçmişle), saymanın kapanış sonrası gerçekleşen bütçe düzeltmesi, sunucuda zorunlu yoklama değişiklik geçmişi, karar defteri (boşluksuz sıra no, geçmişli düzeltme, yazdırma) ve tek kolaylaştırıcı kuralı eklendi.

| Kontrol | Sonuç |
|---|---|
| `npm.cmd run build` | Geçti |
| `npm.cmd test` | **20/20 geçti** (görev devri/iptali ve özet sayımı, yoklama geçmişi, karar numarası ve düzeltme, eski yedek uyumu, kurul uyarıları) |
| `npm.cmd run test:rules` | **27/27 geçti** (yetkisiz devir, gerekçesiz değişiklik, geçmişi yeniden yazma, geçmişsiz yoklama değişikliği, uydurma geçmiş, atlanan karar numarası, geçmişsiz karar düzeltmesi, arşivde karar; gerçek Store ile uçtan uca) |
| `npm.cmd run test:e2e` | **14/14 geçti** (masaüstü ve Pixel 7; görev devri/iptali, yoklama geçmişi, karar defteri, GBSŞYKÜ salt okuma) |
| `node scripts/smoke-emulator.mjs` | Geçti |

## 15 Aralık 2026 güncellemesi

Yönetmelik (ÇG 03.000, Güncelleme 7) ve KVKK incelemesinden sonra: bursiyer kaydı yalnız benzersiz numaraya indirildi, liste kilidi kaldırıldı (her an kişi eklenir), yönetici ve GBSŞYKÜ için ek onaylı KVKK silmesi eklendi, kolaylaştırıcı yardımcısı yürütücü ve görev atayabilir, GBSŞYKÜ bütün kayıtları okur, arşiv saklama süresi 10 yıl olarak gösterilir.

| Kontrol | Sonuç |
|---|---|
| `npm.cmd run build` | Geçti |
| `npm.cmd test` | **15/15 geçti** (yalnız numara saklama, sürüm 1 yedekten ad soyadın atılması, kapanış sonrası ekleme) |
| `npm.cmd run test:rules` | **23/23 geçti** (yardımcı atamaları, GBSŞYKÜ okuması, ad soyad alanının reddi, yoklama sonrası ekleme, sayaç düzelten KVKK silmesi) |
| `npm.cmd run test:e2e` | **10/10 geçti** (masaüstü ve Pixel 7; tek kişi ekleme, GBSŞYKÜ silmesi, yardımcı ataması dahil) |
| `node scripts/smoke-emulator.mjs` | Geçti (gerçek Auth + Firestore Emulator) |

Aşağıdaki bölüm 24 Eylül 2026 teslim raporudur.

## 24 Eylül 2026 teslimi

Tarih: **24 Eylül 2026**. Ortam: Windows, Node.js 24.16.0, Java 21, Firebase CLI 15.31.0, Firestore Emulator 1.22.0, Vitest 5.0.1 ve Playwright Chromium. Tüm veriler sentetiktir.

## Çalıştırılan kontroller

| Kontrol | Sonuç | Kapsam |
|---|---|---|
| `npm.cmd run build` | Geçti | TypeScript denetimi ve Vite üretim derlemesi |
| `npm.cmd test` | **13/13 geçti** | Gerçek XLSX/CSV okuma, 205 satırlık parçalama, eşleştirme, zorunlu alanlar, dosya türü, mükerrerler, asgari veri, iki katılım değeri, açıklama, tarih/bütçe, özet, JSON sürüm/ilişki/sayaç denetimi, mevcut veriyi ezmeden restore |
| `npm.cmd run test:rules` / açık Emulator üzerinde `test:rules:run` | **22/22 geçti** | Gerçek Firestore Security Rules; yetkisiz/oturumsuz erişim, ayrı dönem, kendine admin verme, hesap/rol yönetimi, sınırlı sorgular, şube görünümü, öneri, yürütücü/görev atama, kendi görevini açıklamayla tamamlama, yazar koruma, sayman/yazman ayrımı, çok satırlı metinler, yoklama sayaçları ve iki değer, sahte kişi/sayaç reddi, eksik kapanış, kapalı etkinlik, liste kilidi, dönem devri, hesap kapatma, gerçek Store üzerinden JSON export/restore |
| `npm.cmd run test:e2e` | **6/6 geçti** | Masaüstü ve Pixel 7 boyutunda 3'er kullanıcı senaryosu |
| `node scripts/smoke-emulator.mjs` | Geçti | Auth + Firestore Emulator ile gerçek Firebase istemcisinden giriş, XLSX yükleme, atomik yoklama, sayfa yenilemede kalıcılık, JSON restore, çıkış ve şube hesabıyla kısıtlı giriş |
| `node scripts/smoke-production.mjs` | Geçti | Üretim paketlerinin tarayıcıda açılması, JavaScript hatası olmaması, demo erişiminin kapalı olması |
| `npm.cmd audit --omit=dev` | **0 bulgu** | Üretimde kullanılan bağımlılıklar |

Toplam **41 otomatik test** ve ayrıca iki tarayıcı bütünleşme/açılış kontrolü. İlk başarısız denemeler düzeltildi; tabloda son sonuçlar yer alır. Firestore yoklama işleminde kural değerlendirme sayısı sınırı, metin alanlarında çok satırlı içerik ve form etiketlerinin kesin erişilebilir adı bu süreçte düzeltilmiştir.

## Tarayıcı senaryoları

1. Kolaylaştırıcı etkinlik önerir, yürütücü ve kişisel görev atar. Yedek üye kendi görevini açıklamayla tamamlar. Yürütücü planlar ve gerçekleşen işleri girer. Eksik yoklamada kapanış kapalıdır. Üç kişinin yoklaması girilir. Sayman bütçeyi, yazman raporu kaydeder. Yazdırma görünümünde menüler gizlenir; rapor görünür. Yürütücü etkinliği kapatır ve plan düzenleme kapanır.
2. CSV'de iki yeni kişi ve bir mükerrer önizlenir, iki kişi yüklenir. Yönetici JSON indirir; aynı dosyayı önizleyip yeni arşive yükler. Eski dönem korunur ve dönem seçicisinde yeni arşiv görünür.
3. Şube sorumlusu öneri/katılım/plan düzenleme kontrollerine erişemez; özet görünür. Telefon ekranında sayfa genişliği taşmaz; geniş tablolar kendi kutuları içinde kaydırılır.

`test-results/` altında masaüstü/telefon özet ve Emulator genel bakış ekran görüntüleri oluşturuldu ve görsel olarak incelendi. Bu klasör Git'e eklenmez. Kalıcı test kaynakları `tests/` ve `scripts/` içindedir. Raporun A4 yazdırma CSS'i tarayıcı testinde denetlendi; gerçek yazıcı çıktısı cihaz üzerinde ayrıca kontrol edilebilir.

## Yayın için bekleyen ve geçti denilmeyen kontroller

Derneğe ait Firebase projesi henüz yoktur. Bu nedenle aşağıdakiler **çalıştırılmadı / doğrulanmadı**:

- Gerçek Firebase Hosting dağıtımı ve internetteki HTTPS adresi.
- Identity Platform konsolunda son kullanıcı hesap oluşturma yasağı. `npm.cmd run check:signup` hazırdır; gerçek projenin web API anahtarıyla **ADMIN_ONLY_OPERATION** sonucu alınmalıdır.
- Gerçek hesaba şifre sıfırlama e-postasının ulaşması, link ile parola belirleme.
- Gerçek proje üstünde rolü olmayan bir Authentication hesabıyla sıfır dönem verisi erişimi. Aynı yetki sınırı tüm koleksiyonlarda Emulator testlerinden geçmiştir; üretim kurallarının doğru projeye dağıtıldığının ayrıca doğrulanması gerekir.
- Dernek proje/depo sahipliği, ana ve yedek yöneticinin ayrı erişimi, Spark planının korunması, veri barındırma konumu onayı ve ilk aylık kota gözlemi.

Adımlar [Yönetici kılavuzunda](YONETICI_KILAVUZU.md) açıkça belirtilir. Yerel testlerin geçmesi bu dış yapılandırmaların tamamlandığı anlamına gelmez.

## Bilinen teknik sınırlar

- `npm audit` tüm geliştirme araçları dahil çalıştırıldığında Firebase CLI'nin geçişli bağımlılıklarında **5 orta seviyeli** bulgu raporlar (`@opentelemetry/core`, `uuid` ve bunlara bağlı paketler). Bunlar statik Hosting paketine dahil değildir; üretim bağımlılık taraması temizdir. Otomatik zorlayıcı ana sürüm düşürme uygulanmadı. CLI güncellemelerinde yeniden değerlendirin.
- Firebase istemci paketi yaklaşık 520 kB (gzip 153 kB) olduğundan Vite'ın 500 kB uyarısı kalır; bu bir derleme hatası değildir. React, Firebase ve XLSX ayrı parçalardır; XLSX yalnız içe aktarmada yüklenir.
- UI senaryoları Chromium tabanlıdır; fiziksel iOS Safari veya gerçek yazıcıda test yapılmamıştır.
- JSON dışa aktarımı sunucudan sayfalı okumadır; küresel veritabanı snapshot'ı değildir. Yedek alınırken kayıt değiştirilmemesi yönetici yönergesinde belirtilir. İlişki/sayaç tutarsızlığı algılanan dosya dışa aktarılmaz.
- İlk yoklama dönem bursiyer listesini sabitler. Sonradan kişi ekleme veya kapalı etkinliği yeniden açma kapsam içinde sunulmaz; bu davranış kapanış bütünlüğünü korur ve kullanıcı kılavuzunda anlatılır.
