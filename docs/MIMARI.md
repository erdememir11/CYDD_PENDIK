# Uygulama yapısı ve kapsam eşlemesi

## Teknoloji ve sınırlar

React + TypeScript + Vite ile tek sayfa uygulaması. Kimlik Firebase Authentication e-posta/şifre; veri Cloud Firestore; dağıtım Firebase Hosting. İstemci kayıt olma API'si kullanmaz. Üretim veri erişim sınırı `firestore.rules` dosyasıdır; düğme görünürlüğü yalnız kullanım kolaylığı sağlar.

Uygulama ek onay mekanizması, mesajlaşma servisi, bursiyer girişi, dosya depolama veya ücretli altyapı eklemez. Demo yalnız Vite geliştirme modunda ve açık bayrakla çalışır. Üretimde Firebase yapılandırılmamışsa verisiz kurulum mesajı gösterilir.

## Kod bölümleri

| Dosya                    | Sorumluluk                                                                       |
| ------------------------ | -------------------------------------------------------------------------------- |
| `src/App.tsx`            | Oturum, dönem seçimi, takvim, genel görünüm, görevler, özet ve yeni kayıtlar     |
| `src/EventDetail.tsx`    | Planlama, atama, tamamlama, çalışma güncellemesi, yoklama, bütçe, kapanış, rapor |
| `src/Administration.tsx` | UID/rol yönetimi, içe aktarma, bireysel katılım geçmişi, arşiv, JSON yedek       |
| `src/domain.ts`          | TypeScript veri modeli, Zod şemaları, yedek ilişkileri ve özet hesapları         |
| `src/importer.ts`        | CSV/XLSX okuma, eşleştirme, asgari veri, deterministik kimlik, mükerrer kontrolü |
| `src/store.ts`           | Sayfalı Firestore sorguları, işlemler, dönem önbelleği, create-only restorasyon  |
| `src/firebase.ts`        | Yapılandırma, oturum kalıcılığı ve yalnız geliştirmede Emulator bağlantısı       |
| `src/demo.ts`            | Yalnız sentetik örnek kayıtlar                                                   |
| `firestore.rules`        | İstemciden bağımsız yetki ve veri bütünlüğü                                      |

## Veri ağacı

```text
accounts/{authUid}                  Global uygulama erişimi, admin ve dönem keşif listesi
terms/{termId}                      Dönem, tarih aralığı, durum, liste sayacı
  members/{authUid}                 Dönem görevi, görünen ad, dönem erişimi
  scholars/{sha256(normalizedCode)} Yalnız benzersiz bursiyer numarası (ad soyad yok)
  events/{uuid}                    Tek yürütücü, plan/bütçe ve katılım sayaçları
  tasks/{uuid}                     Etkinlik, sorumlu, iş tanımı, durum, açıklama, iptal/devir geçmişi
  updates/{uuid}                   Etkinlik, yazar, metin ve zaman
  attendance/{eventId}_{scholarId}  İki değerli yoklama; işaretsizde belge yok
  attendanceLog/{yoklamaId}_{zaman} Değişen yoklama işaretinin eski/yeni değeri, yazarı, zamanı
  decisions/k{sıra}                 Karar defteri: boşluksuz sıra no, tarih, metin, ŞYK/duyuru işareti
  decisionRevisions/{uuid}          Düzeltilen kararın önceki hali
  reports/{eventId}                Sabit şablonun yazman alanları
```

Bütün iş kayıtları dönem yoluna bağlı ayrı koleksiyonlardır. `accounts`, dönemlerden bağımsız hesap kapatma ve ilk admin başlangıcı için globaldir; dönem rolü burada tutulmaz. E-posta/parola Authentication'dadır. Rol yalnız `members` kaydından alınır. Sadece `accounts.termIds` listesine bir dönem eklemek yeterli değildir: aktif hesap, aktif dönem üyeliği ve ilgili rol birlikte gerekir.

**KVKK:** Uygulamada kişi olarak yalnız benzersiz bursiyer numarası tutulur. Numara ile ad soyad eşleşmesi dernek yöneticilerindeki yerel Excel dosyasındadır; kurallar bursiyer belgesinde `id` ve `code` dışındaki her alanı reddeder. Sürüm 1 yedeklerdeki ad soyad geri yüklemede atılır.

GBSŞYKÜ (`branch` rolü, yönetmelik m.7) bütün dönem koleksiyonlarını okur, etkinlik kayıtlarına yazmaz; KVKK silme taleplerini uygulayabilir.

## Yetki matrisi

| İşlem                                                    | Yetki                                                            |
| -------------------------------------------------------- | ---------------------------------------------------------------- |
| Uygulama hesabı açma/kapatma, dönem/rol verme            | Aktif uygulama admini (kolaylaştırıcı); dönemde tek kolaylaştırıcı |
| Authentication giriş hesabı oluşturma                    | Firebase panelinde yetkili proje yöneticisi                      |
| Yeni dönem, liste yükleme, yedekleme/geri yükleme, arşiv | Uygulama admini                                                  |
| Öneri                                                    | Aktif dönemin bütün aktif kurul üyeleri; yedek dahil             |
| Yürütücü/görev atama                                     | Kolaylaştırıcı ve kolaylaştırıcı yardımcıları (m.12)             |
| Plan ve gerçekleşen işler                                | Yürütücü, kolaylaştırıcı veya yardımcıları                       |
| Görev tamamlama                                          | Yalnız görevin sorumlusu; açıklama zorunlu                       |
| Görev iptali/devri                                       | Kolaylaştırıcı ve yardımcıları; gerekçe ve değişmez geçmişle     |
| Çalışma güncellemesi, yoklama                            | Aktif kurul üyeleri                                              |
| Bütçe                                                    | Sayman; kapanıştan sonra yalnız gerçekleşen bütçe, dönem sonuna dek |
| Yoklama değişiklik geçmişi                               | İşareti değiştiren üye aynı işlemde yazar; kimse değiştiremez    |
| Karar defteri                                            | Yazman ve kolaylaştırıcı girer/düzeltir; silme yok, düzeltme geçmişli |
| Rapor metni                                              | Yazman                                                           |
| Kapanış                                                  | Yürütücü, kolaylaştırıcı veya yardımcıları; bütünlük koşullarıyla |
| Bütün dönem kayıtlarını okuma                            | Kurul üyeleri ve GBSŞYKÜ                                         |
| Bursiyer ve çalışma güncellemesi silme (KVKK)            | Admin veya GBSŞYKÜ; ek onayla, sayaçlar aynı işlemde düşer       |
| Arşiv döneme iş kaydı yazma                              | Hiçbir kurul rolü; yönetici de etkinlik kayıtlarını değiştiremez |

