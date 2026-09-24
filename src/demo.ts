import { emptyData, type Account, type PeriodData, type Term, type Role } from './domain.ts';
export const demoTerm: Term = {
  id: 'donem-2026',
  name: '2026–2027 Dönemi',
  start: '2026-09-01',
  end: '2027-08-31',
  status: 'active',
  scholarCount: 3,
  rosterLocked: false,
  lastScholar: 's3',
  createdAt: '2026-09-01T09:00:00.000Z',
};
export const demoRoles: { id: string; name: string; role: Role }[] = [
  { id: 'demo-admin', name: 'Deniz Örnek', role: 'facilitator' },
  { id: 'demo-assistant', name: 'Ekin Örnek', role: 'assistant' },
  { id: 'demo-secretary', name: 'Duru Örnek', role: 'secretary' },
  { id: 'demo-treasurer', name: 'Kaya Örnek', role: 'treasurer' },
  { id: 'demo-reserve', name: 'Ada Örnek', role: 'reserve' },
  { id: 'demo-branch', name: 'Şube Gözlemcisi', role: 'branch' },
];
export function demoAccounts(): Account[] {
  return demoRoles.map((m) => ({
    id: m.id,
    name: m.name,
    active: true,
    admin: m.id === 'demo-admin',
    termIds: [demoTerm.id],
  }));
}
export function demoData(): PeriodData {
  const data = emptyData();
  data.members = demoRoles.map((m) => ({ ...m, active: true }));
  data.scholars = [
    { id: 's1', code: 'ORNEK-001', name: 'Örnek Bursiyer Bir' },
    { id: 's2', code: 'ORNEK-002', name: 'Örnek Bursiyer İki' },
    { id: 's3', code: 'ORNEK-003', name: 'Örnek Bursiyer Üç' },
  ];
  data.events = [
    {
      id: 'tanisma',
      title: 'Yeni döneme merhaba',
      purpose: 'Gençlik birimini tanımak, yeni dönem için fikirlerimizi paylaşmak.',
      date: '2026-09-27',
      month: '2026-09',
      location: 'ÇYDD Pendik Şubesi',
      workPlan: 'Tanışma çemberi, dönem planının paylaşılması ve fikir atölyesi.',
      expected: 25,
      plannedBudget: 750,
      actualBudget: 0,
      budgetNote: 'İkram ve kırtasiye için ön tahmin.',
      executor: 'demo-assistant',
      status: 'planned',
      createdBy: 'demo-admin',
      createdAt: '2026-09-20T10:00:00.000Z',
      performedWork: '',
      markedCount: 0,
      presentCount: 0,
      lastMarkedScholar: '',
    },
    {
      id: 'kitap',
      title: 'Bir kitap, birçok bakış',
      purpose: 'Birlikte okuyup tartışarak farklı düşüncelere alan açmak.',
      date: '2026-09-30',
      month: '2026-09',
      location: 'Şube toplantı odası',
      workPlan: '',
      expected: 15,
      plannedBudget: 0,
      actualBudget: 0,
      budgetNote: '',
      executor: '',
      status: 'proposed',
      createdBy: 'demo-secretary',
      createdAt: '2026-09-22T10:00:00.000Z',
      performedWork: '',
      markedCount: 0,
      presentCount: 0,
      lastMarkedScholar: '',
    },
  ];
  data.tasks = [
    {
      id: 'davet',
      eventId: 'tanisma',
      assignee: 'demo-reserve',
      description: 'Tanışma buluşmasının davet metnini hazırla.',
      status: 'assigned',
      completion: '',
      createdBy: 'demo-admin',
      createdAt: '2026-09-21T10:00:00.000Z',
      completedAt: '',
    },
  ];
  data.updates = [
    {
      id: 'ilk',
      eventId: 'tanisma',
      author: 'demo-assistant',
      body: 'Toplantı odası hazır. Tanışma çemberi için akış üzerinde çalışıyoruz.',
      createdAt: '2026-09-23T10:30:00.000Z',
    },
  ];
  return data;
}
