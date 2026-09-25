import { randomBytes } from 'node:crypto';
const apiKey = process.env.FIREBASE_API_KEY;
if (!apiKey) {
  console.error(
    'FIREBASE_API_KEY ortam değişkenine hedef projenin web API anahtarını yazın. Bu test gerçek Identity Platform ayarını doğrular; Emulator sonucu yeterli değildir.',
  );
  process.exit(1);
}
const endpoint = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const response = await fetch(`${endpoint}signUp?key=${encodeURIComponent(apiKey)}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: `signup-probe-${randomBytes(10).toString('hex')}@example.invalid`,
    password: randomBytes(24).toString('base64url'),
    returnSecureToken: true,
  }),
});
const body = await response.json();
if (response.ok) {
  const removed = await fetch(`${endpoint}delete?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: body.idToken }),
  });
  console.error(
    'BAŞARISIZ: Son kullanıcı hesap açabiliyor. Identity Platform > Settings > User actions içinde kayıt oluşturmayı kapatın.',
  );
  if (!removed.ok)
    console.error(`Test hesabını Authentication panelinden silin. UID: ${body.localId}`);
  process.exit(1);
}
const reason = body.error?.message ?? '';
if (reason.includes('ADMIN_ONLY_OPERATION')) {
  console.log('GEÇTİ: Son kullanıcı hesap oluşturma ADMIN_ONLY_OPERATION ile engellendi.');
} else {
  console.error(
    `DOĞRULANAMADI: ${reason}. Geçersiz anahtar, kapalı sağlayıcı veya kota hatası kayıt yasağının kanıtı değildir.`,
  );
  process.exitCode = 1;
}
