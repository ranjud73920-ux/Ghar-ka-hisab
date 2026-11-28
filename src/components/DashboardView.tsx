import React, {useMemo} from 'react';
import {
  ArrowRight,
  CloudUpload,
  Pencil,
  Plus,
  Printer,
  Wallet,
} from 'lucide-react';
import {CATEGORY_MAP, EXPENSE_CATEGORIES, getCategoryLabel} from '../data/categories';
import {
  formatDisplayDate,
  formatINR,
  getMonthLabel,
  getTodayISO,
  TRANSLATIONS,
} from '../i18n/translations';
import type {Expense, ExpenseCategory, Language, MonthlyBudget, UserProfile} from '../types';

interface DashboardViewProps {
  lang: Language;
  profile: UserProfile | null;
  expenses: Expense[];
  budgets: Record<string, MonthlyBudget>;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onOpenIncomeModal: (monthKey: string) => void;
  onViewAllHistory: () => void;
  onOpenReceipt: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  profile,
  expenses,
  budgets,
  onAddExpense,
  onEditExpense,
  onOpenIncomeModal,
  onViewAllHistory,
  onOpenReceipt,
}) => {
  const t = TRANSLATIONS[lang];
  const todayISO = getTodayISO();
  const currentMonthKey = todayISO.slice(0, 7);
  const now = new Date();
  const currentMonthLabel = getMonthLabel(now.getFullYear(), now.getMonth(), lang);

  const metrics = useMemo(() => {
    let todayTotal = 0;
    let todayCount = 0;
    let monthTotal = 0;
    let monthCount = 0;
    let allTimeTotal = 0;

    const categoryTotals = new Map<ExpenseCategory, {amount: number; count: number}>();

    for (const exp of expenses) {
      allTimeTotal += exp.amount;
      if (exp.date === todayISO) {
        todayTotal += exp.amount;
        todayCount += 1;
      }
      if (exp.monthKey === currentMonthKey) {
        monthTotal += exp.amount;
        monthCount += 1;
        const prev = categoryTotals.get(exp.category) ?? {amount: 0, count: 0};
        categoryTotals.set(exp.category, {
          amount: prev.amount + exp.amount,
          count: prev.count + 1,
        });
      }
    }

    const categoriesRanked = EXPENSE_CATEGORIES.map((cat) => {
      const stat = categoryTotals.get(cat.id) ?? {amount: 0, count: 0};
      return {
        meta: cat,
        amount: stat.amount,
        count: stat.count,
        share: monthTotal > 0 ? (stat.amount / monthTotal) * 100 : 0,
      };
    })
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    return {
      todayTotal,
      todayCount,
      monthTotal,
      monthCount,
      allTimeTotal,
      categoriesRanked,
    };
  }, [expenses, todayISO, currentMonthKey]);

  const monthBudget = budgets[currentMonthKey];
  const effectiveIncome =
    monthBudget !== undefined ? monthBudget.income : profile?.defaultMonthlyIncome || 0;
  const savings = effectiveIncome - metrics.monthTotal;
  const usedPct =
    effectiveIncome > 0 ? Math.min(100, Math.round((metrics.monthTotal / effectiveIncome) * 100)) : 0;

  const recentExpenses = expenses.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Hero Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">{currentMonthLabel}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-0.5">
            {profile?.householdName || t.appName}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenReceipt}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{lang === 'hi' ? 'रसीद / प्रिंट' : 'Receipt / Print'}</span>
          </button>

          <button
            type="button"
            onClick={onAddExpense}
            className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-base font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Plus className="h-5 w-5" />
            <span>{t.actions.addExpense}</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Today's Expenses */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.dashboard.todayExpense}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(metrics.todayTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {formatDisplayDate(todayISO, lang)} · {metrics.todayCount} {t.dashboard.entriesCount}
          </p>
        </div>

        {/* This Month's Total */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.dashboard.thisMonthExpense}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-blue-700">
            {formatINR(metrics.monthTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {currentMonthLabel} · {metrics.monthCount} {t.dashboard.entriesCount}
          </p>
        </div>

        {/* Total Expenses All Time */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.dashboard.totalExpenses}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(metrics.allTimeTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {expenses.length} {t.dashboard.entriesCount}
          </p>
        </div>

        {/* Monthly Savings (Optional Income Feature) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-600">{t.dashboard.monthlySavings}</p>
              <button
                type="button"
                onClick={() => onOpenIncomeModal(currentMonthKey)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>{effectiveIncome > 0 ? t.dashboard.editIncome : t.dashboard.setIncome}</span>
              </button>
            </div>

            {effectiveIncome > 0 ? (
              <>
                <p
                  className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                    savings >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatINR(savings)}
                </p>
                <div className="mt-2.5">
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        savings >= 0 ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                      style={{width: `${usedPct}%`}}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                    {t.dashboard.monthlyIncome}: {formatINR(effectiveIncome)} ·{' '}
                    {savings >= 0 ? `${usedPct}% ${t.dashboard.budgetUsed}` : t.dashboard.overspent}
                  </p>
                </div>
              </>
            ) : (
              <div className="mt-2">
                <p className="text-sm text-slate-500 leading-snug">{t.dashboard.incomeNotSet}</p>
                <button
                  type="button"
                  onClick={() => onOpenIncomeModal(currentMonthKey)}
                  className="mt-3 min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.dashboard.setIncome}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category-wise Breakdown */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">{t.dashboard.categoryBreakdown}</h2>
            <span className="text-xs font-medium text-slate-500">{currentMonthLabel}</span>
          </div>

          {metrics.categoriesRanked.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-semibold text-slate-800">{t.dashboard.noExpensesYet}</p>
              <p className="mt-1 text-sm text-slate-500">{t.dashboard.noExpensesDesc}</p>
              <button
                type="button"
                onClick={onAddExpense}
                className="mt-5 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t.actions.addExpense}</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {metrics.categoriesRanked.map(({meta, amount, count, share}) => {
                const Icon = meta.icon;
                return (
                  <div key={meta.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.bgClass} ${meta.textClass}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {meta[lang]}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {count} {t.dashboard.entriesCount} · {Math.round(share)}%
                          </p>
                        </div>
                      </div>
                      <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 shrink-0">
                        {formatINR(amount)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{width: `${Math.max(4, share)}%`, backgroundColor: meta.color}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Expenses */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">{t.dashboard.recentExpenses}</h2>
            {expenses.length > 0 && (
              <button
                type="button"
                onClick={onViewAllHistory}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                <span>{t.actions.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {recentExpenses.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500">{t.dashboard.noExpensesYet}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentExpenses.map((exp) => {
                const cat = CATEGORY_MAP[exp.category];
                const Icon = cat.icon;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onEditExpense(exp)}
                    className="w-full min-h-[64px] py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.bgClass} ${cat.textClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {getCategoryLabel(exp.category, lang)}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {formatDisplayDate(exp.date, lang)}
                          {exp.notes ? ` · ${exp.notes}` : ''}
                          {exp.hasPendingWrites ? ` · ${t.dashboard.savedOfflineSync}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {exp.hasPendingWrites && (
                        <CloudUpload className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                      )}
                      <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900">
                        {formatINR(exp.amount)}
                      </span>
                      <Pencil className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
