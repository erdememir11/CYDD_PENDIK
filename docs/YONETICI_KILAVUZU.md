# Yönetici yönergesi: kurulum, yayın, hesaplar ve bakım

## 1. Dernek sahipliği ve ücretsiz altyapı

Firebase projesini ve kod deposunu dernek adına, ana sorumlu ve yedek sorumlunun ayrı hesaplarıyla yönetin. Tek kişinin kişisel hesabına veya ortak bir şifreye bağlamayın. Proje yönetiminde gerekli kişilere ayrı IAM erişimi verin. Uygulama yöneticiliği Firebase/Google Cloud proje yöneticiliği değildir; bunları ayrı takip edin.

Firebase Console'da proje oluştururken **Spark** planında kalın. Faturalandırma hesabı bağlamayın ve Blaze'a geçmeyin. Analytics uygulama için gerekli değildir. Cloud Functions, App Hosting, Storage, SMS ve ücretli alan adı oluşturulmaz. Ücretsiz `PROJE_KIMLIGI.web.app` adresi kullanılır.

Gerçek bursiyer verisinden önce Firestore konumunu ve veri barındırma tercihini dernek yetkilisine doğrulatın. Firestore konumu oluşturulduktan sonra kolayca değiştirilemez. Bu proje bir veri barındırma/onay kararını kendiliğinden vermez.

## 2. Firebase hizmetlerini kurma

