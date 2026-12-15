import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  limit,
  orderBy,
  startAfter,
  runTransaction,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  collectionNames,
  emptyData,
  now,
  uid,
  validateBackup,
  type Account,
  type Attendance,
  type AttendanceLog,
  type Backup,
  type Decision,
  type DecisionRevision,
  type Task,
  type TaskChange,
  type CollectionName,
  type Collections,
  type PeriodData,
  type Term,
} from './domain';
import { demoAccounts, demoData, demoTerm } from './demo';

type DemoState = { accounts: Account[]; terms: Term[]; data: Record<string, PeriodData> };
const DEMO_KEY = 'cydd-synthetic-demo-v1';
export class Store {
  private cache = new Map<string, PeriodData>();
  constructor(public demo: boolean) {}
  clearCache() {
    this.cache.clear();
  }
  private cacheRow<K extends CollectionName>(termId: string, key: K, row: Collections[K]) {
    const data = this.cache.get(termId);
    if (data)
      (data[key] as Collections[K][]) = [
        ...data[key].filter((item) => item.id !== row.id),
        row,
      ] as Collections[K][];
  }
  private uncacheRow(termId: string, key: CollectionName, id: string) {
    const data = this.cache.get(termId);
    if (data) (data[key] as { id: string }[]) = data[key].filter((item) => item.id !== id);
  }
  private local(): DemoState {
    const raw = localStorage.getItem(DEMO_KEY);
    const state: DemoState = raw
      ? JSON.parse(raw)
      : { accounts: demoAccounts(), terms: [demoTerm], data: { [demoTerm.id]: demoData() } };
    // Eski demo verisinde sonradan eklenen koleksiyonlar ve görev geçmişi bulunmayabilir.
    for (const id of Object.keys(state.data)) {
      state.data[id] = { ...emptyData(), ...state.data[id] };
      state.data[id].tasks = state.data[id].tasks.map((t) => ({ ...t, history: t.history ?? [] }));
    }
    return state;
  }
  private save(s: DemoState) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  }
  resetDemo() {
    localStorage.removeItem(DEMO_KEY);
  }
  private ref(path: string) {
    if (!db) throw new Error('Firebase yapılandırılmamış.');
    return doc(db, path);
  }
  async get<T>(path: string): Promise<T | null> {
    const snap = await getDoc(this.ref(path));
    return snap.exists() ? ({ ...snap.data(), id: snap.id } as T) : null;
  }
  private async pageAll<T>(path: string, filters: QueryConstraint[] = []): Promise<T[]> {
    if (!db) throw new Error('Firebase yapılandırılmamış.');
    const rows: T[] = [];
    let cursor: QueryDocumentSnapshot<DocumentData> | undefined;
    for (;;) {
      const page = await getDocs(
        query(
          collection(db, path),
          ...filters,
          orderBy('__name__'),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(100),
        ),
      );
      rows.push(...page.docs.map((d) => ({ ...d.data(), id: d.id }) as T));
      if (page.size < 100) return rows;
      cursor = page.docs[page.docs.length - 1];
    }
  }
  async account(id: string) {
    return this.demo
      ? (this.local().accounts.find((a) => a.id === id) ?? null)
      : this.get<Account>(`accounts/${id}`);
  }
  async accounts() {
    return this.demo ? this.local().accounts : this.pageAll<Account>('accounts');
  }
  async terms(account: Account): Promise<Term[]> {
    if (this.demo)
      return this.local().terms.filter((t) => account.admin || account.termIds.includes(t.id));
    if (account.admin) return this.pageAll<Term>('terms');
    const rows = await Promise.all(
      account.termIds.map(async (id) => {
        try {
          return await this.get<Term>(`terms/${id}`);
        } catch (error) {
          if ((error as { code?: string }).code === 'permission-denied') return null;
          throw error;
        }
      }),
    );
    return rows.filter((t): t is Term => t !== null);
  }
  async data(termId: string, fresh = false): Promise<PeriodData> {
    if (this.demo) return structuredClone(this.local().data[termId] ?? emptyData());
    if (!fresh && this.cache.has(termId)) return structuredClone(this.cache.get(termId)!);
    const data = emptyData();
    await Promise.all(
      collectionNames.map(async (k) => {
        (data[k] as unknown[]) = await this.pageAll(`terms/${termId}/${k}`);
      }),
    );
    // Eski sürümde bursiyer kayıtlarında ad soyad bulunabilir; uygulamaya yalnız numara alınır.
    data.scholars = data.scholars.map(({ id, code }) => ({ id, code }));
    // Geçmiş alanı eklenmeden önce oluşturulan görevler.
    data.tasks = data.tasks.map((t) => ({ ...t, history: t.history ?? [] }));
    this.cache.set(termId, data);
    return structuredClone(data);
  }
  async monthEvents(termId: string, month: string) {
    if (this.demo) return this.local().data[termId].events.filter((e) => e.month === month);
    return this.pageAll<Collections['events']>(`terms/${termId}/events`, [
      where('month', '==', month),
    ]);
  }
  async createTerm(term: Term) {
    if (this.demo) {
      const s = this.local();
      if (s.terms.some((t) => t.id === term.id)) throw new Error('Dönem zaten var.');
      s.terms.push(term);
      s.data[term.id] = emptyData();
      this.save(s);
      return;
    }
    await this.create(`terms/${term.id}`, term);
  }
  private async create(path: string, value: unknown) {
    if (!db) throw new Error('Bağlantı yok.');
    await runTransaction(db, async (tx) => {
      const ref = this.ref(path);
      if ((await tx.get(ref)).exists()) throw new Error('Kayıt zaten var; üzerine yazılmadı.');
      tx.set(ref, value as DocumentData);
    });
  }
  async add<K extends CollectionName>(termId: string, key: K, value: Collections[K]) {
    if (this.demo) {
      const s = this.local();
      if (s.data[termId][key].some((r) => r.id === value.id)) throw new Error('Kayıt zaten var.');
      (s.data[termId][key] as Collections[K][]).push(value);
      this.save(s);
      return;
    }
    await this.create(`terms/${termId}/${key}/${value.id}`, value);
    this.cacheRow(termId, key, value);
  }
  async patch<K extends CollectionName>(
    termId: string,
    key: K,
    id: string,
    changes: Partial<Collections[K]>,
  ) {
    if (this.demo) {
      const s = this.local();
      const row = s.data[termId][key].find((r) => r.id === id);
      if (!row) throw new Error('Kayıt bulunamadı.');
      Object.assign(row, changes);
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    const updated = await runTransaction(db, async (tx) => {
      const ref = this.ref(`terms/${termId}/${key}/${id}`);
      const current = await tx.get(ref);
      if (!current.exists()) throw new Error('Kayıt bulunamadı.');
      tx.update(ref, changes as DocumentData);
      return { ...current.data(), ...changes } as Collections[K];
    });
    this.cacheRow(termId, key, updated);
  }
  async archive(termId: string) {
    if (this.demo) {
      const s = this.local();
      s.terms.find((t) => t.id === termId)!.status = 'archived';
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    await runTransaction(db, async (tx) => {
      const ref = this.ref(`terms/${termId}`);
      await tx.get(ref);
      tx.update(ref, { status: 'archived' });
    });
  }
  async saveAccount(account: Account, actorId: string) {
    if (account.id === actorId)
      throw new Error('Kendi yönetici yetkinizi bu ekrandan değiştiremezsiniz.');
    if (this.demo) {
      const s = this.local();
      s.accounts = [...s.accounts.filter((a) => a.id !== account.id), account];
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    await runTransaction(db, async (tx) => {
      const ref = this.ref(`accounts/${account.id}`);
      const old = await tx.get(ref);
      tx.set(ref, { ...account, termIds: old.exists() ? old.data().termIds : [] });
    });
  }
  async assignMember(termId: string, member: Collections['members']) {
    if (this.demo) {
      const s = this.local();
      const account = s.accounts.find((a) => a.id === member.id);
      if (!account) throw new Error('Önce UID ile uygulama hesabı tanımlayın.');
      s.data[termId].members = [
        ...s.data[termId].members.filter((m) => m.id !== member.id),
        member,
      ];
      account.termIds = member.active
        ? [...new Set([...account.termIds, termId])]
        : account.termIds.filter((id) => id !== termId);
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    await runTransaction(db, async (tx) => {
      const ref = this.ref(`accounts/${member.id}`);
      const account = await tx.get(ref);
      if (!account.exists()) throw new Error('Önce UID ile uygulama hesabı tanımlayın.');
      tx.set(this.ref(`terms/${termId}/members/${member.id}`), member);
      tx.update(ref, {
        termIds: member.active
          ? [...new Set([...account.data().termIds, termId])]
          : account.data().termIds.filter((id: string) => id !== termId),
      });
    });
    this.cacheRow(termId, 'members', member);
  }
  async importScholars(
    termId: string,
    scholars: Collections['scholars'][],
    progress: (n: number) => void,
  ) {
    let done = 0;
    for (let chunk = 0; chunk < scholars.length; chunk += 100) {
      for (const scholar of scholars.slice(chunk, chunk + 100)) {
        if (this.demo) {
          const s = this.local();
          const t = s.terms.find((t) => t.id === termId)!;
          if (t.status !== 'active') throw new Error('Arşiv döneme bursiyer eklenemez.');
          if (
            !s.data[termId].scholars.some(
              (r) => r.code.toLocaleLowerCase('tr-TR') === scholar.code.toLocaleLowerCase('tr-TR'),
            )
          ) {
            s.data[termId].scholars.push(scholar);
            t.scholarCount++;
            t.lastScholar = scholar.id;
            this.save(s);
          }
        } else {
          if (!db) throw new Error('Bağlantı yok.');
          await runTransaction(db, async (tx) => {
            const termRef = this.ref(`terms/${termId}`),
              scholarRef = this.ref(`terms/${termId}/scholars/${scholar.id}`);
            const t = await tx.get(termRef),
              existing = await tx.get(scholarRef);
            if (t.data()?.status !== 'active') throw new Error('Arşiv döneme bursiyer eklenemez.');
            if (existing.exists()) return;
            tx.set(scholarRef, scholar);
            tx.update(termRef, {
              scholarCount: t.data()!.scholarCount + 1,
              lastScholar: scholar.id,
            });
          });
          this.cacheRow(termId, 'scholars', scholar);
        }
        progress(++done);
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  async mark(
    termId: string,
    eventId: string,
    scholarId: string,
    value: Attendance['value'],
    actor: string,
  ) {
    const attendance: Attendance = {
      id: `${eventId}_${scholarId}`,
      eventId,
      scholarId,
      value,
      author: actor,
      updatedAt: now(),
    };
    // Geçmiş kaydının kimliği zamandan türetilir; sunucu kuralı aynı işlemde bu kaydı arar.
    const logId = `${attendance.id}_${attendance.updatedAt.replace(/\D/g, '')}`;
    if (this.demo) {
      const s = this.local();
      const t = s.terms.find((t) => t.id === termId)!;
      const d = s.data[termId],
        e = d.events.find((e) => e.id === eventId)!;
      if (e.status === 'closed' || t.status !== 'active') throw new Error('Bu kayıt salt okunur.');
      const previous = d.attendance.find((a) => a.id === attendance.id);
      if (previous && previous.value !== value)
        d.attendanceLog = [
          ...d.attendanceLog,
          {
            id: logId,
            eventId,
            scholarId,
            from: previous.value,
            to: value,
            author: actor,
            at: attendance.updatedAt,
          },
        ];
      if (!previous) e.markedCount++;
      e.presentCount += (value === 'Katıldı' ? 1 : 0) - (previous?.value === 'Katıldı' ? 1 : 0);
      e.lastMarkedScholar = scholarId;
      d.attendance = [...d.attendance.filter((a) => a.id !== attendance.id), attendance];
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    let log: AttendanceLog | null = null;
    const updated = await runTransaction(db, async (tx) => {
      const eventRef = this.ref(`terms/${termId}/events/${eventId}`),
        aRef = this.ref(`terms/${termId}/attendance/${attendance.id}`);
      const e = await tx.get(eventRef),
        a = await tx.get(aRef);
      if (e.data()?.status === 'closed') throw new Error('Etkinlik kapalı.');
      tx.set(aRef, attendance);
      log = null;
      if (a.exists() && a.data().value !== value) {
        // Değişen işaretin eski hali ayrı kayıtta kalır (kim, ne zaman, neyden neye).
        log = {
          id: logId,
          eventId,
          scholarId,
          from: a.data().value,
          to: value,
          author: actor,
          at: attendance.updatedAt,
        };
        tx.set(this.ref(`terms/${termId}/attendanceLog/${log.id}`), log);
      }
      const counters = {
        markedCount: e.data()!.markedCount + (a.exists() ? 0 : 1),
        presentCount:
          e.data()!.presentCount +
          (value === 'Katıldı' ? 1 : 0) -
          (a.data()?.value === 'Katıldı' ? 1 : 0),
        lastMarkedScholar: scholarId,
      };
      tx.update(eventRef, counters);
      return { ...e.data(), ...counters } as Collections['events'];
    });
    this.cacheRow(termId, 'events', updated);
    this.cacheRow(termId, 'attendance', attendance);
    if (log) this.cacheRow(termId, 'attendanceLog', log);
  }
  /** Görevi gerekçesiyle iptal eder ya da başka üyeye devreder; değişiklik görev geçmişine eklenir. */
  async changeTask(
    termId: string,
    taskId: string,
    change: { action: TaskChange['action']; to: string; reason: string },
    actor: string,
  ) {
    const apply = (task: Task): Task => {
      if (task.status !== 'assigned') throw new Error('Yalnız devam eden görev değiştirilebilir.');
      const entry: TaskChange = {
        action: change.action,
        by: actor,
        at: now(),
        from: task.assignee,
        to: change.action === 'reassigned' ? change.to : '',
        reason: change.reason.trim(),
      };
      if (!entry.reason) throw new Error('Gerekçe zorunlu.');
      if (change.action === 'reassigned' && (!change.to || change.to === task.assignee))
        throw new Error('Görevi devretmek için başka bir üye seçin.');
      return {
        ...task,
        status: change.action === 'cancelled' ? 'cancelled' : 'assigned',
        assignee: change.action === 'reassigned' ? change.to : task.assignee,
        history: [...(task.history ?? []), entry],
      };
    };
    if (this.demo) {
      const s = this.local();
      const tasks = s.data[termId].tasks;
      const i = tasks.findIndex((t) => t.id === taskId);
      if (i < 0) throw new Error('Görev bulunamadı.');
      tasks[i] = apply(tasks[i]);
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    const updated = await runTransaction(db, async (tx) => {
      const ref = this.ref(`terms/${termId}/tasks/${taskId}`);
      const current = await tx.get(ref);
      if (!current.exists()) throw new Error('Görev bulunamadı.');
      const stored = current.data() as Task;
      const next = apply({ ...stored, history: stored.history ?? [] });
      tx.update(ref, { status: next.status, assignee: next.assignee, history: next.history });
      return next;
    });
    this.cacheRow(termId, 'tasks', updated);
  }
  /** Karar defterine sıradaki numarayla yeni karar ekler. */
  async addDecision(
    termId: string,
    fields: Pick<Decision, 'date' | 'text' | 'eventId' | 'submittedToBoard' | 'announced'>,
    actor: string,
  ): Promise<Decision> {
    const existing = (await this.data(termId, !this.demo)).decisions;
    const number = existing.reduce((n, d) => Math.max(n, d.number), 0) + 1;
    const at = now();
    const decision: Decision = {
      id: `k${number}`,
      number,
      ...fields,
      author: actor,
      createdAt: at,
      updatedBy: actor,
      updatedAt: at,
      lastRevision: '',
    };
    await this.add(termId, 'decisions', decision);
    return decision;
  }
  /** Kararı düzeltir; önceki hali düzeltme geçmişinde silinmeden kalır. */
  async editDecision(
    termId: string,
    decisionId: string,
    fields: Pick<Decision, 'date' | 'text' | 'eventId' | 'submittedToBoard' | 'announced'>,
    actor: string,
  ) {
    const revisionId = uid(),
      at = now();
    const build = (current: Decision) => {
      const revision: DecisionRevision = {
        id: revisionId,
        decisionId,
        previous: {
          date: current.date,
          text: current.text,
          eventId: current.eventId,
          submittedToBoard: current.submittedToBoard,
          announced: current.announced,
        },
        editor: actor,
        at,
      };
      const changes = { ...fields, updatedBy: actor, updatedAt: at, lastRevision: revisionId };
      return { revision, changes, next: { ...current, ...changes } as Decision };
    };
    if (this.demo) {
      const s = this.local();
      const d = s.data[termId];
      const i = d.decisions.findIndex((x) => x.id === decisionId);
      if (i < 0) throw new Error('Karar bulunamadı.');
      const { revision, next } = build(d.decisions[i]);
      d.decisions[i] = next;
      d.decisionRevisions = [...d.decisionRevisions, revision];
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    const result = await runTransaction(db, async (tx) => {
      const ref = this.ref(`terms/${termId}/decisions/${decisionId}`);
      const current = await tx.get(ref);
      if (!current.exists()) throw new Error('Karar bulunamadı.');
      const built = build(current.data() as Decision);
      tx.set(this.ref(`terms/${termId}/decisionRevisions/${revisionId}`), built.revision);
      tx.update(ref, built.changes);
      return built;
    });
    this.cacheRow(termId, 'decisionRevisions', result.revision);
    this.cacheRow(termId, 'decisions', result.next);
  }
  async close(termId: string, eventId: string) {
    if (this.demo) {
      const s = this.local(),
        t = s.terms.find((t) => t.id === termId)!,
        e = s.data[termId].events.find((e) => e.id === eventId)!;
      if (e.markedCount !== t.scholarCount || !e.performedWork.trim() || e.status !== 'planned')
        throw new Error('Planı, gerçekleşen işleri ve bütün katılım kayıtlarını tamamlayın.');
      e.status = 'closed';
      this.save(s);
      return;
    }
    await this.patch(termId, 'events', eventId, { status: 'closed' });
  }
  /**
   * KVKK silme talebi: bursiyeri ve bütün katılım kayıtlarını siler, etkinlik sayaçlarını düzeltir.
   * Her etkinlik ayrı bir işlemdir; kesintide aynı çağrı kaldığı yerden devam eder.
   */
  async removeScholar(termId: string, scholarId: string, progress: (n: number) => void = () => {}) {
    if (this.demo) {
      const s = this.local();
      const t = s.terms.find((t) => t.id === termId)!,
        d = s.data[termId];
      if (!d.scholars.some((r) => r.id === scholarId)) throw new Error('Bursiyer bulunamadı.');
      for (const a of d.attendance.filter((a) => a.scholarId === scholarId)) {
        const e = d.events.find((e) => e.id === a.eventId)!;
        e.markedCount--;
        if (a.value === 'Katıldı') e.presentCount--;
        e.lastMarkedScholar = scholarId;
      }
      d.attendance = d.attendance.filter((a) => a.scholarId !== scholarId);
      d.attendanceLog = d.attendanceLog.filter((l) => l.scholarId !== scholarId);
      d.scholars = d.scholars.filter((r) => r.id !== scholarId);
      t.scholarCount--;
      t.lastScholar = scholarId;
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    const events = await this.pageAll<Collections['events']>(`terms/${termId}/events`);
    let done = 0;
    for (const event of events) {
      const aRef = this.ref(`terms/${termId}/attendance/${event.id}_${scholarId}`),
        eRef = this.ref(`terms/${termId}/events/${event.id}`);
      const updated = await runTransaction(db, async (tx) => {
        const a = await tx.get(aRef);
        if (!a.exists()) return null;
        const e = await tx.get(eRef);
        const counters = {
          markedCount: e.data()!.markedCount - 1,
          presentCount: e.data()!.presentCount - (a.data().value === 'Katıldı' ? 1 : 0),
          lastMarkedScholar: scholarId,
        };
        tx.delete(aRef);
        tx.update(eRef, counters);
        return { ...e.data(), ...counters } as Collections['events'];
      });
      if (updated) {
        this.cacheRow(termId, 'events', updated);
        this.uncacheRow(termId, 'attendance', `${event.id}_${scholarId}`);
      }
      progress(++done);
    }
    // Yoklama değişiklik geçmişindeki bu kişiye ait satırlar da silinir.
    const logs = await this.pageAll<AttendanceLog>(`terms/${termId}/attendanceLog`, [
      where('scholarId', '==', scholarId),
    ]);
    for (const log of logs) {
      await runTransaction(db, async (tx) => {
        tx.delete(this.ref(`terms/${termId}/attendanceLog/${log.id}`));
      });
      this.uncacheRow(termId, 'attendanceLog', log.id);
    }
    await runTransaction(db, async (tx) => {
      const termRef = this.ref(`terms/${termId}`),
        sRef = this.ref(`terms/${termId}/scholars/${scholarId}`);
      const t = await tx.get(termRef),
        sc = await tx.get(sRef);
      if (!sc.exists()) return;
      tx.delete(sRef);
      tx.update(termRef, { scholarCount: t.data()!.scholarCount - 1, lastScholar: scholarId });
    });
    this.uncacheRow(termId, 'scholars', scholarId);
  }
  /** Kişisel veri içerebilecek bir çalışma güncellemesini siler. */
  async removeUpdate(termId: string, updateId: string) {
    if (this.demo) {
      const s = this.local();
      s.data[termId].updates = s.data[termId].updates.filter((u) => u.id !== updateId);
      this.save(s);
      return;
    }
    if (!db) throw new Error('Bağlantı yok.');
    await runTransaction(db, async (tx) => {
      const ref = this.ref(`terms/${termId}/updates/${updateId}`);
      await tx.get(ref);
      tx.delete(ref);
    });
    this.uncacheRow(termId, 'updates', updateId);
  }
  async export(term: Term): Promise<Backup> {
    const fresh = this.demo
      ? this.local().terms.find((t) => t.id === term.id)!
      : (await this.get<Term>(`terms/${term.id}`))!;
    return validateBackup({
      format: 'cydd-pendik',
      version: 2,
      exportedAt: now(),
      term: fresh,
      data: await this.data(term.id, true),
    });
  }
  async restore(input: unknown, progress: (n: number) => void): Promise<string> {
    const backup = validateBackup(input);
    const termId = uid();
    const target = {
      ...backup.term,
      id: termId,
      name: `${backup.term.name.slice(0, 125)} · Yedekten arşiv`,
      status: 'restoring' as const,
    };
    await this.createTerm(target);
    let done = 0;
    // Yeni ve benzersiz dönem; her kayıt create-only. Kısmi aktarım görünür bir "restoring" alanında kalır.
    for (const key of collectionNames) {
      for (const row of backup.data[key]) {
        await this.add(termId, key, row);
        progress(++done);
      }
    }
    const restored = await this.data(termId);
    validateBackup({ ...backup, term: { ...target, status: 'archived' }, data: restored });
    await this.archive(termId);
    return termId;
  }
}
export function downloadJson(value: unknown, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json;charset=utf-8' }),
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
