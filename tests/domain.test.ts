import { describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import { demoData, demoTerm } from '../src/demo';
import {
  attendanceSchema,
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
