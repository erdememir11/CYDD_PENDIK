import { beforeAll, beforeEach, afterAll, describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  limit,
  updateDoc,
  writeBatch,
  runTransaction,
  deleteDoc,
} from 'firebase/firestore';
import { demoData, demoTerm } from '../src/demo';
import { eventDefaults, now } from '../src/domain';
let env: RulesTestEnvironment;
const db = (user?: string) =>
  user ? env.authenticatedContext(user).firestore() : env.unauthenticatedContext().firestore();
const path = (name: string) => `terms/${demoTerm.id}/${name}`;
const asUser = (user: string, p: string) => doc(db(user), p);
const eventRef = (user: string) => asUser(user, path('events/tanisma'));
async function mark(user: string, scholar: string, value: string) {
  const client = db(user);
  return runTransaction(client, async (tx) => {
    const tRef = doc(client, `terms/${demoTerm.id}`),
      eRef = doc(client, path('events/tanisma')),
      aRef = doc(client, path(`attendance/tanisma_${scholar}`));
    const t = await tx.get(tRef),
      e = await tx.get(eRef),
      old = await tx.get(aRef);
    if (!t.data()!.rosterLocked) tx.update(tRef, { rosterLocked: true });
    tx.set(aRef, {
      id: `tanisma_${scholar}`,
      eventId: 'tanisma',
      scholarId: scholar,
      value,
      author: user,
      updatedAt: now(),
    });
    tx.update(eRef, {
      markedCount: e.data()!.markedCount + (old.exists() ? 0 : 1),
      presentCount:
        e.data()!.presentCount +
        (value === 'Katıldı' ? 1 : 0) -
        (old.data()?.value === 'Katıldı' ? 1 : 0),
      lastMarkedScholar: scholar,
    });
  });
}
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cydd-pendik',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  });
}, 30000);
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const client = context.firestore(),
      data = demoData();
    await setDoc(doc(client, `terms/${demoTerm.id}`), demoTerm);
    for (const m of data.members)
      await setDoc(doc(client, `accounts/${m.id}`), {
        id: m.id,
        name: m.name,
        active: true,
        admin: m.id === 'demo-admin',
        termIds: [demoTerm.id],
      });
    for (const [key, rows] of Object.entries(data))
      for (const row of rows) await setDoc(doc(client, path(`${key}/${row.id}`)), row);
    await setDoc(doc(client, 'accounts/outsider'), {
      id: 'outsider',
      name: 'Yetkisiz',
      active: true,
      admin: false,
      termIds: [],
    });
  });
}, 15000);
afterAll(async () => {
  await env?.cleanup();
});

