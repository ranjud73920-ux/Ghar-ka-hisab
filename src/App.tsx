import React, {useCallback, useEffect, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BarChart3,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
} from 'lucide-react';
import {AuthScreen} from './components/AuthScreen';
import {DashboardView} from './components/DashboardView';
import {ErrorBoundary} from './components/ErrorBoundary';
import {ExpenseFormModal} from './components/ExpenseFormModal';
import {ExpenseHistoryView} from './components/ExpenseHistoryView';
import {IncomeModal} from './components/IncomeModal';
import {MonthlyReportView} from './components/MonthlyReportView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ReceiptView} from './components/ReceiptView';
import {SettingsView} from './components/SettingsView';
import {auth, googleProvider} from './firebase';
import {getMonthLabel, TRANSLATIONS} from './i18n/translations';
import {
  addExpense,
  deleteExpense,
  ensureUserProfile,
  restoreBackupData,
  saveMonthlyBudget,
  subscribeExpenses,
  subscribeMonthlyBudgets,
  subscribeUserProfile,
  updateExpense,
  updateUserProfile,
} from './services/firestoreService';
import type {
  ActiveTab,
  BackupPayload,
  Expense,
  ExpenseInput,
  Language,
  MonthlyBudget,
  UserProfile,
} from './types';

const LANG_STORAGE_KEY = 'ghar_ka_hisab_lang';

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'hi'; // Default language is Hindi
}

