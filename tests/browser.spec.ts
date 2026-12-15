import { test, expect, type Page } from '@playwright/test';
async function navigate(page: Page, name: string) {
  if (await page.getByRole('button', { name: 'Menüyü aç', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Menüyü aç', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Ana menü', exact: true })
    .getByRole('button', { name, exact: true })
    .click();
}
async function demoRole(page: Page, id: string) {
  await page.getByLabel('Demo rolü').selectOption(id);
  await expect(page.getByRole('heading', { name: 'Merhaba,' })).toBeVisible();
}
async function openSample(page: Page) {
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Yeni döneme merhaba', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Yeni döneme merhaba', exact: true }),
  ).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Örnek uygulamayı aç' }).click();
  await expect(page.getByRole('heading', { name: 'Merhaba, Deniz.' })).toBeVisible();
});

test('tam iş akışı: öneri, yürütücü, görev, yoklama, bütçe, rapor ve kapanış', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Etkinlik öner', exact: true }).click();
  await page.getByLabel('Etkinlik adı', { exact: true }).fill('Dayanışma atölyesi');
  await page.getByLabel('Etkinliğin amacı').fill('Birlikte üretmek');
  await page.getByLabel('Önerilen tarih').fill('2026-09-29');
  await page.getByLabel('Beklenen katılım', { exact: true }).fill('3');
  await page.getByLabel('Önerilen yer').fill('Şube');
  await page.getByRole('button', { name: 'Öneriyi kaydet' }).click();
  await expect(
    page.getByRole('heading', { name: 'Dayanışma atölyesi', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Tek etkinlik yürütücüsü').selectOption('demo-assistant');
  await page.getByRole('button', { name: 'Yürütücüyü kaydet' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Yürütücü atandı' })).toBeVisible();
  await page.getByLabel('Sorumlu', { exact: true }).selectOption('demo-reserve');
  await page.getByLabel('Yapılacak iş', { exact: true }).fill('Atölye materyallerini hazırla');
  await page.getByRole('button', { name: 'Görev ata', exact: true }).click();
  await expect(page.getByText('Görev atandı.', { exact: true })).toBeVisible();
  await demoRole(page, 'demo-reserve');
  await navigate(page, 'Görevlerim');
  const task = page.locator('.task-row').filter({ hasText: 'Atölye materyallerini hazırla' });
  await task.getByLabel('Tamamlama açıklaması').fill('Malzemeleri hazırlayıp şubeye bıraktım.');
  await task.getByRole('button', { name: 'Tamamladım' }).click();
  await expect(task.getByText('Malzemeleri hazırlayıp şubeye bıraktım.')).toBeVisible();
  await demoRole(page, 'demo-assistant');
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Dayanışma atölyesi', exact: true }).click();
  await page.getByRole('button', { name: 'Planı düzenle' }).click();
  await page.getByLabel('Yapılacak işler', { exact: true }).fill('Tanışma ve ortak üretim');
  await page.getByLabel('Durum', { exact: true }).selectOption('planned');
  await page.getByLabel('Gerçekleşen işler').fill('Üç bursiyerle atölye tamamlandı.');
  await page.getByRole('button', { name: 'Planı kaydet' }).click();
  await expect(page.getByText('Etkinlik planı kaydedildi.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Etkinliği kapat', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Katılım', exact: true }).click();
  for (const person of ['001', '002', '003']) {
    await page
      .getByRole('group', { name: `ORNEK-${person} katılımı`, exact: true })
      .getByRole('button', { name: 'Katıldı', exact: true })
      .click();
    await expect(
      page
        .getByRole('group', { name: `ORNEK-${person} katılımı`, exact: true })
        .getByRole('button', { name: 'Katıldı', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  }
  await demoRole(page, 'demo-treasurer');
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Dayanışma atölyesi', exact: true }).click();
  await page.getByRole('button', { name: 'Bütçe', exact: true }).click();
  await page.getByLabel('Planlanan bütçe (₺)').fill('500');
  await page.getByLabel('Gerçekleşen bütçe (₺)').fill('350');
  await page.getByRole('button', { name: 'Bütçeyi kaydet' }).click();
  await expect(page.getByText('Bütçe kaydedildi.', { exact: true })).toBeVisible();
  await demoRole(page, 'demo-secretary');
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Dayanışma atölyesi', exact: true }).click();
  await page.getByRole('button', { name: 'Etkinlik raporu', exact: true }).click();
  await page.getByLabel('Sonuçlar ve kazanımlar').fill('Üç katılımcı birlikte üretti.');
  await page.getByLabel('Değerlendirme ve sonraki adımlar').fill('Gelecek ay tekrar edilecek.');
  await page.getByRole('button', { name: 'Raporu kaydet' }).click();
  await expect(page.locator('#print-report')).toContainText('Üç katılımcı birlikte üretti.');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.locator('#print-report')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await demoRole(page, 'demo-assistant');
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Dayanışma atölyesi', exact: true }).click();
  await page.getByRole('button', { name: 'Etkinliği kapat', exact: true }).click();
  await expect(page.getByText('Etkinlik kapatıldı.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Planı düzenle' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('CSV önizleme, yükleme, katılım geçmişi ve yedek geri yükleme', async ({ page }) => {
  await navigate(page, 'Bursiyerler');
  await page.getByLabel('Bursiyer listesi dosyası').setInputFiles({
    name: 'liste.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Numara,Ad Soyad,Telefon\nYENI-01,Örnek Dört,123\nYENI-01,Örnek Dört,123\nYENI-02,Örnek Beş,123',
    ),
  });
  await page.getByLabel('Bursiyer numarası sütunu').selectOption('0');
  await page.getByRole('button', { name: 'Önizlemeyi hazırla' }).click();
  await expect(page.getByText('2 yeni kişi · 1 mükerrer atlanacak · 0 hatalı satır')).toBeVisible();
  await page.getByRole('button', { name: '2 kişiyi yükle' }).click();
  await expect(page.getByText('Bursiyer listesi yüklendi.', { exact: true })).toBeVisible();
  await navigate(page, 'Yönetim');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Dönemi JSON olarak indir' }).click();
  const download = await downloadEvent;
  const downloadPath = (await download.path())!;
  await page.getByLabel('Geri yüklenecek JSON yedeği').setInputFiles(downloadPath);
  await expect(page.getByText('Doğrulama başarılı · Sürüm 2')).toBeVisible();
  await page.getByLabel('Onay için GERİ YÜKLE yazın').fill('GERİ YÜKLE');
  await page.getByRole('button', { name: 'Yeni arşive geri yükle' }).click();
  await expect(
    page.getByText('Yedek yeni bir arşiv dönemine yüklendi. Dönem seçicisinden açabilirsiniz.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel('Dönem seçin').locator('option')).toHaveCount(3);
});

test('yoklama başladıktan sonra tek kişi eklenir; GBSŞYKÜ ek onayla siler', async ({ page }) => {
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'YENI-09' : undefined));
  await openSample(page);
  await page.getByRole('button', { name: 'Katılım', exact: true }).click();
  await page
    .getByRole('group', { name: 'ORNEK-001 katılımı', exact: true })
    .getByRole('button', { name: 'Katıldı', exact: true })
    .click();
  await expect(page.getByText('Katılım kaydedildi.', { exact: true })).toBeVisible();
  await navigate(page, 'Bursiyerler');
  await page.getByLabel('Yeni bursiyer numarası').fill('YENI-09');
  await page.getByRole('button', { name: 'Ekle', exact: true }).click();
  await expect(page.getByText('Bursiyer listeye eklendi.', { exact: true })).toBeVisible();
  await expect(page.getByText('4 kişi', { exact: true })).toBeVisible();
  await expect(page.getByText('Örnek Bursiyer')).toHaveCount(0);
  await demoRole(page, 'demo-branch');
  await navigate(page, 'Bursiyerler');
  await expect(page.getByLabel('Yeni bursiyer numarası')).toHaveCount(0);
  await page
    .getByRole('row', { name: /YENI-09/ })
    .getByRole('button', { name: 'Sil' })
    .click();
  await expect(
    page.getByText('YENI-09 numaralı bursiyer ve katılım kayıtları silindi.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('3 kişi', { exact: true })).toBeVisible();
});

test('kolaylaştırıcı yardımcısı yürütücü ve görev atar', async ({ page }) => {
  await demoRole(page, 'demo-assistant');
  await navigate(page, 'Etkinlik takvimi');
  await page.getByRole('button', { name: 'Bir kitap, birçok bakış', exact: true }).click();
  await page.getByLabel('Tek etkinlik yürütücüsü').selectOption('demo-secretary');
  await page.getByRole('button', { name: 'Yürütücüyü kaydet' }).click();
  await expect(page.getByText('Yürütücü atandı.', { exact: true })).toBeVisible();
  await page.getByLabel('Sorumlu', { exact: true }).selectOption('demo-treasurer');
  await page.getByLabel('Yapılacak iş', { exact: true }).fill('Kitap listesini çıkar');
  await page.getByRole('button', { name: 'Görev ata', exact: true }).click();
  await expect(page.getByText('Görev atandı.', { exact: true })).toBeVisible();
});

test('GBSŞYKÜ her şeyi görür ama etkinlik kayıtlarını değiştiremez; mobil taşma yok', async ({
  page,
}) => {
  await demoRole(page, 'demo-branch');
  await expect(page.getByRole('button', { name: 'Etkinlik öner', exact: true })).toHaveCount(0);
  await openSample(page);
  await expect(page.getByRole('button', { name: 'Planı düzenle' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Katılım', exact: true }).click();
  await expect(
    page
      .getByRole('group', { name: 'ORNEK-001 katılımı', exact: true })
      .getByRole('button', { name: 'Katıldı', exact: true }),
  ).toBeDisabled();
  await navigate(page, 'Dönem özeti');
  await expect(page.getByRole('heading', { name: 'Dönem özeti', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: `test-results/summary-${test.info().project.name}.png`,
    fullPage: true,
  });
});

test('görev gerekçeyle devredilir ve iptal edilir; yoklama değişikliği geçmişte görünür', async ({
  page,
}) => {
  await demoRole(page, 'demo-assistant');
  await openSample(page);
  await page.getByLabel('Görevin yeni sorumlusu').selectOption({ label: 'Devret: Duru Örnek' });
  await page.getByLabel('Değişiklik gerekçesi').fill('Yedek üye izinde');
  await page.getByRole('button', { name: 'Uygula', exact: true }).click();
  await expect(page.getByText('Görev devredildi.', { exact: true })).toBeVisible();
  await expect(page.getByText(/devretti · Gerekçe: Yedek üye izinde/)).toBeVisible();
  await page.getByLabel('Değişiklik gerekçesi').fill('Etkinlik ertelendi');
  await page.getByRole('button', { name: 'Uygula', exact: true }).click();
  await expect(page.getByText('Görev iptal edildi.', { exact: true })).toBeVisible();
  await expect(page.getByText('İptal edildi', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Katılım', exact: true }).click();
  const row = page.getByRole('group', { name: 'ORNEK-001 katılımı' });
  await row.getByRole('button', { name: 'Katıldı', exact: true }).click();
  await expect(page.getByText('Katılım kaydedildi.', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Katılmadı', exact: true }).click();
  await expect(
    page.getByRole('list', { name: 'Yoklama değişiklik geçmişi' }).getByText(/Katıldı → Katılmadı/),
  ).toBeVisible();
});

test('karar defteri: yazman sıra numarasıyla girer, düzeltme geçmişi kalır; GBSŞYKÜ yalnız okur', async ({
  page,
}) => {
  await demoRole(page, 'demo-secretary');
  await navigate(page, 'Karar defteri');
  await page.getByLabel('Karar metni').fill('Tanışma buluşması 1 Ekim’de yapılacak.');
  await page.getByLabel('İlgili etkinlik (isteğe bağlı)').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Kararı deftere işle' }).click();
  await expect(page.getByText('Karar deftere işlendi.', { exact: true })).toBeVisible();
  await page.getByLabel('Karar metni').fill('Bütçe sayman onayıyla kesinleşir.');
  await page.getByRole('button', { name: 'Kararı deftere işle' }).click();
  await expect(page.getByRole('heading', { name: /^Karar 2 ·/ })).toBeVisible();
  await page.getByRole('button', { name: 'Düzelt', exact: true }).first().click();
  await page.getByLabel('Karar metni').nth(1).fill('Tanışma buluşması 2 Ekim’e alındı.');
  await page.getByLabel('Gönüllülere duyuruldu').nth(1).check();
  await page.getByRole('button', { name: 'Düzeltmeyi kaydet' }).click();
  await expect(
    page.getByText('Karar düzeltildi; önceki hal geçmişte saklandı.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Tanışma buluşması 2 Ekim’e alındı.')).toBeVisible();
  await page.getByText('Düzeltme geçmişi (1)').click();
  await expect(page.getByText(/Önceki metin .*1 Ekim’de yapılacak/)).toBeVisible();
  await demoRole(page, 'demo-branch');
  await navigate(page, 'Karar defteri');
  await expect(page.getByRole('heading', { name: /^Karar 1 ·/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kararı deftere işle' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Düzelt', exact: true })).toHaveCount(0);
});
