# Uygulamayı baştan sona kullanma

## 1. Giriş ve ekranı tanıma

Gerçek uygulamada yönetici size hesabınızın e-posta adresini bildirir; şifre göndermez. Giriş ekranına e-postanızı yazıp **Şifremi belirle / sıfırla** seçeneğini kullanın. Firebase'in gönderdiği bağlantıyla şifrenizi belirleyin; ardından e-posta ve şifrenizle giriş yapın. Bursiyerler giriş yapmaz. Hesap var ama rol tanımlanmamışsa uygulama veri göstermez; yöneticinizle görüşün.

Üst sağdaki seçiciden çalışacağınız dönemi seçin. **Genel bakış** etkinlikleri, bekleyen işleri, katılım toplamını ve bütçeyi gösterir. Sol menüden diğer ekranlara geçilir; telefonda sol üstteki menü simgesini kullanın. Üstteki dairesel ok **Verileri yenile** düğmesidir. Başka bir üyenin son değişikliklerini görmek için kullanın. Sürekli canlı dinleyici yoktur.

Örnek ortamda giriş için şifre gerekmez: **Örnek uygulamayı aç** ve ardından **Rolü dene** kullanılır. Sarı **ÖRNEK ORTAM** şeridi görünüyorsa gerçek Firebase verisiyle çalışmıyorsunuz.

## 2. Dönemi hazırlama — yönetici

1. Üstte **Yeni dönem** seçin; adını, başlangıç ve bitiş tarihlerini yazın.
2. Firebase panelinde her kurul üyesine ayrı e-posta hesabı oluşturun.
3. **Yönetim → Hesap yetkisi tanımla** bölümüne Firebase UID'sini ve ad soyadını girin; erişimi açın. Uygulama yöneticiliğini kolaylaştırıcıya (ve gerekirse bir yedek yöneticiye) verin.
4. **Bu dönemin kurul üyeleri** bölümünde hesabı ve dönem görevini seçip kaydedin. Uygulama yöneticiliği tek başına sayman, yazman veya kolaylaştırıcı yetkisi sağlamaz; yöneticinin kurul görevi varsa onu ayrıca tanımlayın.
5. **Bursiyerler → Liste yükle** bölümünden mevcut `.csv` veya `.xlsx` dosyasını seçin. XLSX'in ilk çalışma sayfası okunur. En fazla 5 MB ve 10.000 satır yüklenebilir; büyük listeleri dosyalara ayırın.
6. **Bursiyer numarası sütununu** eşleştirin. Uygulamada **yalnız bu numara** saklanır; ad soyad hiçbir zaman uygulamaya girmez. Numara ile kişi arasındaki eşleşme yalnız dernek yöneticilerinin bilgisayarındaki Excel dosyasında tutulur. Bu Excel dosyasında her bursiyere benzersiz bir numara verin; T.C. kimlik numarası veya kişiyi doğrudan tanıtan bir değer kullanmayın. En güvenlisi, uygulamaya yalnız numara sütununu içeren bir dosya yüklemektir. Kaynak dosyada baştaki sıfırların kaybolmaması için numaraları metin biçiminde tutun.
7. **Önizlemeyi hazırla** ile ilk 10 yeni kaydı, toplam yeni kişi sayısını, mükerrerleri ve hataları kontrol edin. Ad soyad, telefon, adres vb. diğer sütunlar saklanmaz; ham dosya yüklenmez.
8. Hatalı satır varsa dosyayı düzeltip tekrar seçin. Hata yoksa **… kişiyi yükle** düğmesine basın. Numara karşılaştırması büyük/küçük harf farkını yok sayar. Aynı numaralı mevcut kayıt korunur.

Listeye dönem içinde **istediğiniz zaman** kişi ekleyebilirsiniz: **Bursiyerler → Tek kişi ekle** ile tek numara girin ya da güncellenmiş dosyayı yeniden yükleyin (mevcut numaralar atlanır). Açık bir etkinliğin kapanabilmesi için o anda listede olan herkesin katılımı işaretlenmiş olmalıdır; kapanmış etkinlikler sonradan eklenen kişiden etkilenmez.

