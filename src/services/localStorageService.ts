import {VALID_CATEGORY_IDS} from '../data/categories';
import {
  SCHEMA_LIMITS,
  type BackupPayload,
  type Expense,
  type ExpenseInput,
  type Language,
  type MonthlyBudget,
  type UserProfile,
} from '../types';

const OFFLINE_MODE_KEY = 'gkh_offline_mode_active';
const OFFLINE_PROFILE_KEY = 'gkh_offline_profile_v1';
const OFFLINE_EXPENSES_KEY = 'gkh_offline_expenses_v1';
const OFFLINE_BUDGETS_KEY = 'gkh_offline_budgets_v1';

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private-mode errors
  }
}

export function isOfflineModeEnabled(): boolean {
  try {
    return localStorage.getItem(OFFLINE_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOfflineModeEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(OFFLINE_MODE_KEY, '1');
    } else {
      localStorage.removeItem(OFFLINE_MODE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

// Per-user profile cache so Firebase-authenticated users boot in 0ms when offline
export function getCachedCloudProfile(uid: string): UserProfile | null {
  return safeGet<UserProfile | null>(`gkh_cloud_profile_${uid}`, null);
}

export function setCachedCloudProfile(uid: string, profile: UserProfile): void {
  safeSet(`gkh_cloud_profile_${uid}`, {
    ...profile,
    createdAt: null,
    updatedAt: null,
  });
}

export function getCachedCloudExpenses(uid: string): Expense[] {
  return safeGet<Expense[]>(`gkh_cloud_expenses_${uid}`, []);
}

export function setCachedCloudExpenses(uid: string, expenses: Expense[]): void {
  safeSet(
    `gkh_cloud_expenses_${uid}`,
    expenses.map((e) => ({...e, createdAt: null, updatedAt: null})),
  );
}

export function getCachedCloudBudgets(uid: string): Record<string, MonthlyBudget> {
  return safeGet<Record<string, MonthlyBudget>>(`gkh_cloud_budgets_${uid}`, {});
}

export function setCachedCloudBudgets(uid: string, budgets: Record<string, MonthlyBudget>): void {
  const clean: Record<string, MonthlyBudget> = {};
  for (const [k, b] of Object.entries(budgets)) {
    clean[k] = {...b, createdAt: null, updatedAt: null};
  }
  safeSet(`gkh_cloud_budgets_${uid}`, clean);
}

// Offline-only device ledger storage
export function getOfflineProfile(lang: Language): UserProfile {
  const existing = safeGet<UserProfile | null>(OFFLINE_PROFILE_KEY, null);
  if (existing) return existing;
  const created: UserProfile = {
    userId: 'offline-local-user',
    displayName: lang === 'hi' ? 'मेरा परिवार' : 'My Family',
    householdName: lang === 'hi' ? 'मेरा घर' : 'My Home',
    email: '',
    preferredLanguage: lang,
    defaultMonthlyIncome: 0,
    createdAt: null,
    updatedAt: null,
  };
  safeSet(OFFLINE_PROFILE_KEY, created);
  return created;
}

export function saveOfflineProfile(
  updates: Partial<{
    displayName: string;
    householdName: string;
    preferredLanguage: Language;
    defaultMonthlyIncome: number;
  }>,
  lang: Language,
): UserProfile {
  const current = getOfflineProfile(lang);
  const next: UserProfile = {
    ...current,
    ...(updates.displayName !== undefined
      ? {displayName: updates.displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || current.displayName}
      : {}),
    ...(updates.householdName !== undefined
      ? {householdName: updates.householdName.trim().slice(0, SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX) || current.householdName}
      : {}),
    ...(updates.preferredLanguage !== undefined ? {preferredLanguage: updates.preferredLanguage} : {}),
    ...(updates.defaultMonthlyIncome !== undefined
      ? {defaultMonthlyIncome: Math.max(0, Math.min(SCHEMA_LIMITS.INCOME_MAX, updates.defaultMonthlyIncome))}
      : {}),
  };
  safeSet(OFFLINE_PROFILE_KEY, next);
  return next;
}

export function getOfflineExpenses(): Expense[] {
  const items = safeGet<Expense[]>(OFFLINE_EXPENSES_KEY, []);
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export function addOfflineExpense(input: ExpenseInput): Expense[] {
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!VALID_CATEGORY_IDS.has(input.category) || !SCHEMA_LIMITS.DATE_PATTERN.test(input.date) || amount <= 0) {
    throw new Error('Invalid expense input');
  }
  const id = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const newItem: Expense = {
    id,
    userId: 'offline-local-user',
    category: input.category,
    amount,
    date: input.date,
    monthKey: input.date.slice(0, 7),
    notes: (input.notes || '').trim().slice(0, SCHEMA_LIMITS.NOTES_MAX),
    createdAt: null,
    updatedAt: null,
    hasPendingWrites: false,
  };
  const next = [newItem, ...getOfflineExpenses()].sort((a, b) => b.date.localeCompare(a.date));
  safeSet(OFFLINE_EXPENSES_KEY, next);
  return next;
}

export function updateOfflineExpense(expenseId: string, input: ExpenseInput): Expense[] {
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!VALID_CATEGORY_IDS.has(input.category) || !SCHEMA_LIMITS.DATE_PATTERN.test(input.date) || amount <= 0) {
    throw new Error('Invalid expense input');
  }
  const next = getOfflineExpenses()
    .map((item) =>
      item.id === expenseId
        ? {
            ...item,
            category: input.category,
            amount,
            date: input.date,
            monthKey: input.date.slice(0, 7),
            notes: (input.notes || '').trim().slice(0, SCHEMA_LIMITS.NOTES_MAX),
          }
        : item,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  safeSet(OFFLINE_EXPENSES_KEY, next);
  return next;
}

export function deleteOfflineExpense(expenseId: string): Expense[] {
  const next = getOfflineExpenses().filter((item) => item.id !== expenseId);
  safeSet(OFFLINE_EXPENSES_KEY, next);
  return next;
}

export function getOfflineBudgets(): Record<string, MonthlyBudget> {
  return safeGet<Record<string, MonthlyBudget>>(OFFLINE_BUDGETS_KEY, {});
}

export function saveOfflineBudget(
  monthKey: string,
  income: number,
  notes: string,
): Record<string, MonthlyBudget> {
  if (!SCHEMA_LIMITS.MONTH_PATTERN.test(monthKey)) {
    throw new Error('Invalid month key');
  }
  const current = getOfflineBudgets();
  const next: Record<string, MonthlyBudget> = {
    ...current,
    [monthKey]: {
      id: monthKey,
      userId: 'offline-local-user',
      monthKey,
      income: Math.max(0, Math.min(SCHEMA_LIMITS.INCOME_MAX, Math.round(income * 100) / 100)),
      notes: (notes || '').trim().slice(0, SCHEMA_LIMITS.BUDGET_NOTES_MAX),
      createdAt: null,
      updatedAt: null,
    },
  };
  safeSet(OFFLINE_BUDGETS_KEY, next);
  return next;
}

export function restoreOfflineBackup(payload: BackupPayload): {
  expenses: Expense[];
  budgets: Record<string, MonthlyBudget>;
  count: number;
} {
  const currentExpenses = getOfflineExpenses();
  const added: Expense[] = [];
  for (const e of payload.expenses) {
    if (!VALID_CATEGORY_IDS.has(e.category)) continue;
    if (!SCHEMA_LIMITS.DATE_PATTERN.test(e.date)) continue;
    const amt = Math.round(Number(e.amount) * 100) / 100;
    if (!Number.isFinite(amt) || amt <= 0 || amt > SCHEMA_LIMITS.AMOUNT_MAX) continue;
    added.push({
      id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      userId: 'offline-local-user',
      category: e.category,
      amount: amt,
      date: e.date,
      monthKey: e.date.slice(0, 7),
      notes: (e.notes || '').trim().slice(0, SCHEMA_LIMITS.NOTES_MAX),
      createdAt: null,
      updatedAt: null,
      hasPendingWrites: false,
    });
  }
  const nextExpenses = [...added, ...currentExpenses].sort((a, b) => b.date.localeCompare(a.date));
  safeSet(OFFLINE_EXPENSES_KEY, nextExpenses);

  let nextBudgets = getOfflineBudgets();
  for (const b of payload.monthlyBudgets) {
    if (!SCHEMA_LIMITS.MONTH_PATTERN.test(b.monthKey)) continue;
    nextBudgets = saveOfflineBudget(b.monthKey, b.income, b.notes || '');
  }

  return {expenses: nextExpenses, budgets: nextBudgets, count: added.length};
}

export function clearOfflineLedger(): void {
  try {
    localStorage.removeItem(OFFLINE_EXPENSES_KEY);
    localStorage.removeItem(OFFLINE_BUDGETS_KEY);
  } catch {
    // Ignore errors
  }
}
