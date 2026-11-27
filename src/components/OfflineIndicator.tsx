import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {TRANSLATIONS} from '../i18n/translations';
import type {Language} from '../types';

export const OfflineIndicator: React.FC<{lang: Language}> = ({lang}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  const t = TRANSLATIONS[lang];

  return (
    <div
      role="status"
      className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs font-medium text-amber-900 flex items-center justify-center gap-2"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
      <span>{t.pwa.offlineBanner}</span>
    </div>
  );
};