function GharKaHisabApp() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Record<string, MonthlyBudget>>({});
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [incomeModalMonthKey, setIncomeModalMonthKey] = useState<string | null>(null);

  const now = new Date();
  const [reportYear, setReportYear] = useState(now.getFullYear());
  const [reportMonth, setReportMonth] = useState(now.getMonth());

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = TRANSLATIONS[lang];

  // Propagate fatal Firestore errors to ErrorBoundary
  if (runtimeError) {
    throw runtimeError;
  }

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setProfile(null);
        setExpenses([]);
        setBudgets({});
        setProfileReady(false);
        return;
      }

      try {
        const ensured = await ensureUserProfile(
          firebaseUser,
          getInitialLanguage(),
          TRANSLATIONS[getInitialLanguage()].auth.defaultHousehold,
        );
        setProfile(ensured);
        if (ensured.preferredLanguage === 'hi' || ensured.preferredLanguage === 'en') {
          setLang(ensured.preferredLanguage);
        }
        setProfileReady(true);
      } catch (err) {
        setRuntimeError(err instanceof Error ? err : new Error(String(err)));
      }
    });

    return () => unsub();
  }, []);

  // Attach real-time Firestore listeners ONLY after auth & parent user doc are ready
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;

    const unsubProfile = subscribeUserProfile(
      user.uid,
      (p) => {
        if (p) setProfile(p);
      },
      (err) => setRuntimeError(err),
    );

    const unsubExpenses = subscribeExpenses(
      user.uid,
      (items) => setExpenses(items),
      (err) => setRuntimeError(err),
    );

    const unsubBudgets = subscribeMonthlyBudgets(
      user.uid,
      (map) => setBudgets(map),
      (err) => setRuntimeError(err),
    );

    return () => {
      unsubProfile();
      unsubExpenses();
      unsubBudgets();
    };
  }, [authReady, user, profileReady]);

  const handleChangeLanguage = useCallback(
    (nextLang: Language) => {
      setLang(nextLang);
      if (user && profileReady) {
        void updateUserProfile(user.uid, {preferredLanguage: nextLang});
      }
    },
    [user, profileReady],
  );

  const handleToggleLanguage = useCallback(() => {
    handleChangeLanguage(lang === 'hi' ? 'en' : 'hi');
  }, [lang, handleChangeLanguage]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code = (error as {code?: string})?.code || '';
      if (code === 'auth/popup-blocked') {
        setAuthError(t.auth.popupBlocked);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(t.auth.loginFailed);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('dashboard');
  };

  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  };

  const handleSubmitExpense = async (input: ExpenseInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateExpense(user.uid, editingId, input);
      showToast(t.form.expenseUpdated);
    } else {
      await addExpense(user.uid, input);
      showToast(t.form.expenseAdded);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!user) return;
    await deleteExpense(user.uid, expenseId);
    showToast(t.form.expenseDeleted);
  };

  const handleSaveMonthlyIncome = async (income: number, notes: string) => {
    if (!user || !incomeModalMonthKey) return;
    const existsAlready = budgets[incomeModalMonthKey] !== undefined;
    await saveMonthlyBudget(user.uid, incomeModalMonthKey, income, notes, existsAlready);
    showToast(t.incomeModal.saved);
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    householdName: string;
    defaultMonthlyIncome: number;
  }) => {
    if (!user) return;
    await updateUserProfile(user.uid, updates);
  };

  const handleRestoreBackup = async (payload: BackupPayload) => {
    if (!user) return 0;
    const existingKeys = new Set(Object.keys(budgets));
    return restoreBackupData(user.uid, payload, existingKeys);
  };

  const handleOpenReceiptForMonth = (year: number, month: number) => {
    setReportYear(year);
    setReportMonth(month);
    setActiveTab('receipt');
  };

  // Loading state while auth initializes
  if (!authReady || (user && !profileReady)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <img src="/icon.svg" alt={t.appName} className="h-14 w-14 rounded-2xl shadow-xs" />
        <p className="mt-4 text-sm font-medium text-slate-600">{t.errors.loading}</p>
      </div>
    );
  }

  // Unauthenticated view
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <OfflineIndicator lang={lang} />
        <AuthScreen
          lang={lang}
          onToggleLanguage={handleToggleLanguage}
          onSignIn={handleSignIn}
          loading={signingIn}
          error={authError}
        />
      </div>
    );
  }

  const navItems: {id: ActiveTab; label: string; icon: React.ComponentType<{className?: string}>}[] =
    [
      {id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard},
      {id: 'history', label: t.nav.history, icon: History},
      {id: 'report', label: t.nav.report, icon: BarChart3},
      {id: 'receipt', label: t.nav.receipt, icon: FileText},
      {id: 'settings', label: t.nav.settings, icon: Settings},
    ];

  const incomeModalLabel = incomeModalMonthKey
    ? getMonthLabel(
        Number(incomeModalMonthKey.slice(0, 4)),
        Number(incomeModalMonthKey.slice(5, 7)) - 1,
        lang,
      )
    : '';
  const incomeModalCurrentBudget = incomeModalMonthKey ? budgets[incomeModalMonthKey] : undefined;
  const incomeModalCurrentValue =
    incomeModalCurrentBudget !== undefined
      ? incomeModalCurrentBudget.income
      : profile?.defaultMonthlyIncome || 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {/* Brand */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
          <img src="/icon.svg" alt={t.appName} className="h-9 w-9 rounded-xl" />
          <span className="text-lg font-bold tracking-tight text-slate-900 truncate">
            {t.appName}
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Utilities: Language + PWA Install + User */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Globe className="h-4 w-4 text-blue-700" />
            <span>{t.switchLangLabel}</span>
          </button>

          <PWAInstallButton lang={lang} variant="full" />

          <div className="pt-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {profile?.displayName || user.displayName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{profile?.email || user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t.actions.signOut}
              title={t.actions.signOut}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <OfflineIndicator lang={lang} />

        {/* Mobile Compact Sticky Top Bar (56px) */}
        <header className="no-print lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt={t.appName} className="h-8 w-8 rounded-lg shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 truncate">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} variant="compact" />
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{t.switchLangShort}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              lang={lang}
              profile={profile}
              expenses={expenses}
              budgets={budgets}
              onAddExpense={handleOpenAddExpense}
              onEditExpense={handleOpenEditExpense}
              onOpenIncomeModal={(mKey) => setIncomeModalMonthKey(mKey)}
              onViewAllHistory={() => setActiveTab('history')}
            />
          )}

          {activeTab === 'history' && (
            <ExpenseHistoryView
              lang={lang}
              expenses={expenses}
              onAddExpense={handleOpenAddExpense}
              onEditExpense={handleOpenEditExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'report' && (
            <MonthlyReportView
              lang={lang}
              expenses={expenses}
              budgets={budgets}
              profile={profile}
              selectedYear={reportYear}
              selectedMonth={reportMonth}
              onChangeYear={setReportYear}
              onChangeMonth={setReportMonth}
              onOpenIncomeModal={(mKey) => setIncomeModalMonthKey(mKey)}
              onOpenReceiptForMonth={handleOpenReceiptForMonth}
            />
          )}

          {activeTab === 'receipt' && (
            <ReceiptView
              lang={lang}
              expenses={expenses}
              budgets={budgets}
              profile={profile}
              selectedYear={reportYear}
              selectedMonth={reportMonth}
              onChangeYear={setReportYear}
              onChangeMonth={setReportMonth}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              lang={lang}
              profile={profile}
              expenses={expenses}
              budgets={budgets}
              onChangeLanguage={handleChangeLanguage}
              onSaveProfile={handleSaveProfile}
              onRestoreBackup={handleRestoreBackup}
              onSignOut={handleSignOut}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Quick Add Button on Report/Receipt/Settings only if desired; kept strictly on History/Dashboard via inline CTAs to avoid mobile sticky clutter */}
      {activeTab !== 'dashboard' && activeTab !== 'history' && (
        <button
          type="button"
          onClick={handleOpenAddExpense}
          aria-label={t.actions.addExpense}
          className="no-print lg:hidden fixed right-4 bottom-20 z-30 flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-800 active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Mobile Fixed Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Primary Navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center h-full px-1 transition-colors cursor-pointer ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="mt-1 text-[10px] font-semibold leading-none truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add / Edit Expense Modal */}
      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        lang={lang}
        editingExpense={editingExpense}
        onClose={() => setIsExpenseModalOpen(false)}
        onSubmit={handleSubmitExpense}
      />

      {/* Monthly Income Modal */}
      <IncomeModal
        isOpen={incomeModalMonthKey !== null}
        lang={lang}
        monthLabel={incomeModalLabel}
        currentIncome={incomeModalCurrentValue}
        currentNotes={incomeModalCurrentBudget?.notes || ''}
        onClose={() => setIncomeModalMonthKey(null)}
        onSave={handleSaveMonthlyIncome}
      />

      {/* Clean Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [lang] = useState<Language>(getInitialLanguage);
  return (
    <ErrorBoundary lang={lang}>
      <GharKaHisabApp />
    </ErrorBoundary>
  );
}