**Silme (KVKK talebi):** Yönetici veya GBSŞYKÜ, **Bursiyerler** tablosunda **Sil** düğmesine basıp onay için bursiyer numarasını yeniden yazar. Kişi ve bütün katılım kayıtları kalıcı olarak silinir, etkinliklerin katılım sayıları buna göre düşer. Bu işlem geri alınamaz. Ardından kişiyi yöneticilerdeki Excel dosyasından da silin.

## 3. Etkinlik önerme — bütün kurul üyeleri

**Genel bakış** veya **Etkinlik takvimi → Etkinlik öner** düğmesini seçin. Ad, amaç, önerilen tarih, beklenen katılım ve varsa yeri yazıp **Öneriyi kaydet** deyin. Tarih seçilen dönemin içinde olmalıdır. Öneri takvimde sarı olarak görünür. Yedek üyeler de önerebilir.

Takvimde ayı oklarla veya ay seçicisiyle değiştirin. Bir etkinliğe tıklamak dosyasını açar. Telefonda takvim altındaki etkinlik kartları da aynı dosyayı açar.

## 4. Yürütücü atama ve planlama

Kolaylaştırıcı veya kolaylaştırıcı yardımcısı etkinliği açıp **Yürütücü atama** bölümünden **bir kişi** seçer ve kaydeder. Yedek üye de seçilebilir. Yürütücü atanmış kişiyi değiştirmek aynı alanı yeniden kaydederek yapılır; etkinlikte iki yürütücü bulunmaz.

Yürütücü, kolaylaştırıcı veya yardımcısı **Planı düzenle** ile amacı, tarihi, yeri, yapılacak işleri ve beklenen katılımı tamamlar. **Durum → Planlandı** seçip **Planı kaydet** der. Amaç, yer, iş planı ve yürütücü tamamlanmadan planlanan duruma geçilemez. Bütçeyi sayman ayrı bölümde kaydeder.

## 5. Görev paylaşımı ve çalışma güncellemeleri

Kolaylaştırıcı veya yardımcısı (yönetmelik m.12) **Plan ve görevler → Görev paylaşımı** altında sorumlu kişiyi ve yapacağı işi seçip **Görev ata** der. Kişi başına ayrı görev kaydı oluşturulur; örneğin “Davet metnini hazırla”, “İkram malzemelerini temin et”.

**Görev iptali ve devri:** Kolaylaştırıcı veya yardımcısı devam eden bir görevin altındaki seçiciden **Devret: <üye>** ya da **İptal et** seçer, **Gerekçe** yazar ve **Uygula** der. Gerekçe zorunludur. Kim, ne zaman, kimden kime ve neden değiştirdi görevin altında kalıcı olarak görünür; bu geçmiş silinemez ve değiştirilemez. İptal edilen görev **Dönem özeti**nde üstlenilen veya bekleyen sayılmaz.

Üye kendi **Görevlerim** alanında veya etkinlik dosyasında görevini görür. İşi bitirince açıklama alanına **ne yaptığını** yazar ve **Tamamladım** düğmesine basar. Boş açıklama kabul edilmez; başka biri onun yerine tamamlayamaz. Örneğin “Davet metnini yazdım ve kurulun incelemesine sundum.”

Atanan ve tamamlanan işler, sorumlu ve tamamlama açıklaması tüm kurul üyelerinde görünür. **Çalışma güncellemeleri** alanına etkinlikle ilgili gelişmeleri yazıp paylaşabilirsiniz. Yazar ve zaman kaydedilir; geçmiş güncellemeler üzerine yazılmaz. Yanlışlıkla kişisel veri yazılan bir güncellemeyi yönetici veya GBSŞYKÜ, **Sil** düğmesine basıp onay için SİL yazarak kaldırabilir.

## 6. Katılımı işleme

