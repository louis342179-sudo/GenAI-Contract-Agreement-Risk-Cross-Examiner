import { useEffect, useMemo, useRef, useState } from 'react';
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

interface BilingualMessage {
  en: string;
  hi: string;
}

const AUDIT_TIMEOUT_MS = 25_000;

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [rawText, setRawText] = useState<string>(INITIAL_PRESET.rawText);

  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<
    'image/png' | 'image/jpeg' | 'image/webp' | undefined
  >(undefined);
  const [imageError, setImageError] = useState<BilingualMessage | null>(null);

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
  const [apiError, setApiError] = useState<BilingualMessage | null>(null);
  const [geminiKeyMissing, setGeminiKeyMissing] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const auditSeqRef = useRef(0);
  const healthGeminiRef = useRef<boolean | null>(null);
  const zone2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (!active || !data) return;
        if (typeof data.geminiConfigured === 'boolean') {
          healthGeminiRef.current = data.geminiConfigured;
          if (data.geminiConfigured === false) {
            setGeminiKeyMissing(true);
            setFallbackActive(true);
          }
        }
      })
      .catch(() => {
        // Ignore network errors during static offline usage
      });

    return () => {
      active = false;
    };
  }, []);

  const isInputEmpty = rawText.trim().length === 0 && !imageBase64;
  const maskingResult = useMemo(() => maskIndianPii(rawText), [rawText]);

  const exposure = useMemo(
    () => calculateExposureAndRisk(audit.contractType, params, sliders),
    [audit.contractType, params, sliders]
  );

  const statutoryRules = useMemo(
    () => evaluateStatutoryRules(audit.contractType, params),
    [audit.contractType, params]
  );

  const scrollMobileToResults = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      zone2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const executeAudit = async (options: {
    textToMask: string;
    imgBase64?: string;
    imgMime?: 'image/png' | 'image/jpeg' | 'image/webp';
    preset?: PresetContract | null;
    scrollOnComplete?: boolean;
  }) => {
    const seqId = ++auditSeqRef.current;
    const localMask = maskIndianPii(options.textToMask);
    if (!localMask.maskedText.trim() && !options.imgBase64) return;

    setIsAuditing(true);
    setApiError(null);
    const clientStart = performance.now();

    try {
      const inputHash = await computeAuditInputHash(
        localMask.maskedText,
        options.imgBase64,
        options.imgMime
      );
      const cached = getCachedAudit(inputHash);
      if (cached && cached.meta.mode === 'live') {
        if (auditSeqRef.current !== seqId) return;
        setGeminiKeyMissing(false);
        setFallbackActive(false);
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
        if (options.scrollOnComplete) scrollMobileToResults();
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AUDIT_TIMEOUT_MS);
      let response: Response | null = null;
      let fetchError: unknown = null;

      try {
        response = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            maskedText: localMask.maskedText,
            imageBase64: options.imgBase64,
            imageMimeType: options.imgMime,
          }),
        });
      } catch (err) {
        fetchError = err;
      } finally {
        clearTimeout(timeoutId);
      }

      if (auditSeqRef.current !== seqId) return;

      if (response && response.ok) {
        const json = (await response.json()) as AuditApiResult;
        const parsed = AuditAIResponseSchema.safeParse(json.audit);
        if (parsed.success) {
          setGeminiKeyMissing(false);
          setFallbackActive(false);
          setCachedAudit(inputHash, parsed.data, json.meta);
          setAudit(parsed.data);
          setParams(parsed.data.aiEstimateParams);
          setSliders(
            getDefaultSlidersForContract(parsed.data.contractType, parsed.data.aiEstimateParams)
          );
          setMeta(json.meta);
          setIsAuditing(false);
          if (options.scrollOnComplete) scrollMobileToResults();
          return;
        }
      }

      let isMissingKeyError = false;
      let fallbackMessage: BilingualMessage =
        healthGeminiRef.current === true
          ? {
              en: 'Live Gemini audit failed. Using local deterministic audit mode.',
              hi: 'लाइव जेमिनी ऑडिट विफल रहा। स्थानीय नियम-आधारित ऑडिट मोड सक्रिय है।',
            }
          : {
              en: 'Live Gemini audit unavailable. Using local deterministic audit mode.',
              hi: 'लाइव जेमिनी ऑडिट उपलब्ध नहीं है। स्थानीय नियम-आधारित ऑडिट मोड सक्रिय है।',
            };

      if (response) {
        try {
          const errBody = (await response.json()) as {
            errorCode?: string;
            message?: string;
            details?: string;
          };
          if (errBody.errorCode === 'MISSING_API_KEY') {
            isMissingKeyError = true;
            fallbackMessage = {
              en: errBody.message || 'Live Gemini Key Missing — Demo Fallback Active.',
              hi: 'लाइव जेमिनी कुंजी अनुपलब्ध — डेमो फ़ॉलबैक सक्रिय।',
            };
          } else if (errBody.errorCode === 'RATE_LIMITED') {
            fallbackMessage = {
              en: errBody.message || 'Gemini API is rate-limited right now. Using local deterministic audit mode.',
              hi: 'जेमिनी API अभी सीमित है। स्थानीय नियम-आधारित ऑडिट मोड का उपयोग हो रहा है।',
            };
          } else if (errBody.message) {
            let cleanDetails = errBody.details?.trim() ?? '';
            if (cleanDetails.startsWith('{')) {
              try {
                const parsedDetails = JSON.parse(cleanDetails) as { error?: { message?: string } };
                if (parsedDetails.error?.message) {
                  cleanDetails = parsedDetails.error.message;
                }
              } catch {
                // Keep plain details string
              }
            }
            const detailText = cleanDetails
              ? `${errBody.message} (${cleanDetails})`
              : errBody.message;
            fallbackMessage = {
              en: detailText,
              hi: 'लाइव जेमिनी ऑडिट अस्थायी रूप से अनुपलब्ध है — स्थानीय नियम-आधारित ऑडिट मोड सक्रिय है।',
            };
          }
        } catch {
          // Ignore non-JSON error body
        }
      } else if (fetchError) {
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          fallbackMessage = {
            en: 'Live Gemini audit timed out after 25s. Using local deterministic audit mode.',
            hi: '25 सेकंड के बाद लाइव जेमिनी ऑडिट समय समाप्त हो गया। स्थानीय नियम-आधारित ऑडिट मोड सक्रिय है।',
          };
        } else {
          const reasonMsg =
            fetchError instanceof Error ? fetchError.message : String(fetchError);
          if (reasonMsg) {
            fallbackMessage = {
              en: `Unable to reach /api/audit (${reasonMsg}). Using local deterministic audit mode.`,
              hi: `/api/audit तक पहुँच नहीं हो सकी (${reasonMsg})। स्थानीय ऑडिट मोड सक्रिय है।`,
            };
          }
        }
      }

      setGeminiKeyMissing(isMissingKeyError || healthGeminiRef.current === false);
      setFallbackActive(true);

      const fallbackAudit =
        options.preset && !options.imgBase64
          ? options.preset.fallbackAudit
          : buildOfflineFallbackResponse(localMask.maskedText, Boolean(options.imgBase64));

      setAudit(fallbackAudit);
      setParams(fallbackAudit.aiEstimateParams);
      setSliders(
        options.preset && !options.imgBase64
          ? options.preset.defaultSliders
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
        fallbackReason: fallbackMessage.en,
      });
      setApiError(fallbackMessage);
      if (options.scrollOnComplete) scrollMobileToResults();
    } finally {
      if (auditSeqRef.current === seqId) {
        setIsAuditing(false);
      }
    }
  };

  const resetToEmptyState = () => {
    auditSeqRef.current += 1;
    setIsAuditing(false);
    setApiError(null);
    setImageError(null);
    setFallbackActive(false);
  };

  const handleSelectPreset = (preset: PresetContract) => {
    setActivePresetId(preset.id);
    setRawText(preset.rawText);
    setAudit(preset.fallbackAudit);
    setParams(preset.fallbackAudit.aiEstimateParams);
    setSliders(preset.defaultSliders);
    setApiError(null);
    setImageError(null);

    void executeAudit({
      textToMask: preset.rawText,
      imgBase64: imageBase64,
      imgMime: imageMimeType,
      preset,
    });
  };

  const handleChangeText = (nextText: string) => {
    setRawText(nextText);
    const matchingPreset = PRESET_CONTRACTS.find((p) => p.rawText === nextText) ?? null;
    setActivePresetId(matchingPreset ? matchingPreset.id : null);
    setApiError(null);

    if (nextText.trim().length === 0 && !imageBase64) {
      resetToEmptyState();
    }
  };

  const handleUploadImage = (file: File) => {
    setImageError(null);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setImageError({
        en: 'Please upload a PNG, JPG, or WebP image.',
        hi: 'कृपया PNG, JPG या WebP छवि अपलोड करें।',
      });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError({
        en: 'Image exceeds 2 MB limit. Please crop the clause screenshot and retry.',
        hi: 'छवि 2 MB सीमा से बड़ी है। कृपया क्लॉज़ स्क्रीनशॉट क्रॉप करके पुनः प्रयास करें।',
      });
      return;
    }

    const mimeType = file.type as 'image/png' | 'image/jpeg' | 'image/webp';
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        setImageError({
          en: 'Could not read selected image file.',
          hi: 'चयनित छवि फ़ाइल पढ़ी नहीं जा सकी।',
        });
        return;
      }
      const nextBase64 = dataUrl.slice(commaIdx + 1);
      setImagePreviewUrl(dataUrl);
      setImageBase64(nextBase64);
      setImageMimeType(mimeType);

      const matchedPreset = PRESET_CONTRACTS.find((p) => p.id === activePresetId) ?? null;
      void executeAudit({
        textToMask: rawText,
        imgBase64: nextBase64,
        imgMime: mimeType,
        preset: matchedPreset,
      });
    };
    reader.onerror = () => {
      setImageError({
        en: 'Failed to read image file.',
        hi: 'छवि फ़ाइल पढ़ने में विफल।',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImagePreviewUrl(null);
    setImageBase64(undefined);
    setImageMimeType(undefined);
    setImageError(null);
    if (rawText.trim().length === 0) {
      resetToEmptyState();
    }
  };

  const handleResetSliders = () => {
    setSliders(getDefaultSlidersForContract(audit.contractType, params));
  };

  const handleRunAudit = () => {
    const matchedPreset = PRESET_CONTRACTS.find((p) => p.id === activePresetId) ?? null;
    void executeAudit({
      textToMask: rawText,
      imgBase64: imageBase64,
      imgMime: imageMimeType,
      preset: matchedPreset,
      scrollOnComplete: true,
    });
  };

  const isHi = language === 'hi';
  const localizedApiError = apiError ? (isHi ? apiError.hi : apiError.en) : null;
  const localizedImageError = imageError ? (isHi ? imageError.hi : imageError.en) : null;
  const showWarningBanner = !isAuditing && !isInputEmpty && (geminiKeyMissing || fallbackActive);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderBar
        language={language}
        onLanguageChange={setLanguage}
        meta={meta}
        isAuditing={isAuditing}
        fallbackActive={fallbackActive || geminiKeyMissing}
      />

      {/* Explicit missing key / fallback warning banner */}
      {showWarningBanner && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-50 border-b border-amber-200 no-print"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex items-start sm:items-center gap-2 text-xs text-amber-950">
            <AlertTriangle
              className="w-4 h-4 text-amber-800 shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              <strong>
                {geminiKeyMissing
                  ? isHi
                    ? 'लाइव जेमिनी कुंजी अनुपलब्ध — डेमो फ़ॉलबैक सक्रिय (Live Gemini Key Missing — Demo Fallback Active)।'
                    : 'Live Gemini Key Missing — Demo Fallback Active.'
                  : localizedApiError ||
                    (isHi
                      ? 'लाइव जेमिनी ऑडिट अस्थायी रूप से अनुपलब्ध — स्थानीय मोड सक्रिय।'
                      : 'Live Gemini audit unavailable — Demo Fallback Active.')}
              </strong>{' '}
              {isHi
                ? 'नमूना अनुबंध, स्थानीय PII मास्किंग, रुपये का जोखिम गणित और कानूनी नियम स्थानीय रूप से चल रहे हैं।'
                : 'Sample presets, PII redaction, rupee exposure math, and statutory rules run locally.'}
            </span>
          </div>
        </div>
      )}

      {/* Print-only header */}
      <div className="hidden print-only px-4 pb-4 border-b border-slate-300">
        <h1 className="text-xl font-bold text-slate-900">
          {isHi
            ? 'क्लॉज़शील्ड इंडिया — अनुबंध जोखिम ऑडिट रिपोर्ट'
            : 'ClauseShield India — Contract Risk Audit Report'}
        </h1>
        <p className="text-xs text-slate-600">
          {isHi
            ? 'केवल सूचनात्मक जोखिम समीक्षा — औपचारिक कानूनी सलाह नहीं। AI अनुमान — केवल मार्गदर्शन के लिए।'
            : 'Informational Risk Audit Only — Not Formal Legal Advice. AI Estimate — For Guidance Only.'}
        </p>
      </div>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
            <ErrorBoundary
              language={language}
              panelName={isHi ? 'इनपुट और प्राइवेसी शील्ड' : 'Input & Privacy Shield'}
            >
              <InputWorkspace
                language={language}
                presets={PRESET_CONTRACTS}
                activePresetId={activePresetId}
                rawText={rawText}
                onSelectPreset={handleSelectPreset}
                onChangeText={handleChangeText}
                imagePreviewUrl={imagePreviewUrl}
                imageError={localizedImageError}
                onUploadImage={handleUploadImage}
                onRemoveImage={handleRemoveImage}
                maskingResult={maskingResult}
                onRunAudit={handleRunAudit}
                isAuditing={isAuditing}
                apiError={localizedApiError}
              />
            </ErrorBoundary>
          </div>

          <div ref={zone2Ref} className="lg:col-span-4 min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
            <ErrorBoundary
              language={language}
              panelName={isHi ? 'रुपये जोखिम सिम्युलेटर' : 'Exposure Simulator'}
            >
              <ExposureCenter
                language={language}
                contractType={audit.contractType}
                params={params}
                sliders={sliders}
                exposure={exposure}
                onChangeSliders={setSliders}
                onResetSliders={handleResetSliders}
                onChangeParams={setParams}
                isEmpty={isInputEmpty}
              />
            </ErrorBoundary>
          </div>

          <div className="lg:col-span-4 min-w-0">
            <ErrorBoundary
              language={language}
              panelName={isHi ? 'ऑडिट और कार्य योजना' : 'Audit & Action Plan'}
            >
              <AuditActionPanel
                language={language}
                audit={audit}
                meta={meta}
                exposure={exposure}
                statutoryRules={statutoryRules}
                sliders={sliders}
                maskingResult={maskingResult}
                isEmpty={isInputEmpty}
              />
            </ErrorBoundary>
          </div>
        </div>
      </main>
    </div>
  );
}
