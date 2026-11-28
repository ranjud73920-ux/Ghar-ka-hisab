import {EXPENSE_CATEGORIES, getCategoryLabel, VALID_CATEGORY_IDS} from '../data/categories';
import {
  formatDisplayDate,
  formatReceiptINR,
  getMonthLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import {
  SCHEMA_LIMITS,
  type BackupPayload,
  type Expense,
  type ExpenseCategory,
  type Language,
  type MonthlyBudget,
} from '../types';

export interface ReceiptCategoryRow {
  category: ExpenseCategory;
  label: string;
  total: number;
  count: number;
}

export interface ReceiptData {
  monthIndex: number;
  year: number;
  monthLabel: string;
  householdName: string;
  categoryRows: ReceiptCategoryRow[];
  expenses: Expense[];
  grandTotal: number;
  monthlyIncome: number;
  monthlySavings: number;
  mode: 'summary' | 'detailed';
}

export function computeReceiptData(
  expenses: Expense[],
  year: number,
  monthIndex: number,
  lang: Language,
  householdName: string,
  monthlyIncome: number,
  mode: 'summary' | 'detailed',
  dailyDate?: string,
): ReceiptData {
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const filtered = expenses
    .filter((e) => (dailyDate ? e.date === dailyDate : e.monthKey === monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalsByCategory = new Map<ExpenseCategory, {total: number; count: number}>();
  let grandTotal = 0;

  for (const exp of filtered) {
    grandTotal += exp.amount;
    const prev = totalsByCategory.get(exp.category) ?? {total: 0, count: 0};
    totalsByCategory.set(exp.category, {
      total: prev.total + exp.amount,
      count: prev.count + 1,
    });
  }

  const categoryRows: ReceiptCategoryRow[] = [];
  for (const cat of EXPENSE_CATEGORIES) {
    const agg = totalsByCategory.get(cat.id);
    if (agg && agg.total > 0) {
      categoryRows.push({
        category: cat.id,
        label: getCategoryLabel(cat.id, lang),
        total: agg.total,
        count: agg.count,
      });
    }
  }

  const periodLabel = dailyDate
    ? formatDisplayDate(dailyDate, lang)
    : getMonthLabel(year, monthIndex, lang);
  const effectiveIncomeForReceipt = dailyDate ? 0 : monthlyIncome;

  return {
    monthIndex,
    year,
    monthLabel: periodLabel,
    householdName,
    categoryRows,
    expenses: filtered,
    grandTotal,
    monthlyIncome: effectiveIncomeForReceipt,
    monthlySavings: effectiveIncomeForReceipt > 0 ? effectiveIncomeForReceipt - grandTotal : 0,
    mode,
  };
}

export function buildReceiptPlainText(data: ReceiptData, lang: Language): string {
  const t = TRANSLATIONS[lang];
  const lines: string[] = [];

  lines.push(t.receipt.receiptHeader);
  if (data.householdName && data.householdName !== t.receipt.receiptHeader) {
    lines.push(data.householdName);
  }
  lines.push(data.monthLabel);
  lines.push('');

  if (data.mode === 'summary') {
    for (const row of data.categoryRows) {
      lines.push(`${row.label}: ${formatReceiptINR(row.total)}`);
    }
  } else {
    for (const exp of data.expenses) {
      const catLabel = getCategoryLabel(exp.category, lang);
      const notePart = exp.notes ? ` (${exp.notes})` : '';
      lines.push(`${exp.date} · ${catLabel}${notePart}: ${formatReceiptINR(exp.amount)}`);
    }
  }

  lines.push('');
  lines.push(`${t.receipt.grandTotalLabel}: ${formatReceiptINR(data.grandTotal)}`);

  if (data.monthlyIncome > 0) {
    lines.push(`${t.receipt.monthlyIncomeLine}: ${formatReceiptINR(data.monthlyIncome)}`);
    lines.push(`${t.receipt.monthlySavingsLine}: ${formatReceiptINR(data.monthlySavings)}`);
  }

  return lines.join('\n');
}

/**
 * Renders the Hindi/English receipt onto a high-DPI HTML5 canvas using the browser's
 * native Devanagari text shaping engine (Noto Sans Devanagari) and exports a crisp PDF via jsPDF.
 */
export async function downloadReceiptPDF(
  data: ReceiptData,
  lang: Language,
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 350)),
    ]);
  }

  const t = TRANSLATIONS[lang];
  const scale = 2;
  const width = 620;
  const padX = 48;

  const rowCount =
    data.mode === 'summary' ? data.categoryRows.length : Math.min(data.expenses.length, 60);
  const rowHeight = data.mode === 'summary' ? 42 : 48;
  const extraIncomeHeight = data.monthlyIncome > 0 ? 74 : 0;
  const height = Math.max(460, 260 + rowCount * rowHeight + extraIncomeHeight + 90);

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.scale(scale, scale);

  // Clean white paper canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top brand accent strip (Green -> Blue)
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, '#15803D');
  grad.addColorStop(1, '#1D4ED8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 10);

  // Subtle outer hairline border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 22, width - 32, height - 38);

  const fontStack = '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';

  // Header
  let y = 70;
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 28px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText(t.receipt.receiptHeader, width / 2, y);

  if (data.householdName) {
    y += 28;
    ctx.fillStyle = '#475569';
    ctx.font = `500 15px ${fontStack}`;
    ctx.fillText(data.householdName, width / 2, y);
  }

  y += 30;
  ctx.fillStyle = '#1D4ED8';
  ctx.font = `600 19px ${fontStack}`;
  ctx.fillText(data.monthLabel, width / 2, y);

  // Divider line
  y += 24;
  ctx.strokeStyle = '#CBD5E1';
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rows
  y += 36;
  if (data.mode === 'summary') {
    for (const row of data.categoryRows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      ctx.font = `500 17px ${fontStack}`;
      ctx.fillText(row.label, padX, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = `600 17px ${fontStack}`;
      ctx.fillText(formatReceiptINR(row.total), width - padX, y);

      // Hairline separator
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, y + 14);
      ctx.lineTo(width - padX, y + 14);
      ctx.stroke();

      y += rowHeight;
    }
  } else {
    const visibleItems = data.expenses.slice(0, 60);
    for (const exp of visibleItems) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      ctx.font = `600 15px ${fontStack}`;
      const catLabel = getCategoryLabel(exp.category, lang);
      ctx.fillText(catLabel, padX, y);

      ctx.fillStyle = '#64748B';
      ctx.font = `400 12px ${fontStack}`;
      const subText = [formatDisplayDate(exp.date, lang), exp.notes].filter(Boolean).join(' · ');
      ctx.fillText(subText.slice(0, 48), padX, y + 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = `600 16px ${fontStack}`;
      ctx.fillText(formatReceiptINR(exp.amount), width - padX, y + 6);

      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, y + 28);
      ctx.lineTo(width - padX, y + 28);
      ctx.stroke();

      y += rowHeight;
    }
  }

  // Grand total box
  y += 6;
  ctx.fillStyle = '#F0FDF4';
  ctx.fillRect(padX - 10, y - 24, width - padX * 2 + 20, 48);
  ctx.strokeStyle = '#BBF7D0';
  ctx.lineWidth = 1;
  ctx.strokeRect(padX - 10, y - 24, width - padX * 2 + 20, 48);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#14532D';
  ctx.font = `700 20px ${fontStack}`;
  ctx.fillText(t.receipt.grandTotalLabel, padX + 4, y + 7);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#15803D';
  ctx.font = `700 22px ${fontStack}`;
  ctx.fillText(formatReceiptINR(data.grandTotal), width - padX - 4, y + 7);

  if (data.monthlyIncome > 0) {
    y += 50;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = `500 15px ${fontStack}`;
    ctx.fillText(t.receipt.monthlyIncomeLine, padX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = `600 15px ${fontStack}`;
    ctx.fillText(formatReceiptINR(data.monthlyIncome), width - padX, y);

    y += 28;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = `500 15px ${fontStack}`;
    ctx.fillText(t.receipt.monthlySavingsLine, padX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = data.monthlySavings >= 0 ? '#15803D' : '#BE123C';
    ctx.font = `700 16px ${fontStack}`;
    ctx.fillText(formatReceiptINR(data.monthlySavings), width - padX, y);
  }

  // Footer date
  const todayStr = formatDisplayDate(new Date().toISOString().slice(0, 10), lang);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `400 12px ${fontStack}`;
  ctx.fillText(`${t.receipt.generatedOn}: ${todayStr}`, width / 2, height - 34);

  const {jsPDF} = await import('jspdf');
  const imgData = canvas.toDataURL('image/png');
  const pdfWidthMm = 148; // A5 portrait receipt size
  const pdfHeightMm = (height / width) * pdfWidthMm;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pdfWidthMm, Math.max(210, pdfHeightMm + 16)],
  });

  pdf.addImage(imgData, 'PNG', 8, 8, pdfWidthMm - 16, ((pdfWidthMm - 16) * height) / width);
  const monthNum = String(data.monthIndex + 1).padStart(2, '0');
  pdf.save(`ghar-ka-hisab-${data.year}-${monthNum}.pdf`);
}

