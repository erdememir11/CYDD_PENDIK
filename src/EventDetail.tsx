import { useState } from 'react';
import { ArrowLeft, CalendarDays, MapPin, Printer, Check, Send, Trash2 } from 'lucide-react';
import {
  eventSchema,
  formatDate,
  isBoard,
  isCoordinator,
  isSupervisor,
  money,
  now,
  roles,
  uid,
  type Event,
  type Task,
} from './domain';
import { Badge, Empty, Field, formValues, numeric, value, type Workspace } from './ui';

export function TaskRow({
  task,
  ws,
  openEvent,
}: {
  task: Task;
  ws: Workspace;
  openEvent?: () => void;
}) {
  const { data, account, term, run, store, role } = ws;
  const event = data.events.find((e) => e.id === task.eventId);
  const memberName = (id: string) => data.members.find((m) => m.id === id)?.name ?? id;
  // Yönetmelik m.12: görev dağılımını kolaylaştırıcı ve yardımcıları yönetir.
  const manage = isCoordinator(role) && term.status === 'active' && event?.status !== 'closed';
  return (
    <article className="task-row">
      <div className={`task-marker ${task.status === 'completed' ? 'done' : ''}`}>
        <Check size={16} />
      </div>
      <div className="grow">
        <div className="row-between">
          <h3>{task.description}</h3>
          <Badge value={task.status} />
        </div>
        <p className="muted">
          {data.members.find((m) => m.id === task.assignee)?.name ?? task.assignee}
          {openEvent && (
            <>
              {' '}
              ·{' '}
              <button className="text-button" onClick={openEvent}>
                {event?.title}
              </button>
            </>
          )}
        </p>
        {task.status === 'completed' ? (
          <div className="completion">
            <p>{task.completion}</p>
            <small>{new Date(task.completedAt).toLocaleString('tr-TR')}</small>
          </div>
        ) : (
          task.status === 'assigned' &&
          task.assignee === account.id &&
          term.status === 'active' &&
          event?.status !== 'closed' && (
            <form
              className="inline-form"
              onSubmit={async (e) => {
                const f = formValues(e);
                await run(
                  () =>
                    store.patch(term.id, 'tasks', task.id, {
                      status: 'completed',
                      completion: value(f, 'completion'),
                      completedAt: now(),
                    }),
                  'Görev tamamlandı.',
                );
              }}
            >
              <input
                name="completion"
                aria-label="Tamamlama açıklaması"
                placeholder="Ne yaptığınızı kısaca yazın…"
                required
                maxLength={1500}
                pattern=".*\S.*"
              />
              <button className="button secondary" type="submit">
                Tamamladım
              </button>
            </form>
          )
        )}
        {task.history.length > 0 && (
          <ul className="task-history" aria-label="Görev değişiklik geçmişi">
            {task.history.map((h, i) => (
              <li key={i}>
                <small>
                  {new Date(h.at).toLocaleString('tr-TR')} · {memberName(h.by)}:{' '}
                  {h.action === 'cancelled'
                    ? 'iptal etti'
                    : `${memberName(h.from)} → ${memberName(h.to)} devretti`}{' '}
                  · Gerekçe: {h.reason}
                </small>
              </li>
            ))}
          </ul>
        )}
        {manage && task.status === 'assigned' && (
          <form
            className="inline-form task-change"
            onSubmit={async (e) => {
              const f = formValues(e);
              const to = value(f, 'to');
              await run(
                () =>
                  store.changeTask(
                    term.id,
                    task.id,
                    {
                      action: to ? 'reassigned' : 'cancelled',
                      to,
                      reason: value(f, 'reason'),
                    },
                    account.id,
                  ),
                to ? 'Görev devredildi.' : 'Görev iptal edildi.',
              );
            }}
          >
            <select name="to" aria-label="Görevin yeni sorumlusu" defaultValue="">
              <option value="">İptal et (kimseye devretme)</option>
              {data.members
                .filter((m) => m.active && m.role !== 'branch' && m.id !== task.assignee)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    Devret: {m.name}
                  </option>
                ))}
            </select>
            <input
              name="reason"
              aria-label="Değişiklik gerekçesi"
              placeholder="Gerekçe"
              required
              maxLength={500}
              pattern=".*\S.*"
            />
            <button className="button secondary" type="submit">
              Uygula
            </button>
          </form>
        )}
      </div>
    </article>
  );
}

