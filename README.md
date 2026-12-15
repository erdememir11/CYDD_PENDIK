# ÇYDD Pendik Gençlik Birimi · Etkinlik Yönetimi

İki kapsam belgesine göre geliştirilen Türkçe, telefon ve bilgisayar uyumlu React + TypeScript + Vite uygulaması. Gerçek kullanımda Firebase Authentication with Identity Platform, Cloud Firestore ve Firebase Hosting kullanır. Ayrı sunucu, Cloud Functions, Storage, SMS veya ücretli servis yoktur.

**Teslim durumu:** Yerel uygulama, örnek veriler, güvenlik kuralları, indeksler ve otomatik testler hazırdır. Derneğe ait Firebase projesi henüz oluşturulmadığı için internete dağıtım ve gerçek Identity Platform kayıt yasağı testi yapılmamıştır. Bu iki adım aşağıdaki kurulumla tamamlanır.

## Hemen denemek için

Bu bilgisayarda proje klasörü: `C:\Users\Emirhan\Desktop\cydd`.

```powershell
cd C:\Users\Emirhan\Desktop\cydd
npm.cmd ci
# .env.local yoksa oluşturun:
Set-Content -Encoding utf8 .env.local 'VITE_DEMO_MODE=true'
npm.cmd run dev
```

Tarayıcıda **http://127.0.0.1:5173/** adresini açın; **Örnek uygulamayı aç** düğmesine basın. Ekranın üstündeki **Rolü dene** seçicisinden kolaylaştırıcı, yardımcı, yazman, sayman, yedek üye ve GBSŞYKÜ (şube sorumlusu) rollerini deneyebilirsiniz. **Örneği sıfırla** yalnızca tarayıcınızdaki sentetik kayıtları sıfırlar. Yerel sunucuyu terminalde `Ctrl+C` ile durdurabilirsiniz.

Demo gerçek veriye bağlanmaz; verileri yalnız bu tarayıcıda tutar. Gerçek kişi verisi girmeyin. Üretim derlemesinde demo girişine izin verilmez; Firebase eksikse uygulama yapılandırma mesajı gösterir. Windows'ta PowerShell betik politikası nedeniyle `npm` yerine `npm.cmd`, `npx` yerine `npx.cmd` kullanılabilir.

- Günlük kullanım: [KULLANIM_KILAVUZU.md](docs/KULLANIM_KILAVUZU.md)
- Kurulum, hesap açma, yayın, dönem devri ve bakım: [YONETICI_KILAVUZU.md](docs/YONETICI_KILAVUZU.md)
- Mimari, yetki matrisi, veri modeli: [MIMARI.md](docs/MIMARI.md)
- Test sonuçları ve yayın öncesi kalan kontroller: [TEST_RAPORU.md](docs/TEST_RAPORU.md)

## Geliştirme ve test

Gereksinimler: Node.js 24, npm ve Firestore Emulator için Java 21. Java bu çalışma ortamında `.tools/java/` altına taşınabilir olarak kurulmuştur; depoya eklenmez. Başka bilgisayarda Java 21'i `PATH`/`JAVA_HOME` ile tanıtın. Emülatör başlatıcısı yerel `.tools/java/` varsa onu bulur.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run test:rules
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run build
```

`test:rules`, `demo-cydd-pendik` adlı sahte proje üzerinde Auth ve Firestore emülatörlerini başlatır, testleri çalıştırır ve durdurur. Gerçek projeye erişmez. 8080/9099/4000/4400 portları başka emülatör çalıştırması tarafından kullanılmamalıdır.

Gerçek Firebase istemcisini yerel emülatörlerle denemek için:

```powershell
# Terminal 1
npm.cmd run emulators
# Terminal 2: yalnız yerel emülatör verilerini sıfırlar ve sentetik veriyi yükler
npm.cmd run seed
npm.cmd run dev:emulator
```

http://127.0.0.1:5174/ üzerinde `demo-admin@example.test` / `Demo-Only-2026!` ile giriş yapın. Diğer hesaplar `demo-assistant`, `demo-secretary`, `demo-treasurer`, `demo-reserve`, `demo-branch` ön adları ve aynı `@example.test` alanıdır. Parola yalnız bu sahte emülatör hesapları içindir. Üretimde kullanılmaz.

Emülatör ve 5174 sunucusu çalışırken `node scripts/smoke-emulator.mjs` tarayıcıdan Auth + Firestore bütünleşmesini test eder. Test sentetik döneme kayıt ekler. Tekrar çalıştırmadan önce `npm.cmd run seed` uygulayın.

## Dosyalar

```text
src/                  Arayüz, iş kuralları, Firebase ve veri erişimi
firestore.rules       Sunucuda zorunlu rol/dönem ve bütünlük denetimleri
firestore.indexes.json Sorgu indeksleri
firebase.json         Hosting, başlıklar ve Emulator yapılandırması
examples/             Sentetik CSV, XLSX ve sürüm 1 JSON yedek
tests/                Birim, Firestore kuralları ve tarayıcı testleri
scripts/              Emulator başlatma, örnek veri ve canlı kayıt yasağı testi
docs/                 Kullanıcı/yönetici kılavuzları ve kabul raporu
```

`.env.local`, gerçek yedekler, servis hesabı anahtarları ve kullanıcı şifreleri depoya eklenmez. `examples/` yalnız uydurma kişi kayıtları içerir. Uygulama resmî karar, onay veya dernek kayıt süreçlerinin yerine geçmez.
