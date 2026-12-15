import { z } from 'zod';

// Doğrulama hataları alanların altında Türkçe gösterilir.
z.config(z.locales.tr());

export const roles = {
  facilitator: 'Kolaylaştırıcı',
  assistant: 'Yardımcı',
  secretary: 'Yazman',
  treasurer: 'Sayman',
  reserve: 'Yedek üye',
  branch: 'GBSŞYKÜ (şube sorumlusu)',
} as const;
export type Role = keyof typeof roles;
const id = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9_-]+$/);
const short = z.string().trim().min(1).max(160);
const text = z.string().max(5000);
const nonnegative = z.number().finite().min(0).max(100000000);
const integer = z.number().int().min(0).max(100000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
    'Geçerli bir tarih girin.',
  );
export const termSchema = z
  .object({
    id,
    name: short,
    start: date,
    end: date,
    status: z.enum(['active', 'archived', 'restoring']),
    scholarCount: integer,
    rosterLocked: z.boolean(),
    lastScholar: z.string().max(120),
    createdAt: z.string().datetime(),
  })
  .strict()
  .refine((v) => v.start <= v.end, {
    message: 'Bitiş tarihi başlangıç tarihinden önce olamaz.',
    path: ['end'],
  });
export const memberSchema = z
  .object({
    id,
    name: short,
    role: z.enum(['facilitator', 'assistant', 'secretary', 'treasurer', 'reserve', 'branch']),
    active: z.boolean(),
  })
  .strict();
// KVKK: uygulamada yalnız benzersiz bursiyer numarası tutulur. Numara ile ad soyad
// arasındaki eşleşme yalnız dernek yöneticilerindeki yerel Excel dosyasında kalır.
export const scholarSchema = z.object({ id, code: z.string().trim().min(1).max(80) }).strict();
export const eventSchema = z
  .object({
    id,
    title: short,
    purpose: text,
    date,
    month: z.string().regex(/^\d{4}-\d{2}$/),
    location: z.string().max(300),
    workPlan: text,
    expected: integer,
    plannedBudget: nonnegative,
    actualBudget: nonnegative,
    budgetNote: text,
    executor: z.string().max(120),
    status: z.enum(['proposed', 'planned', 'closed']),
    createdBy: id,
    createdAt: z.string().datetime(),
    performedWork: text,
    markedCount: integer,
    presentCount: integer,
    lastMarkedScholar: z.string().max(120),
  })
  .strict()
  .refine(
    (v) => v.month === v.date.slice(0, 7) && v.presentCount <= v.markedCount,
    'Etkinlik tarih/sayaç alanları tutarsız.',
  );
/** Görevin iptal ve devir geçmişi: kim, ne zaman, neden değiştirdi. */
export const taskChangeSchema = z
  .object({
    action: z.enum(['cancelled', 'reassigned']),
    by: id,
    at: z.string().datetime(),
    from: z.string().max(120),
    to: z.string().max(120),
    reason: z.string().trim().min(1).max(500),
  })
  .strict();
export const taskSchema = z
  .object({
    id,
    eventId: id,
    assignee: id,
    description: short,
    status: z.enum(['assigned', 'completed', 'cancelled']),
    completion: z.string().max(1500),
    createdBy: id,
    createdAt: z.string().datetime(),
    completedAt: z.string(),
    history: z.array(taskChangeSchema).max(50).default([]),
  })
  .strict()
  .refine(
    (v) =>
      v.status !== 'completed' ||
      (v.completion.trim().length > 0 && !Number.isNaN(Date.parse(v.completedAt))),
    'Tamamlanan görev için açıklama ve zaman zorunlu.',
  );
export const updateSchema = z
  .object({
    id,
    eventId: id,
    author: id,
    body: z.string().trim().min(1).max(3000),
    createdAt: z.string().datetime(),
  })
  .strict();
export const attendanceSchema = z
  .object({
    id,
    eventId: id,
    scholarId: id,
    value: z.enum(['Katıldı', 'Katılmadı']),
    author: id,
    updatedAt: z.string().datetime(),
  })
  .strict()
  .refine((v) => v.id === `${v.eventId}_${v.scholarId}`, 'Katılım kimliği hatalı.');
