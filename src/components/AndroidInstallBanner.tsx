import React, {useState} from 'react';
import {Download, HelpCircle, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {TRANSLATIONS} from '../i18n/translations';
import type {Language} from '../types';
import {InstallGuideModal} from './PWAInstallButton';

interface AndroidInstallBannerProps {
  lang: Language;
}

const DISMISS_KEY = 'ghar_ka_hisab_install_banner_dismissed';

export const AndroidInstallBanner: React.FC<AndroidInstallBannerProps> = ({lang}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed) {
    return null;
  }

  const t = TRANSLATIONS[lang];

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
  };

  const handlePrimaryInstall = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <section className="no-print rounded-2xl bg-white border border-blue-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <img
            src="/icon.svg"
            alt={t.appName}
            className="h-11 w-11 rounded-xl shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {t.pwa.bannerTitle}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 leading-snug">
              {t.pwa.bannerDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryInstall}
            className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{t.actions.installApp}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 shrink-0 text-blue-700" />
            <span>{t.pwa.openVisualGuide}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t.pwa.dismiss}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </section>

      <InstallGuideModal
        isOpen={showGuide}
        lang={lang}
        isInstallable={isInstallable}
        isIOS={isIOS}
        onInstallNow={install}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
};
