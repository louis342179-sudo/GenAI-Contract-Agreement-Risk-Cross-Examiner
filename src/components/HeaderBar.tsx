import { ShieldCheck, WifiOff, Scale } from 'lucide-react';
import type { AuditMeta, LanguageCode } from '../types/contract.ts';

interface HeaderBarProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  meta: AuditMeta;
}

export function HeaderBar({ language, onLanguageChange, meta }: HeaderBarProps) {
  const isLive = meta.mode === 'live';

  return (
    <header className="bg-white border-b border-slate-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-900 text-white flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
              ClauseShield India
            </h1>
            <p className="text-xs text-slate-600 leading-snug">
              Informational Risk Audit Only — Not Formal Legal Advice.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-6 w-full sm:w-auto shrink-0">
          <div
            className="flex items-center gap-2 text-xs font-medium text-slate-700"
            aria-live="polite"
          >
            {isLive ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Live Gemini Audit</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Offline Demo Mode</span>
              </>
            )}
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600 font-mono tabular-nums">
              {meta.latencyMs}ms · {meta.cacheStatus}
            </span>
          </div>

          <div
            role="group"
            aria-label="Audit summary language"
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              aria-pressed={language === 'en'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hi')}
              aria-pressed={language === 'hi'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === 'hi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