Admin olmak kurul rolleri üzerinde genel yazma ayrıcalığı sağlamaz. Admin kendisine uygun dönem rolünü atayabilir; hesabı yönetmek ile saymanlık/yazmanlık ayrı denetlenir. Kendi global admin/aktif bayrağını değiştirme engellenir; dönem keşif listesinin güncellenmesine izin verilir.

## Katılım ve eşzamanlılık

`markedCount` ve `presentCount` istemcinin tek başına değiştirebileceği sayılar değildir. Yoklama belgesi + etkinlik sayacı Firestore transaction ile güncellenir; Rules, `getAfter` ile karşılıklı bağları doğrular. Aynı kişi yeniden işaretlenince işaretlenen kişi sayısı artmaz. `Katıldı → Katılmadı` değişiminde yalnız katılan sayısı azalır. Var olmayan bursiyere yoklama yazılamaz. Yoklama belgesi yalnız KVKK silmesinde, etkinlik sayacı aynı işlemde düşürülerek silinir.

Bursiyer ekleme + dönem sayacı da tek işlemdir ve dönem boyunca her an yapılabilir (`rosterLocked` alanı eski veriyle uyum için duruyor, artık kilitlemiyor). Kapanmış etkinlik sonradan eklenen kişiden etkilenmez. Kapanışta sunucu o anki listedeki bütün bursiyerler için işaret sayısını, planlı durumu, tek yürütücüyü ve gerçekleşen işler metnini denetler. Kapanış sonrası rapor dışındaki iş kayıtları salt okunurdur; dönem arşivi raporu da dondurur.

## İçe aktarma ve sorgu maliyeti

Ham dosya tarayıcı belleğinde okunur; saklanmaz. Papa Parse ayırıcıyı algılar, SheetJS yalnız XLSX gerektiğinde dinamik yüklenir. İlk sayfa, en fazla 5 MB/10.000 kayıt. Önizleme 100 satırlık parçalarda hazırlanır; numara/ad zorunlu, mükerrer numara atlanır. Kodun normalize edilmiş SHA-256 kimliği yeniden yüklemeyi idempotent yapar. Aynı isim farklı numaraya sahip olabilir; ad üzerinden otomatik kişi birleştirme yapılmaz.

Firestore'da sınırsız koleksiyon dinleyicisi yoktur. Sorgular seçilen dönemin altındaki koleksiyonlarda `limit(100)` ve belge imleciyle sayfalanır. Ay seçimi bu sınırlı dönem kümesi üzerinde yapılır; tüm dönem özeti hesaplanabilsin diye dönem kayıtları bir kez alınır. `monthEvents` ayrıca aya göre sunucu sorgusunu destekler. Yetkili kullanıcıda tek dönem toplamı bellekte tutulur; yazma sonrası yalnız değişen kayıtlar güncellenir. Üstteki yenile düğmesi önbelleği temizler. Dışa aktarma her zaman sunucuyu yeniden okur. Büyük dönemlerde ilk yükleme ve manuel yenileme okuma sayısını artırır; kullanım aylık izlenmelidir.

## Yedek biçimi ve erişimin korunması

JSON kök alanları: `format=cydd-pendik`, `version=1`, `exportedAt`, `term`, `data`. Zod ile alan tipleri/sınırları, kimlik tekilliği, tüm referanslar, bursiyer sayısı, katılım sayacı ve kapanış bütünlüğü doğrulanır. Bilinmeyen sürüm/alan reddedilir. İçe aktarma 20 MB sınırındadır.

Restorasyon her zaman yeni UUID'li `restoring` dönem açar. Kayıtlar transaction içinde varlık kontrolüyle yalnız oluşturulur; mevcut dönem ezilmez. Son okuma ve doğrulama tamamlanınca dönem arşivlenir. Kullanıcıların `accounts.termIds` yetkileri otomatik güncellenmez; JSON içindeki eski rol kaydı tek başına erişim vermez. Kesinti eski veriye dokunmaz ve eksik hedef dönemi normal kullanıcılardan saklar. Global hesaplar, parolalar ve IAM yetkileri yedekten geri verilmez.

## Kapsam belgelerine karşılık

İş akışının yedi adımı sırasıyla Yönetim/Bursiyerler, Takvim, Etkinlik planı, Görevlerim/Görev paylaşımı, Katılım, Kapanış/Rapor ve Dönem özeti ekranlarında uygulanır. Teknik plandaki ek hesap yönetimi, UID eşlemesi, sunucu yetkileri, arşiv, sürümlü yedek ve bakım yönergesi ayrı teslim dosyalarıyla tamamlanır. Gerçek proje sahipliği, Identity Platform konsol ayarları, barındırma tercihi ve internet yayını teknik kodla otomatik yapılmaz; yönetici kurulum adımlarında açıkça ayrılır.