Planlanan etkinlikte **Katılım** sekmesini açın. Kurul üyeleri listede her kişi için yalnız **Katıldı** veya **Katılmadı** düğmesine basabilir. Gri “Henüz işaretlenmedi” ifadesi bir üçüncü katılım değeri değildir; o kişi için henüz kayıt yoktur.

Yanlış seçim etkinlik kapanmadan diğer düğmeye basılarak düzeltilebilir; kişi tekrar sayılmaz. Her düzeltme sekmenin altındaki **Yoklama değişiklik geçmişi**ne eski ve yeni değer, değiştiren kişi ve zamanla yazılır. Bu geçmişi bütün kurul ve GBSŞYKÜ görür; kimse değiştiremez. Arama kutusu bursiyer numarasıyla filtreler.

**Bursiyerler → Katılım geçmişi** ile bir bursiyerin dönem içinde hangi etkinliklere katıldığını ve katılmadığını görün. GBSŞYKÜ (şube sorumlusu) da bu ekranları ve bütün dönem kayıtlarını görür; etkinlik kayıtlarını değiştirmez.

## 7. Bütçe — sayman

Etkinlikte **Bütçe** sekmesine geçin. **Planlanan bütçe**, **Gerçekleşen bütçe** ve açıklamayı girip **Bütçeyi kaydet** deyin. Tutarlar Türk lirasıdır; negatif olamaz. Örneğin plan 750 ₺, harcama 620 ₺ olabilir. Diğer üyeler bu alanları okuyabilir, değiştiremez. Etkinlik kapandıktan sonra fatura geç gelirse sayman **gerçekleşen bütçe** ve açıklamayı dönem arşivlenene kadar düzeltebilir; planlanan bütçe kapanışta sabitlenir.

## 8. Etkinliği kapatma

Etkinlik bittikten sonra görev sahipleri açıklamalarını, sayman gerçekleşen bütçeyi tamamlar. Yürütücü **Planı düzenle → Gerçekleşen işler** alanına yapılanları kaydeder. Bütün bursiyerler için yoklama girilmiş olmalıdır.

Yürütücü, kolaylaştırıcı veya yardımcısı **Etkinliği kapat** düğmesine basar ve kapanışı onaylar. Eksik yoklamada düğme açılmaz; sunucuya doğrudan kapanış isteği gönderilse de reddedilir. Kapanan etkinliğin planı, görevleri ve katılımı değişmez; yalnız sayman gerçekleşen bütçeyi dönem sonuna kadar düzeltebilir. Açık kalan görevler özetlerde açık görünmeye devam eder; bu yüzden görev kayıtlarını kapanıştan önce kontrol edin. Yazman raporu dönem arşivlenene kadar düzenleyebilir.

## 9. Rapor hazırlama — yazman

Etkinliğin **Etkinlik raporu** sekmesinde **Sonuçlar ve kazanımlar** ile **Değerlendirme ve sonraki adımlar** alanlarını doldurun. **Raporu kaydet** sonrası ortak şablon görünür.

Şablon amaç/planı, gerçekleşen işleri, görevleri, katılımı ve bütçeyi kayıtlardan getirir. Kurul görünümünde katılan bursiyerler de listelenir; şube görünümünde yalnız sayılar vardır. Etkinlik açıkken rapor taslak olarak belirtilir.

**Yazdır / PDF** düğmesi tarayıcının yazdırma penceresini açar. Yazıcı yerine **PDF olarak kaydet**, A4 kağıt seçin; tarayıcının otomatik üstbilgi/altbilgisini kapatabilirsiniz. Menü ve düğmeler yazdırılmaz. Oluşan PDF kişisel veri içerebilir; yalnız yetkili kişilerle paylaşın.

## 9a. Karar defteri — yazman (yönetmelik m.12, m.31)

Sol menüden **Karar defteri**ni açın. **Karar tarihi**, isteğe bağlı **İlgili etkinlik** ve **Karar metni**ni girin; **ŞYK'ya sunuldu** ve **Gönüllülere duyuruldu** kutularını işaretleyip **Kararı deftere işle** deyin. Sıra numarası (Karar 1, Karar 2 …) otomatik ve boşluksuz verilir; karar silinemez.

