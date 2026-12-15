import { describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import { demoData, demoTerm } from '../src/demo';
import {
  attendanceSchema,
  attendanceLogSchema,
  boardWarnings,
  eventSchema,
  now,
  summary,
  taskSchema,
  termSchema,
  validateBackup,
} from '../src/domain';
import { previewImport, readTable } from '../src/importer';
import { Store } from '../src/store';

const backup = () => ({
  format: 'cydd-pendik',
  version: 2,
  exportedAt: now(),
  term: structuredClone(demoTerm),
  data: demoData(),
});
describe('Liste yükleme', () => {
  it('CSV sütun eşleştirme: yalnız numara saklanır, ad soyad ve telefon atılır', async () => {
    const table = await readTable(
      new File(['Ad Soyad;Telefon;Numara\nÖrnek Çağrı;555;0001\nÖrnek İpek;556;0002'], 'liste.csv'),
    );
    const result = await previewImport(table, 2, []);
    expect(result.valid.map((s) => s.code)).toEqual(['0001', '0002']);
    expect(Object.keys(result.valid[0]).sort()).toEqual(['code', 'id']);
    expect(JSON.stringify(result.valid)).not.toContain('Çağrı');
    expect(result.errors).toHaveLength(0);
  });
  it('gerçek XLSX dosyasının ilk sayfasını okur ve 205 kaydı parçalar', async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([
        ['Numara', 'Ad Soyad'],
        ...Array.from({ length: 205 }, (_, i) => [`N${i}`, `Örnek ${i}`]),
      ]),
      'Bursiyerler',
    );
    const file = new File(
      [XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })],
      'liste.xlsx',
    );
    const result = await previewImport(await readTable(file), 0, []);
    expect(result.valid).toHaveLength(205);
    expect(new Set(result.valid.map((s) => s.id)).size).toBe(205);
  });
  it('dosya içi ve mevcut dönem mükerrerlerini atlar', async () => {
    const result = await previewImport(
      {
        headers: ['No', 'Ad'],
        rows: [
          ['N1', 'A'],
          ['n1', 'A'],
          ['ORNEK-001', 'B'],
        ],
      },
      0,
      demoData().scholars,
    );
    expect(result.valid).toHaveLength(1);
    expect(result.duplicates).toBe(2);
  });
  it('boş numarayı ve seçilmemiş sütunu reddeder', async () => {
    const table = {
      headers: ['No', 'Ad'],
      rows: [
        ['', 'A'],
        ['1', ''],
      ],
    };
    const result = await previewImport(table, 0, []);
    expect(result.errors).toHaveLength(1);
    expect(result.valid).toHaveLength(1);
    await expect(previewImport(table, -1, [])).rejects.toThrow('sütununu seçin');
  });
  it('desteklenmeyen dosyayı ve boş listeyi reddeder', async () => {
    await expect(readTable(new File(['x'], 'liste.txt'))).rejects.toThrow('Yalnızca');
    await expect(readTable(new File(['Numara,Ad'], 'bos.csv'))).rejects.toThrow('en az');
  });
});
describe('İş akışı ve yedek doğrulama', () => {
  it('katılımda yalnızca iki değer kabul eder', () => {
    const mark = {
      id: 'tanisma_s1',
      eventId: 'tanisma',
      scholarId: 's1',
      author: 'demo-admin',
      updatedAt: now(),
    };
    for (const value of ['Katıldı', 'Katılmadı'])
      expect(attendanceSchema.safeParse({ ...mark, value }).success).toBe(true);
    for (const value of ['', 'Belirsiz', 'Mazeretli'])
      expect(attendanceSchema.safeParse({ ...mark, value }).success).toBe(false);
  });
  it('tamamlama açıklamasını zorunlu tutar', () => {
    expect(
      taskSchema.safeParse({
        ...demoData().tasks[0],
        status: 'completed',
        completion: '   ',
        completedAt: now(),
      }).success,
    ).toBe(false);
  });
  it('tarih ve negatif bütçe denetimi yapar', () => {
    expect(termSchema.safeParse({ ...demoTerm, end: '2020-01-01' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...demoData().events[0], actualBudget: -10 }).success).toBe(
      false,
    );
    expect(eventSchema.safeParse({ ...demoData().events[0], date: '2026-02-31' }).success).toBe(
      false,
    );
  });
  it('dönem özetini gerçek kayıtlardan hesaplar', () => {
    const data = demoData();
    data.tasks[0].status = 'completed';
    data.events[0].presentCount = 2;
    data.events[0].actualBudget = 125;
    const stats = summary(data);
    expect(stats.actualBudget).toBe(125);
    expect(stats.present).toBe(2);
    expect(stats.members.find((m) => m.id === 'demo-reserve')?.completed).toBe(1);
  });
  it('sürümlü örnek yedeği kabul eder', () =>
    expect(validateBackup(backup()).data.events).toHaveLength(2));
  it('sürüm 1 yedekteki ad soyadı atar, yalnız numarayı bırakır', () => {
    const old = backup() as { version: number; data: { scholars: object[] } };
    old.version = 1;
    old.data.scholars = old.data.scholars.map((s) => ({ ...s, name: 'Gizli Ad' }));
    const b = validateBackup(old);
    expect(b.version).toBe(2);
    expect(JSON.stringify(b)).not.toContain('Gizli Ad');
    const withName = backup() as { data: { scholars: object[] } };
    withName.data.scholars[0] = { ...withName.data.scholars[0], name: 'Gizli Ad' };
    expect(() => validateBackup(withName)).toThrow();
  });
  it('kapanıştan sonra listeye eklenen kişi yedeği bozmaz', () => {
    const b = backup();
    b.data.attendance = b.data.scholars.map((s) => ({
      id: `tanisma_${s.id}`,
      eventId: 'tanisma',
      scholarId: s.id,
      value: 'Katıldı' as const,
      author: 'demo-admin',
      updatedAt: now(),
    }));
    Object.assign(b.data.events[0], {
      status: 'closed',
      performedWork: 'Yapıldı',
      markedCount: 3,
      presentCount: 3,
    });
    b.data.scholars.push({ id: 's4', code: 'ORNEK-004' });
    b.term.scholarCount = 4;
    expect(validateBackup(b).data.scholars).toHaveLength(4);
  });
  it('bozuk sürüm, fazladan alan ve mükerrer kimliği reddeder', () => {
    expect(() => validateBackup({ ...backup(), version: 99 })).toThrow();
    expect(() => validateBackup({ ...backup(), secret: 'x' })).toThrow();
    const b = backup();
    b.data.scholars.push(b.data.scholars[0]);
    expect(() => validateBackup(b)).toThrow('mükerrer');
  });
  it('kopuk ilişkileri, yanlış sayaçları ve eksik katılımla kapanışı reddeder', () => {
    const b = backup();
    b.data.tasks[0].assignee = 'missing';
    expect(() => validateBackup(b)).toThrow('Görev');
    const c = backup();
    c.data.events[0].markedCount = 2;
    expect(() => validateBackup(c)).toThrow('sayaç');
    const d = backup();
    d.data.events[0].status = 'closed';
    expect(() => validateBackup(d)).toThrow('kapanmış');
  });
  it('geri yükleme yeni arşiv oluşturur ve eski dönemi değiştirmez', async () => {
    const memory = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, v),
      removeItem: (k: string) => memory.delete(k),
    });
    const store = new Store(true),
      original = await store.data(demoTerm.id);
    const restored = await store.restore(backup(), () => {});
    expect(restored).not.toBe(demoTerm.id);
    expect(await store.data(demoTerm.id)).toEqual(original);
    expect(await store.data(restored)).toEqual(original);
    expect(
      (await store.terms((await store.account('demo-admin'))!)).find((t) => t.id === restored)
        ?.status,
    ).toBe('archived');
    await expect(store.restore({ ...backup(), version: 3 }, () => {})).rejects.toThrow();
    vi.unstubAllGlobals();
  });
});