export const reportSchema = z
  .object({
    id,
    eventId: id,
    author: id,
    outcomes: z.string().trim().min(1).max(5000),
    evaluation: text,
    updatedAt: z.string().datetime(),
  })
  .strict()
  .refine((v) => v.id === v.eventId, 'Rapor kimliği etkinlikle eşleşmeli.');
/** Bir katılım işareti değiştirildiğinde eski ve yeni değer ayrı kayıtta kalır. */
export const attendanceLogSchema = z
  .object({
    id,
    eventId: id,
    scholarId: id,
    from: z.enum(['Katıldı', 'Katılmadı']),
    to: z.enum(['Katıldı', 'Katılmadı']),
    author: id,
    at: z.string().datetime(),
  })
  .strict()
  .refine((v) => v.from !== v.to, 'Değişiklik kaydında eski ve yeni değer farklı olmalı.');
const decisionFields = {
  date,
  text: z.string().trim().min(1).max(5000),
  eventId: z.string().max(120),
  submittedToBoard: z.boolean(),
  announced: z.boolean(),
};
/** Yönetmelik m.12 ve m.31: kurul kararları tarih ve sıra numarasıyla saklanır. */
export const decisionSchema = z
  .object({
    id,
    number: z.number().int().min(1).max(100000),
    ...decisionFields,
    author: id,
    createdAt: z.string().datetime(),
    updatedBy: id,
    updatedAt: z.string().datetime(),
    lastRevision: z.string().max(120),
  })
  .strict()
  .refine((v) => v.id === `k${v.number}`, 'Karar kimliği sıra numarasıyla eşleşmeli.');
/** Karar düzeltildiğinde önceki hali silinmeden saklanır. */
export const decisionRevisionSchema = z
  .object({
    id,
    decisionId: id,
    previous: z.object(decisionFields).strict(),
    editor: id,
    at: z.string().datetime(),
  })
  .strict();
export type TaskChange = z.infer<typeof taskChangeSchema>;
export type AttendanceLog = z.infer<typeof attendanceLogSchema>;
export type Decision = z.infer<typeof decisionSchema>;
export type DecisionRevision = z.infer<typeof decisionRevisionSchema>;
export type Term = z.infer<typeof termSchema>;
export type Member = z.infer<typeof memberSchema>;
export type Scholar = z.infer<typeof scholarSchema>;
export type Event = z.infer<typeof eventSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Update = z.infer<typeof updateSchema>;
export type Attendance = z.infer<typeof attendanceSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Account = {
  id: string;
  name: string;
  active: boolean;
  admin: boolean;
  termIds: string[];
};
export type Collections = {
  members: Member;
  scholars: Scholar;
  events: Event;
  tasks: Task;
  updates: Update;
  attendance: Attendance;
  reports: Report;
  attendanceLog: AttendanceLog;
  decisions: Decision;
  decisionRevisions: DecisionRevision;
};
export type CollectionName = keyof Collections;
export const collectionNames: CollectionName[] = [
  'members',
  'scholars',
  'events',
  'tasks',
  'updates',
  'attendance',
  'reports',
  'attendanceLog',
  'decisions',
  'decisionRevisions',
];
export type PeriodData = { [K in CollectionName]: Collections[K][] };
export const emptyData = (): PeriodData => ({
  members: [],
  scholars: [],
  events: [],
  tasks: [],
  updates: [],
  attendance: [],
  reports: [],
  attendanceLog: [],
  decisions: [],
  decisionRevisions: [],
});
/** Yönetmelik m.11: önerilen kurul yapısı. Yalnız tek kolaylaştırıcı zorunludur. */
export const boardShape: Partial<Record<Role, number>> = {
  facilitator: 1,
  assistant: 2,
  secretary: 1,
  treasurer: 1,
  reserve: 2,
};
export function boardWarnings(members: Member[]): string[] {
  const active = members.filter((m) => m.active);
  return (Object.entries(boardShape) as [Role, number][])
    .map(([role, expected]) => {
      const count = active.filter((m) => m.role === role).length;
      return count === expected
        ? ''
        : `${roles[role]}: yönetmelik ${expected} kişi öngörür, şu an ${count} kişi.`;
    })
    .filter(Boolean);
}
export const openTasks = (tasks: Task[]) => tasks.filter((t) => t.status !== 'cancelled');
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const money = (n: number) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(n);
export const formatDate = (s: string) =>
  new Date(`${s}T12:00:00`).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
