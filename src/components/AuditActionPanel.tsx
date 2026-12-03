import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Scale,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  Info,
} from 'lucide-react';
import type {
  AuditAIResponse,
  AuditMeta,
  ExposureResult,
  LanguageCode,
  MaskingResult,
  SliderTargets,
  StatutoryRuleCard,
} from '../types/contract.ts';
import { formatINR } from '../logic/exposureCalculator.ts';

interface AuditActionPanelProps {
  language: LanguageCode;
  audit: AuditAIResponse;
  meta: AuditMeta;
  exposure: ExposureResult;
  statutoryRules: StatutoryRuleCard[];
  sliders: SliderTargets;
  maskingResult: MaskingResult;
}

export function AuditActionPanel({
  language,
  audit,
  meta,
  exposure,
  statutoryRules,
  sliders,
  maskingResult,
}: AuditActionPanelProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [showAiTrace, setShowAiTrace] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setCheckedSteps({});
    setCopiedId(null);
  }, [audit]);

  const isHi = language === 'hi';
  const summaryText = isHi ? audit.overallSummary.hi : audit.overallSummary.en;
  const checklistItems = isHi ? audit.actionChecklist.hi : audit.actionChecklist.en;

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const handleCopy = async (key: string, text: string) => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedId(key);
      setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 2000);
    }
  };

  const buildShareMessage = (): string => {
    const proposals = audit.flaggedClauses.map((clause, idx) =>
      isHi ? `${idx + 1}. ${clause.counterProposalHi}` : `${idx + 1}. ${clause.counterProposalEn}`
    );

    if (isHi) {
      return [
        `नमस्ते, अनुबंध की समीक्षा के बाद हम इन संशोधनों पर चर्चा करना चाहते हैं (जोखिम स्कोर: ${exposure.riskScore}/100):`,
        ...proposals,
        `प्रस्तावित लक्ष्य: सिक्योरिटी डिपॉजिट ${sliders.targetDepositMonths} माह, बॉन्ड कैप ${formatINR(sliders.targetBondCapINR)}, नोटिस ${sliders.targetNoticeDays} दिन।`,
        `कृपया लिखित पुष्टि साझा करें। धन्यवाद।`,
      ].join('\n');
    }

    return [
      `Hi, after reviewing the agreement, could we align on these polite updates before finalizing (Audit Score: ${exposure.riskScore}/100)?`,
      ...proposals,
      `Proposed terms: Deposit ${sliders.targetDepositMonths} mo, Bond cap ${formatINR(sliders.targetBondCapINR)}, Notice ${sliders.targetNoticeDays} days.`,
      `Please confirm in writing so we can proceed smoothly. Thank you.`,
    ].join('\n');
  };

  const shareText = buildShareMessage();
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleDownloadSummary = () => {
    const lines = [
      'CLAUSESHIELD INDIA — INFORMATIONAL CONTRACT RISK AUDIT',
      'Disclaimer: Informational Risk Audit Only — Not Formal Legal Advice.',
      'AI Estimate — For Guidance Only',
      `Risk Score: ${exposure.riskScore}/100 (${exposure.riskBand})`,
      `Worst-Case Exposure: ${formatINR(exposure.worstCaseExposureINR)}`,
      `Negotiated Target Exposure: ${formatINR(exposure.negotiatedExposureINR)}`,
      `Potential Savings: ${formatINR(exposure.potentialSavingsINR)}`,
      '',
      'SUMMARY:',
      summaryText,
      '',
      'STATUTORY CONTEXT:',
      ...(statutoryRules.length > 0
        ? statutoryRules.map((r) => `- ${isHi ? r.actNameHi : r.actNameEn}: ${isHi ? r.summaryHi : r.summaryEn}`)
        : ['- No statutory red flags triggered.']),
      '',
      'COUNTER-PROPOSAL MESSAGE:',
      shareText,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clauseshield-audit-summary.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const severityMeta = (severity: 'high' | 'medium' | 'low') => {
    if (severity === 'high') {
      return {
        label: isHi ? 'उच्च जोखिम (High)' : 'High Risk',
        className: 'text-red-700',
        Icon: AlertOctagon,
      };
    }
    if (severity === 'medium') {
      return {
        label: isHi ? 'मध्यम जोखिम (Medium)' : 'Medium Risk',
        className: 'text-amber-800',
        Icon: AlertTriangle,
      };
    }
    return {
      label: isHi ? 'सामान्य (Low)' : 'Low Risk',
      className: 'text-slate-700',
      Icon: Info,
    };
  };

  const completedCount = checklistItems.filter((_, i) => checkedSteps[i]).length;

  return (
    <section
      aria-labelledby="zone-3-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="zone-3-heading" className="text-base font-bold text-slate-900">
            3. {isHi ? 'कानूनी संदर्भ, कार्य योजना और निर्यात' : 'Audit Findings, Action Plan & Export'}
          </h2>
          <span className="inline-block mt-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
            {isHi ? 'AI अनुमान — केवल मार्गदर्शन के लिए' : 'AI Estimate — For Guidance Only'}
          </span>
        </div>
      </div>

      {/* Bilingual Executive Summary */}
      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
        <div className="text-xs font-bold text-slate-900 mb-1">
          {isHi ? 'सारांश (Summary)' : 'Audit Summary'}
        </div>
        <p className="text-xs leading-relaxed text-slate-800">{summaryText}</p>
      </div>

      {/* Indian Statutory References (0% AI deterministic) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <Scale className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <span>
            {isHi ? 'भारतीय कानूनी संदर्भ (स्वचालित जांच)' : 'Indian Statutory Reference Context'}
          </span>
        </div>

        {statutoryRules.length === 0 ? (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-emerald-200 bg-emerald-50/60 text-xs text-emerald-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              {isHi
                ? 'कोई प्रमुख कानूनी चेतावनी नहीं मिली। शर्तें संतुलित दिखाई देती हैं।'
                : 'No statutory red flags triggered. Key clauses align with fair baseline norms.'}
            </span>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
            {statutoryRules.map((rule) => (
              <li key={rule.ruleId} className="p-3 text-xs">
                <div className="font-bold text-slate-900">
                  {isHi ? rule.actNameHi : rule.actNameEn}
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  {isHi ? rule.summaryHi : rule.summaryEn}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Flagged Clauses & Counter-Proposals */}
      <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900">
            {isHi
              ? `चिह्नित शर्तें (${audit.flaggedClauses.length})`
              : `Flagged Clauses & Counter-Proposals (${audit.flaggedClauses.length})`}
          </h3>
        </div>

        {audit.flaggedClauses.length === 0 ? (
          <p className="text-xs text-slate-600 p-3 border border-slate-200 rounded-lg bg-slate-50/50">
            {isHi
              ? 'इस दस्तावेज़ में कोई जोखिम भरी शर्त नहीं मिली।'
              : 'No risky clauses flagged for renegotiation.'}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {audit.flaggedClauses.map((clause) => {
              const sev = severityMeta(clause.severity);
              const SevIcon = sev.Icon;
              const proposal = isHi ? clause.counterProposalHi : clause.counterProposalEn;
              const reason = isHi ? clause.reasonHi : clause.reasonEn;
              const isCopied = copiedId === clause.id;

              return (
                <article
                  key={clause.id}
                  className="border border-slate-200 rounded-lg p-3.5 flex flex-col gap-2 print-break-avoid"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1 font-bold ${sev.className}`}>
                      <SevIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {sev.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">{clause.ruleId}</span>
                  </div>

                  <blockquote className="text-xs italic text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-2">
                    “{clause.quote}”
                  </blockquote>

                  <p className="text-xs text-slate-700 leading-relaxed">{reason}</p>

                  <div className="mt-1 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-900">
                        {isHi ? 'सुझाया गया प्रस्ताव' : 'Polite Counter-Proposal'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(clause.id, proposal)}
                        aria-label={
                          isHi
                            ? `${clause.id} के लिए प्रस्ताव कॉपी करें`
                            : `Copy counter-proposal for ${clause.id}`
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 no-print"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            {isHi ? 'कॉपी हुआ' : 'Copied'}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            {isHi ? 'कॉपी करें' : 'Copy'}
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-900 bg-emerald-50/50 border border-emerald-200 rounded px-2.5 py-2 leading-relaxed">
                      {proposal}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Step-by-Step Action Checklist */}
      <div className="flex flex-col gap-2 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">
            {isHi ? 'कदम-दर-कदम कार्य सूची' : 'Step-by-Step Action Checklist'}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {completedCount}/{checklistItems.length}
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {checklistItems.map((step, index) => (
            <li key={index}>
              <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={isHi ? `कार्य कदम ${index + 1}: ${step}` : `Action step ${index + 1}: ${step}`}
                  checked={Boolean(checkedSteps[index])}
                  onChange={() => toggleStep(index)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-800 shrink-0"
                />
                <span className={checkedSteps[index] ? 'line-through text-slate-600' : ''}>
                  {step}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {/* Collapsible How AI Decided & Safety Check */}
      <div className="pt-3 border-t border-slate-100 no-print">
        <button
          type="button"
          onClick={() => setShowAiTrace((prev) => !prev)}
          aria-expanded={showAiTrace}
          aria-controls="ai-decision-trace-panel"
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
        >
          <span>
            {isHi ? 'AI ने निर्णय कैसे लिया और सुरक्षा जांच' : 'How AI Decided & Safety Check'}
          </span>
          {showAiTrace ? (
            <ChevronUp className="w-4 h-4 text-slate-600" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-600" aria-hidden="true" />
          )}
        </button>

        {showAiTrace && (
          <div
            id="ai-decision-trace-panel"
            className="mt-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-col gap-3 text-xs"
          >
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div>
                <span className="text-slate-600 block">{isHi ? 'विलंब (Latency)' : 'Latency'}</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {meta.latencyMs} ms
                </span>
              </div>
              <div>
                <span className="text-slate-600 block">{isHi ? 'कैश स्थिति' : 'Cache Status'}</span>
                <span className="font-semibold text-slate-900">{meta.cacheStatus}</span>
              </div>
              <div>
                <span className="text-slate-600 block">{isHi ? 'इंजन / मोड' : 'Engine / Mode'}</span>
                <span className="font-semibold text-slate-900">{meta.modelUsed}</span>
              </div>
              <div>
                <span className="text-slate-600 block">{isHi ? 'मास्क की गई PII' : 'Masked PII'}</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {isHi ? `${maskingResult.redactionCount} आइटम` : `${maskingResult.redactionCount} items`}
                </span>
              </div>
            </div>

            {exposure.scoreBreakdown.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <div className="font-bold text-slate-900 mb-1">
                  {isHi
                    ? `निर्धारित स्कोर विवरण (${exposure.riskScore}/100)`
                    : `Deterministic Score Breakdown (${exposure.riskScore}/100)`}
                </div>
                <ul className="flex flex-col gap-1">
                  {exposure.scoreBreakdown.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2 text-[11px]">
                      <span className="text-slate-700">
                        {isHi ? `${item.labelHi}: ${item.reasonHi}` : `${item.label}: ${item.reason}`}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-red-700 shrink-0">
                        +{item.points}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200">
              <div className="font-bold text-slate-900 mb-1">
                {isHi ? 'निष्कर्षण और सुरक्षा विवरण' : 'Extraction & Safety Trace'}
              </div>
              <ul className="list-disc list-inside flex flex-col gap-1 text-[11px] text-slate-700">
                <li>
                  {isHi
                    ? `PII टोकन मिले: ${audit.inputSafety.piiTokensDetected ? 'हाँ' : 'नहीं'} · भाषा: ${audit.inputSafety.detectedLanguage} · फोटो: ${audit.inputSafety.photoProvided ? 'संलग्न' : 'नहीं'}`
                    : `PII tokens detected: ${audit.inputSafety.piiTokensDetected ? 'Yes' : 'No'} · Language: ${audit.inputSafety.detectedLanguage} · Photo: ${audit.inputSafety.photoProvided ? 'Attached' : 'None'}`}
                </li>
                {audit.aiDecisionTrace.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* 1-Click Export Controls */}
      <div className="pt-3 border-t border-slate-200 flex flex-col gap-2 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy('whatsapp-full', shareText)}
            aria-label={
              isHi
                ? 'व्हाट्सएप काउंटर-प्रपोजल संदेश कॉपी करें'
                : 'Copy WhatsApp counter-proposal message'
            }
            className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
          >
            {copiedId === 'whatsapp-full' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHi ? 'संदेश कॉपी हो गया!' : 'Copied Message!'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHi ? 'व्हाट्सएप संदेश कॉपी करें' : 'Copy WhatsApp Message'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label={isHi ? 'ऑडिट सारांश प्रिंट या PDF सहेजें' : 'Print or save audit summary as PDF'}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'प्रिंट / PDF सहेजें' : 'Print / Save Audit PDF'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isHi ? 'व्हाट्सएप में खोलें' : 'Open counter-proposal in WhatsApp'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'व्हाट्सएप में खोलें' : 'Open in WhatsApp'}</span>
          </a>

          <button
            type="button"
            onClick={handleDownloadSummary}
            aria-label={isHi ? 'ऑडिट सारांश डाउनलोड करें' : 'Download plain text audit summary'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'सारांश डाउनलोड करें' : 'Download Summary'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