describe('Firestore sunucu yetkileri', () => {
  it('oturumsuz ve rolü olmayan hesap hiçbir dönem verisini okuyamaz', async () => {
    for (const user of [undefined, 'unknown', 'outsider']) {
      await assertFails(getDoc(doc(db(user), `terms/${demoTerm.id}`)));
      for (const key of [
        'members',
        'scholars',
        'events',
        'tasks',
        'updates',
        'attendance',
        'reports',
      ])
        await assertFails(getDocs(query(collection(db(user), path(key)), limit(100))));
    }
  });
  it('kullanıcı kendine yönetici rolü veremez', async () => {
    await assertFails(updateDoc(asUser('demo-reserve', 'accounts/demo-reserve'), { admin: true }));
    await assertFails(
      setDoc(asUser('unknown', 'accounts/unknown'), {
        id: 'unknown',
        name: 'X',
        active: true,
        admin: true,
        termIds: [],
      }),
    );
    await assertFails(updateDoc(asUser('demo-admin', 'accounts/demo-admin'), { active: false }));
  });
  it('admin hesap ve dönem rolü verir; üye veremez', async () => {
    const account = { id: 'new-user', name: 'Yeni Örnek', active: true, admin: false, termIds: [] };
    await assertSucceeds(setDoc(asUser('demo-admin', 'accounts/new-user'), account));
    await assertSucceeds(
      setDoc(asUser('demo-admin', path('members/new-user')), {
        id: 'new-user',
        name: 'Yeni Örnek',
        role: 'reserve',
        active: true,
      }),
    );
    await assertFails(
      setDoc(asUser('demo-assistant', path('members/outsider')), {
        id: 'outsider',
        name: 'X',
        role: 'facilitator',
        active: true,
      }),
    );
  });
  it('sınırsız koleksiyon sorgularını reddeder, 100 kayıt sayfasını kabul eder', async () => {
    await assertSucceeds(
      getDocs(query(collection(db('demo-reserve'), path('events')), limit(100))),
    );
    await assertFails(getDocs(collection(db('demo-reserve'), path('events'))));
  });
  it('GBSŞYKÜ bütün dönem kayıtlarını okur; etkinlik kayıtlarına yazamaz', async () => {
    for (const key of [
      'events',
      'tasks',
      'reports',
      'members',
      'scholars',
      'attendance',
      'updates',
    ])
      await assertSucceeds(getDocs(query(collection(db('demo-branch'), path(key)), limit(100))));
    await assertFails(updateDoc(eventRef('demo-branch'), { purpose: 'Değiştirildi' }));
    await assertFails(mark('demo-branch', 's1', 'Katıldı'));
  });
  it('her kurul üyesi önerir, şube sorumlusu öneremez', async () => {
    for (const user of [
      'demo-admin',
      'demo-assistant',
      'demo-secretary',
      'demo-treasurer',
      'demo-reserve',
    ]) {
      const event = { ...eventDefaults(user, '2026-10-01'), title: 'Öneri' };
      await assertSucceeds(setDoc(asUser(user, path(`events/${event.id}`)), event));
    }
    const event = { ...eventDefaults('demo-branch', '2026-10-01'), title: 'Öneri' };
    await assertFails(setDoc(asUser('demo-branch', path(`events/${event.id}`)), event));
  });
  it('öneride başkasının yazarlığı, bütçe ve sayaç enjeksiyonunu engeller', async () => {
    for (const changes of [
      { createdBy: 'demo-admin' },
      { plannedBudget: 100 },
      { markedCount: 3 },
    ]) {
      const event = { ...eventDefaults('demo-reserve', '2026-10-01'), title: 'Öneri', ...changes };
      await assertFails(setDoc(asUser('demo-reserve', path(`events/${event.id}`)), event));
    }
  });
  it('kolaylaştırıcı ve yardımcısı tek yürütücü atar; diğer üyeler atayamaz', async () => {
    await assertFails(updateDoc(eventRef('demo-secretary'), { executor: 'demo-secretary' }));
    await assertFails(updateDoc(eventRef('demo-reserve'), { executor: 'demo-reserve' }));
    await assertSucceeds(updateDoc(eventRef('demo-assistant'), { executor: 'demo-secretary' }));
    await assertSucceeds(updateDoc(eventRef('demo-admin'), { executor: 'demo-reserve' }));
    await assertFails(updateDoc(eventRef('demo-admin'), { executor: 'demo-branch' }));
    await assertFails(
      updateDoc(eventRef('demo-admin'), { executor: ['demo-reserve', 'demo-secretary'] }),
    );
  });
  it('yürütücü planı düzenler, diğer üye düzenleyemez', async () => {
    await assertSucceeds(updateDoc(eventRef('demo-assistant'), { workPlan: 'Yeni plan' }));
    await assertFails(updateDoc(eventRef('demo-reserve'), { workPlan: 'İzinsiz plan' }));
    await assertFails(updateDoc(eventRef('demo-assistant'), { createdBy: 'demo-assistant' }));
  });
  it('görevi kolaylaştırıcı veya yardımcısı verir; yedek kendi işini açıklamayla tamamlar', async () => {
    const task = { ...demoData().tasks[0], id: 'yeni-gorev' };
    await assertSucceeds(setDoc(asUser('demo-admin', path('tasks/yeni-gorev')), task));
    await assertSucceeds(
      setDoc(asUser('demo-assistant', path('tasks/yardimci')), {
        ...task,
        id: 'yardimci',
        createdBy: 'demo-assistant',
      }),
    );
    for (const user of ['demo-secretary', 'demo-treasurer', 'demo-reserve', 'demo-branch'])
      await assertFails(
        setDoc(asUser(user, path(`tasks/baska-${user}`)), {
          ...task,
          id: `baska-${user}`,
          createdBy: user,
        }),
      );
    await assertFails(
      updateDoc(asUser('demo-admin', path('tasks/davet')), {
        status: 'completed',
        completion: 'Başkası adına',
        completedAt: now(),
      }),
    );
    await assertFails(
      updateDoc(asUser('demo-reserve', path('tasks/davet')), {
        status: 'completed',
        completion: '   ',
        completedAt: now(),
      }),
    );
    await assertSucceeds(
      updateDoc(asUser('demo-reserve', path('tasks/davet')), {
        status: 'completed',
        completion: 'Davet metnini hazırladım.',
        completedAt: now(),
      }),
    );
  });
  it('çalışma güncellemesinin yazarı korunur', async () => {
    const row = {
      id: 'guncelleme',
      eventId: 'tanisma',
      author: 'demo-reserve',
      body: 'İşi yaptım.',
      createdAt: now(),
    };
    await assertSucceeds(setDoc(asUser('demo-reserve', path('updates/guncelleme')), row));
    await assertFails(
      updateDoc(asUser('demo-reserve', path('updates/guncelleme')), { body: 'Geçmişi değiştirme' }),
    );
    await assertFails(
      setDoc(asUser('demo-reserve', path('updates/yanlis')), {
        ...row,
        id: 'yanlis',
        author: 'demo-secretary',
      }),
    );
  });
  it('bütçeyi sayman düzenler ve negatif değer veremez', async () => {
    await assertSucceeds(
      updateDoc(eventRef('demo-treasurer'), {
        plannedBudget: 800,
        actualBudget: 700,
        budgetNote: 'İkram alındı.',
      }),
    );
    await assertFails(updateDoc(eventRef('demo-admin'), { actualBudget: 1 }));
    await assertFails(updateDoc(eventRef('demo-treasurer'), { actualBudget: -1 }));
  });
  it('raporu yalnız yazman düzenler', async () => {
    const report = {
      id: 'tanisma',
      eventId: 'tanisma',
      author: 'demo-secretary',
      outcomes: 'Yeni üyeler tanıştı.',
      evaluation: 'Tekrar yapılmalı.',
      updatedAt: now(),
    };
    await assertSucceeds(setDoc(asUser('demo-secretary', path('reports/tanisma')), report));
    await assertFails(
      updateDoc(asUser('demo-assistant', path('reports/tanisma')), { outcomes: 'İzinsiz' }),
    );
  });
  it('çok satırlı plan, görev açıklaması ve rapor metinlerini kabul eder', async () => {
    await assertSucceeds(
      updateDoc(eventRef('demo-assistant'), {
        purpose: 'Birinci amaç\nİkinci amaç',
        workPlan: '1. Tanışma\n2. Atölye',
        performedWork: 'Tanışıldı.\nBirlikte üretildi.',
      }),
    );
    await assertSucceeds(
      updateDoc(asUser('demo-reserve', path('tasks/davet')), {
        status: 'completed',
        completion: 'Metni yazdım.\nKurula sundum.',
        completedAt: now(),
      }),
    );
    await assertSucceeds(
      setDoc(asUser('demo-secretary', path('reports/tanisma')), {
        id: 'tanisma',
        eventId: 'tanisma',
        author: 'demo-secretary',
        outcomes: 'Birinci sonuç.\nİkinci sonuç.',
        evaluation: '',
        updatedAt: now(),
      }),
    );
  });
  it('yeni dönem eski kurul üyeliğinden erişim devralmaz', async () => {
    const next = {
      ...demoTerm,
      id: 'donem-2027',
      name: 'Yeni dönem',
      start: '2027-09-01',
      end: '2028-08-31',
      scholarCount: 0,
      lastScholar: '',
    };
    await assertSucceeds(setDoc(asUser('demo-admin', 'terms/donem-2027'), next));
    await assertFails(getDoc(asUser('demo-assistant', 'terms/donem-2027')));
    const proposal = { ...eventDefaults('demo-assistant', '2027-09-10'), title: 'Yeni öneri' };
    await assertFails(
      setDoc(asUser('demo-assistant', `terms/donem-2027/events/${proposal.id}`), proposal),
    );
  });
  it('iki katılım değerini kabul eder; sayaçları tekrar işaretlemede doğru tutar', async () => {
    await assertSucceeds(mark('demo-assistant', 's1', 'Katıldı'));
    await assertSucceeds(mark('demo-assistant', 's1', 'Katılmadı'));
    await assertSucceeds(mark('demo-reserve', 's2', 'Katıldı'));
    const e = (await getDoc(eventRef('demo-assistant'))).data()!;
    expect(e.markedCount).toBe(2);
    expect(e.presentCount).toBe(1);
    await assertFails(mark('demo-reserve', 's3', 'Mazeretli'));
  });
  it('sahte kişi, bağımsız katılım ve sahte sayaç engellenir', async () => {
    await assertFails(mark('demo-assistant', 'missing', 'Katıldı'));
    await assertFails(
      updateDoc(eventRef('demo-assistant'), {
        markedCount: 3,
        presentCount: 3,
        lastMarkedScholar: 's3',
      }),
    );
    await assertFails(
      setDoc(asUser('demo-assistant', path('attendance/tanisma_s1')), {
        id: 'tanisma_s1',
        eventId: 'tanisma',
        scholarId: 's1',
        value: 'Katıldı',
        author: 'demo-assistant',
        updatedAt: now(),
      }),
    );
  });
  it('eksik katılımla kapanmaz; tam yoklamayla kapanır ve donmuş kayıtlar değişmez', async () => {
    await assertSucceeds(
      updateDoc(eventRef('demo-assistant'), { performedWork: 'Tanışma çemberi yapıldı.' }),
    );
    await assertFails(updateDoc(eventRef('demo-assistant'), { status: 'closed' }));
    for (const s of ['s1', 's2', 's3']) await assertSucceeds(mark('demo-assistant', s, 'Katıldı'));
    await assertSucceeds(updateDoc(eventRef('demo-assistant'), { status: 'closed' }));
    await assertFails(mark('demo-assistant', 's1', 'Katılmadı'));
    await assertFails(updateDoc(eventRef('demo-treasurer'), { actualBudget: 100 }));
    await assertFails(
      updateDoc(asUser('demo-reserve', path('tasks/davet')), {
        status: 'completed',
        completion: 'Geç açıklama',
        completedAt: now(),
      }),
    );
  });
  it('liste yalnız numarayla, atomik sayaçla ve yoklamadan sonra da büyür', async () => {
    const client = db('demo-admin');
    const addScholar = (id: string, count: number, extra: object = {}) => {
      const b = writeBatch(client);
      b.set(doc(client, path(`scholars/${id}`)), { id, code: `NO-${id}`, ...extra });
      b.update(doc(client, `terms/${demoTerm.id}`), { scholarCount: count, lastScholar: id });
      return b.commit();
    };
    await assertFails(setDoc(doc(client, path('scholars/s4')), { id: 's4', code: 'NO-s4' }));
    await assertFails(addScholar('s4', 4, { name: 'Ad Soyad' }));
    await assertSucceeds(addScholar('s4', 4));
    await assertSucceeds(mark('demo-assistant', 's1', 'Katıldı'));
    await assertSucceeds(addScholar('s5', 5));
    const other = db('demo-assistant');
    const batch = writeBatch(other);
    batch.set(doc(other, path('scholars/s6')), { id: 's6', code: '6' });
    batch.update(doc(other, `terms/${demoTerm.id}`), { scholarCount: 6, lastScholar: 's6' });
    await assertFails(batch.commit());
  });
  it('KVKK silme: GBSŞYKÜ ve yönetici siler, sayaçlar düzelir; diğer üyeler silemez', async () => {
    await assertSucceeds(mark('demo-assistant', 's1', 'Katıldı'));
    await assertSucceeds(mark('demo-assistant', 's2', 'Katılmadı'));
    // Sayaçlar silme olmadan düşürülemez.
    await assertFails(
      updateDoc(eventRef('demo-branch'), {
        markedCount: 1,
        presentCount: 0,
        lastMarkedScholar: 's1',
      }),
    );
    await assertFails(deleteDoc(asUser('demo-reserve', path('scholars/s3'))));
    vi.doMock('../src/firebase', () => ({ db: db('demo-branch') }));
    const { Store } = await import('../src/store');
    await new Store(false).removeScholar(demoTerm.id, 's1');
    vi.doUnmock('../src/firebase');
    vi.resetModules();
    const e = (await getDoc(eventRef('demo-admin'))).data()!;
    expect(e.markedCount).toBe(1);
    expect(e.presentCount).toBe(0);
    expect((await getDoc(asUser('demo-admin', path('scholars/s1')))).exists()).toBe(false);
    expect((await getDoc(asUser('demo-admin', path('attendance/tanisma_s1')))).exists()).toBe(
      false,
    );
    expect((await getDoc(asUser('demo-admin', `terms/${demoTerm.id}`))).data()!.scholarCount).toBe(
      2,
    );
    await assertFails(deleteDoc(asUser('demo-reserve', path('updates/ilk'))));
    await assertSucceeds(deleteDoc(asUser('demo-branch', path('updates/ilk'))));
    // Yönetici de silebilir (sayaç düşürülerek); dönem dışı hesap silemez.
    await assertFails(deleteDoc(asUser('outsider', path('scholars/s3'))));
    {
      const client = db('demo-admin');
      const b = writeBatch(client);
      b.delete(doc(client, path('scholars/s3')));
      b.update(doc(client, `terms/${demoTerm.id}`), { scholarCount: 1, lastScholar: 's3' });
      await assertSucceeds(b.commit());
    }
  }, 30000);
  it('dönem devrinde eski kurulun bütün yazma yetkileri kalkar', async () => {
    await assertSucceeds(
      updateDoc(asUser('demo-admin', `terms/${demoTerm.id}`), { status: 'archived' }),
    );
    await assertSucceeds(getDoc(eventRef('demo-assistant')));
    await assertFails(
      updateDoc(eventRef('demo-assistant'), { performedWork: 'Eski döneme yazma' }),
    );
    await assertFails(updateDoc(eventRef('demo-treasurer'), { actualBudget: 50 }));
    await assertFails(mark('demo-assistant', 's1', 'Katıldı'));
    const event = { ...eventDefaults('demo-reserve', '2026-10-01'), title: 'Geç öneri' };
    await assertFails(setDoc(asUser('demo-reserve', path(`events/${event.id}`)), event));
    await assertFails(
      updateDoc(asUser('demo-admin', `terms/${demoTerm.id}`), { status: 'active' }),
    );
  });
  it('hesap kapatma ve dönem erişimini kapatma anında veri erişimini keser', async () => {
    await assertSucceeds(
      updateDoc(asUser('demo-admin', 'accounts/demo-assistant'), { active: false }),
    );
    await assertFails(getDoc(eventRef('demo-assistant')));
    await assertSucceeds(
      updateDoc(asUser('demo-admin', path('members/demo-reserve')), { active: false }),
    );
    await assertFails(getDoc(eventRef('demo-reserve')));
  });
  it('gerçek Store ile yedek dışa aktarım/geri yükleme çalışır, erişimi yeniden açmaz', async () => {
    vi.doMock('../src/firebase', () => ({ db: db('demo-admin') }));
    const { Store } = await import('../src/store');
    const store = new Store(false);
    const original = await store.export(demoTerm);
    const id = await store.restore(original, () => {});
    expect(id).not.toBe(demoTerm.id);
    expect(await store.data(id)).toEqual(original.data);
    expect((await getDoc(asUser('demo-admin', `terms/${id}`))).data()?.status).toBe('archived');
    await assertFails(getDoc(asUser('demo-assistant', `terms/${id}`)));
    expect((await getDoc(eventRef('demo-admin'))).data()?.title).toBe(
      original.data.events.find((e) => e.id === 'tanisma')?.title,
    );
    vi.doUnmock('../src/firebase');
  }, 30000);
});
