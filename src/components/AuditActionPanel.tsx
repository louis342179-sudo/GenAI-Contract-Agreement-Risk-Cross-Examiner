import { useEffect, useMemo, useState } from 'react';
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
  Mail,
  MessageCircle,
  Eye,
  X,
} from 'lucide-react';
import type {
  AuditAIResponse,
  AuditMeta,
  ExposureResult,
  LanguageCode,
  MaskingResult,
  SliderTargets,
  StatutoryRuleCard,
  StatutoryRuleId,
} from '../types/contract.ts';
import { formatINR } from '../logic/exposureCalculator.ts';
import { evaluateMissingProtections, type MissingProtectionItem } from '../logic/missingProtections.ts';

interface AuditActionPanelProps {
  language: LanguageCode;
  audit: AuditAIResponse;
  meta: AuditMeta;
  exposure: ExposureResult;
  statutoryRules: StatutoryRuleCard[];
  sliders: SliderTargets;
  maskingResult: MaskingResult;
  isEmpty?: boolean;
}

const RULE_BADGE_LABELS: Record<StatutoryRuleId, { en: string; hi: string }> = {
  SEC_27_ICA: { en: 'ICA Sec 27', hi: 'संविदा अधिनियम धारा 27' },
  SEC_74_ICA: { en: 'ICA Sec 74', hi: 'संविदा अधिनियम धारा 74' },
  CODE_ON_WAGES_2019: { en: 'Code on Wages, 2019', hi: 'वेतन संहिता, 2019' },
  MODEL_TENANCY_2021: { en: 'Model Tenancy Act', hi: 'मॉडल टेनेंसी एक्ट' },
  REG_ACT_SEC_17: { en: 'Registration Act Sec 17', hi: 'रजिस्ट्रेशन एक्ट धारा 17' },
  GENERAL_FAIRNESS: { en: 'Fairness Check', hi: 'निष्पक्षता जांच' },
};