Kararları yazman girer; yazman yoksa kolaylaştırıcı da girebilir. Hatalı bir kararı **Düzelt** ile değiştirebilirsiniz; önceki metin, düzelten kişi ve zaman **Düzeltme geçmişi** altında saklanır. Bütün kurul ve GBSŞYKÜ defteri okur. **Yazdır** düğmesi dönem sonunda defterin çıktısını alır.

## 10. Dönemi değerlendirme ve kapatma

**Dönem özeti** bölümünde yapılan etkinlik sayısı, katılım toplamı, planlanan/gerçekleşen bütçe ve üye bazında üstlenilen/tamamlanan/bekleyen görevler görünür. Ay filtresi boşsa bütün dönem hesaplanır. Katılım toplamı **kişi-etkinlik** sayısıdır: aynı kişi üç etkinliğe katıldıysa üç katkı sayılır; tekil bursiyer sayısı değildir.

Yönetici **Yönetim → Dönemi JSON olarak indir** ile yedek alır, sonra **Dönemi arşivle** der. Arşiv dönemini üyeler okuyabilir fakat hiçbiri etkinlik verilerini değiştiremez. Yeni dönem açılıp yeni kurul rolleri ve yeni bursiyer listesi tanımlanır. Eski dönemin üyeliği yeni dönem yetkisi vermez.

## 11. Yedek alma ve geri yükleme

Yönetici aylık olarak doğru dönemi seçip **Yönetim → Dönemi JSON olarak indir** düğmesine basar. Dışa aktarımda veriler sunucudan yeniden alınır. İşlem sırasında kurulun kayıt değiştirmemesi önerilir; tutarsız sayaç/ilişki algılanırsa dosya oluşturulmaz, işlem yeniden denenir.

Geri yüklemede JSON dosyasını seçin; biçim, sürüm, kimlikler, ilişkiler, sayaçlar ve kapalı etkinliklerin yoklaması doğrulanır. Önizlemedeki kişi/etkinlik/görev sayılarını kontrol edin. **GERİ YÜKLE** yazıp **Yeni arşive geri yükle** deyin.

Mevcut veriler ezilmez. Ayrı bir kimlikle yeni arşiv dönemi oluşur; dönem seçicisinden açabilirsiniz. Eski kullanıcıların erişimi kendiliğinden geri verilmez. Gerekirse yönetici yeni arşive ayrıca dönem erişimi tanımlar. Firebase giriş hesapları ve şifreler JSON yedeğinde bulunmaz.

Aktarım kesilirse “Aktarım tamamlanmadı” dönemi yalnız yöneticiye görünür. Asıl dosyayı yeniden seçip yeni arşive yükleyin. Tamamlanmamış dönemi normal çalışma için kullanmayın; kontrollü temizliği proje yöneticisi yapar.

## Bir işlem çalışmıyorsa

- Yetki hatası: dönemi ve rolü kontrol edin; **Verileri yenile** deyin. Gerekli rolü yönetici tanımlar.
- Kapanış düğmesi kapalı: etkinlik planlandı mı, gerçekleşen işler yazıldı mı, listedeki bütün kişiler işaretlendi mi kontrol edin.
- Görev tamamlanmıyor: görev size atanmış olmalı; açıklama boş olmamalı; etkinlik ve dönem açık olmalı.
- Yükleme kesildi: interneti kontrol edin; yoklama başlamadıysa aynı dosyayı yeniden yükleyin. Kalan kayıtlar eklenir.
- Son değişiklik görünmüyor: üstteki yenile düğmesini kullanın. İnternet olmadan yazma yapılmaz.
- Oturum açık bırakılmamalı: sol alttaki çıkış simgesini kullanın. Gerçek veriler tarayıcının kalıcı veritabanına yazılmaz; oturum sekme/oturum kapsamındadır.
