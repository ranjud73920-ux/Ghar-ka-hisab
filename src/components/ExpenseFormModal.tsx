import React, {useEffect, useState} from 'react';
import {Calendar, Check, X} from 'lucide-react';
import {EXPENSE_CATEGORIES} from '../data/categories';
import {getTodayISO, getYesterdayISO, TRANSLATIONS} from '../i18n/translations';
import {
  SCHEMA_LIMITS,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
  type Language,
} from '../types';

interface ExpenseFormModalProps {
  isOpen: boolean;
  lang: Language;
  editingExpense: Expense | null;
  onClose: () => void;
  onSubmit: (input: ExpenseInput, editingId?: string) => Promise<void>;
}

const QUICK_AMOUNTS = [20, 50, 100, 500, 1000];

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  isOpen,
  lang,
  editingExpense,
  onClose,
  onSubmit,
}) => {
  const t = TRANSLATIONS[lang];
  const [category, setCategory] = useState<ExpenseCategory>('vegetables');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setCategory(editingExpense.category);
      setAmountStr(String(editingExpense.amount));
      setDate(editingExpense.date);
      setNotes(editingExpense.notes || '');
    } else {
      setCategory('vegetables');
      setAmountStr('');
      setDate(getTodayISO());
      setNotes('');
    }
    setErrorMsg(null);
  }, [isOpen, editingExpense]);

  if (!isOpen) return null;

  const handleQuickAdd = (delta: number) => {
    const current = parseFloat(amountStr) || 0;
    const next = Math.min(SCHEMA_LIMITS.AMOUNT_MAX, Math.round((current + delta) * 100) / 100);
    setAmountStr(String(next));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amountStr);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > SCHEMA_LIMITS.AMOUNT_MAX) {
      setErrorMsg(t.form.invalidAmount);
      return;
    }
    if (!SCHEMA_LIMITS.DATE_PATTERN.test(date)) {
      setErrorMsg(t.form.invalidDate);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(
        {
          category,
          amount: Math.round(parsed * 100) / 100,
          date,
          notes: notes.trim().slice(0, SCHEMA_LIMITS.NOTES_MAX),
        },
        editingExpense?.id,
      );
      onClose();
    } catch {
      setErrorMsg(t.form.saveError);
    } finally {
      setSubmitting(false);
    }
  };

  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-100">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            {editingExpense ? t.actions.editExpense : t.actions.addExpense}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {/* Amount Input */}
          <div>
            <label
              htmlFor="expense-amount"
              className="block text-sm font-semibold text-slate-800 mb-2"
            >
              {t.form.amount}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-emerald-700">
                ₹
              </span>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={SCHEMA_LIMITS.AMOUNT_MAX}
                required
                autoFocus
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={t.form.amountPlaceholder}
                className="w-full min-h-[56px] rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-2xl font-bold font-mono tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:text-base placeholder:font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            {/* Quick amount buttons */}
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold font-mono tabular-nums text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  +₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Category Grid */}
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-2.5">
              {t.form.category}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[48px] flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cat.bgClass} ${cat.textClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-medium leading-tight truncate">
                      {cat[lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="expense-date"
                className="text-sm font-semibold text-slate-800"
              >
                {t.form.date}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDate(todayISO)}
                  className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    date === todayISO
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.form.today}
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayISO)}
                  className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    date === yesterdayISO
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.form.yesterday}
                </button>
              </div>
            </div>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="expense-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="expense-notes"
                className="text-sm font-semibold text-slate-800"
              >
                {t.form.notes}
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {notes.length}/{SCHEMA_LIMITS.NOTES_MAX}
              </span>
            </div>
            <textarea
              id="expense-notes"
              rows={2}
              maxLength={SCHEMA_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.form.notesPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 resize-none"
            />
          </div>

          {/* Submit buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-[2] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-base font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
            >
              <Check className="h-5 w-5" />
              <span>
                {editingExpense ? t.actions.updateExpense : t.actions.saveExpense}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
