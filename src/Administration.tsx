import { useState } from 'react';
import {
  Download,
  Upload,
  ShieldCheck,
  Archive,
  FileSpreadsheet,
  UserPlus,
  Trash2,
} from 'lucide-react';
import {
  boardWarnings,
  formatDate,
  isSupervisor,
  retentionEnd,
  RETENTION_YEARS,
  roles,
  validateBackup,
  type Account,
  type Backup,
  type Role,
} from './domain';
import {
  previewImport,
  readTable,
  scholarFromCode,
  type ImportPreview,
  type ImportTable,
} from './importer';
import { downloadJson } from './store';
import { Badge, Empty, Field, formValues, value, type Workspace } from './ui';

export function Scholars({ ws }: { ws: Workspace }) {
  const { term, data, account, role, run, store, busy } = ws;
  const [table, setTable] = useState<ImportTable | null>(null);
  const [codeColumn, setCodeColumn] = useState(-1);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [filename, setFilename] = useState('');
  const [progress, setProgress] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const scholar = data.scholars.find((s) => s.id === selected);
  const canErase = account.admin || isSupervisor(role);
  return (
    <div className="stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DÖNEM LİSTESİ</div>
          <h1>Bursiyerler</h1>
          <p>
            Uygulamada yalnızca benzersiz bursiyer numarası saklanır. Numaranın hangi kişiye ait
            olduğu yalnızca dernek yöneticilerindeki Excel dosyasında bulunur.
          </p>
        </div>
        <span className="count">{data.scholars.length} kişi</span>
      </div>
      {account.admin && term.status === 'active' && (
        <section className="card">
          <div className="section-title">
            <h2>
              <UserPlus size={20} /> Tek kişi ekle
            </h2>
          </div>
          <p className="muted">
            Listeye dönem içinde istediğiniz zaman yeni bursiyer ekleyebilirsiniz. Açık
            etkinliklerin kapanabilmesi için yeni kişinin katılımı da işaretlenmelidir.
          </p>
          <form
            className="inline-form"
            onSubmit={async (e) => {
              const form = e.currentTarget;
              const f = formValues(e);
              const code = value(f, 'code');
              if (
                await run(async () => {
                  if (
                    data.scholars.some(
                      (s) => s.code.toLocaleLowerCase('tr-TR') === code.toLocaleLowerCase('tr-TR'),
                    )
                  )
                    throw new Error('Bu numara listede zaten var.');
                  await store.importScholars(term.id, [await scholarFromCode(code)], () => {});
                }, 'Bursiyer listeye eklendi.')
              )
                form.reset();
            }}
          >
            <input
              name="code"
              aria-label="Yeni bursiyer numarası"
              placeholder="Bursiyer numarası"
              required
              maxLength={80}
              pattern=".*\S.*"
            />
            <button className="button secondary" type="submit">
              <UserPlus size={16} /> Ekle
            </button>
          </form>
        </section>
      )}
      {account.admin && term.status === 'active' && (
        <section className="card">
          <div className="section-title">
            <h2>
              <FileSpreadsheet size={20} /> Liste yükle
            </h2>
          </div>
          <p className="muted">
            .xlsx veya .csv dosyanızı seçin ve bursiyer numarası sütununu eşleştirin. Yalnızca bu
            sütun okunup saklanır; dosyadaki ad soyad gibi diğer sütunlar sunucuya gönderilmez. En
            güvenlisi, yalnızca numara sütununu içeren bir dosya yüklemektir. Daha önce yüklenen
            numaralar atlanır, bu nedenle listeyi istediğiniz zaman güncelleyebilirsiniz.
          </p>
          <input
            aria-label="Bursiyer listesi dosyası"
            type="file"
            accept=".xlsx,.csv"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setPreview(null);
              setTable(null);
              setProgress(0);
              await run(async () => {
                const t = await readTable(file);
                setTable(t);
                setFilename(file.name);
                setCodeColumn(-1);
              });
            }}
          />
          {table && (
            <div className="stack separated">
              <p>
                <strong>{filename}</strong> · {table.rows.length} satır
              </p>
              <div className="form-grid">
                <Field label="Bursiyer numarası sütunu">
                  <select
                    value={codeColumn}
                    onChange={(e) => {
                      setCodeColumn(Number(e.target.value));
                      setPreview(null);
                    }}
                  >
                    <option value={-1}>Sütun seçin</option>
                    {table.headers.map((h, i) => (
                      <option value={i} key={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div>
                <button
                  className="button secondary"
                  onClick={() =>
                    void run(async () => {
                      setPreview(await previewImport(table, codeColumn, data.scholars));
                    })
                  }
                >
                  Önizlemeyi hazırla
                </button>
              </div>
            </div>
          )}
          {preview && (
            <div className="stack separated">
              <div className="notice">
                {preview.valid.length} yeni kişi · {preview.duplicates} mükerrer atlanacak ·{' '}
                {preview.errors.length} hatalı satır
              </div>
              {preview.errors.length > 0 && (
                <div className="error-box">
                  <p>
                    Hatalı satırları dosyada düzeltip yeniden seçin. Hata varken yükleme yapılmaz.
                  </p>
                  {preview.errors.slice(0, 10).map((err) => (
                    <p key={err.row}>
                      Satır {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Bursiyer numarası</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.valid.slice(0, 10).map((s) => (
                      <tr key={s.id}>
                        <td>{s.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <small>Önizlemede ilk 10 yeni numara gösterilir. Yalnızca numara saklanır.</small>
              <div>
                <button
                  className="button"
                  disabled={busy || !!preview.errors.length || !preview.valid.length}
                  onClick={() =>
                    void run(async () => {
                      await store.importScholars(term.id, preview.valid, setProgress);
                      setTable(null);
                      setPreview(null);
                    }, 'Bursiyer listesi yüklendi.')
                  }
                >
                  <Upload size={16} /> {preview.valid.length} kişiyi yükle
                </button>
              </div>
              {progress > 0 && (
                <p role="status">
                  {progress} kayıt işlendi. Kesinti olursa aynı dosyayı yeniden yükleyebilirsiniz;
                  mevcut numaralar atlanır.
                </p>
              )}
            </div>
          )}
        </section>
      )}
      <section className="card">
        <div className="section-title">
          <h2>Dönem bursiyerleri</h2>
          <input
            className="search"
            aria-label="Bursiyerlerde ara"
            placeholder="Numara ara…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {data.scholars.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bursiyer numarası</th>
                  <th>Katıldığı etkinlik</th>
                  <th />
                  {canErase && <th />}
                </tr>
              </thead>
              <tbody>
                {data.scholars
                  .filter((s) =>
                    s.code.toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR')),
                  )
                  .sort((a, b) => a.code.localeCompare(b.code, 'tr-TR', { numeric: true }))
                  .map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.code}</strong>
                      </td>
                      <td>
                        {
                          data.attendance.filter(
                            (a) => a.scholarId === s.id && a.value === 'Katıldı',
                          ).length
                        }
                      </td>
                      <td>
                        <button className="text-button" onClick={() => setSelected(s.id)}>
                          Katılım geçmişi
                        </button>
                      </td>
                      {canErase && (
                        <td>
                          <button
                            className="text-button"
                            disabled={term.status === 'restoring'}
                            onClick={() => {
                              const answer = window.prompt(
                                `${s.code} numaralı bursiyer ve bütün katılım kayıtları kalıcı olarak silinecek. Bu işlem geri alınamaz ve etkinliklerin katılım sayıları da düşer. Onaylamak için bursiyer numarasını yazın.`,
                              );
                              if (answer === null) return;
                              if (answer.trim() !== s.code) {
                                window.alert('Numara eşleşmedi; silme yapılmadı.');
                                return;
                              }
                              setSelected('');
                              void run(
                                () => store.removeScholar(term.id, s.id),
                                `${s.code} numaralı bursiyer ve katılım kayıtları silindi.`,
                              );
                            }}
                          >
                            <Trash2 size={14} /> Sil
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Dönem listesi boş">
            Yönetici bursiyer numaralarını buradan tek tek veya dosyayla ekleyebilir.
          </Empty>
        )}
      </section>
      {scholar && (
        <section className="card">
          <div className="section-title">
            <h2>{scholar.code} · Katılım geçmişi</h2>
            <button className="text-button" onClick={() => setSelected('')}>
              Kapat
            </button>
          </div>
          {data.attendance.filter((a) => a.scholarId === scholar.id).length ? (
            <ul className="history">
              {data.attendance
                .filter((a) => a.scholarId === scholar.id)
                .map((a) => (
                  <li key={a.id}>
                    <span>{data.events.find((e) => e.id === a.eventId)?.title}</span>
                    <strong>{a.value}</strong>
                  </li>
                ))}
            </ul>
          ) : (
            <p>Bu bursiyer için henüz katılım kaydı yok.</p>
          )}
        </section>
      )}
    </div>
  );
}

export function Administration({ ws, accounts }: { ws: Workspace; accounts: Account[] }) {
  const { term, data, account, run, store, busy } = ws;
  const [backup, setBackup] = useState<Backup | null>(null),
    [progress, setProgress] = useState(0),
    [confirmation, setConfirmation] = useState('');
  const [editing, setEditing] = useState<Account | null>(null);
  return (
    <div className="stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YÖNETİCİ ALANI</div>
          <h1>Dönem ve erişim yönetimi</h1>
          <p>Hesap yetkileri, dönem devri ve yedekleme.</p>
        </div>
        <ShieldCheck size={34} className="red" />
      </div>
      <section className="card">
        <h2>Hesap yetkisi tanımla</h2>
        <p className="muted">
          Önce Firebase Authentication panelinde hesabı oluşturun. Buraya o hesabın UID’sini yazın.
          Şifreyi kullanıcı, Firebase şifre sıfırlama e-postasıyla belirler.
        </p>
        <form
          className="form-grid"
          key={editing?.id ?? 'new'}
          onSubmit={async (e) => {
            const f = formValues(e);
            const row: Account = {
              id: value(f, 'uid'),
              name: value(f, 'name'),
              active: f.has('active'),
              admin: f.has('admin'),
              termIds: editing?.termIds ?? [],
            };
            if (await run(() => store.saveAccount(row, account.id), 'Uygulama erişimi kaydedildi.'))
              setEditing(null);
          }}
        >
          <Field label="Firebase Authentication UID">
            <input
              name="uid"
              defaultValue={editing?.id}
              readOnly={!!editing}
              required
              pattern="[a-zA-Z0-9_-]{1,120}"
              maxLength={120}
            />
          </Field>
          <Field label="Ad soyad">
            <input name="name" defaultValue={editing?.name} required maxLength={160} />
          </Field>
          <label className="checkbox">
            <input type="checkbox" name="active" defaultChecked={editing?.active ?? true} />{' '}
            Uygulama erişimi açık
          </label>
          <label className="checkbox">
            <input type="checkbox" name="admin" defaultChecked={editing?.admin ?? false} /> Uygulama
            yöneticisi
          </label>
          <div className="wide button-row">
            <button className="button">Hesap yetkisini kaydet</button>
            {editing && (
              <button type="button" className="button secondary" onClick={() => setEditing(null)}>
                Vazgeç
              </button>
            )}
          </div>
        </form>
        <div className="table-wrap separated">
          <table>
            <thead>
              <tr>
                <th>Hesap</th>
                <th>Erişim</th>
                <th>Yönetici</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.name}</strong>
                    <small className="uid">{a.id}</small>
                  </td>
                  <td>{a.active ? 'Açık' : 'Kapalı'}</td>
                  <td>{a.admin ? 'Evet' : 'Hayır'}</td>
                  <td>
                    {a.id !== account.id ? (
                      <button className="text-button" onClick={() => setEditing(a)}>
                        Düzenle
                      </button>
                    ) : (
                      <small>Kendi hesabınız</small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <h2>Bu dönemin kurul üyeleri</h2>
        <p className="muted">
          Uygulama yöneticisi kolaylaştırıcıdır. GBSŞYKÜ (şube sorumlusu) bütün dönem kayıtlarını
          okur ve KVKK silme taleplerini uygular. Kolaylaştırıcı yardımcıları yürütücü ve görev
          atayabilir.
        </p>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            const f = formValues(e);
            const selected = accounts.find((a) => a.id === value(f, 'member'))!;
            const role = value(f, 'role') as Role;
            await run(async () => {
              // Yönetmelik m.11: kurulda tek kolaylaştırıcı bulunur.
              const other = data.members.find(
                (m) => m.active && m.role === 'facilitator' && m.id !== selected.id,
              );
              if (role === 'facilitator' && other)
                throw new Error(
                  `Bu dönemin kolaylaştırıcısı ${other.name}. Önce onun rolünü değiştirin ya da erişimini kapatın.`,
                );
              await store.assignMember(term.id, {
                id: selected.id,
                name: selected.name,
                role,
                active: true,
              });
            }, 'Dönem rolü kaydedildi.');
          }}
        >
          <Field label="Hesap">
            <select name="member" required defaultValue="">
              <option value="" disabled>
                Hesap seçin
              </option>
              {accounts
                .filter((a) => a.active)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Dönem görevi">
            <select name="role">
              {Object.entries(roles).map(([r, label]) => (
                <option key={r} value={r}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <button className="button secondary">Dönem rolünü kaydet</button>
        </form>
        {boardWarnings(data.members).length > 0 && (
          <div className="notice separated" role="status">
            <strong>Yönetmelik m.11 kurul yapısı:</strong>
            <ul>
              {boardWarnings(data.members).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            Büyük şubelerde kurul genişletilebilir; bu yalnız bir hatırlatmadır.
          </div>
        )}
        <div className="table-wrap separated">
          <table>
            <thead>
              <tr>
                <th>Üye</th>
                <th>Görevi</th>
                <th>Dönem erişimi</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.members.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{roles[m.role]}</td>
                  <td>{m.active ? 'Açık' : 'Kapalı'}</td>
                  <td>
                    <button
                      className="text-button"
                      onClick={() =>
                        void run(
                          () => store.assignMember(term.id, { ...m, active: !m.active }),
                          'Dönem erişimi güncellendi.',
                        )
                      }
                    >
                      {m.active ? 'Dönem erişimini kapat' : 'Dönem erişimini aç'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <div className="section-title">
          <h2>Yedekleme ve geri yükleme</h2>
          <Download size={21} />
        </div>
        <p>
          Ayda bir tüm dönem verisini dışa aktarın. JSON kişisel veri içerir; erişimi kısıtlı,
          şifreli ayrı bir ortamda saklayın. Hesap şifreleri ve Firebase giriş hesapları bu yedeğe
          dahil değildir.
        </p>
        <button
          className="button secondary"
          onClick={() =>
            void run(async () => {
              downloadJson(
                await store.export(term),
                `cydd-${term.id}-${new Date().toISOString().slice(0, 10)}.json`,
              );
            }, 'Dönem yedeği indirildi.')
          }
        >
          <Download size={17} /> Dönemi JSON olarak indir
        </button>
        <div className="separated stack">
          <Field label="Geri yüklenecek JSON yedeği">
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                setBackup(null);
                setConfirmation('');
                setProgress(0);
                if (file)
                  await run(async () => {
                    if (file.size > 20 * 1024 * 1024)
                      throw new Error('JSON dosyası en fazla 20 MB olabilir.');
                    setBackup(validateBackup(JSON.parse(await file.text())));
                  });
              }}
            />
          </Field>
          {backup && (
            <div className="restore-preview">
              <h3>Doğrulama başarılı · Sürüm {backup.version}</h3>
              <p>
                <strong>{backup.term.name}</strong> · {backup.data.scholars.length} bursiyer ·{' '}
                {backup.data.events.length} etkinlik · {backup.data.tasks.length} görev ·{' '}
                {backup.data.attendance.length} katılım
              </p>
              <p>
                Yeni bir arşiv dönemi oluşturulacak. Mevcut kayıtlar değişmeyecek. Eski üyelerin
                erişimi otomatik açılmaz; gerekirse yeni arşive ayrıca rol verin. Kesinti olursa
                tamamlanmamış dönem yalnızca yöneticide görünür.
              </p>
              <Field label="Onay için GERİ YÜKLE yazın">
                <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
              </Field>
              <button
                className="button"
                disabled={confirmation !== 'GERİ YÜKLE' || busy}
                onClick={() =>
                  void run(async () => {
                    await store.restore(backup, setProgress);
                    setBackup(null);
                    setConfirmation('');
                  }, 'Yedek yeni bir arşiv dönemine yüklendi. Dönem seçicisinden açabilirsiniz.')
                }
              >
                <Upload size={17} /> Yeni arşive geri yükle
              </button>
              {progress > 0 && <p role="status">{progress} kayıt aktarıldı.</p>}
            </div>
          )}
        </div>
      </section>
      <section className="card">
        <h2>Dönem devri</h2>
        <p>
          Önce dönem yedeğini alın. Eski dönemi arşivlemek kurulun tüm yazma yetkilerini
          sonlandırır. Ardından üstteki “Yeni dönem” düğmesiyle dönemi açın ve yeni kurul rollerini
          tanımlayın.
        </p>
        <Badge value={term.status} />
        <p className="muted">
          Arşiv dönemleri {RETENTION_YEARS} yıl saklanır. Bu dönemin saklama süresi{' '}
          <strong>{formatDate(retentionEnd(term))}</strong> tarihinde dolar.
        </p>
        {term.status !== 'active' &&
          retentionEnd(term) < new Date().toLocaleDateString('en-CA') && (
            <div className="error-box">
              Bu dönemin {RETENTION_YEARS} yıllık saklama süresi doldu. Firebase proje yöneticisi
              dönemi ve alt koleksiyonlarını silmelidir (Yönetici kılavuzu, Saklama süresi).
            </div>
          )}
        {term.status === 'active' && (
          <div className="separated">
            <button
              className="button secondary"
              onClick={() => {
                if (
                  window.confirm(
                    `${term.name} arşivlenecek. Eski kurul artık bu döneme yazamayacak. Devam edilsin mi?`,
                  )
                )
                  void run(() => store.archive(term.id), 'Dönem arşivlendi.');
              }}
            >
              <Archive size={17} /> Dönemi arşivle
            </button>
          </div>
        )}
        {term.status === 'restoring' && (
          <div className="notice">
            Bu dönem tamamlanmamış bir geri yüklemedir. Veriyi kullanmayın; asıl JSON dosyasını
            yeniden yükleyerek yeni ve doğrulanmış bir arşiv oluşturun.
          </div>
        )}
      </section>
    </div>
  );
}
