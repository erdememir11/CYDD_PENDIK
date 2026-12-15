import {
  useEffect,
  useRef,
  useId,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type FormEvent,
} from 'react';
import { X, Inbox } from 'lucide-react';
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
  return (
    <label className={`field ${wide ? 'wide' : ''}`}>
      <span id={id}>{label}</span>
      {isValidElement(children)
        ? cloneElement(children as ReactElement<{ 'aria-labelledby'?: string }>, {
            'aria-labelledby': id,
          })
        : children}
    </label>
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
export function Stat({
  label,
  value: statValue,
  note,
}: {
  label: string;
  value: string | number;
  note?: string;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{statValue}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}
