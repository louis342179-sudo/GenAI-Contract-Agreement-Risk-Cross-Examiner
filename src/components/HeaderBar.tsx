import { Loader2, ShieldCheck, WifiOff, Scale, Sparkles } from 'lucide-react';
import type { AuditMeta, LanguageCode } from '../types/contract.ts';

interface HeaderBarProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  meta: AuditMeta;
  isAuditing?: boolean;
  fallbackActive?: boolean;
}

export function HeaderBar({
  language,
  onLanguageChange,
  meta,
  isAuditing = false,
  fallbackActive = false,
}: HeaderBarProps) {
  const isLive = meta.mode === 'live';
  const isHi = language === 'hi';

  return (
    <header className="bg-white border-b border-slate-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-900 text-white flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight">
              {isHi ? 'क्लॉज़शील्ड इंडिया (ClauseShield)' : 'ClauseShield India'}
            </h1>
            <p className="text-xs text-slate-600 leading-snug">
              {isHi
                ? 'केवल सूचनात्मक जोखिम समीक्षा — औपचारिक कानूनी सलाह नहीं।'
                : 'Informational Risk Audit Only — Not Formal Legal Advice.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-5 w-full sm:w-auto shrink-0">
          <div
            className="flex items-center gap-2 text-xs font-medium text-slate-700"
            aria-live="polite"
          >
            {isAuditing ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-semibold">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{isHi ? 'लाइव जेमिनी AI जांच जारी...' : 'Connecting Live Gemini AI...'}</span>
              </span>
            ) : isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{isHi ? 'लाइव जेमिनी AI (Live Gemini AI)' : 'Live Gemini AI'}</span>
              </span>
            ) : fallbackActive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                <WifiOff className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                <span>{isHi ? 'ऑफ़लाइन डेमो फ़ॉलबैक' : 'Demo Fallback Active'}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{isHi ? 'त्वरित पूर्वावलोकन · AI तैयार' : 'Instant Preview · Gemini Ready'}</span>
              </span>
            )}
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600 font-mono tabular-nums">
              {isAuditing ? '...' : `${meta.latencyMs}ms · ${meta.cacheStatus}`}
            </span>
          </div>

          <div
            role="group"
            aria-label={isHi ? 'समीक्षा भाषा चुनें' : 'Audit summary language'}
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              aria-pressed={language === 'en'}
              aria-label="Switch language to English"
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
              aria-label="भाषा को हिंदी में बदलें"
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === 'hi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
