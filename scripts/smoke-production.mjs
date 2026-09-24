import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.goto('http://127.0.0.1:4173');
  await page.getByRole('heading', { name: 'Çalışma alanına giriş', exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Örnek uygulamayı aç' }).count(), 0);
  assert.equal(await page.getByLabel('Demo rolü').count(), 0);
  assert.deepEqual(errors, []);
  console.log('GEÇTİ: Üretim JS parçaları yükleniyor; demo girişi ve rol seçici kapalı.');
} finally { await browser.close(); }
