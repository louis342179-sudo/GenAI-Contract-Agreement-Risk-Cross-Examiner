import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AuditActionPanel } from './components/AuditActionPanel.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ExposureCenter } from './components/ExposureCenter.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { InputWorkspace } from './components/InputWorkspace.tsx';
import { PRESET_CONTRACTS, buildOfflineFallbackResponse } from './data/presets.ts';
import {
  computeAuditInputHash,
  getCachedAudit,
  setCachedAudit,
} from './logic/auditCache.ts';
import {
  calculateExposureAndRisk,
  getDefaultSlidersForContract,
} from './logic/exposureCalculator.ts';
import { maskIndianPii } from './logic/piiMasker.ts';
import { evaluateStatutoryRules } from './logic/statutoryRules.ts';
import {
  AuditAIResponseSchema,
  type AuditAIResponse,
  type AuditApiResult,
  type AuditMeta,
  type ContractNumbers,
  type LanguageCode,
  type PresetContract,
  type SliderTargets,
} from './types/contract.ts';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const INITIAL_PRESET = PRESET_CONTRACTS[0];

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [rawText, setRawText] = useState<string>(INITIAL_PRESET.rawText);

  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<
    'image/png' | 'image/jpeg' | 'image/webp' | undefined
  >(undefined);
  const [imageError, setImageError] = useState<string | null>(null);

  const [audit, setAudit] = useState<AuditAIResponse>(INITIAL_PRESET.fallbackAudit);
  const [params, setParams] = useState<ContractNumbers>(
    INITIAL_PRESET.fallbackAudit.aiEstimateParams
  );
  const [sliders, setSliders] = useState<SliderTargets>(INITIAL_PRESET.defaultSliders);

  const [meta, setMeta] = useState<AuditMeta>({
    mode: 'offline_fallback',
    latencyMs: 1,
    cacheStatus: 'LOCAL',
    modelUsed: 'Deterministic Local Engine',
  });
  const [isAuditing, setIsAuditing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [geminiKeyMissing, setGeminiKeyMissing] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (active && data && data.geminiConfigured === false) {
          setGeminiKeyMissing(true);
        }
      })
      .catch(() => {
        // Ignore network errors during static offline usage
      });
    return () => {
      active = false;
    };
  }, []);

  const maskingResult = useMemo(() => maskIndianPii(rawText), [rawText]);

  const exposure = useMemo(
    () => calculateExposureAndRisk(audit.contractType, params, sliders),
    [audit.contractType, params, sliders]
  );

  const statutoryRules = useMemo(
    () => evaluateStatutoryRules(audit.contractType, params),
    [audit.contractType, params]
  );

  const handleSelectPreset = (preset: PresetContract) => {
    setActivePresetId(preset.id);
    setRawText(preset.rawText);
    setAudit(preset.fallbackAudit);
    setParams(preset.fallbackAudit.aiEstimateParams);
    setSliders(preset.defaultSliders);
    setApiError(null);
    setMeta({
      mode: 'offline_fallback',
      latencyMs: 1,
      cacheStatus: 'LOCAL',
      modelUsed: 'Deterministic Local Engine',
    });
  };

  const handleChangeText = (nextText: string) => {
    setRawText(nextText);
    const matchingPreset = PRESET_CONTRACTS.find((p) => p.rawText === nextText);
    setActivePresetId(matchingPreset ? matchingPreset.id : null);
    setApiError(null);
  };

  const handleUploadImage = (file: File) => {
    setImageError(null);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setImageError('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image exceeds 2 MB limit. Please crop the clause screenshot and retry.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        setImageError('Could not read selected image file.');
        return;
      }
      setImagePreviewUrl(dataUrl);
      setImageBase64(dataUrl.slice(commaIdx + 1));
      setImageMimeType(file.type as 'image/png' | 'image/jpeg' | 'image/webp');
    };
    reader.onerror = () => {
      setImageError('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImagePreviewUrl(null);
    setImageBase64(undefined);
    setImageMimeType(undefined);
    setImageError(null);
  };

  const handleResetSliders = () => {
    setSliders(getDefaultSlidersForContract(audit.contractType, params));
  };

  const handleRunAudit = async () => {
    if (!rawText.trim() && !imageBase64) return;
    setIsAuditing(true);
    setApiError(null);
    const clientStart = performance.now();

    try {
      const inputHash = await computeAuditInputHash(
        maskingResult.maskedText,
        imageBase64,
        imageMimeType
      );
      const cached = getCachedAudit(inputHash);
      if (cached && cached.meta.mode === 'live') {
        setAudit(cached.audit);
        setParams(cached.audit.aiEstimateParams);
        setSliders(
          getDefaultSlidersForContract(cached.audit.contractType, cached.audit.aiEstimateParams)
        );
        setMeta({
          ...cached.meta,
          latencyMs: Math.max(1, Math.round(performance.now() - clientStart)),
          cacheStatus: 'HIT',
        });
        setIsAuditing(false);
        return;
      }

      const [fetchOutcome] = await Promise.allSettled([
        fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            maskedText: maskingResult.maskedText,
            imageBase64,
            imageMimeType,
          }),
        }),
      ]);

      if (fetchOutcome.status === 'fulfilled' && fetchOutcome.value.ok) {
        const json = (await fetchOutcome.value.json()) as AuditApiResult;
        const parsed = AuditAIResponseSchema.safeParse(json.audit);
        if (parsed.success) {
          setGeminiKeyMissing(false);
          setCachedAudit(inputHash, parsed.data, json.meta);
          setAudit(parsed.data);
          setParams(parsed.data.aiEstimateParams);
          setSliders(
            getDefaultSlidersForContract(parsed.data.contractType, parsed.data.aiEstimateParams)
          );
          setMeta(json.meta);
          setIsAuditing(false);
          return;
        }
      }

      let fallbackMessage = 'Live Gemini audit unavailable; deterministic local fallback active.';
      if (fetchOutcome.status === 'fulfilled') {
        try {
          const errBody = (await fetchOutcome.value.json()) as {
            errorCode?: string;
            message?: string;
          };
          if (errBody.errorCode === 'MISSING_API_KEY') {
            setGeminiKeyMissing(true);
            fallbackMessage =
              'Live Gemini Key Missing — Demo Fallback Active. Using deterministic local extraction.';
          } else if (errBody.message) {
            fallbackMessage = `${errBody.message} Demo Fallback Active.`;
          }
        } catch {
          // Ignore non-JSON error body
        }
      }

      const matchedPreset = PRESET_CONTRACTS.find((p) => p.id === activePresetId);
      const fallbackAudit =
        matchedPreset && !imageBase64
          ? matchedPreset.fallbackAudit
          : buildOfflineFallbackResponse(maskingResult.maskedText, Boolean(imageBase64));

      setAudit(fallbackAudit);
      setParams(fallbackAudit.aiEstimateParams);
      setSliders(
        matchedPreset && !imageBase64
          ? matchedPreset.defaultSliders
          : getDefaultSlidersForContract(
              fallbackAudit.contractType,
              fallbackAudit.aiEstimateParams
            )
      );
      setMeta({
        mode: 'offline_fallback',
        latencyMs: Math.max(1, Math.round(performance.now() - clientStart)),
        cacheStatus: 'LOCAL',
        modelUsed: 'Deterministic Local Engine',
      });
      setApiError(fallbackMessage);
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderBar language={language} onLanguageChange={setLanguage} meta={meta} />

      {/* Explicit missing server key warning banner */}
      {geminiKeyMissing && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-50 border-b border-amber-200 no-print"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex items-start sm:items-center gap-2 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong>Live Gemini Key Missing — Demo Fallback Active.</strong> Sample presets, PII
              redaction, rupee exposure math, and statutory rules run locally. Configure your
              server API key for live extraction.
            </span>
          </div>
        </div>
      )}

      {/* Print-only header */}
      <div className="hidden print-only px-4 pb-4 border-b border-slate-300">
        <h1 className="text-xl font-bold text-slate-900">
          ClauseShield India — Contract Risk Audit Report
        </h1>
        <p className="text-xs text-slate-600">
          Informational Risk Audit Only — Not Formal Legal Advice. AI Estimate — For Guidance Only.
        </p>
      </div>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 min-w-0">
            <ErrorBoundary panelName="Input & Privacy Shield">
              <InputWorkspace
                presets={PRESET_CONTRACTS}
                activePresetId={activePresetId}
                rawText={rawText}
                onSelectPreset={handleSelectPreset}
                onChangeText={handleChangeText}
                imagePreviewUrl={imagePreviewUrl}
                imageError={imageError}
                onUploadImage={handleUploadImage}
                onRemoveImage={handleRemoveImage}
                maskingResult={maskingResult}
                onRunAudit={handleRunAudit}
                isAuditing={isAuditing}
                apiError={apiError}
              />
            </ErrorBoundary>
          </div>

          <div className="lg:col-span-4 min-w-0">
            <ErrorBoundary panelName="Exposure Simulator">
              <ExposureCenter
                contractType={audit.contractType}
                params={params}
                sliders={sliders}
                exposure={exposure}
                onChangeSliders={setSliders}
                onResetSliders={handleResetSliders}
                onChangeParams={setParams}
              />
            </ErrorBoundary>
          </div>

          <div className="lg:col-span-4 min-w-0">
            <ErrorBoundary panelName="Audit & Action Plan">
              <AuditActionPanel
                language={language}
                audit={audit}
                meta={meta}
                exposure={exposure}
                statutoryRules={statutoryRules}
                sliders={sliders}
                maskingResult={maskingResult}
              />
            </ErrorBoundary>
          </div>
        </div>
      </main>
    </div>
  );
}
