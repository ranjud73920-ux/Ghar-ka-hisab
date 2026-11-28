import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  MoreVertical,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {TRANSLATIONS} from '../i18n/translations';
import type {Language} from '../types';

interface InstallGuideModalProps {
  isOpen: boolean;
  lang: Language;
  isInstallable: boolean;
  isIOS: boolean;
  onInstallNow: () => Promise<boolean>;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  isOpen,
  lang,
  isInstallable,
  isIOS,
  onInstallNow,
  onClose,
}) => {
  const t = TRANSLATIONS[lang];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  const appUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '';

  useEffect(() => {
    if (!isOpen || !appUrl) return;
    let active = true;
    QRCode.toDataURL(appUrl, {
      width: 176,
      margin: 1,
      color: {dark: '#0F172A', light: '#FFFFFF'},
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore QR generation errors
      });
    return () => {
      active = false;
    };
  }, [isOpen, appUrl]);

  if (!isOpen) return null;

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${t.pwa.whatsappLinkText}\n${appUrl}`,
  )}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(appUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = appUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore copy errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <img src="/pwa-192x192.png" alt={t.appName} className="h-10 w-10 rounded-xl shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.pwa.installGuideTitle}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.pwa.installGuideSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Direct One-Tap Native Install CTA when browser supports it */}
          {isInstallable && (
            <button
              type="button"
              onClick={async () => {
                const ok = await onInstallNow();
                if (ok) onClose();
              }}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="h-5 w-5" />
              <span>{t.pwa.oneTapInstallBtn}</span>
            </button>
          )}

          {/* Friendly reassurance: No APK needed */}
          <p className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-3 text-xs sm:text-sm text-emerald-950 leading-relaxed">
            {t.pwa.noApkNeeded}
          </p>

          {/* Visual 3-Step Guide */}
          {isIOS ? (
            <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
              <p>{t.pwa.iosStep1}</p>
              <p>{t.pwa.iosStep2}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Step 1 visual */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  {/* Mini visual Chrome bar */}
                  <div className="mb-3 rounded-xl bg-white border border-slate-200 p-2.5 flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-semibold text-emerald-700 truncate">
                      {t.appName}
                    </span>
                    <Smartphone className="h-4 w-4 text-blue-700 shrink-0" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.pwa.step1Title}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{t.pwa.step1Desc}</p>
                </div>
              </div>

              {/* Step 2 visual */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  {/* Mini visual 3-dots menu highlight */}
                  <div className="mb-3 rounded-xl bg-white border border-slate-200 p-2.5 flex items-center justify-between text-[11px] text-slate-600">
                    <span className="truncate font-mono text-slate-500">chrome</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-700 text-white">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.pwa.step2Title}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{t.pwa.step2Desc}</p>
                </div>
              </div>

              {/* Step 3 visual */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  {/* Mini visual Home screen app icon */}
                  <div className="mb-3 rounded-xl bg-white border border-slate-200 p-2.5 flex items-center gap-2 text-[11px]">
                    <img src="/icon.svg" alt="" className="h-6 w-6 rounded-md shrink-0" />
                    <span className="font-semibold text-emerald-800 truncate">
                      Install app ✓
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.pwa.step3Title}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{t.pwa.step3Desc}</p>
                </div>
              </div>
            </div>
          )}

          {/* Open on Phone via QR Code or WhatsApp Link */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              {qrDataUrl && (
                <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2">
                  <img
                    src={qrDataUrl}
                    alt="QR Code"
                    className="h-36 w-36 block"
                  />
                </div>
              )}

              <div className="flex-1 text-center sm:text-left space-y-3 w-full">
                <div>
                  <p className="text-sm font-bold text-slate-900">{t.pwa.qrTitle}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{t.pwa.qrDesc}</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                  >
                    <Share2 className="h-4 w-4 shrink-0" />
                    <span>{t.pwa.sendToWhatsapp}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" />
                    )}
                    <span>{copiedLink ? t.pwa.linkCopied : t.pwa.copyAppLink}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {t.actions.close}
          </button>
        </div>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'compact' | 'full';
  alwaysOpenGuide?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'compact',
  alwaysOpenGuide = false,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const t = TRANSLATIONS[lang];

  if (isInstalled && !alwaysOpenGuide) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable && !alwaysOpenGuide) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'full'
            ? 'inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{alwaysOpenGuide ? t.pwa.openVisualGuide : t.actions.installApp}</span>
      </button>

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
