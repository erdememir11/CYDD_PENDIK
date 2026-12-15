import { useState } from 'react';
import { Printer } from 'lucide-react';
import { formatDate, type Decision } from './domain';
import { Empty, Field, formValues, value, type Workspace } from './ui';

type Fields = Pick<Decision, 'date' | 'text' | 'eventId' | 'submittedToBoard' | 'announced'>;

function DecisionForm({
  ws,
  initial,
  submitLabel,
  onSubmit,
}: {
  ws: Workspace;
  initial?: Fields;
  submitLabel: string;
  onSubmit: (fields: Fields) => Promise<boolean>;
}) {
  return (
    <form
      className="form-grid"
      onSubmit={async (e) => {
        const form = e.currentTarget;
        const f = formValues(e);
        const ok = await onSubmit({
          date: value(f, 'date'),
          text: value(f, 'text'),
          eventId: value(f, 'eventId'),
          submittedToBoard: f.get('submittedToBoard') === 'on',
          announced: f.get('announced') === 'on',
        });
        if (ok && !initial) form.reset();
      }}
    >
      <Field label="Karar tarihi">
        <input
          type="date"
          name="date"
          required
          defaultValue={initial?.date ?? new Date().toLocaleDateString('en-CA')}
        />
      </Field>
      <Field label="İlgili etkinlik (isteğe bağlı)">
        <select name="eventId" defaultValue={initial?.eventId ?? ''}>
          <option value="">Etkinlikle ilgili değil</option>
          {ws.data.events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title} · {formatDate(e.date)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Karar metni" wide>
        <textarea
          name="text"
          required
          maxLength={5000}
          defaultValue={initial?.text}
          placeholder="Kurulun aldığı karar…"
        />
      </Field>
      <label className="check">
        <input
          type="checkbox"
          name="submittedToBoard"
          defaultChecked={initial?.submittedToBoard ?? false}
        />
        ŞYK'ya sunuldu
      </label>
      <label className="check">
        <input type="checkbox" name="announced" defaultChecked={initial?.announced ?? false} />
        Gönüllülere duyuruldu
      </label>
      <button className="button">{submitLabel}</button>
    </form>
  );
}

/** Yönetmelik m.12 ve m.31: kurul kararları sıra numarası ve tarihle tutulur. */
export function Decisions({ ws }: { ws: Workspace }) {
  const { term, data, role, account, store, run } = ws;
  const [editing, setEditing] = useState('');
  // Kararları yazman girer; yazman yoksa ya da ulaşılamıyorsa kolaylaştırıcı da girebilir.
  const canWrite = term.status === 'active' && (role === 'secretary' || role === 'facilitator');
  const decisions = [...data.decisions].sort((a, b) => a.number - b.number);
  const name = (id: string) => data.members.find((m) => m.id === id)?.name ?? id;
  const eventTitle = (id: string) => data.events.find((e) => e.id === id)?.title ?? 'silinmiş';
  return (
    <div className="stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YÖNETMELİK m.12 · m.31</div>
          <h1>Karar defteri</h1>
          <p>
            {term.name} kurul kararları. Numaralar otomatik verilir; düzeltmelerde önceki hal
            saklanır.
          </p>
        </div>
        <button className="button secondary no-print" onClick={() => window.print()}>
          <Printer size={17} /> Yazdır
        </button>
      </div>
      {canWrite && (
        <section className="card no-print">
          <h2>Yeni karar</h2>
          <DecisionForm
            ws={ws}
            submitLabel="Kararı deftere işle"
            onSubmit={(fields) =>
              run(() => store.addDecision(term.id, fields, account.id), 'Karar deftere işlendi.')
            }
          />
        </section>
      )}
      <section className="card">
        {decisions.length ? (
          <ol className="decision-list" aria-label="Kararlar">
            {decisions.map((d) => {
              const revisions = data.decisionRevisions
                .filter((r) => r.decisionId === d.id)
                .sort((a, b) => a.at.localeCompare(b.at));
              return (
                <li key={d.id} className="decision">
                  <div className="row-between">
                    <h3>
                      Karar {d.number} · {formatDate(d.date)}
                    </h3>
                    {canWrite && editing !== d.id && (
                      <button className="text-button no-print" onClick={() => setEditing(d.id)}>
                        Düzelt
                      </button>
                    )}
                  </div>
                  {editing === d.id ? (
                    <DecisionForm
                      ws={ws}
                      initial={d}
                      submitLabel="Düzeltmeyi kaydet"
                      onSubmit={async (fields) => {
                        const ok = await run(
                          () => store.editDecision(term.id, d.id, fields, account.id),
                          'Karar düzeltildi; önceki hal geçmişte saklandı.',
                        );
                        if (ok) setEditing('');
                        return ok;
                      }}
                    />
                  ) : (
                    <>
                      <p className="pre-line">{d.text}</p>
                      <p className="muted">
                        {d.eventId && <>Etkinlik: {eventTitle(d.eventId)} · </>}
                        ŞYK'ya sunuldu: {d.submittedToBoard ? 'Evet' : 'Hayır'} · Gönüllülere
                        duyuruldu: {d.announced ? 'Evet' : 'Hayır'} · Giren: {name(d.author)}
                      </p>
                    </>
                  )}
                  {revisions.length > 0 && (
                    <details>
                      <summary>Düzeltme geçmişi ({revisions.length})</summary>
                      <ul className="plain-list">
                        {revisions.map((r) => (
                          <li key={r.id}>
                            <small>
                              {new Date(r.at).toLocaleString('tr-TR')} · {name(r.editor)} düzeltti.
                              Önceki metin ({formatDate(r.previous.date)}): {r.previous.text}
                            </small>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty title="Henüz karar yok">
            Yazman veya kolaylaştırıcı kurul kararlarını buradan deftere işler.
          </Empty>
        )}
      </section>
    </div>
  );
}
