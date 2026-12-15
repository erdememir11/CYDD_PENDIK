import { useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  Users,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  RefreshCw,
  ArrowRight,
  Menu,
  X,
  Leaf,
  LockKeyhole,
  BookText,
  CalendarCheck,
  ClipboardList,
  UsersRound,
  Wallet,
  PiggyBank,
} from 'lucide-react';
import { Decisions } from './Decisions';
import { auth, authReady, configured, demoEnabled } from './firebase';
import { Store } from './store';
import {
  roles,
  emptyData,
  fieldErrorsOf,
  eventDefaults,
  eventSchema,
  formatDate,
  isBoard,
  money,
  now,
  summary,
  termSchema,
  uid,
  type Account,
  type Event,
  type PeriodData,
  type Term,
} from './domain';
import { demoRoles } from './demo';
import { Administration, Scholars } from './Administration';
import { EventDetail, TaskRow } from './EventDetail';
import {
  Badge,
  Empty,
  Field,
  FieldErrors,
  Modal,
  Skeleton,
  Stat,
  formValues,
  numeric,
  value,
  type Workspace,
} from './ui';

function errorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code?.includes('permission-denied'))
    return 'Bu işlem için yetkiniz yok veya kayıt artık yazmaya kapalı. Sayfayı yenileyip dönem rolünüzü kontrol edin.';
  if (code?.startsWith('auth/'))
    return code.includes('too-many-requests')
      ? 'Çok fazla deneme yapıldı. Bir süre sonra tekrar deneyin.'
      : 'Giriş işlemi tamamlanamadı. E-posta, şifre ve hesap erişiminizi kontrol edin.';
  if (code?.includes('unavailable') || code?.includes('network'))
    return 'Bağlantı kurulamadı. İnternet bağlantısını kontrol edip tekrar deneyin.';
  if ((error as { name?: string })?.name === 'ZodError')
    return 'Alanlar veya yedek biçimi geçersiz. Zorunlu alanları, tarihleri ve dosya sürümünü kontrol edin.';
  return error instanceof Error ? error.message : 'İşlem tamamlanamadı.';
}

function Login({ startDemo }: { startDemo: () => void }) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <main className="login-page">
      <div className="login-story">
        <div className="wordmark">
          <strong>
            ÇYDD <em>Pendik</em>
          </strong>
          <span>GENÇLİK BİRİMİ</span>
        </div>
        <div>
          <span className="eyebrow">ORTAK ÇALIŞMA ALANI</span>
          <h1>
            Birlikte düşün.
            <br />
            Birlikte üret.
          </h1>
          <p>Bir fikrin etkinliğe, bir görevin katkıya dönüştüğü ortak çalışma alanımız.</p>
        </div>
        <div>
          <span className="slogan">Çağdaş Türkiye’nin Gelecek Güvencesi</span>
          <small>Çağdaş Yaşamı Destekleme Derneği · Pendik</small>
        </div>
      </div>
      <div className="login-form">
        <span className="login-icon">
          <LockKeyhole size={25} />
        </span>
        <h2>Çalışma alanına giriş</h2>
        <p className="muted">Yürütme kurulu üyeleri ve GBSŞYKÜ için.</p>
        {configured ? (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setMessage('');
              try {
                await authReady;
                await signInWithEmailAndPassword(auth!, email, password);
              } catch (err) {
                setMessage(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="E-posta">
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            <Field label="Şifre">
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </Field>
            <button className="button" disabled={busy}>
              Giriş yap <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="text-button"
              disabled={busy || !email}
              onClick={async () => {
                setBusy(true);
                try {
                  await authReady;
                  await sendPasswordResetEmail(auth!, email);
                  setMessage(
                    'Bu e-posta için uygun bir hesap varsa şifre belirleme bağlantısı gönderildi. Gelen kutusu ve spam klasörünü kontrol edin.',
                  );
                } catch {
                  setMessage('İşlem tamamlanamadı. E-posta adresini ve bağlantınızı kontrol edin.');
                } finally {
                  setBusy(false);
                }
              }}
            >
              Şifremi belirle / sıfırla
            </button>
          </form>
        ) : (
          <div className="notice">
            Firebase bağlantısı henüz kurulmadı. Gerçek kullanım için README.md içindeki kurulum
            adımlarını tamamlayın.
          </div>
        )}
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        {demoEnabled && (
          <div className="separated stack">
            <button className="button secondary" onClick={startDemo}>
              Örnek uygulamayı aç <ArrowRight size={17} />
            </button>
            <small>
              Yalnızca bu tarayıcıda saklanan sentetik verilerle deneyin. Gerçek bursiyer verisi
              girmeyin.
            </small>
          </div>
        )}
        <p className="login-note">
          Hesabınızı yetkili yönetici oluşturur. Bursiyerler uygulamaya giriş yapmaz.
        </p>
      </div>
    </main>
  );
}

