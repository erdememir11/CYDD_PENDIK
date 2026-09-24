import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { demoData, demoAccounts, demoTerm } from '../src/demo.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as XLSX from 'xlsx';
const data = demoData();
if (process.argv.includes('--files')) {
  mkdirSync('examples', { recursive: true });
  const backup = {
    format: 'cydd-pendik',
    version: 1,
    exportedAt: '2026-09-24T12:00:00.000Z',
    term: demoTerm,
    data,
  };
  writeFileSync('examples/ornek-donem-v1.json', JSON.stringify(backup, null, 2));
  writeFileSync(
    'examples/bursiyerler.csv',
    '\ufeffNumara;Ad Soyad\nORNEK-004;Örnek Bursiyer Dört\nORNEK-005;Örnek Bursiyer Beş\n',
  );
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ['Bursiyer Numarası', 'Ad Soyad'],
      ['ORNEK-004', 'Örnek Bursiyer Dört'],
      ['ORNEK-005', 'Örnek Bursiyer Beş'],
    ]),
    'Bursiyerler',
  );
  writeFileSync(
    'examples/bursiyerler.xlsx',
    XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }),
  );
  console.log('Sentetik JSON, CSV ve XLSX örnekleri examples/ altında oluşturuldu.');
  process.exit(0);
}
// Sabit localhost + demo proje: üretim veritabanına yazma yolu yoktur.
const host = 'http://127.0.0.1:9099';
const projectId = 'demo-cydd-pendik';
const response = await fetch(`${host}/emulator/v1/projects/${projectId}/accounts`, {
  method: 'DELETE',
});
if (!response.ok) throw new Error('Önce npm run emulators çalıştırın.');
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const app = initializeApp({ projectId });
for (const a of demoAccounts())
  await getAuth(app).createUser({
    uid: a.id,
    email: `${a.id}@example.test`,
    displayName: a.name,
    password: 'Demo-Only-2026!',
  });
// Yalnız Emulator REST API'de owner bypass ile sentetik kayıtları yükle.
await fetch(
  `http://127.0.0.1:8080/emulator/v1/projects/${projectId}/databases/(default)/documents`,
  { method: 'DELETE' },
);
const firestore = getFirestore(app);
await firestore.doc(`terms/${demoTerm.id}`).set(demoTerm);
for (const account of demoAccounts()) await firestore.doc(`accounts/${account.id}`).set(account);
for (const [key, rows] of Object.entries(data))
  for (const row of rows) await firestore.doc(`terms/${demoTerm.id}/${key}/${row.id}`).set(row);
console.log(
  'Yalnız yerel Emulator için örnek hesaplar hazır: demo-admin@example.test / Demo-Only-2026!',
);
process.exit(0);