export function AuditActionPanel({
  language,
  audit,
  meta,
  exposure,
  statutoryRules,
  sliders,
  maskingResult,
  isEmpty = false,
}: AuditActionPanelProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [showAiTrace, setShowAiTrace] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [replyFormat, setReplyFormat] = useState<'whatsapp' | 'email'>('whatsapp');
  const [showRedlineModal, setShowRedlineModal] = useState(false);

  useEffect(() => {
    setCheckedSteps({});
    setCopiedId(null);
  }, [audit]);

  const isHi = language === 'hi';

  const missingProtections = useMemo(
    () => evaluateMissingProtections(audit.contractType, maskingResult.maskedText, audit.aiEstimateParams),
    [audit.contractType, maskingResult.maskedText, audit.aiEstimateParams]
  );

  if (isEmpty) {
    return (
      <section
        aria-labelledby="zone-3-heading"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
      >
        <div>
          <h2 id="zone-3-heading" className="text-base font-bold text-slate-900">
            3. {isHi ? 'कानूनी संदर्भ, कार्य योजना और निर्यात' : 'Audit Findings, Action Plan & Export'}
          </h2>
          <span className="inline-block mt-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
            {isHi ? 'AI अनुमान — केवल मार्गदर्शन के लिए' : 'AI Estimate — For Guidance Only'}
          </span>
        </div>
        <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50/70">
          <p className="text-xs font-semibold text-slate-800">
            {isHi ? 'समीक्षा के लिए तैयार' : 'Ready for audit findings'}
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {isHi
              ? 'अनुबंध का सारांश, भारतीय कानूनी नियम, काउंटर-प्रपोजल और व्हाट्सएप/PDF निर्यात यहाँ दिखेंगे।'
              : 'Plain-language findings, Indian statutory references, counter-proposals, and WhatsApp/PDF export tools will appear once an audit runs.'}
          </p>
        </div>
      </section>
    );
  }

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
    const isLease = audit.contractType === 'rental_lease';
    const missingBullets = missingProtections.map((m) => (isHi ? `- ${m.titleHi}` : `- ${m.titleEn}`));

    if (audit.flaggedClauses.length === 0 && missingProtections.length === 0) {
      if (replyFormat === 'email') {
        if (isHi) {
          return [
            'विषय: हस्ताक्षरित अनुबंध प्रति और पुष्टि',
            '',
            'आदरणीय महोदय / HR,',
            '',
            `हमने अनुबंध की समीक्षा कर ली है (जोखिम स्कोर: ${exposure.riskScore}/100)। शर्तें संतुलित और उचित प्रतीत होती हैं।`,
            'कृपया रिकॉर्ड के लिए अंतिम हस्ताक्षरित प्रति साझा करें।',
            '',
            'धन्यवाद,',
            'समीक्षक',
          ].join('\n');
        }
        return [
          'Subject: Agreement Review Confirmation & Final Copy Request',
          '',
          'Dear Hiring Manager / Landlord,',
          '',
          `I have reviewed the agreement (Audit Score: ${exposure.riskScore}/100). The terms appear fair and balanced.`,
          'Could you please share the final signed copy for my records?',
          '',
          'Sincerely,',
          'Candidate / Tenant',
        ].join('\n');
      }

      if (isHi) {
        return `नमस्ते, अनुबंध की समीक्षा के अनुसार शर्तें संतुलित और उचित दिखाई देती हैं (जोखिम स्कोर: ${exposure.riskScore}/100)। कृपया अंतिम हस्ताक्षरित प्रति साझा करें। धन्यवाद।`;
      }
      return `Hi, after reviewing the agreement (Audit Score: ${exposure.riskScore}/100), the terms look fair and balanced. Could you please share the final signed copy for my records? Thank you.`;
    }

    const proposals = audit.flaggedClauses.map((clause, idx) =>
      isHi ? `${idx + 1}. ${clause.counterProposalHi}` : `${idx + 1}. ${clause.counterProposalEn}`
    );

    if (replyFormat === 'email') {
      const targetTermParts = isHi
        ? [
            ...(isLease || sliders.targetDepositMonths > 0 ? [`सिक्योरिटी डिपॉजिट ${sliders.targetDepositMonths} माह`] : []),
            ...(!isLease ? [`बॉन्ड कैप ${formatINR(sliders.targetBondCapINR)}`] : []),
            `नोटिस ${sliders.targetNoticeDays} दिन`,
          ]
        : [
            ...(isLease || sliders.targetDepositMonths > 0 ? [`Deposit ${sliders.targetDepositMonths} mo`] : []),
            ...(!isLease ? [`Bond cap ${formatINR(sliders.targetBondCapINR)}`] : []),
            `Notice ${sliders.targetNoticeDays} days`,
          ];

      if (isHi) {
        return [
          'विषय: अनुबंध शर्तों में संशोधन एवं आवश्यक सुरक्षा बिंदु — समीक्षा अनुरोध',
          '',
          'आदरणीय महोदय / HR / मकान मालिक,',
          '',
          `हमने इस समझौते की विस्तृत समीक्षा की है (जोखिम स्कोर: ${exposure.riskScore}/100)। सुचारू रूप से आगे बढ़ने के लिए कृपया निम्नलिखित बिंदुओं पर विचार करें:`,
          '',
          'चिह्नित शर्तों पर संशोधन प्रस्ताव:',
          ...proposals,
          ...(missingBullets.length > 0 ? ['', 'शामिल किए जाने वाले आवश्यक सुरक्षा बिंदु:', ...missingBullets] : []),
          '',
          `प्रस्तावित लक्ष्य शर्तें: ${targetTermParts.join(', ')}।`,
          'कृपया इन संशोधनों पर लिखित पुष्टि साझा करें ताकि हम आगे बढ़ सकें।',
          '',
          'धन्यवाद एवं सादर,',
          'समीक्षक',
        ].join('\n');
      }

      return [
        'Subject: Proposed Contract Adjustments & Safeguards Review — Request for Alignment',
        '',
        'Dear Hiring Manager / Landlord,',
        '',
        `I have carefully reviewed the agreement terms (Audit Score: ${exposure.riskScore}/100). To ensure a smooth finalization, could we align on the following adjustments:`,
        '',
        'Clause-by-Clause Counter-Proposals:',
        ...proposals,
        ...(missingBullets.length > 0 ? ['', 'Requested Missing Safeguards:', ...missingBullets] : []),
        '',
        `Target Terms: ${targetTermParts.join(', ')}.`,
        'Please confirm these updates in writing so we can proceed smoothly.',
        '',
        'Thank you for your time and cooperation.',
        'Sincerely,',
        'Candidate / Tenant',
      ].join('\n');
    }

    // WhatsApp format
    if (isHi) {
      const termParts = [
        ...(isLease || sliders.targetDepositMonths > 0 ? [`सिक्योरिटी डिपॉजिट ${sliders.targetDepositMonths} माह`] : []),
        ...(!isLease ? [`बॉन्ड कैप ${formatINR(sliders.targetBondCapINR)}`] : []),
        `नोटिस ${sliders.targetNoticeDays} दिन`,
      ];
      return [
        `नमस्ते, अनुबंध की समीक्षा के बाद हम इन संशोधनों पर चर्चा करना चाहते हैं (जोखिम स्कोर: ${exposure.riskScore}/100):`,
        ...proposals,
        ...(missingBullets.length > 0 ? ['आवश्यक सुरक्षा बिंदु:', ...missingBullets] : []),
        `प्रस्तावित लक्ष्य: ${termParts.join(', ')}।`,
        `कृपया लिखित पुष्टि साझा करें। धन्यवाद।`,
      ].join('\n');
    }

    const termPartsEn = [
      ...(isLease || sliders.targetDepositMonths > 0 ? [`Deposit ${sliders.targetDepositMonths} mo`] : []),
      ...(!isLease ? [`Bond cap ${formatINR(sliders.targetBondCapINR)}`] : []),
      `Notice ${sliders.targetNoticeDays} days`,
    ];

    return [
      `Hi, after reviewing the agreement, could we align on these polite updates before finalizing (Audit Score: ${exposure.riskScore}/100)?`,
      ...proposals,
      ...(missingBullets.length > 0 ? ['Missing safeguards requested:', ...missingBullets] : []),
      `Proposed terms: ${termPartsEn.join(', ')}.`,
      `Please confirm in writing so we can proceed smoothly. Thank you.`,
    ].join('\n');
  };

  const shareText = buildShareMessage();
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(
    replyFormat === 'email'
      ? isHi
        ? 'अनुबंध शर्तों में संशोधन एवं आवश्यक सुरक्षा बिंदु'
        : 'Proposed Contract Adjustments & Safeguards Review'
      : 'Contract Audit Counter-Proposals'
  )}&body=${encodeURIComponent(shareText)}`;

  const handleDownloadSummary = () => {
    const lines = isHi
      ? [
          'क्लॉज़शील्ड इंडिया — सूचनात्मक अनुबंध जोखिम ऑडिट',
          'अस्वीकरण: केवल सूचनात्मक जोखिम समीक्षा — औपचारिक कानूनी सलाह नहीं।',
          'AI अनुमान — केवल मार्गदर्शन के लिए',
          `जोखिम स्कोर: ${exposure.riskScore}/100 (${exposure.riskBand})`,
          `अधिकतम संभावित जोखिम: ${formatINR(exposure.worstCaseExposureINR)}`,
          `संशोधित लक्ष्य जोखिम: ${formatINR(exposure.negotiatedExposureINR)}`,
          `संभावित बचत: ${formatINR(exposure.potentialSavingsINR)}`,
          '',
          'सारांश:',
          summaryText,
          '',
          'भारतीय कानूनी संदर्भ (0% AI · स्थानीय नियम):',
          ...(statutoryRules.length > 0
            ? statutoryRules.map((r) => `- ${r.actNameHi}: ${r.summaryHi}`)
            : ['- कोई प्रमुख कानूनी चेतावनी सक्रिय नहीं हुई।']),
          '',
          'गायब सुरक्षा बिंदु (Missing Safeguards):',
          ...(missingProtections.length > 0
            ? missingProtections.map((m) => `- ${m.titleHi}: ${m.descriptionHi}`)
            : ['- कोई प्रमुख सुरक्षा कमी नहीं पाई गई।']),
          '',
          'काउंटर-प्रपोजल संदेश:',
          shareText,
        ]
      : [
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
          'STATUTORY CONTEXT (0% AI · Local Rules):',
          ...(statutoryRules.length > 0
            ? statutoryRules.map((r) => `- ${r.actNameEn}: ${r.summaryEn}`)
            : ['- No statutory red flags triggered.']),
          '',
          'MISSING SAFEGUARDS:',
          ...(missingProtections.length > 0
            ? missingProtections.map((m) => `- ${m.titleEn}: ${m.descriptionEn}`)
            : ['- No missing safeguard flags.']),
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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        <button
          type="button"
          onClick={() => setShowRedlineModal(true)}
          aria-label={isHi ? 'एनोटेट किए गए रेडलाइन क्लॉज़ देखें' : 'Inspect annotated redlined clauses'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors shrink-0"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isHi ? 'रेडलाइन क्लॉज़ देखें' : 'Inspect Redlined Clauses'}</span>
        </button>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Scale className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <span>
              {isHi ? 'भारतीय कानूनी संदर्भ (स्वचालित जांच)' : 'Indian Statutory Reference Context'}
            </span>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 shrink-0">
            {isHi ? '0% AI · स्थानीय नियम' : '0% AI · Local Rules'}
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

      {/* Missing Protections Radar */}
      {missingProtections.length > 0 && (
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                {isHi
                  ? `गायब सुरक्षा बिंदु — मिसिंग सेफगार्ड्स (${missingProtections.length})`
                  : `Missing Safeguards (${missingProtections.length})`}
              </span>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-950 border border-amber-200">
              {isHi ? 'अनुशंसित सुरक्षा' : 'Recommended Safeguards'}
            </span>
          </div>
          <ul className="divide-y divide-amber-200 border border-amber-200 rounded-lg bg-amber-50/50">
            {missingProtections.map((item) => (
              <li key={item.id} className="p-3 text-xs">
                <div className="font-bold text-amber-950">
                  {isHi ? item.titleHi : item.titleEn}
                </div>
                <p className="text-amber-900/80 mt-0.5 leading-relaxed">
                  {isHi ? item.descriptionHi : item.descriptionEn}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Flagged Clauses & Counter-Proposals */}
      <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">
            {isHi
              ? `चिह्नित शर्तें (${audit.flaggedClauses.length})`
              : `Flagged Clauses & Counter-Proposals (${audit.flaggedClauses.length})`}
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
            {isHi ? 'AI अनुमान' : 'AI Estimate'}
          </span>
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
              const badgeLabel = RULE_BADGE_LABELS[clause.ruleId]?.[isHi ? 'hi' : 'en'] ?? clause.ruleId;

              return (
                <article
                  key={clause.id}
                  className="border border-slate-200 rounded-lg p-3.5 flex flex-col gap-2 print-break-avoid"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1 font-bold ${sev.className}`}>
                      <SevIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {sev.label}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {badgeLabel}
                    </span>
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

      {/* Formal Email vs WhatsApp Counter-Proposal Switcher & Export Controls */}
      <div className="pt-3 border-t border-slate-200 flex flex-col gap-3 no-print">
        <div className="flex items-center justify-between gap-2 bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setReplyFormat('whatsapp')}
            aria-pressed={replyFormat === 'whatsapp'}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-colors ${
              replyFormat === 'whatsapp'
                ? 'bg-white text-emerald-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'व्हाट्सएप शॉर्ट रिप्लाई' : 'WhatsApp Short Reply'}</span>
          </button>
          <button
            type="button"
            onClick={() => setReplyFormat('email')}
            aria-pressed={replyFormat === 'email'}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-colors ${
              replyFormat === 'email'
                ? 'bg-white text-emerald-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'फॉर्मल ईमेल (HR/मकान मालिक)' : 'Formal Email (HR / Landlord)'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy('reply-full', shareText)}
            aria-label={
              replyFormat === 'email'
                ? isHi
                  ? 'फॉर्मल ईमेल संदेश कॉपी करें'
                  : 'Copy formal email draft'
                : isHi
                  ? 'व्हाट्सएप काउंटर-प्रपोजल संदेश कॉपी करें'
                  : 'Copy WhatsApp counter-proposal message'
            }
            className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
          >
            {copiedId === 'reply-full' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHi ? 'कॉपी हो गया!' : 'Copied Message!'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {replyFormat === 'email'
                    ? isHi
                      ? 'फॉर्मल ईमेल कॉपी करें'
                      : 'Copy Formal Email Draft'
                    : isHi
                      ? 'व्हाट्सएप संदेश कॉपी करें'
                      : 'Copy WhatsApp Message'}
                </span>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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

          <a
            href={mailtoUrl}
            aria-label={isHi ? 'ईमेल क्लाइंट में खोलें' : 'Open in email client'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'ईमेल क्लाइंट खोलें' : 'Open in Mail'}</span>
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

      {/* Annotated Redline Modal / Drawer */}
      {showRedlineModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isHi ? 'एनोटेट रेडलाइन क्लॉज़ पूर्वावलोकन' : 'Annotated Redline Clause Inspector'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isHi ? 'एनोटेट रेडलाइन क्लॉज़ इंस्पेक्टर' : 'Annotated Redline Clause Inspector'}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isHi
                    ? 'AI द्वारा चिह्नित शर्तें और प्राइवेसी शील्ड द्वारा मास्क किया गया टेक्स्ट।'
                    : 'Highlighted contract sentences matching AI flagged risks against masked source text.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRedlineModal(false)}
                aria-label={isHi ? 'बंद करें' : 'Close modal'}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs leading-relaxed bg-slate-900 text-slate-100 whitespace-pre-wrap break-words">
              {audit.flaggedClauses.length === 0 ? (
                <span className="text-slate-400">
                  {isHi ? 'कोई चिह्नित शर्त नहीं मिली।' : 'No flagged clauses to highlight.'}
                </span>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="text-[11px] text-emerald-400 font-sans mb-1">
                    {isHi
                      ? `${audit.flaggedClauses.length} चिह्नित शर्तें रेडलाइन रूप में हाइलाइट की गई हैं:`
                      : `${audit.flaggedClauses.length} flagged clause(s) highlighted in redline view:`}
                  </div>
                  {audit.flaggedClauses.map((clause, idx) => (
                    <div key={clause.id} className="p-3 rounded border border-red-500/30 bg-red-950/30 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[10px] font-sans text-red-300">
                        <span className="font-bold">
                          {isHi ? `चिह्नित शर्त #${idx + 1} (${clause.severity})` : `Flagged Clause #${idx + 1} (${clause.severity} risk)`}
                        </span>
                        <span className="font-mono bg-red-900/50 px-1.5 py-0.5 rounded">{clause.ruleId}</span>
                      </div>
                      <p className="text-red-200 font-mono italic">“{clause.quote}”</p>
                      <p className="text-slate-300 font-sans text-[11px]">{isHi ? clause.reasonHi : clause.reasonEn}</p>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-slate-700 font-sans text-xs text-slate-300">
                    <div className="font-bold mb-1 text-slate-100">
                      {isHi ? 'मास्क किया गया पूरा अनुबंध टेक्स्ट:' : 'Full Sanitized Contract Source Text:'}
                    </div>
                    <div className="p-3 rounded bg-slate-950 text-slate-300 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words">
                      {maskingResult.maskedText}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRedlineModal(false)}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                {isHi ? 'बंद करें' : 'Close Inspector'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
