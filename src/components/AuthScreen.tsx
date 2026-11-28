import React from 'react';
import {
  Cloud,
  FileText,
  Globe,
  Lock,
  WifiOff,
} from 'lucide-react';
import {TRANSLATIONS} from '../i18n/translations';
import type {Language} from '../types';

interface AuthScreenProps {
  lang: Language;
  onToggleLanguage: () => void;
  onSignIn: () => Promise<void>;
  onStartOffline: () => void;
  loading: boolean;
  error: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  lang,
  onToggleLanguage,
  onSignIn,
  onStartOffline,
  loading,
  error,
}) => {
  const t = TRANSLATIONS[lang];

  const features = [
    {icon: Cloud, text: t.auth.featureCloud},
    {icon: Lock, text: t.auth.featurePrivate},
    {icon: WifiOff, text: t.auth.featureOffline},
    {icon: FileText, text: t.auth.featureReceipt},
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Clean top bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <img
            src="/pwa-192x192.png"
            alt={t.appName}
            className="h-9 w-9 rounded-xl shadow-xs"
          />
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="h-4 w-4 text-blue-700" />
            <span>{t.switchLangLabel}</span>
          </button>
        </div>
      </header>

      {/* Main split hero */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left column: Value & clarity */}
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight text-balance">
              {t.auth.welcomeTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {t.auth.welcomeDesc}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {features.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-2xl bg-white border border-slate-200 p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-700 leading-snug pt-0.5">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right column: Sign-in card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3.5 mb-6">
                <img
                  src="/pwa-192x192.png"
                  alt={t.appName}
                  className="h-12 w-12 rounded-2xl shadow-xs"
                />
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{t.appName}</h2>
                  <p className="text-sm text-slate-500">{t.appSubtitle}</p>
                </div>
              </div>

              {/* Clean mini receipt preview showcasing the app */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 mb-6 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500 pb-2.5 border-b border-slate-200">
                  <span className="font-semibold text-slate-700">
                    {lang === 'hi' ? 'नवंबर 2026' : 'November 2026'}
                  </span>
                  <span>{lang === 'hi' ? 'उदाहरण रसीद' : 'Sample Receipt'}</span>
                </div>
                <div className="py-2.5 space-y-1.5 text-slate-700">
                  <div className="flex justify-between">
                    <span>{lang === 'hi' ? 'सब्ज़ी' : 'Vegetables'}</span>
                    <span className="font-mono tabular-nums font-medium">₹20</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{lang === 'hi' ? 'बिजली बिल' : 'Electricity Bill'}</span>
                    <span className="font-mono tabular-nums font-medium">₹500</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{lang === 'hi' ? 'राशन' : 'Grocery / Ration'}</span>
                    <span className="font-mono tabular-nums font-medium">₹1,500</span>
                  </div>
                </div>
                <div className="pt-2.5 border-t border-slate-200 flex justify-between font-bold text-emerald-800">
                  <span>{lang === 'hi' ? 'कुल खर्च' : 'Total Expenses'}</span>
                  <span className="font-mono tabular-nums">₹2,020</span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={onSignIn}
                className="w-full min-h-[52px] inline-flex items-center justify-center gap-3 rounded-xl bg-emerald-700 px-5 py-3.5 text-base font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer shadow-xs"
              >
                <svg className="h-5 w-5 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{loading ? t.auth.signingIn : t.auth.continueGoogle}</span>
              </button>

              <button
                type="button"
                onClick={onStartOffline}
                className="mt-3 w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm sm:text-base font-semibold text-blue-800 hover:bg-blue-100 active:scale-[0.99] transition-all cursor-pointer"
              >
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'बिना इंटरनेट शुरू करें (ऑफ़लाइन मोड)'
                    : 'Start Without Internet (Offline Mode)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