function EventCard({ event, open }: { event: Event; open: () => void }) {
  return (
    <button className="event-card" onClick={open}>
      <div className="date-tile">
        <strong>{event.date.slice(8)}</strong>
        <span>
          {new Date(`${event.date}T12:00:00`).toLocaleDateString('tr-TR', { month: 'short' })}
        </span>
      </div>
      <div className="grow">
        <div className="row-between">
          <Badge value={event.status} />
          <ArrowUpRight size={18} />
        </div>
        <h3>{event.title}</h3>
        <p>{event.location || 'Yer henüz belirlenmedi'}</p>
        <small>{event.expected} kişi bekleniyor</small>
      </div>
    </button>
  );
}

function Calendar({
  events,
  month,
  setMonth,
  open,
}: {
  events: Event[];
  month: string;
  setMonth: (m: string) => void;
  open: (id: string) => void;
}) {
  const [year, monthNumber] = month.split('-').map(Number);
  const offset = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7;
  const days = new Date(year, monthNumber, 0).getDate();
  const move = (delta: number) => {
    const date = new Date(year, monthNumber - 1 + delta, 1);
    setMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  };
  return (
    <section className="card calendar-card">
      <div className="section-title">
        <h2>
          {new Date(year, monthNumber - 1, 1).toLocaleDateString('tr-TR', {
            month: 'long',
            year: 'numeric',
          })}
        </h2>
        <div className="button-row">
          <button className="icon-button" onClick={() => move(-1)} aria-label="Önceki ay">
            <ChevronLeft size={20} />
          </button>
          <input
            type="month"
            aria-label="Takvim ayı"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
          <button className="icon-button" onClick={() => move(1)} aria-label="Sonraki ay">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => (
          <div className="calendar-weekday" key={d}>
            {d}
          </div>
        ))}
        {Array.from({ length: offset + days }, (_, i) => {
          const day = i - offset + 1;
          const date = `${month}-${String(day).padStart(2, '0')}`;
          return (
            <div
              className={`calendar-day ${day < 1 ? 'outside' : ''} ${date === new Date().toLocaleDateString('en-CA') ? 'today' : ''}`}
              key={i}
            >
              {day > 0 && (
                <>
                  <span className="day-number">{day}</span>
                  {events
                    .filter((e) => e.date === date)
                    .map((e) => (
                      <button
                        className={`calendar-event ${e.status}`}
                        key={e.id}
                        onClick={() => open(e.id)}
                      >
                        {e.title}
                      </button>
                    ))}
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="mobile-event-list">
        {events
          .filter((e) => e.month === month)
          .map((e) => (
            <EventCard key={e.id} event={e} open={() => open(e.id)} />
          ))}
      </div>
    </section>
  );
}

function PeriodSummary({ ws }: { ws: Workspace }) {
  const [month, setMonth] = useState('');
  const filtered = {
    ...ws.data,
    events: ws.data.events.filter((e) => !month || e.month === month),
  };
  filtered.tasks = ws.data.tasks.filter((t) => filtered.events.some((e) => e.id === t.eventId));
  const totals = summary(filtered);
  return (
    <div className="stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">KAYITLARDAN HESAPLANAN</div>
          <h1>Dönem özeti</h1>
          <p>Etkinlikler, katılım, bütçe ve görev sorumlulukları.</p>
        </div>
        <Field label="Ay filtresi (boş: tüm dönem)">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </Field>
      </div>
      <div className="stats">
        <Stat
          label="Yapılan etkinlik"
          icon={CalendarCheck}
          value={totals.closed}
          note={`${totals.events} toplam öneri ve etkinlik`}
        />
        <Stat
          label="Toplam katılım"
          icon={UsersRound}
          tone="sky"
          value={totals.present}
          note="Kişi-etkinlik toplamı; tekil kişi sayısı değil"
        />
        <Stat
          label="Planlanan bütçe"
          icon={PiggyBank}
          tone="amber"
          value={money(totals.plannedBudget)}
        />
        <Stat
          label="Gerçekleşen bütçe"
          icon={Wallet}
          tone="green"
          value={money(totals.actualBudget)}
        />
      </div>
      <section className="card">
        <h2>Kurulun görev dağılımı</h2>
        <p className="muted">
          Tamamlama açıklamaları etkinlik dosyalarında görünür. Sayılar tek başına resmî
          değerlendirme ya da karar oluşturmaz.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kurul üyesi</th>
                <th>Görevi</th>
                <th>Üstlendiği</th>
                <th>Tamamladığı</th>
                <th>Bekleyen</th>
              </tr>
            </thead>
            <tbody>
              {totals.members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong>{m.name}</strong>
                  </td>
                  <td>{roles[m.role]}</td>
                  <td>{m.assigned}</td>
                  <td>{m.completed}</td>
                  <td>{m.assigned - m.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <h2>Etkinlik dökümü</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Etkinlik</th>
                <th>Tarih</th>
                <th>Durum</th>
                <th>Katıldı / İşaretli</th>
                <th>Plan / Gerçekleşen</th>
              </tr>
            </thead>
            <tbody>
              {filtered.events.map((e) => (
                <tr key={e.id}>
                  <td>{e.title}</td>
                  <td>{formatDate(e.date)}</td>
                  <td>
                    <Badge value={e.status} />
                  </td>
                  <td>
                    {e.presentCount} / {e.markedCount}
                  </td>
                  <td>
                    {money(e.plannedBudget)} / {money(e.actualBudget)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [demo, setDemo] = useState(false),
    [userId, setUserId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(!!auth);
  const [store, setStore] = useState(() => new Store(false));
  const [account, setAccount] = useState<Account | null>(null),
    [accounts, setAccounts] = useState<Account[]>([]);
  const [terms, setTerms] = useState<Term[]>([]),
    [termId, setTermId] = useState('');
  const [data, setData] = useState<PeriodData>(emptyData());
  const [page, setPage] = useState('dashboard'),
    [eventId, setEventId] = useState('');
  const [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}),
    [success, setSuccess] = useState('');
  const [modal, setModal] = useState<'event' | 'term' | null>(null),
    [mobileMenu, setMobileMenu] = useState(false);
  const [month, setMonth] = useState(new Date().toLocaleDateString('en-CA').slice(0, 7));
  const term = terms.find((t) => t.id === termId);
  const membership = data.members.find((m) => m.id === userId && m.active);
  const role = membership?.role;
  const branch = role === 'branch' && !account?.admin;

  useEffect(() => {
    if (!auth || demo) {
      setAuthLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (user) => {
      setUserId(user?.uid ?? null);
      setAuthLoading(false);
    });
  }, [demo]);
  const refresh = useCallback(async () => {
    if (!userId) return;
    const actor = await store.account(userId);
    if (!actor?.active) {
      setAccount(null);
      setData(emptyData());
      setTerms([]);
      throw new Error(
        'Hesabınıza uygulama erişimi tanımlanmamış veya erişiminiz kapatılmış. Yöneticiniz UID ve dönem rolünüzü kontrol etmelidir.',
      );
    }
    const periods = (await store.terms(actor)).sort((a, b) => b.start.localeCompare(a.start));
    setAccount(actor);
    setTerms(periods);
    const selected =
      periods.find((t) => t.id === termId) ??
      periods.find((t) => t.status === 'active') ??
      periods[0];
    if (selected) {
      setData(await store.data(selected.id));
      if (selected.id !== termId) {
        setTermId(selected.id);
        setMonth(selected.start.slice(0, 7));
      }
    } else {
      setData(emptyData());
      setTermId('');
    }
    setAccounts(actor.admin ? await store.accounts() : []);
  }, [userId, termId, store]);
  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setAccount(null);
      setTerms([]);
      setData(emptyData());
      return;
    }
    setLoading(true);
    setError('');
    refresh()
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refresh, userId]);
  // Başka sayfaya veya pencereye geçince eski alan hataları gösterilmez.
  useEffect(() => setFieldErrors({}), [page, eventId, modal]);
  const run: Workspace['run'] = async (work, message) => {
    setBusy(true);
    setError('');
    setSuccess('');
    setFieldErrors({});
    try {
      await work();
      await refresh();
      if (message) setSuccess(message);
      return true;
    } catch (err) {
      const fields = fieldErrorsOf(err);
      setFieldErrors(fields);
      setError(
        Object.keys(fields).length
          ? 'Bazı alanlar hatalı. İşaretli alanların altındaki açıklamaya göre düzeltin.'
          : errorMessage(err),
      );
      return false;
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    if (!demo && auth) await signOut(auth);
    setUserId(null);
    setDemo(false);
    setStore(new Store(false));
    setTermId('');
    setEventId('');
    setPage('dashboard');
    setError('');
  };
  const navigate = (p: string) => {
    setPage(p);
    setEventId('');
    setMobileMenu(false);
  };
  const openEvent = (id: string) => {
    setEventId(id);
    setPage('calendar');
  };
  const selectedEvent = data.events.find((e) => e.id === eventId);
  const totals = summary(data);
  const ws: Workspace | null =
    account && term ? { account, term, data, role, store, run, busy } : null;
  if (authLoading)
    return (
      <main className="loading">
        <Skeleton label="Oturum kontrol ediliyor…" />
      </main>
    );
  if (!userId)
    return (
      <Login
        startDemo={() => {
          setStore(new Store(true));
          setDemo(true);
          setUserId('demo-admin');
          setMonth('2026-09');
        }}
      />
    );
  if (!account)
    return (
      <main className="loading">
        <h1>ÇYDD Pendik</h1>
        <p role="alert">{error || 'Hesap yetkileri yükleniyor…'}</p>
        <button className="button secondary" onClick={() => void logout()}>
          Giriş ekranına dön
        </button>
      </main>
    );
  const navigation = [
    { id: 'dashboard', label: 'Genel bakış', icon: LayoutDashboard },
    { id: 'calendar', label: 'Etkinlik takvimi', icon: CalendarDays },
    ...(!branch ? [{ id: 'tasks', label: 'Görevlerim', icon: ListChecks }] : []),
    { id: 'scholars', label: 'Bursiyerler', icon: Users },
    { id: 'decisions', label: 'Karar defteri', icon: BookText },
    { id: 'summary', label: 'Dönem özeti', icon: ChartNoAxesCombined },
    ...(account.admin ? [{ id: 'admin', label: 'Yönetim', icon: Settings }] : []),
  ];
  return (
    <FieldErrors.Provider value={fieldErrors}>
      <div className="app-shell">
        <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
          <div className="sidebar-brand">
            <div className="grow">
              <strong>
                ÇYDD <span>Pendik</span>
              </strong>
              <small>GENÇLİK BİRİMİ</small>
            </div>
            <button
              className="icon-button mobile-close"
              aria-label="Menüyü kapat"
              onClick={() => setMobileMenu(false)}
            >
              <X size={20} />
            </button>
          </div>
          <div className="sidebar-section">ÇALIŞMA ALANI</div>
          <nav aria-label="Ana menü">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-label={label}
                className={page === id ? 'active' : ''}
                onClick={() => navigate(id)}
              >
                <Icon size={19} />
                {label}
                {id === 'tasks' && (
                  <span className="nav-count">
                    {
                      data.tasks.filter((t) => t.assignee === userId && t.status === 'assigned')
                        .length
                    }
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="purpose-note">
              <Leaf size={20} />
              <p>
                Çağdaş bir gelecek için,
                <br />
                <strong>birlikte çalışıyoruz.</strong>
              </p>
            </div>
            <div className="profile">
              <div className="avatar">
                {account.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="grow">
                <strong>{account.name}</strong>
                <small>{role ? roles[role] : 'Uygulama yöneticisi'}</small>
              </div>
              <button className="icon-button" aria-label="Çıkış yap" onClick={() => void logout()}>
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="menu-scrim"
            aria-label="Menüyü kapat"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <div className="main-shell">
          <header className="topbar">
            <div className="button-row">
              <button
                className="icon-button mobile-menu"
                aria-label="Menüyü aç"
                onClick={() => setMobileMenu(true)}
              >
                <Menu size={23} />
              </button>
              <span className="breadcrumb">
                Pendik Şubesi <span>/</span> {navigation.find((n) => n.id === page)?.label}
              </span>
            </div>
            <div className="button-row">
              <select
                aria-label="Dönem seçin"
                value={termId}
                disabled={loading || busy}
                onChange={(e) => {
                  setData(emptyData());
                  setTermId(e.target.value);
                  setEventId('');
                  setPage('dashboard');
                }}
              >
                <option value="" disabled>
                  Dönem seçin
                </option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.status !== 'active'
                      ? ` (${t.status === 'archived' ? 'Arşiv' : 'Eksik aktarım'})`
                      : ''}
                  </option>
                ))}
              </select>
              {account.admin && (
                <button className="text-button new-term" onClick={() => setModal('term')}>
                  <Plus size={16} /> Yeni dönem
                </button>
              )}
              <button
                className="icon-button"
                aria-label="Verileri yenile"
                disabled={busy || loading}
                onClick={() =>
                  void run(async () => {
                    store.clearCache();
                  }, 'Veriler güncellendi.')
                }
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </header>
          {demo && (
            <div className="demo-banner">
              <span>
                <strong>ÖRNEK ORTAM</strong> · Veriler bu tarayıcıda saklanır.
              </span>
              <div className="button-row">
                <label>
                  Rolü dene{' '}
                  <select
                    aria-label="Demo rolü"
                    value={userId}
                    onChange={(e) => {
                      setUserId(e.target.value);
                      setPage('dashboard');
                      setEventId('');
                    }}
                  >
                    {demoRoles.map((m) => (
                      <option value={m.id} key={m.id}>
                        {roles[m.role]}
                        {m.id === 'demo-admin' ? ' + Yönetici' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="text-button"
                  onClick={() => {
                    if (window.confirm('Yalnızca yerel örnek kayıtlar sıfırlansın mı?')) {
                      store.resetDemo();
                      setTermId('');
                      void run(async () => {}, 'Örnek veriler sıfırlandı.');
                    }
                  }}
                >
                  Örneği sıfırla
                </button>
              </div>
            </div>
          )}
          <main className="content">
            {error && (
              <div className="error-box feedback" role="alert">
                {error}
                <button
                  className="icon-button"
                  aria-label="Hata mesajını kapat"
                  onClick={() => setError('')}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {success && (
              <div className="success-box feedback" role="status">
                {success}
                <button
                  className="icon-button"
                  aria-label="Bilgi mesajını kapat"
                  onClick={() => setSuccess('')}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {busy && (
              <div className="saving" role="status">
                İşlem sürüyor…
              </div>
            )}
            {term?.status === 'archived' && (
              <div className="notice no-print">
                Arşiv dönemindesiniz. Etkinlik kayıtları salt okunurdur.
              </div>
            )}
            {loading ? (
              <Skeleton label="Dönem kayıtları yükleniyor…" />
            ) : !ws ? (
              <Empty title="Henüz dönem tanımlanmadı">
                {account.admin
                  ? 'Üstteki Yeni dönem düğmesiyle ilk dönemi açın.'
                  : 'Yöneticinizin dönem rolünüzü tanımlaması gerekiyor.'}
              </Empty>
            ) : term?.status === 'restoring' && page !== 'admin' ? (
              <Empty title="Yedek aktarımı tamamlanmamış">
                Yönetim ekranından asıl yedeği yeni bir arşive geri yükleyin.
              </Empty>
            ) : (
              <fieldset className="workspace" disabled={busy}>
                {selectedEvent ? (
                  <EventDetail
                    key={`${termId}-${selectedEvent.id}`}
                    event={selectedEvent}
                    ws={ws}
                    back={() => setEventId('')}
                  />
                ) : (
                  <>
                    {page === 'dashboard' && (
                      <div className="stack">
                        <div className="page-heading">
                          <div>
                            <div className="eyebrow">{term?.name.toLocaleUpperCase('tr-TR')}</div>
                            <h1>Merhaba, {account.name.split(' ')[0]}.</h1>
                            <p>Fikirlerimiz, sorumluluklarımız ve birlikte yaptıklarımız.</p>
                          </div>
                          {isBoard(role) && term?.status === 'active' && (
                            <button className="button" onClick={() => setModal('event')}>
                              <Plus size={18} /> Etkinlik öner
                            </button>
                          )}
                        </div>
                        <div className="stats">
                          <Stat
                            label="Dönemdeki etkinlik"
                            icon={CalendarCheck}
                            value={totals.events}
                            note={`${totals.closed} etkinlik tamamlandı`}
                          />
                          <Stat
                            label="Bekleyen görev"
                            icon={ClipboardList}
                            tone="amber"
                            value={data.tasks.filter((t) => t.status === 'assigned').length}
                            note="Kurulun üstlendiği açık işler"
                          />
                          <Stat
                            label="Toplam katılım"
                            icon={UsersRound}
                            tone="sky"
                            value={totals.present}
                            note="Etkinliklerdeki kişi-katılım toplamı"
                          />
                          <Stat
                            label="Gerçekleşen bütçe"
                            icon={Wallet}
                            tone="green"
                            value={money(totals.actualBudget)}
                            note={`${money(totals.plannedBudget)} planlandı`}
                          />
                        </div>
                        <div className="dashboard-columns">
                          <div className="stack">
                            <section>
                              <div className="section-title">
                                <h2>Takvimde bu ay</h2>
                                <button
                                  className="text-button"
                                  onClick={() => navigate('calendar')}
                                >
                                  Takvime git <ArrowRight size={16} />
                                </button>
                              </div>
                              <div className="event-cards">
                                {data.events.filter((e) => e.month === month).length ? (
                                  data.events
                                    .filter((e) => e.month === month)
                                    .sort((a, b) => a.date.localeCompare(b.date))
                                    .map((e) => (
                                      <EventCard
                                        key={e.id}
                                        event={e}
                                        open={() => openEvent(e.id)}
                                      />
                                    ))
                                ) : (
                                  <div className="card">
                                    <Empty title="Bu ay için etkinlik yok">
                                      Takvimden farklı bir ay seçebilir veya yeni bir öneri
                                      ekleyebilirsiniz.
                                    </Empty>
                                  </div>
                                )}
                              </div>
                            </section>
                            <section className="card">
                              <div className="section-title">
                                <h2>{branch ? 'Kurulun açık görevleri' : 'Sıradaki görevlerin'}</h2>
                                <ListChecks size={20} />
                              </div>
                              {data.tasks.filter(
                                (t) => t.status === 'assigned' && (branch || t.assignee === userId),
                              ).length ? (
                                data.tasks
                                  .filter(
                                    (t) =>
                                      t.status === 'assigned' && (branch || t.assignee === userId),
                                  )
                                  .slice(0, 5)
                                  .map((t) => (
                                    <TaskRow
                                      key={t.id}
                                      task={t}
                                      ws={ws}
                                      openEvent={() => openEvent(t.eventId)}
                                    />
                                  ))
                              ) : (
                                <Empty title="Bekleyen göreviniz yok">
                                  Size atanan sorumlulukları burada takip edebilirsiniz.
                                </Empty>
                              )}
                            </section>
                          </div>
                          <aside className="stack">
                            <section className="card accent-card">
                              <span className="eyebrow">BİRLİKTE BAŞARIYORUZ</span>
                              <h2>
                                Küçük katkılar.
                                <br />
                                Ortak bir gelecek.
                              </h2>
                              <p>
                                Her görev, gençlik biriminin çalışmalarını bir adım ileri taşır.
                              </p>
                              <div className="progress">
                                <span
                                  style={{
                                    width: `${data.tasks.length ? (data.tasks.filter((t) => t.status === 'completed').length / data.tasks.length) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                              <small>
                                {data.tasks.filter((t) => t.status === 'completed').length} /{' '}
                                {data.tasks.length} görev tamamlandı
                              </small>
                            </section>
                            <section className="card">
                              <h2>Dönem kurulu</h2>
                              <div className="member-list">
                                {data.members
                                  .filter((m) => m.active)
                                  .map((m) => (
                                    <div key={m.id}>
                                      <div className="avatar small">{m.name[0]}</div>
                                      <div>
                                        <strong>{m.name}</strong>
                                        <small>{roles[m.role]}</small>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </section>
                          </aside>
                        </div>
                      </div>
                    )}
                    {page === 'calendar' && (
                      <div className="stack">
                        <div className="page-heading">
                          <div>
                            <div className="eyebrow">FİKİRDEN ETKİNLİĞE</div>
                            <h1>Etkinlik takvimi</h1>
                            <p>Ayrıntıları görmek için takvimde bir etkinlik seçin.</p>
                          </div>
                          {isBoard(role) && term?.status === 'active' && (
                            <button className="button" onClick={() => setModal('event')}>
                              <Plus size={18} /> Etkinlik öner
                            </button>
                          )}
                        </div>
                        <Calendar
                          events={data.events}
                          month={month}
                          setMonth={setMonth}
                          open={openEvent}
                        />
                      </div>
                    )}
                    {page === 'tasks' && !branch && (
                      <div className="stack">
                        <div className="page-heading">
                          <div>
                            <div className="eyebrow">KİŞİSEL SORUMLULUKLAR</div>
                            <h1>Görevlerim</h1>
                            <p>Tamamladığınızda ne yaptığınızı kısa bir açıklamayla kaydedin.</p>
                          </div>
                        </div>
                        <section className="card">
                          {data.tasks.filter((t) => t.assignee === userId).length ? (
                            data.tasks
                              .filter((t) => t.assignee === userId)
                              .map((t) => (
                                <TaskRow
                                  key={t.id}
                                  task={t}
                                  ws={ws}
                                  openEvent={() => openEvent(t.eventId)}
                                />
                              ))
                          ) : (
                            <Empty title="Henüz görev atanmadı">
                              Kolaylaştırıcının size verdiği işler burada görünecek.
                            </Empty>
                          )}
                        </section>
                      </div>
                    )}
                    {page === 'scholars' && <Scholars key={termId} ws={ws} />}
                    {page === 'decisions' && <Decisions key={termId} ws={ws} />}
                    {page === 'summary' && <PeriodSummary key={termId} ws={ws} />}
                    {page === 'admin' && account.admin && (
                      <Administration key={termId} ws={ws} accounts={accounts} />
                    )}
                  </>
                )}
              </fieldset>
            )}
          </main>
          <footer className="app-footer">
            ÇYDD Pendik Gençlik Birimi{' '}
            <span>Bu uygulama resmî karar, onay ve kayıt süreçlerinin yerine geçmez.</span>
          </footer>
        </div>
        {modal === 'term' && account.admin && (
          <Modal title="Yeni dönem aç" close={() => !busy && setModal(null)}>
            <form
              className="form-grid"
              onSubmit={async (e) => {
                const f = formValues(e);
                const t: Term = {
                  id: uid(),
                  name: value(f, 'name'),
                  start: value(f, 'start'),
                  end: value(f, 'end'),
                  status: 'active',
                  scholarCount: 0,
                  rosterLocked: false,
                  lastScholar: '',
                  createdAt: now(),
                };
                if (
                  await run(async () => {
                    termSchema.parse(t);
                    await store.createTerm(t);
                  }, 'Yeni dönem açıldı. Kurul rollerini ve bursiyer listesini tanımlayın.')
                ) {
                  setTermId(t.id);
                  setPage('admin');
                  setModal(null);
                }
              }}
            >
              <Field label="Dönem adı" wide>
                <input name="name" placeholder="2026–2027 Dönemi" required maxLength={160} />
              </Field>
              <Field label="Başlangıç">
                <input type="date" name="start" required />
              </Field>
              <Field label="Bitiş">
                <input type="date" name="end" required />
              </Field>
              <p className="muted wide">
                Yeni dönem açmak önceki dönemi otomatik kapatmaz. Dönem devrinde eski dönemi Yönetim
                ekranından arşivleyin.
              </p>
              <button disabled={busy} className="button">
                Dönemi oluştur
              </button>
            </form>
          </Modal>
        )}
        {modal === 'event' && term && isBoard(role) && (
          <Modal title="Bir etkinlik öner" close={() => !busy && setModal(null)}>
            <form
              className="form-grid"
              onSubmit={async (e) => {
                const f = formValues(e);
                const event = {
                  ...eventDefaults(account.id, value(f, 'date')),
                  title: value(f, 'title'),
                  purpose: value(f, 'purpose'),
                  location: value(f, 'location'),
                  expected: numeric(f, 'expected'),
                };
                if (
                  await run(async () => {
                    eventSchema.parse(event);
                    await store.add(term.id, 'events', event);
                  }, 'Etkinlik önerisi eklendi.')
                ) {
                  setModal(null);
                  openEvent(event.id);
                }
              }}
            >
              <Field label="Etkinlik adı" wide>
                <input
                  name="title"
                  required
                  maxLength={160}
                  placeholder="Birlikte ne yapmak istersiniz?"
                />
              </Field>
              <Field label="Etkinliğin amacı" wide>
                <textarea name="purpose" required maxLength={5000} />
              </Field>
              <Field label="Önerilen tarih">
                <input name="date" type="date" min={term.start} max={term.end} required />
              </Field>
              <Field label="Beklenen katılım">
                <input
                  name="expected"
                  type="number"
                  min="0"
                  max="100000"
                  defaultValue="0"
                  required
                />
              </Field>
              <Field label="Önerilen yer" wide>
                <input name="location" maxLength={300} />
              </Field>
              <p className="muted wide">
                Kolaylaştırıcı veya yardımcıları yürütücüyü atar, yürütücü planı tamamlar. Bütçeyi
                sayman kaydeder.
              </p>
              <button disabled={busy} className="button">
                Öneriyi kaydet
              </button>
            </form>
          </Modal>
        )}
      </div>
    </FieldErrors.Provider>
  );
}
