import React, {useMemo, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Plus,
  Printer,
  Share2,
} from 'lucide-react';
import {getCategoryLabel} from '../data/categories';
import {
  formatDisplayDate,
  formatReceiptINR,
  getTodayISO,
  MONTH_NAMES,
  TRANSLATIONS,
} from '../i18n/translations';
import type {Expense, Language, MonthlyBudget, UserProfile} from '../types';
import {
  buildReceiptPlainText,
  computeReceiptData,
  downloadReceiptPDF,
} from '../utils/receiptGenerator';

interface ReceiptViewProps {
  lang: Language;
  expenses: Expense[];
  budgets: Record<string, MonthlyBudget>;
  profile: UserProfile | null;
  selectedYear: number;
  selectedMonth: number;
  onChangeYear: (year: number) => void;
  onChangeMonth: (month: number) => void;
  onAddExpense: () => void;
  onToast: (message: string) => void;
}

export const ReceiptView: React.FC<ReceiptViewProps> = ({
  lang,
  expenses,
  budgets,
  profile,
  selectedYear,
  selectedMonth,
  onChangeYear,
  onChangeMonth,
  onAddExpense,
  onToast,
}) => {
  const t = TRANSLATIONS[lang];
  const [periodType, setPeriodType] = useState<'monthly' | 'daily'>('monthly');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [mode, setMode] = useState<'summary' | 'detailed'>('summary');
  const [copied, setCopied] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthBudget = budgets[monthKey];
  const effectiveIncome =
    monthBudget !== undefined ? monthBudget.income : profile?.defaultMonthlyIncome || 0;

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = new Set<number>([
      currentYear - 2,
      currentYear - 1,
      currentYear,
      currentYear + 1,
    ]);
    for (const exp of expenses) {
      const y = Number(exp.date.slice(0, 4));
      if (y >= 2000 && y <= 2100) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [expenses]);

  const receiptData = useMemo(
    () =>
      computeReceiptData(
        expenses,
        selectedYear,
        selectedMonth,
        lang,
        profile?.householdName || '',
        effectiveIncome,
        mode,
        periodType === 'daily' ? selectedDate : undefined,
      ),
    [
      expenses,
      selectedYear,
      selectedMonth,
      lang,
      profile?.householdName,
      effectiveIncome,
      mode,
      periodType,
      selectedDate,
    ],
  );

  const plainTextReceipt = useMemo(
    () => buildReceiptPlainText(receiptData, lang),
    [receiptData, lang],
  );

  const whatsappUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(plainTextReceipt)}`,
    [plainTextReceipt],
  );

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainTextReceipt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = plainTextReceipt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      onToast(t.receipt.copied);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onToast(t.receipt.copied);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    setGeneratingPdf(true);
    try {
      await downloadReceiptPDF(receiptData, lang);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const todayFormatted = formatDisplayDate(getTodayISO(), lang);
  const hasEntries = receiptData.expenses.length > 0;

  return (
    <div className="space-y-6">
      {/* Header Controls (hidden on print) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t.receipt.title}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t.receipt.subtitle}</p>
          </div>

          {/* Monthly vs Daily receipt switcher */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setPeriodType('monthly')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                periodType === 'monthly'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'hi' ? 'मासिक रसीद' : 'Monthly Receipt'}
            </button>
            <button
              type="button"
              onClick={() => setPeriodType('daily')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                periodType === 'daily'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'hi' ? 'दैनिक रसीद' : 'Daily Receipt'}
            </button>
          </div>
        </div>

        {/* Date / Month & Mode controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {periodType === 'monthly' ? (
            <>
              <select
                aria-label={t.report.selectMonth}
                value={selectedMonth}
                onChange={(e) => onChangeMonth(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none cursor-pointer"
              >
                {MONTH_NAMES[lang].map((name, idx) => (
                  <option key={idx} value={idx}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.report.selectYear}
                value={selectedYear}
                onChange={(e) => onChangeYear(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none cursor-pointer"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <input
              type="date"
              aria-label={t.form.date}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('summary')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'summary'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.receipt.summaryMode}
            </button>
            <button
              type="button"
              onClick={() => setMode('detailed')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'detailed'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.receipt.detailedMode}
            </button>
          </div>
        </div>
      </div>

      {!hasEntries ? (
        <div className="no-print rounded-2xl bg-white border border-slate-200 py-14 px-6 text-center">
          <p className="text-base font-semibold text-slate-800">{t.receipt.noReceiptData}</p>
          <button
            type="button"
            onClick={onAddExpense}
            className="mt-5 min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{t.actions.addExpense}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Digital Receipt Paper Sheet */}
          <div className="lg:col-span-7 print-only-container">
            <article className="mx-auto max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
              {/* Top brand bar */}
              <div className="h-2 w-full bg-gradient-to-r from-emerald-700 to-blue-700" />

              <div className="p-6 sm:p-8">
                {/* Receipt Heading */}
                <div className="text-center pb-5 border-b border-dashed border-slate-300">
                  <img
                    src="/pwa-192x192.png"
                    alt={t.receipt.receiptHeader}
                    className="mx-auto mb-3 h-14 w-14 rounded-2xl"
                  />
                  <h2 className="text-2xl font-bold text-slate-900">{t.receipt.receiptHeader}</h2>
                  {profile?.householdName &&
                    profile.householdName !== t.receipt.receiptHeader && (
                      <p className="mt-1 text-sm font-medium text-slate-600">
                        {profile.householdName}
                      </p>
                    )}
                  <p className="mt-1.5 text-base font-semibold text-blue-700">
                    {receiptData.monthLabel}
                  </p>
                </div>

                {/* Line Items */}
                <div className="py-5 divide-y divide-slate-100">
                  {mode === 'summary'
                    ? receiptData.categoryRows.map((row) => (
                        <div
                          key={row.category}
                          className="py-2.5 flex items-center justify-between gap-4 text-base"
                        >
                          <span className="font-medium text-slate-800">{row.label}</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatReceiptINR(row.total)}
                          </span>
                        </div>
                      ))
                    : receiptData.expenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="py-2.5 flex items-start justify-between gap-4 text-sm sm:text-base"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800">
                              {getCategoryLabel(exp.category, lang)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDisplayDate(exp.date, lang)}
                              {exp.notes ? ` · ${exp.notes}` : ''}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                            {formatReceiptINR(exp.amount)}
                          </span>
                        </div>
                      ))}
                </div>

                {/* Grand Total */}
                <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3.5 flex items-center justify-between gap-4">
                  <span className="text-lg font-bold text-emerald-950">
                    {t.receipt.grandTotalLabel}
                  </span>
                  <span className="text-xl font-bold font-mono tabular-nums text-emerald-800">
                    {formatReceiptINR(receiptData.grandTotal)}
                  </span>
                </div>

                {/* Optional Income & Savings Summary */}
                {receiptData.monthlyIncome > 0 && (
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-200 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{t.receipt.monthlyIncomeLine}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatReceiptINR(receiptData.monthlyIncome)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{t.receipt.monthlySavingsLine}</span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          receiptData.monthlySavings >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatReceiptINR(receiptData.monthlySavings)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Receipt Footer */}
                <p className="mt-6 text-center text-xs text-slate-400">
                  {t.receipt.generatedOn}: {todayFormatted}
                </p>
              </div>
            </article>
          </div>

          {/* 4 Working Receipt Actions + Plain-Text Preview (hidden on print) */}
          <div className="no-print lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <button
                type="button"
                onClick={handlePrint}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>{t.receipt.printReceipt}</span>
              </button>

              <button
                type="button"
                disabled={generatingPdf}
                onClick={handleDownloadPDF}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {generatingPdf ? t.receipt.downloadingPdf : t.receipt.downloadPdf}
                </span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
              >
                <Share2 className="h-4 w-4" />
                <span>{t.receipt.shareWhatsapp}</span>
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? t.receipt.copied : t.receipt.copyReceipt}</span>
              </button>
            </div>

            {/* Exact plain text preview that gets copied / shared */}
            <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4">
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed">
                {plainTextReceipt}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
