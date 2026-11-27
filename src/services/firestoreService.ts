import type {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {VALID_CATEGORY_IDS} from '../data/categories';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {
  SCHEMA_LIMITS,
  type BackupPayload,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
  type Language,
  type MonthlyBudget,
  type UserProfile,
} from '../types';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeAmount(amount: number): number {
  const num = Math.round(Number(amount) * 100) / 100;
  if (!Number.isFinite(num) || num <= 0 || num > SCHEMA_LIMITS.AMOUNT_MAX) {
    throw new Error('Invalid expense amount');
  }
  return num;
}

function sanitizeIncome(income: number): number {
  const num = Math.round(Number(income) * 100) / 100;
  if (!Number.isFinite(num) || num < 0 || num > SCHEMA_LIMITS.INCOME_MAX) {
    throw new Error('Invalid income amount');
  }
  return num;
}

export async function ensureUserProfile(
  user: User,
  preferredLanguage: Language,
  defaultHouseholdName: string,
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = sanitizeString(
      user.displayName || user.email?.split('@')[0] || 'User',
      SCHEMA_LIMITS.DISPLAY_NAME_MAX,
    );
    const householdName = sanitizeString(
      defaultHouseholdName || 'मेरा घर',
      SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX,
    );
    const email = sanitizeString(user.email || '', SCHEMA_LIMITS.EMAIL_MAX);

    const payload = {
      userId: user.uid,
      displayName: displayName || 'User',
      householdName: householdName || 'मेरा घर',
      email,
      preferredLanguage,
      defaultMonthlyIncome: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return {
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as UserProfile);
      } else {
        onData(null);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeExpenses(
  uid: string,
  onData: (expenses: Expense[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/expenses`;
  const q = query(collection(db, 'users', uid, 'expenses'), where('userId', '==', uid));

  return onSnapshot(
    q,
    {includeMetadataChanges: true},
    (snapshot) => {
      const items: Expense[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: data.userId,
          category: data.category as ExpenseCategory,
          amount: Number(data.amount) || 0,
          date: String(data.date || ''),
          monthKey: String(data.monthKey || ''),
          notes: String(data.notes || ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
          hasPendingWrites: docSnap.metadata.hasPendingWrites,
        };
      });

      // Sort newest date first, then newest createdAt timestamp
      items.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        const aSec = a.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
        const bSec = b.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
        return bSec - aSec;
      });

      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeMonthlyBudgets(
  uid: string,
  onData: (budgets: Record<string, MonthlyBudget>) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/monthlyBudgets`;
  const q = query(collection(db, 'users', uid, 'monthlyBudgets'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, MonthlyBudget> = {};
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        map[docSnap.id] = {
          id: docSnap.id,
          userId: data.userId,
          monthKey: data.monthKey,
          income: Number(data.income) || 0,
          notes: String(data.notes || ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function addExpense(uid: string, input: ExpenseInput): Promise<string> {
  const colRef = collection(db, 'users', uid, 'expenses');
  const newDocRef = doc(colRef);
  const path = `users/${uid}/expenses/${newDocRef.id}`;

  if (!VALID_CATEGORY_IDS.has(input.category)) {
    throw new Error('Invalid expense category');
  }
  if (!SCHEMA_LIMITS.DATE_PATTERN.test(input.date)) {
    throw new Error('Invalid date format');
  }

  const amount = sanitizeAmount(input.amount);
  const notes = sanitizeString(input.notes || '', SCHEMA_LIMITS.NOTES_MAX);
  const monthKey = input.date.slice(0, 7);

  try {
    await setDoc(newDocRef, {
      userId: uid,
      category: input.category,
      amount,
      date: input.date,
      monthKey,
      notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(
  uid: string,
  expenseId: string,
  input: ExpenseInput,
): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  const docRef = doc(db, 'users', uid, 'expenses', expenseId);

  if (!VALID_CATEGORY_IDS.has(input.category)) {
    throw new Error('Invalid expense category');
  }
  if (!SCHEMA_LIMITS.DATE_PATTERN.test(input.date)) {
    throw new Error('Invalid date format');
  }

  const amount = sanitizeAmount(input.amount);
  const notes = sanitizeString(input.notes || '', SCHEMA_LIMITS.NOTES_MAX);
  const monthKey = input.date.slice(0, 7);

  try {
    await updateDoc(docRef, {
      category: input.category,
      amount,
      date: input.date,
      monthKey,
      notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  const docRef = doc(db, 'users', uid, 'expenses', expenseId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMonthlyBudget(
  uid: string,
  monthKey: string,
  income: number,
  notes: string,
  existsAlready: boolean,
): Promise<void> {
  if (!SCHEMA_LIMITS.MONTH_PATTERN.test(monthKey)) {
    throw new Error('Invalid month key');
  }
  const path = `users/${uid}/monthlyBudgets/${monthKey}`;
  const docRef = doc(db, 'users', uid, 'monthlyBudgets', monthKey);
  const safeIncome = sanitizeIncome(income);
  const safeNotes = sanitizeString(notes || '', SCHEMA_LIMITS.BUDGET_NOTES_MAX);

  try {
    if (existsAlready) {
      await updateDoc(docRef, {
        income: safeIncome,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        userId: uid,
        monthKey,
        income: safeIncome,
        notes: safeNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<{
    displayName: string;
    householdName: string;
    preferredLanguage: Language;
    defaultMonthlyIncome: number;
  }>,
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    const clean = sanitizeString(updates.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
    if (clean.length >= 1) payload.displayName = clean;
  }
  if (updates.householdName !== undefined) {
    const clean = sanitizeString(updates.householdName, SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX);
    if (clean.length >= 1) payload.householdName = clean;
  }
  if (updates.preferredLanguage !== undefined) {
    payload.preferredLanguage = updates.preferredLanguage === 'en' ? 'en' : 'hi';
  }
  if (updates.defaultMonthlyIncome !== undefined) {
    payload.defaultMonthlyIncome = sanitizeIncome(updates.defaultMonthlyIncome);
  }

  try {
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreBackupData(
  uid: string,
  payload: BackupPayload,
  existingBudgetKeys: Set<string>,
): Promise<number> {
  const expensesCol = collection(db, 'users', uid, 'expenses');
  let restoredCount = 0;

  // Chunk into batches of 350 writes (under Firestore's 500 write limit)
  const chunkSize = 350;
  for (let i = 0; i < payload.expenses.length; i += chunkSize) {
    const slice = payload.expenses.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const item of slice) {
      if (!VALID_CATEGORY_IDS.has(item.category)) continue;
      if (!SCHEMA_LIMITS.DATE_PATTERN.test(item.date)) continue;
      const amt = Math.round(Number(item.amount) * 100) / 100;
      if (!Number.isFinite(amt) || amt <= 0 || amt > SCHEMA_LIMITS.AMOUNT_MAX) continue;

      const ref = doc(expensesCol);
      batch.set(ref, {
        userId: uid,
        category: item.category,
        amount: amt,
        date: item.date,
        monthKey: item.date.slice(0, 7),
        notes: sanitizeString(item.notes || '', SCHEMA_LIMITS.NOTES_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      restoredCount += 1;
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/expenses`);
    }
  }

  // Restore monthly budgets
  for (const b of payload.monthlyBudgets) {
    if (!SCHEMA_LIMITS.MONTH_PATTERN.test(b.monthKey)) continue;
    const inc = Math.round(Number(b.income) * 100) / 100;
    if (!Number.isFinite(inc) || inc < 0 || inc > SCHEMA_LIMITS.INCOME_MAX) continue;
    await saveMonthlyBudget(uid, b.monthKey, inc, b.notes || '', existingBudgetKeys.has(b.monthKey));
  }

  return restoredCount;
}
