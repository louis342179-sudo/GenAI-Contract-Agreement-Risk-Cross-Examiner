import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type {
  ContractNumbers,
  ContractType,
  ExposureResult,
  LanguageCode,
  SliderTargets,
} from '../types/contract.ts';
import { formatINR } from '../logic/exposureCalculator.ts';

interface ExposureCenterProps {
  language: LanguageCode;
  contractType: ContractType;
  params: ContractNumbers;
  sliders: SliderTargets;
  exposure: ExposureResult;
  onChangeSliders: (next: SliderTargets) => void;
  onResetSliders: () => void;
  onChangeParams: (next: ContractNumbers) => void;
  isEmpty?: boolean;
}

export function ExposureCenter({
  language,
  contractType,
  params,
  sliders,
  exposure,
  onChangeSliders,
  onResetSliders,
  onChangeParams,
  isEmpty = false,
}: ExposureCenterProps) {
  const [showVerifyParams, setShowVerifyParams] = useState(false);
  const isHi = language === 'hi';

  if (isEmpty) {
    return (
      <section
        aria-labelledby="zone-2-heading"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
      >
        <div>
          <h2 id="zone-2-heading" className="text-base font-bold text-slate-900">
            {isHi
              ? '2. रुपये में जोखिम और व्हाट-इफ सिम्युलेटर'
              : '2. Rupee Exposure & What-If Simulator'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isHi
              ? 'बेहतर शर्तें जांचने पर टाइपस्क्रिप्ट गणित तुरंत अपडेट होता है।'
              : 'Pure TypeScript math updates instantly as you test safer terms.'}
          </p>
        </div>
        <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50/70">
          <p className="text-xs font-semibold text-slate-800">
            {isHi ? 'अभी कोई अनुबंध लोड नहीं है' : 'No contract loaded for simulation'}
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {isHi
              ? 'रुपये में जोखिम और बचत स्लाइडर देखने के लिए ऊपर से कोई नमूना चुनें या बाईं ओर अनुबंध पेस्ट करके AI ऑडिट चलाएं।'
              : 'Pick a sample preset or paste your contract and click Run AI Audit to compute rupee exposure and test What-If negotiation sliders.'}
          </p>
        </div>
      </section>
    );
  }

  const maxExitMonths = Math.max(12, params.lockInMonths, params.leaseTermMonths);
  const maxDepositMonths = Math.max(10, params.depositMonths);
  const maxLockInMonths = Math.max(24, params.lockInMonths);
  const maxNoticeDays = Math.max(90, params.noticeDays);

  const showDepositCapSlider = contractType === 'rental_lease' || params.depositMonths > 0;
  const showBondCapSlider = contractType !== 'rental_lease' || params.bondPenaltyINR > 0;
  const showLockInSlider = params.lockInMonths > 0;
  const showWageUnblockCheckbox =
    contractType !== 'rental_lease' && params.hasWageWithholding;
  const showDeductionWaiverCheckbox = params.arbitraryDeductionINR > 0;

  const chartMax = Math.max(exposure.worstCaseExposureINR, exposure.negotiatedExposureINR, 1000);
  const svgBarMaxWidth = 360;

  const scaleWidth = (val: number) => Math.max(0, Math.round((val / chartMax) * svgBarMaxWidth));

  const wSeg1 = scaleWidth(exposure.worstDepositLockINR);
  const wSeg2 = scaleWidth(exposure.worstBondDeductINR);
  const wSeg3 = scaleWidth(exposure.worstNoticeWithheldINR);

  const nSeg1 = scaleWidth(exposure.negDepositLockINR);
  const nSeg2 = scaleWidth(exposure.negBondDeductINR);
  const nSeg3 = scaleWidth(exposure.negNoticeWithheldINR);

  const renderRiskBadge = () => {
    if (exposure.riskBand === 'CRITICAL') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
          <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isHi ? 'गंभीर जोखिम (≥ 85)' : 'CRITICAL RISK (≥ 85)'}
        </span>
      );
    }
    if (exposure.riskBand === 'HIGH') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isHi ? 'उच्च जोखिम (HIGH RISK)' : 'HIGH RISK'}
        </span>
      );
    }
    if (exposure.riskBand === 'MODERATE') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isHi ? 'मध्यम जोखिम (MODERATE)' : 'MODERATE RISK'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        {isHi ? 'कम जोखिम (संतुलित शर्तें)' : 'LOW RISK (FAIR TERMS)'}
      </span>
    );
  };

  const updateNumericParam = (key: keyof ContractNumbers, value: string) => {
    const parsed = Number(value);
    onChangeParams({
      ...params,
      [key]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
    });
  };

  const aiEstimateBadge = isHi
    ? 'AI अनुमान — केवल मार्गदर्शन के लिए'
    : 'AI Estimate — For Guidance Only';

  return (
    <section
      aria-labelledby="zone-2-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="zone-2-heading" className="text-base font-bold text-slate-900">
            {isHi
              ? '2. रुपये में जोखिम और व्हाट-इफ सिम्युलेटर'
              : '2. Rupee Exposure & What-If Simulator'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isHi
              ? 'बेहतर शर्तें जांचने पर टाइपस्क्रिप्ट गणित तुरंत अपडेट होता है।'
              : 'Pure TypeScript math updates instantly as you test safer terms.'}
          </p>
        </div>
      </div>

      {/* >= 85 High-Risk Alert Banner */}
      <div aria-live="polite">
        {exposure.isHighRiskAlert && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-300 text-red-900"
          >
            <AlertOctagon className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs leading-relaxed">
              <div className="font-bold">
                {isHi
                  ? `उच्च-जोखिम चेतावनी (स्कोर ${exposure.riskScore}/100)`
                  : `High-Risk Alert (Score ${exposure.riskScore}/100)`}
              </div>
              <p className="mt-0.5 text-red-800">
                {isHi
                  ? 'कई अधिक जोखिम वाली शर्तें पाई गईं। भुगतान या हस्ताक्षर करने से पहले लिखित में संशोधन कराएं।'
                  : 'Multiple high-exposure terms detected. Negotiate the flagged clauses in writing before paying or signing.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Score & Rupee KPIs */}
      <div
        aria-live="polite"
        className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-slate-50/50"
      >
        <div className="px-3.5 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-600">
              {isHi ? 'निर्धारित जोखिम स्कोर' : 'Deterministic Risk Score'}
            </div>
            <div className="mt-0.5">{renderRiskBadge()}</div>
          </div>
          <div className="text-right shrink-0">
            <span
              data-testid="risk-score-value"
              className="text-2xl font-bold font-mono tabular-nums text-slate-900"
            >
              {exposure.riskScore}
            </span>
            <span className="text-xs font-mono text-slate-600"> / 100</span>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-slate-200">
          <div className="p-2.5 sm:p-3 min-w-0">
            <div className="text-[11px] text-slate-600">
              {isHi ? 'अधिकतम जोखिम' : 'Worst-Case'}
            </div>
            <div
              data-testid="worst-case-inr"
              className="text-xs sm:text-base font-bold font-mono tabular-nums text-red-700 mt-0.5 break-words"
            >
              {formatINR(exposure.worstCaseExposureINR)}
            </div>
          </div>
          <div className="p-2.5 sm:p-3 min-w-0">
            <div className="text-[11px] text-slate-600">
              {isHi ? 'संशोधित लक्ष्य' : 'Negotiated'}
            </div>
            <div
              data-testid="negotiated-inr"
              className="text-xs sm:text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 break-words"
            >
              {formatINR(exposure.negotiatedExposureINR)}
            </div>
          </div>
          <div className="p-2.5 sm:p-3 bg-emerald-50/60 min-w-0">
            <div className="text-[11px] text-emerald-900 font-medium">
              {isHi ? 'संभावित बचत' : 'Savings'}
            </div>
            <div
              data-testid="potential-savings-inr"
              className="text-xs sm:text-base font-bold font-mono tabular-nums text-emerald-800 mt-0.5 break-words"
            >
              {formatINR(exposure.potentialSavingsINR)}
            </div>
          </div>
        </div>
      </div>

      {/* Inline SVG Stacked Comparison Chart */}
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-slate-800">
          {isHi ? 'अधिकतम बनाम संशोधित रुपये जोखिम' : 'Worst-Case vs. Negotiated Rupee Exposure'}
        </h3>
        <div className="border border-slate-200 rounded-lg p-3 bg-white overflow-hidden">
          <svg
            viewBox="0 0 360 128"
            className="w-full h-auto overflow-hidden"
            role="img"
            aria-label={
              isHi
                ? `जोखिम तुलना चार्ट: अधिकतम ${formatINR(
                    exposure.worstCaseExposureINR
                  )} बनाम संशोधित ${formatINR(exposure.negotiatedExposureINR)}`
                : `Exposure comparison chart: Worst-case ${formatINR(
                    exposure.worstCaseExposureINR
                  )} versus Negotiated ${formatINR(exposure.negotiatedExposureINR)}`
            }
          >
            <title>
              {isHi
                ? 'अधिकतम बनाम संशोधित रुपये जोखिम तुलना'
                : 'Worst-Case vs. Negotiated Rupee Exposure Comparison'}
            </title>
            <desc>
              {isHi
                ? 'डिपॉजिट, बॉन्ड पेनल्टी और रोकी गई सैलरी की तुलना करने वाला चार्ट।'
                : 'Stacked horizontal bars comparing worst-case rupee lock-up, bond penalties, and notice withholding against negotiated target terms.'}
            </desc>

            {/* Row 1: Worst-Case */}
            <text x="0" y="14" className="fill-slate-700 text-[11px] font-semibold">
              {isHi ? 'अधिकतम जोखिम' : 'Worst-Case Exposure'}
            </text>
            <text
              x="360"
              y="14"
              textAnchor="end"
              className="fill-red-700 text-[11px] font-mono font-bold tabular-nums"
            >
              {formatINR(exposure.worstCaseExposureINR)}
            </text>
            <rect x="0" y="22" width={svgBarMaxWidth} height="22" rx="4" fill="#F1F5F9" />
            <rect x="0" y="22" width={wSeg1} height="22" rx="3" fill="#0F172A" />
            <rect x={wSeg1} y="22" width={wSeg2} height="22" fill="#DC2626" />
            <rect x={wSeg1 + wSeg2} y="22" width={wSeg3} height="22" rx="2" fill="#D97706" />

            {/* Row 2: Negotiated */}
            <text x="0" y="72" className="fill-slate-700 text-[11px] font-semibold">
              {isHi ? 'संशोधित लक्ष्य' : 'Negotiated Target'}
            </text>
            <text
              x="360"
              y="72"
              textAnchor="end"
              className="fill-emerald-800 text-[11px] font-mono font-bold tabular-nums"
            >
              {formatINR(exposure.negotiatedExposureINR)}
            </text>
            <rect x="0" y="80" width={svgBarMaxWidth} height="22" rx="4" fill="#F1F5F9" />
            <rect x="0" y="80" width={nSeg1} height="22" rx="3" fill="#0F172A" />
            <rect x={nSeg1} y="80" width={nSeg2} height="22" fill="#DC2626" />
            <rect x={nSeg1 + nSeg2} y="80" width={nSeg3} height="22" rx="2" fill="#D97706" />

            {/* Legend */}
            <rect x="0" y="114" width="10" height="10" rx="2" fill="#0F172A" />
            <text x="14" y="123" className="fill-slate-600 text-[10px]">
              {isHi ? 'डिपॉजिट व लॉक-इन' : 'Deposit & Lock-In'}
            </text>

            <rect x="116" y="114" width="10" height="10" rx="2" fill="#DC2626" />
            <text x="130" y="123" className="fill-slate-600 text-[10px]">
              {isHi ? 'बॉन्ड व कटौती' : 'Bond & Deductions'}
            </text>

            <rect x="234" y="114" width="10" height="10" rx="2" fill="#D97706" />
            <text x="248" y="123" className="fill-slate-600 text-[10px]">
              {isHi ? 'नोटिस व रोकी सैलरी' : 'Notice & Withheld Pay'}
            </text>
          </svg>
        </div>
      </div>

      {/* Live What-If Sliders */}
      <div className="flex flex-col gap-3.5 pt-3 border-t border-slate-100 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">
            {isHi ? 'लाइव व्हाट-इफ नेगोशिएशन स्लाइडर' : 'Live What-If Negotiation Sliders'}
          </h3>
          <button
            type="button"
            onClick={onResetSliders}
            aria-label={isHi ? 'स्लाइडर को उचित मानक पर रीसेट करें' : 'Reset sliders to fair baseline'}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {isHi ? 'उचित मानक रीसेट करें' : 'Reset Fair Baseline'}
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {/* Simulated Exit Month */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-exit-month" className="font-medium text-slate-700">
                {isHi ? 'अनुमानित बाहर निकलने का माह' : 'Simulated Exit Month'}
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {isHi ? `माह ${sliders.simulatedExitMonth}` : `Month ${sliders.simulatedExitMonth}`}
              </span>
            </div>
            <input
              id="slider-exit-month"
              type="range"
              min={1}
              max={maxExitMonths}
              step={1}
              value={Math.min(sliders.simulatedExitMonth, maxExitMonths)}
              aria-label={isHi ? 'अनुमानित बाहर निकलने का माह' : 'Simulated Exit Month'}
              onChange={(e) =>
                onChangeSliders({ ...sliders, simulatedExitMonth: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
            />
          </div>

          {/* Target Deposit Months (shown only for rental leases or when depositMonths > 0) */}
          {showDepositCapSlider && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="slider-deposit-months" className="font-medium text-slate-700">
                  {isHi ? 'लक्ष्य डिपॉजिट सीमा (माह)' : 'Target Deposit Cap (Months)'}
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {sliders.targetDepositMonths} {isHi ? 'माह' : 'mo'} ({formatINR(exposure.negotiatedDepositINR)})
                </span>
              </div>
              <input
                id="slider-deposit-months"
                type="range"
                min={0}
                max={maxDepositMonths}
                step={1}
                value={Math.min(sliders.targetDepositMonths, maxDepositMonths)}
                aria-label={isHi ? 'लक्ष्य डिपॉजिट सीमा महीनों में' : 'Target Deposit Cap in Months'}
                onChange={(e) =>
                  onChangeSliders({ ...sliders, targetDepositMonths: Number(e.target.value) })
                }
                className="w-full cursor-pointer"
              />
            </div>
          )}

          {/* Target Bond Cap (hidden on rental leases when bond penalty is ₹0) */}
          {showBondCapSlider && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="slider-bond-cap" className="font-medium text-slate-700">
                  {isHi ? 'लक्ष्य बॉन्ड सीमा (₹)' : 'Target Bond Cap (₹)'}
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatINR(sliders.targetBondCapINR)}
                </span>
              </div>
              <input
                id="slider-bond-cap"
                type="range"
                min={0}
                max={Math.max(200000, params.bondPenaltyINR)}
                step={5000}
                value={sliders.targetBondCapINR}
                aria-label={isHi ? 'लक्ष्य बॉन्ड सीमा रुपये में' : 'Target Bond Cap in Rupees'}
                onChange={(e) =>
                  onChangeSliders({ ...sliders, targetBondCapINR: Number(e.target.value) })
                }
                className="w-full cursor-pointer"
              />
            </div>
          )}

          {/* Target Lock-in & Notice Days */}
          <div className={`grid grid-cols-1 ${showLockInSlider ? 'sm:grid-cols-2' : ''} gap-3`}>
            {showLockInSlider && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="slider-lockin-months" className="font-medium text-slate-700">
                    {isHi ? 'लक्ष्य लॉक-इन' : 'Target Lock-In'}
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {sliders.targetLockInMonths} {isHi ? 'माह' : 'mo'}
                  </span>
                </div>
                <input
                  id="slider-lockin-months"
                  type="range"
                  min={0}
                  max={maxLockInMonths}
                  step={1}
                  value={Math.min(sliders.targetLockInMonths, maxLockInMonths)}
                  aria-label={isHi ? 'लक्ष्य लॉक-इन महीने' : 'Target Lock-In Months'}
                  onChange={(e) =>
                    onChangeSliders({ ...sliders, targetLockInMonths: Number(e.target.value) })
                  }
                  className="w-full cursor-pointer"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="slider-notice-days" className="font-medium text-slate-700">
                  {isHi ? 'लक्ष्य नोटिस' : 'Target Notice'}
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {sliders.targetNoticeDays} {isHi ? 'दिन' : 'days'}
                </span>
              </div>
              <input
                id="slider-notice-days"
                type="range"
                min={0}
                max={maxNoticeDays}
                step={5}
                value={Math.min(sliders.targetNoticeDays, maxNoticeDays)}
                aria-label={isHi ? 'लक्ष्य नोटिस अवधि दिनों में' : 'Target Notice Period in Days'}
                onChange={(e) =>
                  onChangeSliders({ ...sliders, targetNoticeDays: Number(e.target.value) })
                }
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Unblock Exit Salary Checkbox (context-aware) */}
          {showWageUnblockCheckbox && (
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={sliders.waiveWageWithholding}
                aria-label={
                  isHi
                    ? 'एग्जिट सैलरी या स्टाइपेंड रोकना बंद करें'
                    : 'Unblock Exit Salary or Stipend'
                }
                onChange={(e) =>
                  onChangeSliders({ ...sliders, waiveWageWithholding: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 text-emerald-800"
              />
              <span>
                {isHi
                  ? 'एग्जिट सैलरी / स्टाइपेंड अनब्लॉक करें (वेतन रोक हटाएं)'
                  : 'Unblock Exit Salary / Stipend (waive salary withholding)'}
              </span>
            </label>
          )}

          {/* Waive Flat Exit Deduction Checkbox (context-aware) */}
          {showDeductionWaiverCheckbox && (
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={sliders.waiveArbitraryDeduction ?? true}
                aria-label={
                  isHi ? 'तय एग्जिट कटौती माफ़ करें' : 'Waive Flat Exit Deduction'
                }
                onChange={(e) =>
                  onChangeSliders({ ...sliders, waiveArbitraryDeduction: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 text-emerald-800"
              />
              <span>
                {isHi
                  ? `तय एग्जिट कटौती माफ़ करें (${formatINR(params.arbitraryDeductionINR)} हटाएं)`
                  : `Waive Flat Exit Deduction (remove ${formatINR(params.arbitraryDeductionINR)} cut)`}
              </span>
            </label>
          )}
        </div>
      </div>

      {/* Collapsible Verify AI Numbers */}
      <div className="pt-3 border-t border-slate-100 no-print">
        <button
          type="button"
          onClick={() => setShowVerifyParams((prev) => !prev)}
          aria-expanded={showVerifyParams}
          aria-controls="verify-extracted-numbers"
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors text-left gap-2"
        >
          <span>
            {isHi
              ? `निकाले गए आंकड़ों की जांच करें (${aiEstimateBadge})`
              : `Verify Extracted Numbers (${aiEstimateBadge})`}
          </span>
          {showVerifyParams ? (
            <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showVerifyParams && (
          <div id="verify-extracted-numbers" className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">
                {contractType === 'rental_lease'
                  ? isHi
                    ? 'मासिक किराया (₹)'
                    : 'Monthly Rent (₹)'
                  : isHi
                    ? 'मासिक वेतन (₹)'
                    : 'Monthly Pay (₹)'}
              </span>
              <input
                type="number"
                min={0}
                aria-label={
                  contractType === 'rental_lease'
                    ? isHi
                      ? 'मासिक किराया रुपये में'
                      : 'Monthly Rent in Rupees'
                    : isHi
                      ? 'मासिक वेतन रुपये में'
                      : 'Monthly Pay in Rupees'
                }
                value={params.monthlyAmountINR}
                onChange={(e) => updateNumericParam('monthlyAmountINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'डिपॉजिट (माह)' : 'Deposit (Months)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'सिक्योरिटी डिपॉजिट महीनों में' : 'Security Deposit in Months'}
                value={params.depositMonths}
                onChange={(e) => updateNumericParam('depositMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'लॉक-इन (माह)' : 'Lock-In (Months)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'लॉक-इन अवधि महीनों में' : 'Lock-In Period in Months'}
                value={params.lockInMonths}
                onChange={(e) => updateNumericParam('lockInMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'नोटिस (दिन)' : 'Notice (Days)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'नोटिस अवधि दिनों में' : 'Notice Period in Days'}
                value={params.noticeDays}
                onChange={(e) => updateNumericParam('noticeDays', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'बॉन्ड जुर्माना (₹)' : 'Bond Penalty (₹)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'बॉन्ड जुर्माना रुपये में' : 'Bond Penalty in Rupees'}
                value={params.bondPenaltyINR}
                onChange={(e) => updateNumericParam('bondPenaltyINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'तय कटौती (₹)' : 'Flat Deduction (₹)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'तय कटौती रुपये में' : 'Flat Deduction in Rupees'}
                value={params.arbitraryDeductionINR}
                onChange={(e) => updateNumericParam('arbitraryDeductionINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">{isHi ? 'अवधि (माह)' : 'Term (Months)'}</span>
              <input
                type="number"
                min={0}
                aria-label={isHi ? 'अनुबंध अवधि महीनों में' : 'Contract Term in Months'}
                value={params.leaseTermMonths}
                onChange={(e) => updateNumericParam('leaseTermMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <div className="flex flex-col justify-end gap-1.5 pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={isHi ? 'पोस्ट-एग्जिट नॉन-कम्पीट है' : 'Has Post-Exit Non-Compete'}
                  checked={params.hasPostExitNonCompete}
                  onChange={(e) =>
                    onChangeParams({ ...params, hasPostExitNonCompete: e.target.checked })
                  }
                />
                <span className="text-slate-700">{isHi ? 'नॉन-कम्पीट' : 'Non-Compete'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={isHi ? 'सैलरी रोक की शर्त है' : 'Has Salary Withholding'}
                  checked={params.hasWageWithholding}
                  onChange={(e) =>
                    onChangeParams({ ...params, hasWageWithholding: e.target.checked })
                  }
                />
                <span className="text-slate-700">{isHi ? 'सैलरी रोक' : 'Salary Hold'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={isHi ? 'अनुबंध पंजीकृत है' : 'Agreement Is Registered'}
                  checked={params.isRegistered}
                  onChange={(e) => onChangeParams({ ...params, isRegistered: e.target.checked })}
                />
                <span className="text-slate-700">{isHi ? 'पंजीकृत' : 'Registered'}</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
