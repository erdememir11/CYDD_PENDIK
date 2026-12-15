import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('dialog', (dialog) => dialog.accept());
try {
  await page.goto('http://127.0.0.1:5174');
  await page.getByLabel('E-posta', { exact: true }).fill('demo-admin@example.test');
  await page.getByLabel('Şifre', { exact: true }).fill('Demo-Only-2026!');
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
  await page.getByRole('heading', { name: 'Merhaba, Deniz.' }).waitFor();
  await page.getByRole('button', { name: 'Bursiyerler', exact: true }).click();
  await page.getByLabel('Bursiyer listesi dosyası').setInputFiles('examples/bursiyerler.xlsx');
  await page.getByLabel('Bursiyer numarası sütunu').selectOption('0');
  await page.getByRole('button', { name: 'Önizlemeyi hazırla' }).click();
  await page.getByRole('button', { name: '2 kişiyi yükle' }).click();
  await page.getByText('Bursiyer listesi yüklendi.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Etkinlik takvimi', exact: true }).click();
  await page.getByRole('button', { name: 'Yeni döneme merhaba', exact: true }).click();
  await page.getByRole('button', { name: 'Katılım', exact: true }).click();
  await page
    .getByRole('group', { name: 'ORNEK-001 katılımı', exact: true })
    .getByRole('button', { name: 'Katıldı', exact: true })
    .click();
  await page.getByText('Katılım kaydedildi.', { exact: true }).waitFor();
  assert.equal(
    await page
      .getByRole('group', { name: 'ORNEK-001 katılımı', exact: true })
      .getByRole('button', { name: 'Katıldı', exact: true })
      .getAttribute('aria-pressed'),
    'true',
  );
  await page.reload();
  await page.getByRole('heading', { name: 'Merhaba, Deniz.' }).waitFor();
  await page.screenshot({ path: 'test-results/emulator-dashboard.png', fullPage: true });
  await page.getByRole('button', { name: 'Yönetim', exact: true }).click();
  await page
    .getByLabel('Geri yüklenecek JSON yedeği')
    .setInputFiles('examples/ornek-donem-v2.json');
  await page.getByLabel('Onay için GERİ YÜKLE yazın').fill('GERİ YÜKLE');
  await page.getByRole('button', { name: 'Yeni arşive geri yükle' }).click();
  await page
    .getByText('Yedek yeni bir arşiv dönemine yüklendi. Dönem seçicisinden açabilirsiniz.', {
      exact: true,
    })
    .waitFor();
  await page.getByRole('button', { name: 'Çıkış yap', exact: true }).click();
  await page.getByLabel('E-posta', { exact: true }).fill('demo-branch@example.test');
  await page.getByLabel('Şifre', { exact: true }).fill('Demo-Only-2026!');
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
  await page.getByRole('heading', { name: 'Merhaba, Şube.' }).waitFor();
  // GBSŞYKÜ bütün kayıtları görür (bursiyer listesi dahil) ama yönetim ekranına girmez.
  assert.equal(await page.getByRole('button', { name: 'Bursiyerler', exact: true }).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Yönetim', exact: true }).count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'GEÇTİ: Gerçek Auth + Firestore Emulator ile giriş, XLSX yükleme, kalıcı yoklama, yedek geri yükleme ve GBSŞYKÜ görünümü.',
  );
} catch (error) {
  await page.screenshot({ path: 'test-results/emulator-failure.png', fullPage: true });
  console.error(await page.locator('body').innerText());
  throw error;
} finally {
  await browser.close();
}
