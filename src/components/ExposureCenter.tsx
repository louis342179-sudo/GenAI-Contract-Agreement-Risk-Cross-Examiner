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
import type { ContractNumbers, ContractType, ExposureResult, SliderTargets } from '../types/contract.ts';
import { formatINR } from '../logic/exposureCalculator.ts';

interface ExposureCenterProps {
  contractType: ContractType;
  params: ContractNumbers;
  sliders: SliderTargets;
  exposure: ExposureResult;
  onChangeSliders: (next: SliderTargets) => void;
  onResetSliders: () => void;
  onChangeParams: (next: ContractNumbers) => void;
}

export function ExposureCenter({
  contractType,
  params,
  sliders,
  exposure,
  onChangeSliders,
  onResetSliders,
  onChangeParams,
}: ExposureCenterProps) {
  const [showVerifyParams, setShowVerifyParams] = useState(false);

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
          CRITICAL RISK (&ge; 85)
        </span>
      );
    }
    if (exposure.riskBand === 'HIGH') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          HIGH RISK
        </span>
      );
    }
    if (exposure.riskBand === 'MODERATE') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          MODERATE RISK
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        LOW RISK (FAIR TERMS)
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

  return (
    <section
      aria-labelledby="zone-2-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="zone-2-heading" className="text-base font-bold text-slate-900">
            2. Rupee Exposure & What-If Simulator
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Pure TypeScript math updates instantly as you test safer terms.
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
              <div className="font-bold">High-Risk Alert (Score {exposure.riskScore}/100)</div>
              <p className="mt-0.5 text-red-800">
                Multiple high-exposure terms detected. Negotiate the flagged clauses in writing
                before paying or signing.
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
            <div className="text-xs text-slate-600">Deterministic Risk Score</div>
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
            <div className="text-[11px] text-slate-600">Worst-Case</div>
            <div
              data-testid="worst-case-inr"
              className="text-xs sm:text-base font-bold font-mono tabular-nums text-red-700 mt-0.5 break-words"
            >
              {formatINR(exposure.worstCaseExposureINR)}
            </div>
          </div>
          <div className="p-2.5 sm:p-3 min-w-0">
            <div className="text-[11px] text-slate-600">Negotiated</div>
            <div
              data-testid="negotiated-inr"
              className="text-xs sm:text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 break-words"
            >
              {formatINR(exposure.negotiatedExposureINR)}
            </div>
          </div>
          <div className="p-2.5 sm:p-3 bg-emerald-50/60 min-w-0">
            <div className="text-[11px] text-emerald-900 font-medium">Savings</div>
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
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-800">
            Worst-Case vs. Negotiated Rupee Exposure
          </h3>
          <span className="text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5 shrink-0">
            AI Estimate — For Guidance Only
          </span>
        </div>
        <div className="border border-slate-200 rounded-lg p-3 bg-white overflow-hidden">
          <svg
            viewBox="0 0 360 128"
            className="w-full h-auto overflow-hidden"
            role="img"
            aria-label={`Exposure comparison chart: Worst-case ${formatINR(
              exposure.worstCaseExposureINR
            )} versus Negotiated ${formatINR(exposure.negotiatedExposureINR)}`}
          >
            <title>Worst-Case vs. Negotiated Rupee Exposure Comparison</title>
            <desc>
              Stacked horizontal bars comparing worst-case rupee lock-up, bond penalties, and notice
              withholding against negotiated target terms.
            </desc>

            {/* Row 1: Worst-Case */}
            <text x="0" y="14" className="fill-slate-700 text-[11px] font-semibold">
              Worst-Case Exposure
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
              Negotiated Target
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
              Deposit & Lock-In
            </text>

            <rect x="112" y="114" width="10" height="10" rx="2" fill="#DC2626" />
            <text x="126" y="123" className="fill-slate-600 text-[10px]">
              Bond & Deductions
            </text>

            <rect x="234" y="114" width="10" height="10" rx="2" fill="#D97706" />
            <text x="248" y="123" className="fill-slate-600 text-[10px]">
              Notice & Withheld Pay
            </text>
          </svg>
        </div>
      </div>

      {/* Live What-If Sliders */}
      <div className="flex flex-col gap-3.5 pt-3 border-t border-slate-100 no-print">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">Live What-If Negotiation Sliders</h3>
          <button
            type="button"
            onClick={onResetSliders}
            aria-label="Reset sliders to fair baseline"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Fair Baseline
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {/* Simulated Exit Month */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-exit-month" className="font-medium text-slate-700">
                Simulated Exit Month
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                Month {sliders.simulatedExitMonth}
              </span>
            </div>
            <input
              id="slider-exit-month"
              type="range"
              min={1}
              max={12}
              step={1}
              value={sliders.simulatedExitMonth}
              aria-label="Simulated Exit Month"
              onChange={(e) =>
                onChangeSliders({ ...sliders, simulatedExitMonth: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
            />
          </div>

          {/* Target Deposit Months */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-deposit-months" className="font-medium text-slate-700">
                Target Deposit Cap (Months)
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {sliders.targetDepositMonths} mo ({formatINR(exposure.negotiatedDepositINR)})
              </span>
            </div>
            <input
              id="slider-deposit-months"
              type="range"
              min={0}
              max={10}
              step={1}
              value={sliders.targetDepositMonths}
              aria-label="Target Deposit Cap in Months"
              onChange={(e) =>
                onChangeSliders({ ...sliders, targetDepositMonths: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
            />
          </div>

          {/* Target Bond Cap */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-bond-cap" className="font-medium text-slate-700">
                Target Bond Cap (₹)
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
              aria-label="Target Bond Cap in Rupees"
              onChange={(e) =>
                onChangeSliders({ ...sliders, targetBondCapINR: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
            />
          </div>

          {/* Target Lock-in & Notice Days */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="slider-lockin-months" className="font-medium text-slate-700">
                  Target Lock-In
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {sliders.targetLockInMonths} mo
                </span>
              </div>
              <input
                id="slider-lockin-months"
                type="range"
                min={0}
                max={24}
                step={1}
                value={sliders.targetLockInMonths}
                aria-label="Target Lock-In Months"
                onChange={(e) =>
                  onChangeSliders({ ...sliders, targetLockInMonths: Number(e.target.value) })
                }
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="slider-notice-days" className="font-medium text-slate-700">
                  Target Notice
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {sliders.targetNoticeDays} days
                </span>
              </div>
              <input
                id="slider-notice-days"
                type="range"
                min={0}
                max={90}
                step={5}
                value={sliders.targetNoticeDays}
                aria-label="Target Notice Period in Days"
                onChange={(e) =>
                  onChangeSliders({ ...sliders, targetNoticeDays: Number(e.target.value) })
                }
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Unblock Exit Salary Checkbox */}
          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={sliders.waiveWageWithholding}
              aria-label="Unblock Exit Salary or Stipend"
              onChange={(e) =>
                onChangeSliders({ ...sliders, waiveWageWithholding: e.target.checked })
              }
              className="w-4 h-4 rounded border-slate-300 text-emerald-800"
            />
            <span>Unblock Exit Salary / Stipend (waive salary withholding)</span>
          </label>
        </div>
      </div>

      {/* Collapsible Verify AI Numbers */}
      <div className="pt-3 border-t border-slate-100 no-print">
        <button
          type="button"
          onClick={() => setShowVerifyParams((prev) => !prev)}
          aria-expanded={showVerifyParams}
          aria-controls="verify-extracted-numbers"
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
        >
          <span>Verify Extracted Numbers (AI Estimate — For Guidance Only)</span>
          {showVerifyParams ? (
            <ChevronUp className="w-4 h-4 text-slate-600" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-600" aria-hidden="true" />
          )}
        </button>

        {showVerifyParams && (
          <div id="verify-extracted-numbers" className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">
                {contractType === 'rental_lease' ? 'Monthly Rent (₹)' : 'Monthly Pay (₹)'}
              </span>
              <input
                type="number"
                min={0}
                aria-label={contractType === 'rental_lease' ? 'Monthly Rent in Rupees' : 'Monthly Pay in Rupees'}
                value={params.monthlyAmountINR}
                onChange={(e) => updateNumericParam('monthlyAmountINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Deposit (Months)</span>
              <input
                type="number"
                min={0}
                aria-label="Security Deposit in Months"
                value={params.depositMonths}
                onChange={(e) => updateNumericParam('depositMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Lock-In (Months)</span>
              <input
                type="number"
                min={0}
                aria-label="Lock-In Period in Months"
                value={params.lockInMonths}
                onChange={(e) => updateNumericParam('lockInMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Notice (Days)</span>
              <input
                type="number"
                min={0}
                aria-label="Notice Period in Days"
                value={params.noticeDays}
                onChange={(e) => updateNumericParam('noticeDays', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Bond Penalty (₹)</span>
              <input
                type="number"
                min={0}
                aria-label="Bond Penalty in Rupees"
                value={params.bondPenaltyINR}
                onChange={(e) => updateNumericParam('bondPenaltyINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Flat Deduction (₹)</span>
              <input
                type="number"
                min={0}
                aria-label="Flat Deduction in Rupees"
                value={params.arbitraryDeductionINR}
                onChange={(e) => updateNumericParam('arbitraryDeductionINR', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-600">Term (Months)</span>
              <input
                type="number"
                min={0}
                aria-label="Contract Term in Months"
                value={params.leaseTermMonths}
                onChange={(e) => updateNumericParam('leaseTermMonths', e.target.value)}
                className="px-2.5 py-1.5 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <div className="flex flex-col justify-end gap-1.5 pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Has Post-Exit Non-Compete"
                  checked={params.hasPostExitNonCompete}
                  onChange={(e) =>
                    onChangeParams({ ...params, hasPostExitNonCompete: e.target.checked })
                  }
                />
                <span className="text-slate-700">Non-Compete</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Has Salary Withholding"
                  checked={params.hasWageWithholding}
                  onChange={(e) =>
                    onChangeParams({ ...params, hasWageWithholding: e.target.checked })
                  }
                />
                <span className="text-slate-700">Salary Hold</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Agreement Is Registered"
                  checked={params.isRegistered}
                  onChange={(e) => onChangeParams({ ...params, isRegistered: e.target.checked })}
                />
                <span className="text-slate-700">Registered</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