export function EventDetail({
  event,
  ws,
  back,
}: {
  event: Event;
  ws: Workspace;
  back: () => void;
}) {
  const { account, term, data, role, store, run, busy } = ws;
  const [tab, setTab] = useState('plan');
  const [edit, setEdit] = useState(false);
  const [search, setSearch] = useState('');
  const active = term.status === 'active';
  const open = active && event.status !== 'closed';
  const board = isBoard(role);
  const coordinator = isCoordinator(role);
  const canErase = account.admin || isSupervisor(role);
  const planner = board && (coordinator || event.executor === account.id);
  const report = data.reports.find((r) => r.eventId === event.id);
  const tasks = data.tasks.filter((t) => t.eventId === event.id);
  const marks = data.attendance.filter((a) => a.eventId === event.id);
  const changes = data.attendanceLog
    .filter((l) => l.eventId === event.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const updates = data.updates
    .filter((u) => u.eventId === event.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="event-detail">
      <button onClick={back} className="text-button back">
        <ArrowLeft size={16} /> Etkinliklere dön
      </button>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ETKİNLİK DOSYASI</div>
          <h1>{event.title}</h1>
          <div className="event-meta">
            <span>
              <CalendarDays size={16} />
              {formatDate(event.date)}
            </span>
            <span>
              <MapPin size={16} />
              {event.location || 'Yer henüz belirlenmedi'}
            </span>
          </div>
        </div>
        <Badge value={event.status} />
      </div>
      <nav className="tabs" aria-label="Etkinlik bölümleri">
        {[
          ['plan', 'Plan ve görevler'],
          ['attendance', 'Katılım'],
          ['budget', 'Bütçe'],
          ['report', 'Etkinlik raporu'],
        ].map(([key, label]) => (
          <button key={key} className={tab === key ? 'selected' : ''} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'plan' && (
        <div className="detail-grid">
          <div className="stack">
            <section className="card">
              <div className="section-title">
                <h2>Etkinlik planı</h2>
                {planner && open && (
                  <button className="text-button" onClick={() => setEdit(!edit)}>
                    {edit ? 'Vazgeç' : 'Planı düzenle'}
                  </button>
                )}
              </div>
              {edit && planner && open ? (
                <form
                  className="form-grid"
                  key={event.id}
                  onSubmit={async (e) => {
                    const f = formValues(e);
                    const changes = {
                      title: value(f, 'title'),
                      purpose: value(f, 'purpose'),
                      date: value(f, 'date'),
                      month: value(f, 'date').slice(0, 7),
                      location: value(f, 'location'),
                      workPlan: value(f, 'workPlan'),
                      expected: numeric(f, 'expected'),
                      performedWork: value(f, 'performedWork'),
                      status: value(f, 'status') as Event['status'],
                    };
                    if (
                      await run(async () => {
                        eventSchema.parse({ ...event, ...changes });
                        await store.patch(term.id, 'events', event.id, changes);
                      }, 'Etkinlik planı kaydedildi.')
                    )
                      setEdit(false);
                  }}
                >
                  <Field label="Etkinlik adı" wide>
                    <input name="title" defaultValue={event.title} required maxLength={160} />
                  </Field>
                  <Field label="Amaç" wide>
                    <textarea
                      name="purpose"
                      defaultValue={event.purpose}
                      required
                      maxLength={5000}
                    />
                  </Field>
                  <Field label="Tarih">
                    <input
                      type="date"
                      name="date"
                      min={term.start}
                      max={term.end}
                      defaultValue={event.date}
                      required
                    />
                  </Field>
                  <Field label="Yer">
                    <input name="location" defaultValue={event.location} required maxLength={300} />
                  </Field>
                  <Field label="Yapılacak işler" wide>
                    <textarea
                      name="workPlan"
                      defaultValue={event.workPlan}
                      required
                      maxLength={5000}
                    />
                  </Field>
                  <Field label="Beklenen katılım">
                    <input
                      type="number"
                      name="expected"
                      min="0"
                      max="100000"
                      defaultValue={event.expected}
                      required
                    />
                  </Field>
                  <Field label="Durum">
                    <select name="status" defaultValue={event.status}>
                      <option value="proposed">Öneri</option>
                      <option value="planned" disabled={!event.executor}>
                        Planlandı
                      </option>
                    </select>
                  </Field>
                  <Field label="Gerçekleşen işler" wide>
                    <textarea
                      name="performedWork"
                      defaultValue={event.performedWork}
                      maxLength={5000}
                      placeholder="Etkinlik sonunda neler yapıldığını kaydedin."
                    />
                  </Field>
                  <div className="wide">
                    <button className="button" type="submit">
                      Planı kaydet
                    </button>
                  </div>
                </form>
              ) : (
                <div className="plan-text">
                  <h3>Amaç</h3>
                  <p>{event.purpose || 'Henüz yazılmadı.'}</p>
                  <h3>Yapılacak işler</h3>
                  <p>{event.workPlan || 'Yürütücü planı hazırladığında burada görünecek.'}</p>
                  <div className="mini-stats">
                    <div>
                      <small>Beklenen katılım</small>
                      <strong>{event.expected} kişi</strong>
                    </div>
                    <div>
                      <small>Yürütücü</small>
                      <strong>
                        {data.members.find((m) => m.id === event.executor)?.name ??
                          'Henüz atanmadı'}
                      </strong>
                    </div>
                  </div>
                  {event.performedWork && (
                    <>
                      <h3>Gerçekleşen işler</h3>
                      <p>{event.performedWork}</p>
                    </>
                  )}
                </div>
              )}
            </section>
            <section className="card">
              <div className="section-title">
                <h2>Görev paylaşımı</h2>
                <span className="count">{tasks.length}</span>
              </div>
              {tasks.length ? (
                tasks.map((t) => <TaskRow key={t.id} task={t} ws={ws} />)
              ) : (
                <Empty title="Henüz görev atanmadı">
                  Kolaylaştırıcı veya yardımcıları kişilere sorumluluk atayabilir.
                </Empty>
              )}
              {coordinator && open && (
                <form
                  className="form-grid separated"
                  onSubmit={async (e) => {
                    const form = e.currentTarget;
                    const f = formValues(e);
                    if (
                      await run(
                        () =>
                          store.add(term.id, 'tasks', {
                            id: uid(),
                            eventId: event.id,
                            assignee: value(f, 'assignee'),
                            description: value(f, 'description'),
                            status: 'assigned',
                            completion: '',
                            createdBy: account.id,
                            createdAt: now(),
                            completedAt: '',
                            history: [],
                          }),
                        'Görev atandı.',
                      )
                    )
                      form.reset();
                  }}
                >
                  <Field label="Sorumlu">
                    <select name="assignee" required defaultValue="">
                      <option value="" disabled>
                        Üye seçin
                      </option>
                      {data.members
                        .filter((m) => m.active && m.role !== 'branch')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} · {roles[m.role]}
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Yapılacak iş">
                    <input
                      name="description"
                      required
                      maxLength={160}
                      placeholder="Somut bir görev yazın"
                    />
                  </Field>
                  <div className="wide">
                    <button className="button secondary">Görev ata</button>
                  </div>
                </form>
              )}
            </section>
            {
              <section className="card">
                <h2>Çalışma güncellemeleri</h2>
                {board && open && (
                  <form
                    className="inline-form update-form"
                    onSubmit={async (e) => {
                      const form = e.currentTarget;
                      const f = formValues(e);
                      if (
                        await run(
                          () =>
                            store.add(term.id, 'updates', {
                              id: uid(),
                              eventId: event.id,
                              author: account.id,
                              body: value(f, 'body'),
                              createdAt: now(),
                            }),
                          'Güncelleme eklendi.',
                        )
                      )
                        form.reset();
                    }}
                  >
                    <textarea
                      name="body"
                      aria-label="Çalışma güncellemesi"
                      placeholder="Bu etkinlik için neler yaptınız?"
                      required
                      maxLength={3000}
                    />
                    <button className="button" aria-label="Güncellemeyi paylaş">
                      <Send size={18} />
                    </button>
                  </form>
                )}
                {updates.map((u) => (
                  <article className="update" key={u.id}>
                    <div className="avatar small">
                      {data.members.find((m) => m.id === u.author)?.name[0] ?? '?'}
                    </div>
                    <div>
                      <strong>
                        {data.members.find((m) => m.id === u.author)?.name ?? u.author}
                      </strong>
                      <small>{new Date(u.createdAt).toLocaleString('tr-TR')}</small>
                      <p>{u.body}</p>
                      {canErase && (
                        <button
                          className="text-button"
                          onClick={() => {
                            if (
                              window.prompt(
                                'Bu güncelleme kalıcı olarak silinecek ve geri alınamaz. Onaylamak için SİL yazın.',
                              ) === 'SİL'
                            )
                              void run(
                                () => store.removeUpdate(term.id, u.id),
                                'Çalışma güncellemesi silindi.',
                              );
                          }}
                        >
                          <Trash2 size={14} /> Sil
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            }
          </div>
          <aside className="stack">
            <section className="card accent-card">
              <span className="eyebrow">ORTAK ÇALIŞMA</span>
              <h2>Her katkı kayıtlı.</h2>
              <p>Atanan iş, yapılan iş ve sorumlusu aynı etkinlikte bir araya gelir.</p>
              <div className="progress">
                <span
                  style={{
                    width: `${tasks.length ? (tasks.filter((t) => t.status === 'completed').length / tasks.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <small>
                {tasks.filter((t) => t.status === 'completed').length} / {tasks.length} görev
                tamamlandı
              </small>
            </section>
            {coordinator && open && (
              <section className="card">
                <h2>Yürütücü atama</h2>
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    const f = formValues(e);
                    await run(
                      () =>
                        store.patch(term.id, 'events', event.id, {
                          executor: value(f, 'executor'),
                        }),
                      'Yürütücü atandı.',
                    );
                  }}
                >
                  <Field label="Tek etkinlik yürütücüsü">
                    <select name="executor" defaultValue={event.executor} required>
                      <option value="" disabled>
                        Üye seçin
                      </option>
                      {data.members
                        .filter((m) => m.active && m.role !== 'branch')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                  <button className="button secondary">Yürütücüyü kaydet</button>
                </form>
              </section>
            )}
            {planner && open && (
              <section className="card">
                <h2>Etkinliği kapat</h2>
                <p className="muted">
                  Plan, gerçekleşen işler ve tüm bursiyerlerin katılımı tamamlanmalıdır. Kapanan
                  etkinlik salt okunur olur; yazman raporu düzenleyebilir.
                </p>
                <p>
                  <strong>
                    {event.markedCount} / {term.scholarCount}
                  </strong>{' '}
                  katılım işlendi.
                </p>
                <button
                  className="button"
                  disabled={
                    busy ||
                    event.status !== 'planned' ||
                    event.markedCount !== term.scholarCount ||
                    !event.performedWork.trim()
                  }
                  onClick={() => {
                    if (
                      window.confirm(
                        'Etkinlik kapatılacak ve plan, görevler, katılım ile bütçe salt okunur olacak. Devam edilsin mi?',
                      )
                    )
                      void run(() => store.close(term.id, event.id), 'Etkinlik kapatıldı.');
                  }}
                >
                  Etkinliği kapat
                </button>
              </section>
            )}
          </aside>
        </div>
      )}
      {tab === 'attendance' && (
        <section className="card">
          <div className="section-title">
            <div>
              <h2>Katılım listesi</h2>
              <p className="muted">
                {event.markedCount} / {term.scholarCount} kişi işaretlendi · {event.presentCount}{' '}
                kişi katıldı
              </p>
            </div>
            <input
              className="search"
              aria-label="Bursiyer ara"
              placeholder="Numara ara…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {event.status === 'proposed' && (
            <div className="notice">
              Yoklama için önce yürütücü atanmalı ve etkinlik planlanmalıdır.
            </div>
          )}
          {data.scholars.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bursiyer numarası</th>
                    <th>Katılım</th>
                  </tr>
                </thead>
                <tbody>
                  {data.scholars
                    .filter((s) =>
                      s.code.toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR')),
                    )
                    .map((s) => {
                      const mark = marks.find((a) => a.scholarId === s.id);
                      return (
                        <tr key={s.id}>
                          <td>
                            <strong>{s.code}</strong>
                          </td>
                          <td>
                            <div
                              className="attendance-controls"
                              role="group"
                              aria-label={`${s.code} katılımı`}
                            >
                              {(['Katıldı', 'Katılmadı'] as const).map((v) => (
                                <button
                                  key={v}
                                  className={
                                    mark?.value === v
                                      ? `marked ${v === 'Katıldı' ? 'yes' : 'no'}`
                                      : ''
                                  }
                                  aria-pressed={mark?.value === v}
                                  disabled={!board || !open || event.status !== 'planned' || busy}
                                  onClick={() => {
                                    void run(
                                      () => store.mark(term.id, event.id, s.id, v, account.id),
                                      'Katılım kaydedildi.',
                                    );
                                  }}
                                >
                                  {v}
                                </button>
                              ))}
                              {!mark && <small>Henüz işaretlenmedi</small>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="Bursiyer listesi henüz yüklenmedi">
              Yönetici, Bursiyerler ekranından dönem listesini yüklemeli.
            </Empty>
          )}
          {changes.length > 0 && (
            <div className="separated">
              <h3>Yoklama değişiklik geçmişi</h3>
              <ul className="plain-list" aria-label="Yoklama değişiklik geçmişi">
                {changes.map((l) => (
                  <li key={l.id}>
                    <small>
                      {new Date(l.at).toLocaleString('tr-TR')} ·{' '}
                      {data.members.find((m) => m.id === l.author)?.name ?? l.author}:{' '}
                      <strong>
                        {data.scholars.find((s) => s.id === l.scholarId)?.code ?? 'silinmiş kayıt'}
                      </strong>{' '}
                      {l.from} → {l.to}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {tab === 'budget' && (
        <section className="card narrow">
          <h2>Etkinlik bütçesi</h2>
          <div className="mini-stats">
            <div>
              <small>Planlanan</small>
              <strong>{money(event.plannedBudget)}</strong>
            </div>
            <div>
              <small>Gerçekleşen</small>
              <strong>{money(event.actualBudget)}</strong>
            </div>
          </div>
          {role === 'treasurer' && active ? (
            <form
              className="form-grid"
              onSubmit={async (e) => {
                const f = formValues(e);
                await run(
                  () =>
                    store.patch(term.id, 'events', event.id, {
                      ...(open ? { plannedBudget: numeric(f, 'plannedBudget') } : {}),
                      actualBudget: numeric(f, 'actualBudget'),
                      budgetNote: value(f, 'budgetNote'),
                    }),
                  'Bütçe kaydedildi.',
                );
              }}
            >
              {!open && (
                <div className="notice" style={{ gridColumn: '1 / -1' }}>
                  Etkinlik kapandı. Gerçekleşen bütçe ve açıklama dönem arşivlenene kadar
                  düzeltilebilir; planlanan bütçe değişmez.
                </div>
              )}
              <Field label="Planlanan bütçe (₺)">
                <input
                  type="number"
                  name="plannedBudget"
                  min="0"
                  max="100000000"
                  step="0.01"
                  defaultValue={event.plannedBudget}
                  disabled={!open}
                  required
                />
              </Field>
              <Field label="Gerçekleşen bütçe (₺)">
                <input
                  type="number"
                  name="actualBudget"
                  min="0"
                  max="100000000"
                  step="0.01"
                  defaultValue={event.actualBudget}
                  required
                />
              </Field>
              <Field label="Bütçe açıklaması" wide>
                <textarea name="budgetNote" maxLength={5000} defaultValue={event.budgetNote} />
              </Field>
              <button className="button">Bütçeyi kaydet</button>
            </form>
          ) : (
            <p>{event.budgetNote || 'Bütçe açıklaması bulunmuyor.'}</p>
          )}
        </section>
      )}
      {tab === 'report' && (
        <div className="stack">
          {role === 'secretary' && active && (
            <section className="card no-print">
              <h2>Ortak rapor şablonunu doldur</h2>
              <form
                className="form-grid"
                onSubmit={async (e) => {
                  const f = formValues(e);
                  const row = {
                    id: event.id,
                    eventId: event.id,
                    author: account.id,
                    outcomes: value(f, 'outcomes'),
                    evaluation: value(f, 'evaluation'),
                    updatedAt: now(),
                  };
                  await run(
                    () =>
                      report
                        ? store.patch(term.id, 'reports', report.id, row)
                        : store.add(term.id, 'reports', row),
                    'Etkinlik raporu kaydedildi.',
                  );
                }}
              >
                <Field label="Sonuçlar ve kazanımlar" wide>
                  <textarea
                    name="outcomes"
                    required
                    maxLength={5000}
                    defaultValue={report?.outcomes}
                  />
                </Field>
                <Field label="Değerlendirme ve sonraki adımlar" wide>
                  <textarea name="evaluation" maxLength={5000} defaultValue={report?.evaluation} />
                </Field>
                <button className="button">Raporu kaydet</button>
              </form>
            </section>
          )}
          {report ? (
            <>
              <div className="row-between no-print">
                <p className="muted">
                  Şablondaki etkinlik, görev, katılım ve bütçe bilgileri kayıtlardan alınır.
                </p>
                <button className="button secondary" onClick={() => window.print()}>
                  <Printer size={17} /> Yazdır / PDF
                </button>
              </div>
              <article className="card report-sheet" id="print-report">
                <header>
                  <span className="eyebrow">ÇYDD PENDİK GENÇLİK BİRİMİ</span>
                  <h1>Etkinlik raporu</h1>
                  <p>{term.name}</p>
                </header>
                <h2>{event.title}</h2>
                <p>
                  <strong>Tarih:</strong> {formatDate(event.date)} · <strong>Yer:</strong>{' '}
                  {event.location}
                </p>
                <p>
                  <strong>Yürütücü:</strong>{' '}
                  {data.members.find((m) => m.id === event.executor)?.name ?? 'Atanmadı'} ·{' '}
                  <strong>Durum:</strong>{' '}
                  {event.status === 'closed' ? 'Kapalı' : 'Taslak / etkinlik açık'}
                </p>
                <h3>1. Amaç ve plan</h3>
                <p>{event.purpose}</p>
                <p>{event.workPlan}</p>
                <h3>2. Gerçekleşen işler ve sorumluluklar</h3>
                <p>{event.performedWork || 'Henüz tamamlanmadı.'}</p>
                <ul>
                  {tasks.map((t) => (
                    <li key={t.id}>
                      {data.members.find((m) => m.id === t.assignee)?.name}: {t.description} —{' '}
                      {t.status === 'completed' ? t.completion : 'Tamamlanmadı'}
                    </li>
                  ))}
                </ul>
                <h3>3. Katılım</h3>
                <p>
                  Beklenen: {event.expected} · Katıldı: {event.presentCount} · Katılmadı:{' '}
                  {event.markedCount - event.presentCount} · İşaretlenmemiş:{' '}
                  {term.scholarCount - event.markedCount}
                </p>
                {
                  <p>
                    <strong>Katılan bursiyer numaraları:</strong>{' '}
                    {marks
                      .filter((a) => a.value === 'Katıldı')
                      .map((a) => data.scholars.find((s) => s.id === a.scholarId)?.code)
                      .join(', ') || 'Kayıt yok.'}
                  </p>
                }
                <h3>4. Bütçe</h3>
                <p>
                  Planlanan: {money(event.plannedBudget)} · Gerçekleşen: {money(event.actualBudget)}
                </p>
                <p>{event.budgetNote}</p>
                <h3>5. Sonuçlar ve kazanımlar</h3>
                <p>{report.outcomes}</p>
                <h3>6. Değerlendirme ve sonraki adımlar</h3>
                <p>{report.evaluation || 'Ek değerlendirme yok.'}</p>
                <footer>
                  Hazırlayan: {data.members.find((m) => m.id === report.author)?.name} · Son
                  düzenleme: {new Date(report.updatedAt).toLocaleString('tr-TR')}
                  <br />
                  Bu rapor, derneğin resmî karar, onay ve kayıt sorumluluklarının yerine geçmez.
                </footer>
              </article>
            </>
          ) : (
            <Empty title="Rapor henüz hazırlanmadı">
              Yazman, ortak rapor şablonunu bu ekrandan doldurabilir.
            </Empty>
          )}
        </div>
      )}
    </div>
  );
}
