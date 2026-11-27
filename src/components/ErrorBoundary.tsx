import React from 'react';
import {AlertTriangle, RefreshCw} from 'lucide-react';
import {TRANSLATIONS} from '../i18n/translations';
import type {Language} from '../types';

interface Props {
  lang: Language;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {hasError: false, errorMessage: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {hasError: true, errorMessage: error?.message || 'Unexpected error'};
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const t = TRANSLATIONS[this.props.lang];
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{t.errors.boundaryTitle}</h2>
            <p className="mt-2 text-sm text-slate-600">{t.errors.boundaryDesc}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              {t.errors.reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
