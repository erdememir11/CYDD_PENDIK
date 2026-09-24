import { useState } from 'react';
import { Download, Upload, ShieldCheck, Archive, FileSpreadsheet } from 'lucide-react';
import { roles, validateBackup, type Account, type Backup, type Role } from './domain';
import { previewImport, readTable, type ImportPreview, type ImportTable } from './importer';
import { downloadJson } from './store';
import { Badge, Empty, Field, formValues, value, type Workspace } from './ui';

export function Scholars({ ws }: { ws: Workspace }) {
  const { term, data, account, run, store, busy } = ws;
  const [table, setTable] = useState<ImportTable | null>(null);
  const [codeColumn, setCodeColumn] = useState(-1),
    [nameColumn, setNameColumn] = useState(-1);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [filename, setFilename] = useState('');
  const [progress, setProgress] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const scholar = data.scholars.find((s) => s.id === selected);
  return (
    <div className="stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DÖNEM LİSTESİ</div>
          <h1>Bursiyerler</h1>
          <p>Katılım için yalnızca bursiyer numarası ve ad soyad saklanır.</p>
        </div>
        <span className="count">{data.scholars.length} kişi</span>
      </div>
      {account.admin && term.status === 'active' && (
        <section className="card">
          <div className="section-title">
            <h2>
              <FileSpreadsheet size={20} /> Liste yükle
            </h2>
            {term.rosterLocked && <Badge value="Liste sabitlendi" />}
          </div>
          {term.rosterLocked ? (
            <p className="muted">
              Bu dönemde yoklama başladı. Etkinliklerin katılım bütünlüğü için listeye yeni kişi
              eklenemez. Yeni dönem listesini yeni döneme yükleyin.
            </p>
          ) : (
            <>
              <p className="muted">
                Mevcut .xlsx veya .csv dosyanızı seçin, iki sütunu eşleştirin ve önizlemeyi kontrol
                edin. Ham dosya sunucuya gönderilmez. XLSX dosyasında ilk sayfa okunur.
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
                    setNameColumn(-1);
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
                    <Field label="Ad soyad sütunu">
                      <select
                        value={nameColumn}
                        onChange={(e) => {
                          setNameColumn(Number(e.target.value));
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
                          setPreview(
                            await previewImport(table, codeColumn, nameColumn, data.scholars),
                          );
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
                        Hatalı satırları dosyada düzeltip yeniden seçin. Hata varken yükleme
                        yapılmaz.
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
                          <th>Numara</th>
                          <th>Ad soyad</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.valid.slice(0, 10).map((s) => (
                          <tr key={s.id}>
                            <td>{s.code}</td>
                            <td>{s.name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <small>
                    Önizlemede ilk 10 yeni kayıt gösterilir. Yalnızca bu iki alan saklanır.
                  </small>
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
                      {progress} kayıt işlendi. Kesinti olursa aynı dosyayı yeniden
                      yükleyebilirsiniz; mevcut numaralar atlanır.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      )}
      <section className="card">
        <div className="section-title">
          <h2>Dönem bursiyerleri</h2>
          <input
            className="search"
            aria-label="Bursiyerlerde ara"
            placeholder="Ad veya numara ara…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {data.scholars.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ad soyad</th>
                  <th>Numara</th>
                  <th>Katıldığı etkinlik</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.scholars
                  .filter((s) =>
                    `${s.name} ${s.code}`
                      .toLocaleLowerCase('tr-TR')
                      .includes(search.toLocaleLowerCase('tr-TR')),
                  )
                  .map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>{s.code}</td>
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
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Dönem listesi boş">
            Yönetici mevcut bursiyer listesini buradan yükleyebilir.
          </Empty>
        )}
      </section>
      {scholar && (
        <section className="card">
          <div className="section-title">
            <h2>{scholar.name} · Katılım geçmişi</h2>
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
          Şube sorumlusu yalnızca takvim, rapor ve dönem özetini okuyabilir. Kurul görevleri ile
          uygulama yöneticiliği ayrı yetkilerdir.
        </p>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            const f = formValues(e);
            const selected = accounts.find((a) => a.id === value(f, 'member'))!;
            await run(
              () =>
                store.assignMember(term.id, {
                  id: selected.id,
                  name: selected.name,
                  role: value(f, 'role') as Role,
                  active: true,
                }),
              'Dönem rolü kaydedildi.',
            );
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
