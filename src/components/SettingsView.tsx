import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  Globe,
  Info,
  LogOut,
  ShieldCheck,
  Smartphone,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {TRANSLATIONS} from '../i18n/translations';
import {
  SCHEMA_LIMITS,
  type BackupPayload,
  type Expense,
  type Language,
  type MonthlyBudget,
  type UserProfile,
} from '../types';
import {
  exportBackupJSON,
  exportExpensesCSV,
  parseBackupJSON,
} from '../utils/receiptGenerator';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  lang: Language;
  profile: UserProfile | null;
  expenses: Expense[];
  budgets: Record<string, MonthlyBudget>;
  isOfflineMode: boolean;
  onChangeLanguage: (lang: Language) => void;
  onSaveProfile: (updates: {
    displayName: string;
    householdName: string;
    defaultMonthlyIncome: number;
  }) => Promise<void>;
  onRestoreBackup: (payload: BackupPayload) => Promise<number>;
  onConnectCloud: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onToast: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  profile,
  expenses,
  budgets,
  isOfflineMode,
  onChangeLanguage,
  onSaveProfile,
  onRestoreBackup,
  onConnectCloud,
  onSignOut,
  onToast,
}) => {
  const t = TRANSLATIONS[lang];
  const {isInstalled} = usePWAInstall();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [householdName, setHouseholdName] = useState(profile?.householdName || '');
  const [defaultIncomeStr, setDefaultIncomeStr] = useState(
    profile?.defaultMonthlyIncome ? String(profile.defaultMonthlyIncome) : '',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setHouseholdName(profile.householdName || '');
    setDefaultIncomeStr(profile.defaultMonthlyIncome ? String(profile.defaultMonthlyIncome) : '');
  }, [profile]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const incomeVal = Math.max(
        0,
        Math.min(SCHEMA_LIMITS.INCOME_MAX, parseFloat(defaultIncomeStr) || 0),
      );
      await onSaveProfile({
        displayName: displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || 'User',
        householdName:
          householdName.trim().slice(0, SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX) ||
          t.auth.defaultHousehold,
        defaultMonthlyIncome: Math.round(incomeVal * 100) / 100,
      });
      onToast(t.settings.profileSaved);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportJSON = () => {
    exportBackupJSON(
      expenses,
      budgets,
      profile?.householdName || t.appName,
      profile?.defaultMonthlyIncome || 0,
    );
    onToast(t.settings.exportSuccess);
  };

  const handleExportCSV = () => {
    exportExpensesCSV(expenses, lang);
    onToast(t.settings.exportSuccess);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = parseBackupJSON(text);
      if (!parsed) {
        onToast(t.settings.importError);
        return;
      }
      const count = await onRestoreBackup(parsed);
      onToast(`${count} ${t.settings.importSuccess}`);
    } catch {
      onToast(t.settings.importError);
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
        {t.settings.title}
      </h1>

      {/* 1. Language Switcher */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.settings.languageSection}</h2>
            <p className="text-xs sm:text-sm text-slate-500">{t.settings.languageDesc}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeLanguage('hi')}
            className={`min-h-[52px] flex items-center justify-between rounded-xl border px-4 py-3 text-left font-semibold transition-all cursor-pointer ${
              lang === 'hi'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{t.settings.hindiOption}</span>
            {lang === 'hi' && <Check className="h-5 w-5 text-emerald-700" />}
          </button>

          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[52px] flex items-center justify-between rounded-xl border px-4 py-3 text-left font-semibold transition-all cursor-pointer ${
              lang === 'en'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{t.settings.englishOption}</span>
            {lang === 'en' && <Check className="h-5 w-5 text-emerald-700" />}
          </button>
        </div>
      </section>

      {/* 2. Account Settings */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.settings.accountSection}</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isOfflineMode
                ? lang === 'hi'
                  ? 'ऑफ़लाइन डिवाइस मोड (डेटा आपके फ़ोन में सुरक्षित है)'
                  : 'Offline Device Mode (Saved locally on this device)'
                : profile?.email}
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-display-name"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {t.settings.displayName}
              </label>
              <input
                id="settings-display-name"
                type="text"
                required
                maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="settings-household-name"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {t.settings.householdName}
              </label>
              <input
                id="settings-household-name"
                type="text"
                required
                maxLength={SCHEMA_LIMITS.HOUSEHOLD_NAME_MAX}
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-default-income"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {t.settings.defaultIncome}
              </label>
              <input
                id="settings-default-income"
                type="number"
                inputMode="decimal"
                min="0"
                max={SCHEMA_LIMITS.INCOME_MAX}
                value={defaultIncomeStr}
                onChange={(e) => setDefaultIncomeStr(e.target.value)}
                placeholder="0"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 font-mono tabular-nums text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.settings.emailLabel}
              </span>
              <div className="w-full min-h-[46px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-600 truncate">
                {profile?.email || '—'}
              </div>
            </div>
          </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{t.actions.save}</span>
            </button>

            {isOfflineMode ? (
              <button
                type="button"
                onClick={onConnectCloud}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <span>
                  {lang === 'hi'
                    ? 'Google क्लाउड बैकअप जोड़ें (वैकल्पिक)'
                    : 'Connect Google Cloud Sync (Optional)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.actions.signOut}</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* 3. Backup & Restore Data */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.settings.backupSection}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.settings.backupDesc}</p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{t.settings.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{t.settings.exportCsv}</span>
          </button>

          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>{restoring ? t.settings.importing : t.settings.importJson}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* 4. Mobile App Installation (only shown in browser before installing) */}
      {!isInstalled && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-slate-900">{t.settings.pwaSection}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.settings.pwaDesc}</p>

              <div className="mt-4 space-y-3 max-w-md">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <PWAInstallButton lang={lang} variant="full" />
                  <PWAInstallButton lang={lang} variant="compact" alwaysOpenGuide />
                </div>
                <p className="text-xs text-slate-500">{t.settings.pwaManualHint}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Privacy Policy */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{t.settings.privacySection}</h2>
        </div>

        <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed list-disc pl-5">
          {t.settings.privacyPoints.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      </section>

      {/* 6. App Information */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Info className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.settings.aboutSection}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {t.appName} · {t.settings.aboutVersion}
            </p>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">{t.settings.aboutDesc}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