export const isBoard = (role?: Role) => !!role && role !== 'branch';
/** Yönetmelik m.12: kolaylaştırıcı yardımcıları kolaylaştırıcının görevlerini birlikte yürütür. */
export const isCoordinator = (role?: Role) => role === 'facilitator' || role === 'assistant';
/** Yönetmelik m.7: GBSŞYKÜ çalışmaların tüm aşamalarını denetler; tüm kayıtları okur. */
export const isSupervisor = (role?: Role) => role === 'branch';
/** Arşiv dönemlerinin saklama süresi (yıl). */
export const RETENTION_YEARS = 10;
export const retentionEnd = (term: { end: string }) =>
  `${Number(term.end.slice(0, 4)) + RETENTION_YEARS}${term.end.slice(4)}`;
export const eventDefaults = (userId: string, dateValue: string): Event => ({
  id: uid(),
  title: '',
  purpose: '',
  date: dateValue,
  month: dateValue.slice(0, 7),
  location: '',
  workPlan: '',
  expected: 0,
  plannedBudget: 0,
  actualBudget: 0,
  budgetNote: '',
  executor: '',
  status: 'proposed',
  createdBy: userId,
  createdAt: now(),
  performedWork: '',
  markedCount: 0,
  presentCount: 0,
  lastMarkedScholar: '',
});

export function summary(data: PeriodData) {
  return {
    events: data.events.length,
    closed: data.events.filter((e) => e.status === 'closed').length,
    present: data.events.reduce((s, e) => s + e.presentCount, 0),
    marked: data.events.reduce((s, e) => s + e.markedCount, 0),
    plannedBudget: data.events.reduce((s, e) => s + e.plannedBudget, 0),
    actualBudget: data.events.reduce((s, e) => s + e.actualBudget, 0),
    members: data.members
      .filter((m) => m.role !== 'branch')
      .map((m) => ({
        ...m,
        // İptal edilen görevler üstlenilen/bekleyen sayılmaz.
        assigned: openTasks(data.tasks).filter((t) => t.assignee === m.id).length,
        completed: data.tasks.filter((t) => t.assignee === m.id && t.status === 'completed').length,
      })),
  };
}

const backupSchema = z
  .object({
    format: z.literal('cydd-pendik'),
    version: z.literal(2),
    exportedAt: z.string().datetime(),
    term: termSchema,
    data: z
      .object({
        members: z.array(memberSchema),
        scholars: z.array(scholarSchema),
        events: z.array(eventSchema),
        tasks: z.array(taskSchema),
        updates: z.array(updateSchema),
        attendance: z.array(attendanceSchema),
        reports: z.array(reportSchema),
        attendanceLog: z.array(attendanceLogSchema).default([]),
        decisions: z.array(decisionSchema).default([]),
        decisionRevisions: z.array(decisionRevisionSchema).default([]),
      })
      .strict(),
  })
  .strict();
