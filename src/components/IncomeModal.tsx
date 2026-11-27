import React, {useEffect, useState} from 'react';
import {Check, Wallet, X} from 'lucide-react';
import {TRANSLATIONS} from '../i18n/translations';
import {SCHEMA_LIMITS, type Language} from '../types';

interface IncomeModalProps {
  isOpen: boolean;
  lang: Language;
  monthLabel: string;
  currentIncome: number;
  currentNotes: string;
  onClose: () => void;
  onSave: (income: number, notes: string) => Promise<void>;
}

export const IncomeModal: React.FC<IncomeModalProps> = ({
  isOpen,
  lang,
  monthLabel,
  currentIncome,
  currentNotes,
  onClose,
  onSave,
}) => {
  const t = TRANSLATIONS[lang];
  const [incomeStr, setIncomeStr] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIncomeStr(currentIncome > 0 ? String(currentIncome) : '');
    setNotes(currentNotes || '');
  }, [isOpen, currentIncome, currentNotes]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Math.min(SCHEMA_LIMITS.INCOME_MAX, parseFloat(incomeStr) || 0));
    setSaving(true);
    try {
      await onSave(Math.round(val * 100) / 100, notes.trim().slice(0, SCHEMA_LIMITS.BUDGET_NOTES_MAX));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.incomeModal.title}</h3>
              <p className="text-xs font-medium text-blue-700">{monthLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-5">{t.incomeModal.desc}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="monthly-income-input" className="block text-sm font-semibold text-slate-800 mb-1.5">
              {t.incomeModal.incomeLabel}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-emerald-700">
                ₹
              </span>
              <input
                id="monthly-income-input"
                type="number"
                inputMode="decimal"
                min="0"
                max={SCHEMA_LIMITS.INCOME_MAX}
                step="1"
                autoFocus
                value={incomeStr}
                onChange={(e) => setIncomeStr(e.target.value)}
                placeholder="30000"
                className="w-full min-h-[52px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-xl font-bold font-mono tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="monthly-income-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
              {t.incomeModal.notesLabel}
            </label>
            <input
              id="monthly-income-notes"
              type="text"
              maxLength={SCHEMA_LIMITS.BUDGET_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.incomeModal.notesPlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.6] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{t.actions.save}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
