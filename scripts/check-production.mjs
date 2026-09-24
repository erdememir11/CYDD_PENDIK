import { loadEnv } from 'vite';
const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env };
const required = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
];
const missing = required.filter((key) => !env[key]);
if (
  missing.length ||
  env.VITE_FIREBASE_PROJECT_ID?.startsWith('demo-') ||
  env.VITE_USE_EMULATORS === 'true' ||
  env.VITE_DEMO_MODE === 'true'
) {
  console.error(
    'Dağıtım durduruldu. .env.production.local içinde gerçek dernek Firebase yapılandırmasını girin; demo ve emulator ayarlarını false yapın. Eksik alanlar:',
    missing.join(', ') || 'yok; örnek ortam ayarlarını kontrol edin',
  );
  process.exit(1);
}
console.log(
  `Üretim yapılandırması hazır: ${env.VITE_FIREBASE_PROJECT_ID}. Firebase CLI hedefinin aynı proje olduğundan emin olun.`,
);
