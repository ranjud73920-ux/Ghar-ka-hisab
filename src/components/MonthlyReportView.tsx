import React, {useMemo, useState} from 'react';
import {BarChart3, FileText, PieChart, Wallet} from 'lucide-react';
import {EXPENSE_CATEGORIES} from '../data/categories';
import {
  formatINR,
  getMonthLabel,
  MONTH_NAMES,
  TRANSLATIONS,
} from '../i18n/translations';
import type {Expense, ExpenseCategory, Language, MonthlyBudget, UserProfile} from '../types';

interface MonthlyReportViewProps {
  lang: Language;
  expenses: Expense[];
  budgets: Record<string, MonthlyBudget>;
  profile: UserProfile | null;
  selectedYear: number;
  selectedMonth: number;
  onChangeYear: (year: number) => void;
  onChangeMonth: (month: number) => void;
  onOpenIncomeModal: (monthKey: string) => void;
  onOpenReceiptForMonth: (year: number, month: number) => void;
}

export const MonthlyReportView: React.FC<MonthlyReportViewProps> = ({
  lang,
  expenses,
  budgets,
  profile,
  selectedYear,
  selectedMonth,
  onChangeYear,
  onChangeMonth,
  onOpenIncomeModal,
  onOpenReceiptForMonth,
}) => {
  const t = TRANSLATIONS[lang];
  const [chartMode, setChartMode] = useState<'bar' | 'donut'>('bar');
  const [activeCategory, setActiveCategory] = useState<ExpenseCategory | null>(null);

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthLabel = getMonthLabel(selectedYear, selectedMonth, lang);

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

  const report = useMemo(() => {
    const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
    const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const dailyAvg = monthExpenses.length > 0 ? total / daysInMonth : 0;

    const map = new Map<ExpenseCategory, {amount: number; count: number}>();
    for (const exp of monthExpenses) {
      const prev = map.get(exp.category) ?? {amount: 0, count: 0};
      map.set(exp.category, {
        amount: prev.amount + exp.amount,
        count: prev.count + 1,
      });
    }

    const rows = EXPENSE_CATEGORIES.map((cat) => {
      const agg = map.get(cat.id) ?? {amount: 0, count: 0};
      return {
        meta: cat,
        amount: agg.amount,
        count: agg.count,
        share: total > 0 ? (agg.amount / total) * 100 : 0,
      };
    })
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const maxAmount = rows.length > 0 ? rows[0].amount : 0;

    return {
      total,
      count: monthExpenses.length,
      dailyAvg,
      topRow: rows[0] ?? null,
      rows,
      maxAmount,
    };
  }, [expenses, monthKey, selectedYear, selectedMonth]);

  const monthBudget = budgets[monthKey];
  const effectiveIncome =
    monthBudget !== undefined ? monthBudget.income : profile?.defaultMonthlyIncome || 0;
  const savings = effectiveIncome - report.total;

  // Build SVG Donut chart segments
  const donutSegments = useMemo(() => {
    const radius = 78;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return report.rows.map((row) => {
      const length = (row.share / 100) * circumference;
      const seg = {
        ...row,
        strokeDasharray: `${Math.max(2, length - 2)} ${circumference}`,
        strokeDashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [report.rows]);

  const highlightedRow =
    report.rows.find((r) => r.meta.id === activeCategory) ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Month/Year Selectors */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.report.title}
          </h1>
          <p className="text-sm text-blue-700 font-medium mt-0.5">{monthLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t.report.selectMonth}
            value={selectedMonth}
            onChange={(e) => {
              onChangeMonth(Number(e.target.value));
              setActiveCategory(null);
            }}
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
            onChange={(e) => {
              onChangeYear(Number(e.target.value));
              setActiveCategory(null);
            }}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onOpenReceiptForMonth(selectedYear, selectedMonth)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="h-4 w-4" />
            <span>{t.actions.generateReceipt}</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.report.monthlyTotal}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-blue-700">
            {formatINR(report.total)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {report.count} {t.report.totalEntries}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.report.dailyAverage}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(report.dailyAvg)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">{monthLabel}</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-600">{t.report.topCategory}</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 truncate">
            {report.topRow ? report.topRow.meta[lang] : '—'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {report.topRow
              ? `${formatINR(report.topRow.amount)} · ${Math.round(report.topRow.share)}%`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-600">{t.dashboard.monthlySavings}</p>
            <button
              type="button"
              onClick={() => onOpenIncomeModal(monthKey)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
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
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {t.dashboard.monthlyIncome}: {formatINR(effectiveIncome)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500">{t.dashboard.incomeNotSet}</p>
          )}
        </div>
      </div>

      {report.rows.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 py-14 px-6 text-center">
          <p className="text-base font-semibold text-slate-800">{t.report.noMonthData}</p>
          <p className="mt-1 text-sm text-slate-500">{t.report.noMonthDataDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Expense Chart */}
          <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{t.report.chartTitle}</h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setChartMode('bar')}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    chartMode === 'bar'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>{t.report.barView}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('donut')}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    chartMode === 'donut'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PieChart className="h-3.5 w-3.5" />
                  <span>{t.report.donutView}</span>
                </button>
              </div>
            </div>

            {chartMode === 'bar' ? (
              <div className="mt-5 space-y-4">
                {report.rows.map((row) => {
                  const pctOfMax =
                    report.maxAmount > 0 ? Math.max(6, (row.amount / report.maxAmount) * 100) : 0;
                  const isActive = activeCategory === row.meta.id;
                  return (
                    <button
                      key={row.meta.id}
                      type="button"
                      onMouseEnter={() => setActiveCategory(row.meta.id)}
                      onMouseLeave={() => setActiveCategory(null)}
                      onClick={() =>
                        setActiveCategory(isActive ? null : row.meta.id)
                      }
                      className={`w-full text-left rounded-xl p-2 -mx-2 transition-colors cursor-pointer ${
                        isActive ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                        <span className="font-semibold text-slate-800 truncate">
                          {row.meta[lang]}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                          {formatINR(row.amount)}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            ({row.share.toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-3.5 w-full rounded-lg bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-lg transition-all duration-300"
                          style={{
                            width: `${pctOfMax}%`,
                            backgroundColor: row.meta.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 flex flex-col items-center">
                <div className="relative h-56 w-56">
                  <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                    <circle
                      cx="100"
                      cy="100"
                      r="78"
                      fill="none"
                      stroke="#F1F5F9"
                      strokeWidth="26"
                    />
                    {donutSegments.map((seg) => {
                      const isHovered = activeCategory === seg.meta.id;
                      return (
                        <circle
                          key={seg.meta.id}
                          cx="100"
                          cy="100"
                          r="78"
                          fill="none"
                          stroke={seg.meta.color}
                          strokeWidth={isHovered ? 30 : 26}
                          strokeDasharray={seg.strokeDasharray}
                          strokeDashoffset={seg.strokeDashoffset}
                          className="transition-all duration-200 cursor-pointer"
                          onMouseEnter={() => setActiveCategory(seg.meta.id)}
                          onMouseLeave={() => setActiveCategory(null)}
                          onClick={() =>
                            setActiveCategory(
                              activeCategory === seg.meta.id ? null : seg.meta.id,
                            )
                          }
                        />
                      );
                    })}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                    <span className="text-xs font-medium text-slate-500 truncate max-w-[120px]">
                      {highlightedRow ? highlightedRow.meta[lang] : t.report.grandTotal}
                    </span>
                    <span className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {formatINR(highlightedRow ? highlightedRow.amount : report.total)}
                    </span>
                    {highlightedRow && (
                      <span className="text-xs font-semibold text-blue-700 tabular-nums">
                        {highlightedRow.share.toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Clean interactive legend */}
                <div className="mt-6 w-full grid grid-cols-2 gap-2.5">
                  {report.rows.map((row) => (
                    <button
                      key={row.meta.id}
                      type="button"
                      onClick={() =>
                        setActiveCategory(activeCategory === row.meta.id ? null : row.meta.id)
                      }
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                        activeCategory === row.meta.id
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-xs"
                          style={{backgroundColor: row.meta.color}}
                        />
                        <span className="truncate">{row.meta[lang]}</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold shrink-0">
                        {Math.round(row.share)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Category-wise Totals Table */}
          <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{t.report.categoryTable}</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-5 pr-3 text-left">{t.report.categoryCol}</th>
                    <th className="py-3 px-3 text-right">{t.report.entriesCol}</th>
                    <th className="py-3 px-3 text-right">{t.report.shareCol}</th>
                    <th className="py-3 pl-3 pr-5 text-right">{t.report.amountCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map((row) => {
                    const Icon = row.meta.icon;
                    return (
                      <tr key={row.meta.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${row.meta.bgClass} ${row.meta.textClass}`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="font-semibold text-slate-900">{row.meta[lang]}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {row.count}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {row.share.toFixed(1)}%
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums font-bold text-slate-900">
                          {formatINR(row.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-emerald-50/60">
                    <td colSpan={3} className="py-4 pl-5 pr-3 text-base font-bold text-emerald-950">
                      {t.report.grandTotal}
                    </td>
                    <td className="py-4 pl-3 pr-5 text-right text-lg font-bold font-mono tabular-nums text-emerald-800">
                      {formatINR(report.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
