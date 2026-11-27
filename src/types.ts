import type {Timestamp} from 'firebase/firestore';

export type Language = 'hi' | 'en';

export type ExpenseCategory =
  | 'vegetables'
  | 'electricity'
  | 'rent'
  | 'grocery'
  | 'milk'
  | 'gas'
  | 'water'
  | 'medicine'
  | 'transport'
  | 'other';

export type ActiveTab = 'dashboard' | 'history' | 'report' | 'receipt' | 'settings';

export interface UserProfile {
  userId: string;
  displayName: string;
  householdName: string;
  email: string;
  preferredLanguage: Language;
  defaultMonthlyIncome: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Expense {
  id: string;
  userId: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  hasPendingWrites?: boolean;
}

export interface ExpenseInput {
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
}

export interface MonthlyBudget {
  id: string; // YYYY-MM
  userId: string;
  monthKey: string;
  income: number;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BackupExpenseRecord {
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
}

export interface BackupBudgetRecord {
  monthKey: string;
  income: number;
  notes: string;
}

export interface BackupPayload {
  app: 'ghar-ka-hisab';
  version: 1;
  exportedAt: string;
  householdName: string;
  defaultMonthlyIncome: number;
  expenses: BackupExpenseRecord[];
  monthlyBudgets: BackupBudgetRecord[];
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MAX: 100,
  HOUSEHOLD_NAME_MAX: 100,
  EMAIL_MAX: 160,
  NOTES_MAX: 300,
  BUDGET_NOTES_MAX: 200,
  AMOUNT_MIN: 0.01,
  AMOUNT_MAX: 10000000,
  INCOME_MAX: 100000000,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MONTH_PATTERN: /^[0-9]{4}-[0-9]{2}$/,
} as const;