export type Backup = z.infer<typeof backupSchema>;
/** Sürüm 1 yedekler bursiyer ad soyadı içerir; geri yüklemede ad soyad atılır, yalnız numara kalır. */
function upgradeBackup(input: unknown): unknown {
  if (!input || typeof input !== 'object') return input;
  const raw = input as { version?: unknown; data?: { scholars?: unknown } };
  if (raw.version !== 1 || !raw.data || !Array.isArray(raw.data.scholars)) return input;
  return {
    ...raw,
    version: 2,
    data: {
      ...raw.data,
      scholars: raw.data.scholars.map((s) =>
        s && typeof s === 'object' ? { id: (s as Scholar).id, code: (s as Scholar).code } : s,
      ),
    },
  };
}
export function validateBackup(input: unknown): Backup {
  const b = backupSchema.parse(upgradeBackup(input));
  for (const key of collectionNames) {
    if (b.data[key].length > 100000) throw new Error('Yedek koleksiyon sınırını aşıyor.');
    if (new Set(b.data[key].map((x) => x.id)).size !== b.data[key].length)
      throw new Error(`${key}: mükerrer kimlik.`);
  }
  const { members, scholars, events, tasks, updates, attendance, reports } = b.data;
  const hasMember = (id: string) => members.some((m) => m.id === id);
  const hasEvent = (id: string) => events.some((e) => e.id === id);
  if (b.term.scholarCount !== scholars.length) throw new Error('Bursiyer sayısı yedekle tutarsız.');
  if (new Set(scholars.map((s) => s.code.toLocaleLowerCase('tr-TR'))).size !== scholars.length)
    throw new Error('Mükerrer bursiyer numarası.');
  if (
    events.some(
      (e) =>
        !hasMember(e.createdBy) ||
        (e.executor && !hasMember(e.executor)) ||
        e.date < b.term.start ||
        e.date > b.term.end,
    )
  )
    throw new Error('Etkinlik üye veya dönem ilişkisi hatalı.');
  if (tasks.some((t) => !hasEvent(t.eventId) || !hasMember(t.assignee) || !hasMember(t.createdBy)))
    throw new Error('Görev ilişkisi hatalı.');
  if (updates.some((u) => !hasEvent(u.eventId) || !hasMember(u.author)))
    throw new Error('Güncelleme ilişkisi hatalı.');
  if (
    attendance.some(
      (a) =>
        !hasEvent(a.eventId) || !scholars.some((s) => s.id === a.scholarId) || !hasMember(a.author),
    )
  )
    throw new Error('Katılım ilişkisi hatalı.');
  if (reports.some((r) => !hasEvent(r.eventId) || !hasMember(r.author)))
    throw new Error('Rapor ilişkisi hatalı.');
  const { attendanceLog, decisions, decisionRevisions } = b.data;
  if (attendanceLog.some((l) => !hasEvent(l.eventId) || !hasMember(l.author)))
    throw new Error('Yoklama geçmişi ilişkisi hatalı.');
  if (
    decisions.some(
      (d) =>
        !hasMember(d.author) ||
        !hasMember(d.updatedBy) ||
        (d.eventId && !hasEvent(d.eventId)) ||
        (d.number > 1 && !decisions.some((p) => p.number === d.number - 1)),
    )
  )
    throw new Error('Karar defteri ilişkisi veya sıra numarası hatalı.');
  if (
    decisionRevisions.some(
      (r) => !decisions.some((d) => d.id === r.decisionId) || !hasMember(r.editor),
    )
  )
    throw new Error('Karar düzeltme geçmişi ilişkisi hatalı.');
  for (const e of events) {
    const marks = attendance.filter((a) => a.eventId === e.id);
    if (
      marks.length !== e.markedCount ||
      marks.filter((a) => a.value === 'Katıldı').length !== e.presentCount
    )
      throw new Error('Katılım sayaçları tutarsız.');
    if (
      e.status === 'closed' &&
      (marks.length > scholars.length || !e.executor || !e.performedWork.trim())
    )
      throw new Error('Eksik kayıtlı kapanmış etkinlik.');
  }
  return b;
}

/** Doğrulama hatasını alan adı → mesaj eşlemesine çevirir (alan altı hata gösterimi için). */
export function fieldErrorsOf(error: unknown): Record<string, string> {
  const issues = (error as { name?: string; issues?: { path: PropertyKey[]; message: string }[] })
    ?.issues;
  if ((error as { name?: string })?.name !== 'ZodError' || !Array.isArray(issues)) return {};
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !out[key]) out[key] = issue.message;
  }
  return out;
}