export function exportBackupJSON(
  expenses: Expense[],
  budgets: Record<string, MonthlyBudget>,
  householdName: string,
  defaultMonthlyIncome: number,
): void {
  const payload: BackupPayload = {
    app: 'ghar-ka-hisab',
    version: 1,
    exportedAt: new Date().toISOString(),
    householdName,
    defaultMonthlyIncome,
    expenses: expenses.map((e) => ({
      category: e.category,
      amount: e.amount,
      date: e.date,
      notes: e.notes,
    })),
    monthlyBudgets: Object.values(budgets).map((b) => ({
      monthKey: b.monthKey,
      income: b.income,
      notes: b.notes,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ghar-ka-hisab-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportExpensesCSV(expenses: Expense[], lang: Language): void {
  const headers =
    lang === 'hi'
      ? ['तारीख', 'श्रेणी', 'राशि (₹)', 'नोट']
      : ['Date', 'Category', 'Amount (INR)', 'Notes'];

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = expenses.map((e) => [
    e.date,
    getCategoryLabel(e.category, lang),
    String(e.amount),
    e.notes || '',
  ]);

  // Prepend UTF-8 BOM so Hindi Devanagari renders cleanly in Microsoft Excel
  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ghar-ka-hisab-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(rawText: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
    if (parsed.app !== 'ghar-ka-hisab' || !Array.isArray(parsed.expenses)) {
      return null;
    }

    const validExpenses = parsed.expenses
      .filter((e): e is BackupPayload['expenses'][number] => {
        if (!e || typeof e !== 'object') return false;
        if (!VALID_CATEGORY_IDS.has(String(e.category))) return false;
        if (typeof e.date !== 'string' || !SCHEMA_LIMITS.DATE_PATTERN.test(e.date)) return false;
        const amt = Number(e.amount);
        if (!Number.isFinite(amt) || amt <= 0 || amt > SCHEMA_LIMITS.AMOUNT_MAX) return false;
        return true;
      })
      .map((e) => ({
        category: e.category,
        amount: Math.round(Number(e.amount) * 100) / 100,
        date: e.date,
        notes: String(e.notes || '').slice(0, SCHEMA_LIMITS.NOTES_MAX),
      }));

    const validBudgets = Array.isArray(parsed.monthlyBudgets)
      ? parsed.monthlyBudgets
          .filter((b): b is BackupPayload['monthlyBudgets'][number] => {
            if (!b || typeof b !== 'object') return false;
            if (typeof b.monthKey !== 'string' || !SCHEMA_LIMITS.MONTH_PATTERN.test(b.monthKey)) {
              return false;
            }
            const inc = Number(b.income);
            return Number.isFinite(inc) && inc >= 0 && inc <= SCHEMA_LIMITS.INCOME_MAX;
          })
          .map((b) => ({
            monthKey: b.monthKey,
            income: Math.round(Number(b.income) * 100) / 100,
            notes: String(b.notes || '').slice(0, SCHEMA_LIMITS.BUDGET_NOTES_MAX),
          }))
      : [];

    return {
      app: 'ghar-ka-hisab',
      version: 1,
      exportedAt: String(parsed.exportedAt || new Date().toISOString()),
      householdName: String(parsed.householdName || '').slice(0, SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX),
      defaultMonthlyIncome: Math.max(0, Number(parsed.defaultMonthlyIncome) || 0),
      expenses: validExpenses,
      monthlyBudgets: validBudgets,
    };
  } catch {
    return null;
  }
}