1. Firebase Console → **Project settings → General → Your apps** altında bir **Web** uygulaması ekleyin. Gösterilen `apiKey`, `authDomain`, `projectId`, `appId` alanlarını alın.
2. **Authentication → Get started → Sign-in method** altında yalnız **Email/Password** sağlayıcısını etkinleştirin. Telefon/SMS veya kendiliğinden kayıt ekranı eklemeyin.
3. Projeyi **Firebase Authentication with Identity Platform** kullanacak şekilde etkinleştirin. Faturalandırma veya ücretli plan şartı çıkarsa onu açmadan durun ve ayarı proje sorumlusuyla kontrol edin.
4. Google Cloud Console → **Identity Platform → Settings → User actions** altında **Enable create / kullanıcı oluşturma** seçeneğini kapatın. Son kullanıcının hesap silmesini de kapatın. Admin panelinden hesap oluşturma açık kalır. Google, bu ayarın kullanıcı işlemlerini kısıtlarken yönetici işlemlerini koruduğunu belgeliyor: [Identity Platform kullanıcı yönetimi](https://docs.cloud.google.com/identity-platform/docs/concepts-manage-users).
5. **Cloud Firestore → Create database** ile `(default)` veritabanını **Standard edition**, üretim/güvenli kurallar başlangıcıyla oluşturun. Konumu yetkiliyle kararlaştırın. Test mode ile herkese açık kurallar kullanmayın.
6. Authentication ayarlarında yayın adresinin **Authorized domains** listesinde olduğunu doğrulayın. Şifre sıfırlama e-posta şablonunun dili/dernek adı ve bağlantısını kontrol edin. Geliştirmede gerekiyorsa `localhost` açıkça eklenebilir; üretimde gereksiz alanları kaldırın.

## 3. İlk yöneticiyi oluşturma

Firebase **Authentication → Users → Add user** ile ana yöneticinin e-posta hesabını açın. Panelin istediği ilk parolayı rastgele ve geçici oluşturun; kullanıcıya mesajla göndermeyin. Kullanıcı şifre sıfırlama e-postasıyla kendi parolasını belirler.

Hesabın **UID** değerini kopyalayın. Firestore panelinde `accounts` koleksiyonunda **belge kimliği bu UID olacak şekilde** şu kaydı elle oluşturun:

```json
{
  "id": "BURAYA_AUTHENTICATION_UID",
  "name": "Yetkili kişinin adı soyadı",
  "active": true,
  "admin": true,
  "termIds": []
}
```

`id` alanı ve belge kimliği aynı UID olmalı. `active`/`admin` **boolean**, `termIds` **array** olmalı; metin olarak girmeyin. Bu ilk yetki kaydını istemci uygulaması oluşturamaz; bu, bilinçli başlangıç güvenliğidir. Gerçek isim/UID bilgilerini kaynak koduna koymayın.

Kurallar dağıtıldıktan sonra bu hesapla uygulamaya girin. **Yeni dönem** açın. **Yönetim → Bu dönemin kurul üyeleri** altında yöneticinin ayrıca kurul görevi varsa kendi hesabına rol atayın. Ardından yedek yönetici hesabını Authentication panelinde oluşturup uygulamadan ayrı UID ile yetkilendirin.

## 4. Yerel üretim yapılandırması ve dağıtım

Proje dizininde `.env.production.local` oluşturun; `.env.example` şablonundaki alanları gerçek projenin web yapılandırmasıyla doldurun:

```dotenv
VITE_FIREBASE_API_KEY=Firebase_web_apiKey_degeri
VITE_FIREBASE_AUTH_DOMAIN=PROJE_KIMLIGI.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=PROJE_KIMLIGI
VITE_FIREBASE_APP_ID=Firebase_web_appId_degeri
VITE_USE_EMULATORS=false
VITE_DEMO_MODE=false
```

Web API yapılandırması tarayıcıda görünür; veri güvenliği **Firestore Rules** ile sağlanır. Servis hesabı JSON'u, özel anahtar veya kullanıcı parolası frontend'e konmaz. `.env.production.local` Git tarafından yok sayılır.

```powershell
npm.cmd ci
npx.cmd firebase login
npx.cmd firebase use --add
# Burada dernek projesini seçin ve default takma adı verin.
npm.cmd test
npm.cmd run test:rules
npm.cmd run test:e2e
npm.cmd run deploy
```

`deploy`, üretim yapılandırmasını kontrol eder; boş Firebase ayarı veya açık demo/emülatör bayrağı varsa durur. Sonra derler ve yalnız **Firestore kuralları, indeksler, statik Hosting** dağıtır. Firebase CLI'nin seçili projesi `.env.production.local` ile aynı olmalıdır. Herhangi bir faturalandırma yükseltme isteğini kabul etmeyin. `firebase init` ile dosyaları yeniden üretmeniz gerekmez; yapılandırmalar hazırdır.

Firebase CLI'nin verdiği HTTPS adresini açın. Hosting `dist/` içeriğini yayınlar; `.env`, ham XLSX/CSV, JSON yedek ve kaynak depo yayınlanmaz. Güvenlik başlıkları `firebase.json` içinde tanımlıdır. Demo girişi üretim derlemesinde kod tarafından kapatılır.

## 5. Yayından önce gerçek proje kabul kontrolü

**Bunlar Firebase projesi olmadığı için teslim sırasında yapılmadı. Emulator'un geçmesi bu konsol ayarlarının kanıtı değildir.**

1. Son kullanıcı kaydı kapalı mı? Hedef projenin web API anahtarıyla aşağıdaki testi çalıştırın. Test doğrudan REST `accounts:signUp` isteği yapar; yalnız **ADMIN_ONLY_OPERATION** yanıtını başarı kabul eder. Hata başka nedendense test başarısızdır. Yanlış yapılandırma yüzünden hesap açılabilirse test hesabını silmeyi dener; silemezse UID'sini gösterir. Bu UID'yi panelden silin.

   ```powershell
   $env:FIREBASE_API_KEY = 'PROJENIN_WEB_API_ANAHTARI'
   npm.cmd run check:signup
   Remove-Item Env:FIREBASE_API_KEY
   ```

2. Admin panelinden ayrı bir test hesabı açın, **accounts veya dönem rolü vermeyin**. Bu hesapla girişte yetkisiz hesap mesajı görüldüğünü doğrulayın. Tarayıcının ağ panelinde dönem/etkinlik verisi dönmediğini kontrol edin. Sunucuya doğrudan yetkisiz sorguların reddedilmesi ayrıca Emulator testlerinde her koleksiyon için doğrulanır.
3. İlk admin kendi hesabını uygulamadan kapatamamalı; yedek yönetici ayrı hesabıyla giriş yapabilmeli.
4. Gerçek e-posta adresine şifre sıfırlama bağlantısı ulaşmalı ve parola değişimi çalışmalı. E-posta gönderimini Firebase yapar; uygulamaya ek e-posta servisi bağlanmaz.
5. `examples/` içindeki sentetik dosyalarla liste yükleyin, görev tamamlayın, yoklama yapın; eksik yoklamada kapanışın reddedildiğini görün. Sayman ve yazman rollerini ayrı hesaplarla kontrol edin.
6. Sentetik dönemi JSON'a aktarın; yeni arşive geri yükleyin. Kişi/etkinlik/görev/katılım sayılarını karşılaştırın. Asıl dönemin değişmediğini doğrulayın.
7. Eski dönemi arşivleyin; eski kurulun öneri, görev, yoklama, bütçe ve rapor yazamadığını doğrulayın. Yeni dönemin rolünü almamış hesap yeni dönemi görmemeli.
8. Üretim adresinde demo rol seçicisi veya kayıt olma ekranı bulunmamalı. Gerçek veriden önce bu kontrollerin tarihini ve sorumlusunu derneğin bakım kaydına yazın.

## 6. Günlük hesap yönetimi

**Yeni üye:** Authentication panelinde bireysel hesap açın → UID'yi uygulamada **Hesap yetkisi tanımla** ile ekleyin → dönem seçin → dönem rolü verin → kullanıcı kendi sıfırlama e-postasıyla şifresini belirlesin. Sadece Firebase hesabı açılması veri erişimi sağlamaz.

**Rol değişikliği:** Doğru dönemi seçip **Bu dönemin kurul üyeleri** bölümünde aynı hesabı yeni rolle yeniden kaydedin. İlgili kişi verileri yenilesin. Kurallar sonraki isteklerde yeni rolü kullanır. Eski görev/yazarlık kayıtları korunur.

**Bir dönemden çıkarma:** Üye satırında **Dönem erişimini kapat** kullanın. Başka dönem yetkileri korunur. Uygulama dönem keşif listesini de günceller.

**Kullanıcıyı kapatma:** Hesabı düzenleyip **Uygulama erişimi açık** kutusunu kapatın. Bu, Firestore erişimini sonraki istekte keser. Ardından Firebase Authentication panelinde kullanıcıyı **Disable** edin. Giriş hesabını tamamen silmek geçmiş kayıtları kendiliğinden kaldırmaz; rutin ayrılışta kapatma tercih edin. Daha önce ekranda okunmuş verinin kişinin cihazından geri alınamayacağını dikkate alın.

**Yönetici değişikliği:** Önce yeni/yedek yöneticinin ayrı hesabını ve erişimini doğrulayın, sonra diğer yönetici eski hesabın yöneticiliğini/erişimini kapatsın. Uygulama kendi yönetici hesabınızı kapatmanızı engeller. Firebase IAM ve kod deposu yetkilerini ayrıca devredin.

**Roller:** Uygulama yöneticisi kolaylaştırıcıdır. Bir dönemde yalnız bir kolaylaştırıcı atanabilir; ikinci kişi seçilirse uygulama önce mevcut kolaylaştırıcının rolünü değiştirmenizi ister. Yönetmelik m.11'deki diğer sayılar (2 yardımcı, 1 yazman, 1 sayman, 2 yedek) tutmazsa **Yönetim** ekranında yalnız uyarı çıkar; büyük şubelerde kurul genişletilebilir. GBSŞYKÜ'ye dönem rolü olarak **GBSŞYKÜ (şube sorumlusu)** verin; bütün kayıtları okur ve KVKK silme taleplerini uygular.

**Bursiyer–kişi eşleşmesi:** Uygulamada yalnız benzersiz bursiyer numarası bulunur. Numaranın kime ait olduğunu gösteren Excel dosyası yalnız dernek yöneticilerinin bilgisayarında, erişimi sınırlı tutulur; uygulamaya, kod deposuna veya yedek klasörüne konmaz.

## 7. Dönem devri

1. Bekleyen işleri ve raporları kontrol edin; dönem yedeğini indirin.
2. **Dönemi arşivle** düğmesiyle eski dönemi salt okunur yapın. Geri açma düğmesi yoktur.
3. **Yeni dönem** oluşturun. Yeni dönem açılması eski dönemi otomatik arşivlemez; arşiv adımını atlamayın.
4. Yeni kurul üyelerine tek tek dönem rolü verin. Eski atamalar kendiliğinden taşınmaz.
5. Yeni dönem bursiyer numaralarını yükleyin. Dönem içinde yeni bursiyerleri istediğiniz zaman ekleyebilirsiniz.
6. Ayrılan kişilerin uygulama ve gerektiğinde proje/depo erişimini kapatın.

## 8. Aylık yedek ve geri yükleme

Her ay yönetici seçilen dönem için **Dönemi JSON olarak indir** kullanır. Dışa aktarma öncesi ekip kısa süreli kayıt değiştirmeyi durdursun. Yedek dosyasını tarih/dönem bilgisiyle, **erişimi kısıtlı ve şifreli ayrı bir ortamda** saklayın. Yönetici bilgisayarı veya bu kod deposu tek yedek yeri olmamalıdır. Şifreleme uygulama içinde yapılmaz; derneğin onayladığı şifreli disk/klasör/ortam kullanılmalıdır.

JSON sürüm 2; dönem, üyeler, bursiyerler, etkinlikler, görevler, güncellemeler, yoklama ve raporları içerir. Authentication giriş hesapları, parolalar, proje IAM erişimi ve global `accounts` yetkileri dahil değildir. Bunlar veri geri yüklemesiyle yanlışlıkla yeniden açılmaz. UID ilişkileri kayıt içinde korunur. Eski sürüm 1 yedekler de kabul edilir; içlerindeki bursiyer ad soyadları geri yüklemede atılır.

**Saklama süresi:** Arşiv dönemleri **10 yıl** saklanır (dönem bitişinden itibaren). Yönetim ekranında her dönemin saklama bitiş tarihi görünür; süre dolan arşivde uyarı çıkar. Firebase proje yöneticisi o dönemin belgesini ve bütün alt koleksiyonlarını (Firebase konsolu veya `firebase firestore:delete --recursive terms/<dönem-id>`) silmeli, aynı döneme ait JSON yedekleri de imha etmelidir.

**Geri yükle:** Dosyayı seçin → doğrulama ve sayıları kontrol edin → `GERİ YÜKLE` yazın → yeni arşive aktarın. Her kayıt yalnız oluşturulur; mevcut kayıt üzerine yazılmaz. Tüm kayıtlar tekrar doğrulandıktan sonra arşiv görünür hale gelir. Kullanıcılara bu yeni arşiv için ayrıca dönem erişimi verin. Yeniden çalışılacak yeni bir dönem gerekiyorsa normal yeni dönem akışını kullanın; yedek restorasyonu eski dönemi aktif hale getirmez.

Aktarım kesilirse ayrı `restoring` dönemi yöneticide görünür, normal kullanıcılara kapalıdır. Asıl yedekle yeniden deneyin; yeni benzersiz dönem oluşturulur. Eksik aktarımları temizlemek gerekiyorsa Firebase proje yöneticisi yeni doğrulanmış arşivi ve yedeği kontrol edip yalnız yanlış aktarımın alt koleksiyonlarını silmelidir. Firestore'da üst dönem belgesini tek başına silmek alt koleksiyonları silmez.

Spark'ta yönetilen otomatik Firestore backup/restore ücretli özelliklerdir; uygulamanın JSON işlemi istemcinin normal okuma/yazma kotasını kullanır. [Firestore ücretsiz kota ve ücretli işlemler](https://firebase.google.com/docs/firestore/quotas).

## 9. Kota ve sürüm bakımı

Ayda bir Firestore **Usage** ve Hosting **Usage** ekranlarını inceleyin. 24 Eylül 2026'da doğrulanan ücretsiz sınırlar: Firestore 1 GiB, günlük 50.000 okuma ve 20.000 yazma; Hosting günlük 360 MB aktarım. Bunlar uzun vadeli sıfır maliyet garantisi değildir. Kotalar aşılırsa ücretsiz hizmet geçici durabilir; faturalandırmayı açmak yerine kullanım nedenini inceleyin. [Firestore kotaları](https://firebase.google.com/docs/firestore/quotas), [Firebase fiyatlandırması](https://firebase.google.com/pricing).

Sorgular seçili dönem altında 100'lük sayfalardır; veriler yalnız o oturumun belleğinde tutulur. Bir katılım işlemi yoklama belgesi ve etkinlik sayaçlarını atomik olarak yazar. Liste yükleme kişi başına bursiyer belgesi + dönem sayacı yazımı yapar; 100'lük parçalar arasında arayüze zaman bırakır. 10.000 kişilik tek dosya bir günde 20.000 yazma kotasının tamamına yaklaşır; büyük işlemleri günlere bölün. Kuralların ek belge okumaları da kota tüketebilir. Geri yükleme her kayıt için yazma, varlık kontrolü ve son doğrulama okuması yapar.

Güncellemelerde `npm audit` raporunu ve Firebase sürüm notlarını inceleyin. Kilit dosyasını saklayın; denetlenmeden `npm audit fix --force` kullanmayın. Güncel üretim bağımlılıklarında teslim testinde bilinen açık bulunmadı; geliştirme CLI zincirindeki bulgular test raporunda belirtilir. Bakım değişikliğinden sonra birim, Emulator ve tarayıcı testlerini çalıştırıp yeniden yayınlayın.

Yayın geri alması gerekirse Firebase Hosting **Release history** üzerinden önceki statik sürümü seçebilirsiniz. Veri şeması/kurallarının bu sürümle uyumunu da kontrol edin; Hosting geri alması veritabanını geri almaz.
