import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useId,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type FormEvent,
} from 'react';
import { X, Inbox, type LucideIcon } from 'lucide-react';
import type { Account, PeriodData, Role, Term } from './domain';
import type { Store } from './store';
export type Workspace = {
  account: Account;
  term: Term;
  data: PeriodData;
  role?: Role;
  store: Store;
  busy: boolean;
  run: (work: () => Promise<unknown>, success?: string) => Promise<boolean>;
};
/** Son kaydetme denemesinde hatalı bulunan alanlar (alan adı → mesaj). */
export const FieldErrors = createContext<Record<string, string>>({});
type FieldChild = ReactElement<{
  name?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}>;
export function Field({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const id = useId();
  const errors = useContext(FieldErrors);
  const child = isValidElement(children) ? (children as FieldChild) : null;
  const message = child?.props.name ? errors[child.props.name] : undefined;
  return (
    <label className={`field ${wide ? 'wide' : ''} ${message ? 'invalid' : ''}`}>
      <span id={id}>{label}</span>
      {child
        ? cloneElement(child, {
            'aria-labelledby': id,
            ...(message ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}),
          })
        : children}
      {message && (
        <small className="field-error" id={`${id}-error`}>
          {message}
        </small>
      )}
    </label>
  );
}
/** Sayfa ve kartların yüklenirken gösterdiği iskelet görünüm. */
export function Skeleton({ label = 'Yükleniyor…' }: { label?: string }) {
  return (
    <div className="skeleton-page" role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      <div className="skeleton-line wide" />
      <div className="skeleton-line" />
      <div className="skeleton-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-card" />
        ))}
      </div>
      <div className="skeleton-columns">
        <div className="skeleton-card tall" />
        <div className="skeleton-card tall" />
      </div>
    </div>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={30} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Badge({ value }: { value: string }) {
  const label: Record<string, string> = {
    proposed: 'Öneri',
    planned: 'Planlandı',
    closed: 'Tamamlandı',
    assigned: 'Devam ediyor',
    completed: 'Tamamlandı',
    cancelled: 'İptal edildi',
    active: 'Aktif dönem',
    archived: 'Arşiv',
    restoring: 'Aktarım tamamlanmadı',
  };
  return <span className={`badge ${value}`}>{label[value] ?? value}</span>;
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className="modal">
      <div className="modal-title">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Pencereyi kapat" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function formValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}
export const value = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
export const numeric = (data: FormData, key: string) => Number(data.get(key) ?? 0);
export type StatTone = 'blue' | 'sky' | 'amber' | 'green';
export function Stat({
  label,
  value: statValue,
  note,
  icon: Icon,
  tone = 'blue',
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  tone?: StatTone;
}) {
  return (
    <div className={`stat ${tone}`}>
      <div className="stat-head">
        <span>{label}</span>
        {Icon && (
          <i className="stat-icon" aria-hidden="true">
            <Icon size={18} />
          </i>
        )}
      </div>
      <strong>{statValue}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}
