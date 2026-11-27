import React, {useMemo, useState} from 'react';
import {
  CloudUpload,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {CATEGORY_MAP, EXPENSE_CATEGORIES, getCategoryLabel} from '../data/categories';
import {
  formatDisplayDate,
  formatINR,
  getTodayISO,
  TRANSLATIONS,
} from '../i18n/translations';
import type {Expense, ExpenseCategory, Language} from '../types';

type DatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

interface ExpenseHistoryViewProps {
  lang: Language;
  expenses: Expense[];
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export const ExpenseHistoryView: React.FC<ExpenseHistoryViewProps> = ({
  lang,
  expenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) => {
  const t = TRANSLATIONS[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ExpenseCategory>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [deletingTarget, setDeletingTarget] = useState<Expense | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const todayISO = getTodayISO();
  const currentMonthKey = todayISO.slice(0, 7);

  const weekAgoISO = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) {
        return false;
      }

      if (datePreset === 'today' && exp.date !== todayISO) return false;
      if (datePreset === 'week' && exp.date < weekAgoISO) return false;
      if (datePreset === 'month' && exp.monthKey !== currentMonthKey) return false;
      if (datePreset === 'custom') {
        if (fromDate && exp.date < fromDate) return false;
        if (toDate && exp.date > toDate) return false;
      }

      if (q) {
        const meta = CATEGORY_MAP[exp.category];
        const haystack = [
          meta.hi,
          meta.en,
          exp.notes,
          exp.date,
          String(exp.amount),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    expenses,
    searchQuery,
    selectedCategory,
    datePreset,
    fromDate,
    toDate,
    todayISO,
    weekAgoISO,
    currentMonthKey,
  ]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    datePreset !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  const confirmDelete = async () => {
    if (!deletingTarget) return;
    setDeletingBusy(true);
    try {
      await onDeleteExpense(deletingTarget.id);
      setDeletingTarget(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  const presets: {id: DatePreset; label: string}[] = [
    {id: 'all', label: t.history.allDates},
    {id: 'today', label: t.history.today},
    {id: 'week', label: t.history.thisWeek},
    {id: 'month', label: t.history.thisMonth},
    {id: 'custom', label: t.history.customRange},
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.history.title}
        </h1>
        <button
          type="button"
          onClick={onAddExpense}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t.actions.addExpense}</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-7 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {/* Category Dropdown */}
          <div className="md:col-span-5">
            <select
              aria-label={t.form.category}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'all' | ExpenseCategory)}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
            >
              <option value="all">{t.history.allCategories}</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat[lang]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Filter Segmented Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  datePreset === p.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.actions.resetFilters}</span>
            </button>
          )}
        </div>

        {/* Custom Date Range Pickers */}
        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="filter-from-date" className="block text-xs font-medium text-slate-600 mb-1">
                {t.history.fromDate}
              </label>
              <input
                id="filter-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="filter-to-date" className="block text-xs font-medium text-slate-600 mb-1">
                {t.history.toDate}
              </label>
              <input
                id="filter-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtered Subtotal Bar */}
      <div className="flex items-center justify-between px-1 text-sm">
        <span className="text-slate-600 font-medium tabular-nums">
          {filteredExpenses.length} {t.history.matchingEntries}
        </span>
        <span className="text-slate-900 font-bold">
          {t.history.filteredTotal}:{' '}
          <span className="font-mono tabular-nums text-emerald-700">
            {formatINR(filteredTotal)}
          </span>
        </span>
      </div>

      {/* Expense List */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        {filteredExpenses.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-base font-semibold text-slate-800">
              {expenses.length === 0 ? t.dashboard.noExpensesYet : t.history.noMatching}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {expenses.length === 0 ? t.dashboard.noExpensesDesc : t.history.noMatchingDesc}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.actions.resetFilters}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredExpenses.map((exp) => {
              const cat = CATEGORY_MAP[exp.category];
              const Icon = cat.icon;
              return (
                <div
                  key={exp.id}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cat.bgClass} ${cat.textClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                        {getCategoryLabel(exp.category, lang)}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-500 truncate">
                        {formatDisplayDate(exp.date, lang)}
                        {exp.notes ? ` · ${exp.notes}` : ''}
                        {exp.hasPendingWrites ? ` · ${t.dashboard.savedOfflineSync}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {exp.hasPendingWrites && (
                      <CloudUpload className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    )}
                    <span className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 mr-1 sm:mr-2">
                      {formatINR(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditExpense(exp)}
                      aria-label={t.actions.edit}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTarget(exp)}
                      aria-label={t.actions.delete}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deletingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setDeletingTarget(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-900">{t.history.confirmDeleteTitle}</h3>
            <p className="mt-2 text-sm text-slate-600">{t.history.confirmDeleteDesc}</p>

            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-slate-900">
                  {getCategoryLabel(deletingTarget.category, lang)}
                </p>
                <p className="text-xs text-slate-500">
                  {formatDisplayDate(deletingTarget.date, lang)}
                </p>
              </div>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatINR(deletingTarget.amount)}
              </span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingTarget(null)}
                className="flex-1 min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={confirmDelete}
                className="flex-1 min-h-[46px] rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60 cursor-pointer"
              >
                {t.actions.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
