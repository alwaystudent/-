import React, { Component, ErrorInfo, ReactNode } from 'react';
import { LANGUAGE_MAP, translate } from '../i18n';
import { isValidLanguageCode, type LanguageCode } from '../i18n/types';

import { forceRefreshForError } from '../utils/autoUpdate';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function getFallbackLang(): LanguageCode {
  try {
    const saved = window.localStorage.getItem('quran_app_language_v1');
    if (isValidLanguageCode(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured to prevent a blank frozen screen on older browsers
  }

  handleReload = () => {
    void forceRefreshForError();
  };

  render() {
    if (this.state.hasError) {
      const lang = getFallbackLang();
      const dir = LANGUAGE_MAP[lang].dir;
      return (
        <div
          dir={dir}
          className="min-h-screen flex items-center justify-center p-6 bg-[#f5f3ee] text-[#30332b]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#fffdf8] border border-[#d3cebe] border-t-[3px] border-t-[#a88c62] p-6 text-center space-y-4 shadow-sm">
            <h1 className="text-lg font-bold text-[#30332b]">{translate(lang, 'error.title')}</h1>
            <p className="text-sm text-[#5c5b4f] leading-relaxed">
              {translate(lang, 'error.desc')}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 rounded-xl bg-[#5b6b54] text-[#faf8f1] text-sm font-bold hover:bg-[#4a5844] transition-colors cursor-pointer"
            >
              {translate(lang, 'error.reload')}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
