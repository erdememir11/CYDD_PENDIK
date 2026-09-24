# ÇYDD Pendik Etkinlik Uygulaması — Teknik Plan

Bu belgeyi `CYDD_Pendik_Etkinlik_Uygulamasi_Is_Akisi(1).md` ile birlikte kullan. İş akışındaki işlevlerin tamamını ve bu belgede tanımlanan hesap yönetimi, yedekleme ve bakım işlevlerini uygula; bunların dışında işlev ekleme.

## Teknoloji ve maliyet

- Telefon ve bilgisayarda çalışan Türkçe, duyarlı bir web uygulaması geliştir: **React + TypeScript + Vite**.
- **Firebase Spark (ücretsiz)** kullan: **Firebase Authentication with Identity Platform** (e-posta/şifre), **Cloud Firestore** (veri) ve **Firebase Hosting** (statik site, ücretsiz alt alan adı). Faturalandırma açma. Ayrı sunucu, Cloud Functions, App Hosting, ücretli alan adı, SMS, ayrıca e-posta gönderim servisi veya dosya depolama kullanma.
- Dernek adına açılmış Firebase projesi ve kod deposu kullan; proje sahipliği ve erişim bilgileri tek kişinin kişisel hesabına bağlı kalmasın. Gerçek kişi verilerini, şifreleri ve servis anahtarlarını kod deposuna koyma.

## Veri yapısı

- Her kayıt bir **döneme** bağlansın. Dönemler, yetkili kurul üyeleri, bursiyerler, etkinlikler, görevler, çalışma güncellemeleri, katılım kayıtları ve raporlar ayrı koleksiyonlarda tutulsun; eski dönemler arşivlensin.
- Bursiyer listesini yönetim ekranından `.xlsx` veya `.csv` olarak yükle: sütun eşleştirme, önizleme, zorunlu alan kontrolü ve mükerrer kayıt denetimi olsun. Yalnızca katılım için gereken asgari kişisel verileri sakla; yüklenen ham dosyayı depolama.
- Her etkinlik için tek yürütücü ve birden fazla kişisel görev destekle. Görevde sorumlu, iş tanımı ve durum saklansın; tamamlama için kısa açıklama zorunlu olsun. Güncellemeler etkinlik altında, yazarı ve zamanı ile kayıtlı kalsın.
- Katılımda yalnızca `Katıldı` ve `Katılmadı` değerlerini sakla. İşaretlenmemiş kişi için kayıt oluşturma; bütün bursiyerler işaretlenmeden etkinlik kapanmasın. Planlanan ve gerçekleşen bütçeyi ayrı alanlarda tut.
- Yazmanın düzenlediği sabit rapor şablonunu uygulamada göster; tarayıcıdan yazdırılabilir/PDF olarak kaydedilebilir yap. Dönem özeti veritabanındaki kayıtlardan hesaplansın.

## Giriş ve yetkiler

- **Hesap açma akışı:** Her kurul üyesine ayrı hesap ver; bursiyerlere hesap açma. Yetkili admin, kullanıcının e-posta/şifre giriş hesabını **Firebase yönetim panelinde** oluşturur; uygulamadaki admin ekranında bu hesabın UID'sine dönem ve rol atar. Firebase'in şifre sıfırlama e-postasıyla kullanıcı kendi şifresini belirler; admin şifreyi mesajla dağıtmaz. Hesap açılması tek başına uygulama verilerine erişim sağlamaz.
- Uygulamada kayıt olma ekranı bulunmasın. Identity Platform ayarlarında **son kullanıcıların hesap oluşturmasını kapat**; yalnızca adminin yönetim panelinden hesap açabilmesini doğrula. Bu ayarı ve yetkisiz bir hesabın hiçbir veriyi okuyamadığını yayına çıkmadan test et.
- **Firestore Security Rules** ile döneme ve role göre erişimi sunucu tarafında zorunlu kıl; ekranda düğme gizlemek tek başına yetki kontrolü sayılmaz. Uygulama admini hesapların dönem/rol yetkisini yönetir; kolaylaştırıcı yürütücü/görev atar; üyeler öneri ve izinli etkinlik işlemlerini yapar; kişi yalnızca kendi görevini açıklama ile tamamlar; yazman raporu, sayman bütçe kayıtlarını yönetir. Şube sorumlusu sadece kendisine tanımlanan yönetim görünümünü okur. Yedek üye atanmış görevleri yapabilir. Dönem değişince eski kurulun yazma yetkisi kalkar.
- İlk admin hesabını Firebase Authentication panelinde oluştur; ilk adminin UID ve rol kaydını Firestore yönetim panelinden elle tanımla. Sonraki kişilerin dönem/rol yetkileri uygulama admin ekranından verilsin. Admin ve Firebase proje yönetimi erişimini tek bir ortak şifreyle paylaşma; ana sorumluya ek olarak bir yedek yetkili belirle. Rol değiştirme, kullanıcı kapatma ve dönem devri için kısa yönetici yönergesi hazırla. Uygulama resmî karar/onay mekanizması olarak davranmasın.

## Bakım, yedek ve kabul

- Liste ve özetleri dönem/ay ile sınırlı sorgularla getir; sınırsız canlı dinleyici kullanma. `.xlsx` içe aktarmayı parçalara böl. Firestore ve Hosting kullanımını aylık izle.
- Spark planında otomatik Firestore yedeği/geri yüklemesi yoktur. Yetkili yöneticiye **tüm dönem verisini sürümlü JSON olarak dışa aktarma ve doğrulanmış JSON'u geri yükleme** işlevleri yap; geri yüklemeyi önce önizlet, mevcut veriyi yanlışlıkla ezdirmeyecek şekilde tasarla. Ayda bir dışa aktarımı ve ayrı, erişimi sınırlı/şifreli ortamda saklamayı yönetici yönergesine yaz; gerçek verilerle çalışmadan önce deneme verisiyle geri yüklemeyi test et.
- Teslimde çalışan uygulama, Firestore kuralları ve indeksleri, örnek veri, kurulum/dağıtım ve yedekleme yönergesi bulunsun. Yetki kurallarını Firebase Emulator üzerinde; `.xlsx`/`.csv` yükleme, mükerrerler, katılımın iki değeri, dönem devri ve yedekten geri yüklemeyi test et.

**Ücretsiz sınır:** Eylül 2026 itibarıyla Firestore ücretsiz kotası 1 GiB veri, günlük 50.000 okuma ve 20.000 yazmadır; Hosting ücretsiz aktarımı günlük 360 MB'dir. Ücretsiz koşullar ileride değişebilir; kota aşımı hizmeti geçici olarak durdurabilir. Uzun süre sıfır maliyet garanti edilemez. Başlangıçta gerçek bursiyer verisi yüklenmeden veri barındırma tercihi dernek yetkilisince doğrulansın.

**Teknik kaynaklar:** [Firebase planları](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [Identity Platform ile kayıt kapatma](https://docs.cloud.google.com/identity-platform/docs/concepts-manage-users) · [Firebase Authentication with Identity Platform](https://firebase.google.com/docs/auth) · [Firestore kotaları](https://firebase.google.com/docs/firestore/quotas) · [Firebase fiyatları](https://firebase.google.com/pricing) · [Güvenlik kuralları](https://firebase.google.com/docs/rules/rules-and-auth) · [Yönetilen yedek dışa aktarma koşulları](https://firebase.google.com/docs/firestore/manage-data/export-import)