describe('Orta önemli bulgular: görev, yoklama geçmişi, karar defteri, kurul', () => {
  const memory = new Map<string, string>();
  const demoStore = () => {
    memory.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, v),
      removeItem: (k: string) => memory.delete(k),
    });
    return new Store(true);
  };
  it('eski görev ve yedeklerde geçmiş alanı boş liste olur; yeni koleksiyonlar isteğe bağlıdır', () => {
    const old = backup() as { data: Record<string, unknown[]> };
    old.data.tasks = old.data.tasks.map((t) => {
      const { history: _h, ...rest } = t as { history: unknown };
      return rest;
    });
    delete old.data.attendanceLog;
    delete old.data.decisions;
    delete old.data.decisionRevisions;
    const b = validateBackup(old);
    expect(b.data.tasks[0].history).toEqual([]);
    expect(b.data.decisions).toEqual([]);
  });
  it('görev gerekçesiyle devredilir veya iptal edilir; iptal bekleyen sayılmaz', async () => {
    const store = demoStore();
    await expect(
      store.changeTask(
        demoTerm.id,
        'davet',
        { action: 'cancelled', to: '', reason: ' ' },
        'demo-admin',
      ),
    ).rejects.toThrow('Gerekçe');
    await store.changeTask(
      demoTerm.id,
      'davet',
      { action: 'reassigned', to: 'demo-secretary', reason: 'Yedek üye izinde' },
      'demo-assistant',
    );
    let task = (await store.data(demoTerm.id)).tasks.find((t) => t.id === 'davet')!;
    expect(task.assignee).toBe('demo-secretary');
    expect(task.history[0]).toMatchObject({
      action: 'reassigned',
      from: 'demo-reserve',
      by: 'demo-assistant',
    });
    await store.changeTask(
      demoTerm.id,
      'davet',
      { action: 'cancelled', to: '', reason: 'Etkinlik ertelendi' },
      'demo-admin',
    );
    const data = await store.data(demoTerm.id);
    task = data.tasks.find((t) => t.id === 'davet')!;
    expect(task.status).toBe('cancelled');
    expect(task.history).toHaveLength(2);
    expect(summary(data).members.find((m) => m.id === 'demo-secretary')!.assigned).toBe(0);
    await expect(
      store.changeTask(
        demoTerm.id,
        'davet',
        { action: 'cancelled', to: '', reason: 'tekrar' },
        'demo-admin',
      ),
    ).rejects.toThrow('devam eden');
    expect(validateBackup({ ...backup(), data }).data.tasks.length).toBe(data.tasks.length);
    vi.unstubAllGlobals();
  });
  it('yoklama değiştiğinde eski değer geçmişte kalır; aynı değer kayıt üretmez', async () => {
    const store = demoStore();
    const d0 = await store.data(demoTerm.id);
    const event = d0.events.find((e) => e.status === 'planned')!;
    const scholar = d0.scholars[0].id;
    await store.mark(demoTerm.id, event.id, scholar, 'Katıldı', 'demo-admin');
    await store.mark(demoTerm.id, event.id, scholar, 'Katıldı', 'demo-admin');
    await store.mark(demoTerm.id, event.id, scholar, 'Katılmadı', 'demo-secretary');
    const d = await store.data(demoTerm.id);
    expect(d.attendanceLog).toHaveLength(1);
    expect(d.attendanceLog[0]).toMatchObject({
      from: 'Katıldı',
      to: 'Katılmadı',
      author: 'demo-secretary',
    });
    expect(() => attendanceLogSchema.parse({ ...d.attendanceLog[0], to: 'Katıldı' })).toThrow();
    expect(validateBackup({ ...backup(), data: d }).data.attendanceLog).toHaveLength(1);
    await store.removeScholar(demoTerm.id, scholar);
    expect((await store.data(demoTerm.id)).attendanceLog).toHaveLength(0);
    vi.unstubAllGlobals();
  });
  it('karar defteri sıra numarası verir, düzeltmede önceki hali saklar', async () => {
    const store = demoStore();
    const fields = {
      date: '2026-10-01',
      text: 'Tanışma buluşması yapılacak.',
      eventId: '',
      submittedToBoard: false,
      announced: false,
    };
    const k1 = await store.addDecision(demoTerm.id, fields, 'demo-secretary');
    const k2 = await store.addDecision(
      demoTerm.id,
      { ...fields, text: 'İkinci karar' },
      'demo-admin',
    );
    expect([k1.number, k2.number, k2.id]).toEqual([1, 2, 'k2']);
    await store.editDecision(
      demoTerm.id,
      'k1',
      { ...fields, text: 'Düzeltilmiş', announced: true },
      'demo-secretary',
    );
    const d = await store.data(demoTerm.id);
    const k1b = d.decisions.find((x) => x.id === 'k1')!;
    expect(k1b).toMatchObject({ text: 'Düzeltilmiş', announced: true, number: 1 });
    expect(d.decisionRevisions).toHaveLength(1);
    expect(d.decisionRevisions[0].previous.text).toBe('Tanışma buluşması yapılacak.');
    expect(k1b.lastRevision).toBe(d.decisionRevisions[0].id);
    validateBackup({ ...backup(), data: d });
    expect(() =>
      validateBackup({
        ...backup(),
        data: { ...d, decisions: d.decisions.filter((x) => x.id !== 'k1') },
      }),
    ).toThrow('sıra numarası');
    vi.unstubAllGlobals();
  });
  it('kurul yapısı için yalnız uyarı üretir', () => {
    const members = demoData().members;
    expect(boardWarnings(members).join(' ')).toMatch(/yönetmelik 2 kişi öngörür/);
    expect(boardWarnings(members).some((w) => w.startsWith('Kolaylaştırıcı:'))).toBe(false);
  });
});
