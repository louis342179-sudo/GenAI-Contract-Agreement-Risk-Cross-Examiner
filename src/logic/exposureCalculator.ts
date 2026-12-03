import type {
  ContractNumbers,
  ContractType,
  ExposureResult,
  RiskBand,
  ScoreBreakdownItem,
  SliderTargets,
} from '../types/contract.ts';

function nonNeg(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

export function sanitizeContractNumbers(
  raw: ContractNumbers,
  contractType?: ContractType
): ContractNumbers {
  const monthlyAmountINR = nonNeg(raw.monthlyAmountINR);
  const depositMonths = nonNeg(raw.depositMonths);
  const lockInMonths = nonNeg(raw.lockInMonths);
  const leaseTermMonths = nonNeg(raw.leaseTermMonths);
  const noticeDays = nonNeg(raw.noticeDays);
  const arbitraryDeductionINR = nonNeg(raw.arbitraryDeductionINR);
  let bondPenaltyINR = nonNeg(raw.bondPenaltyINR);

  if (contractType === 'rental_lease' && bondPenaltyINR > 0) {
    const depositTotal = Math.round(monthlyAmountINR * depositMonths);
    const fullLockInTotal = Math.round(monthlyAmountINR * lockInMonths);
    const remLockInTotal = Math.round(monthlyAmountINR * Math.max(0, lockInMonths - 3));
    if (
      bondPenaltyINR === depositTotal ||
      bondPenaltyINR === fullLockInTotal ||
      bondPenaltyINR === remLockInTotal ||
      (arbitraryDeductionINR > 0 && bondPenaltyINR === arbitraryDeductionINR)
    ) {
      bondPenaltyINR = 0;
    }
  }

  return {
    monthlyAmountINR,
    depositMonths,
    lockInMonths,
    leaseTermMonths,
    noticeDays,
    bondPenaltyINR,
    arbitraryDeductionINR,
    hasPostExitNonCompete: Boolean(raw.hasPostExitNonCompete),
    hasWageWithholding: Boolean(raw.hasWageWithholding),
    isRegistered: Boolean(raw.isRegistered),
  };
}

export function calculateExposureAndRisk(
  contractType: ContractType,
  rawNumbers: ContractNumbers,
  rawSliders: SliderTargets
): ExposureResult {
  const n = sanitizeContractNumbers(rawNumbers, contractType);
  const simulatedExitMonth = nonNeg(rawSliders.simulatedExitMonth);
  const targetDepositMonths = nonNeg(rawSliders.targetDepositMonths);
  const targetBondCapINR = nonNeg(rawSliders.targetBondCapINR);
  const targetLockInMonths = nonNeg(rawSliders.targetLockInMonths);
  const targetNoticeDays = nonNeg(rawSliders.targetNoticeDays);
  const waiveWageWithholding = Boolean(rawSliders.waiveWageWithholding);
  const waiveArbitraryDeduction = rawSliders.waiveArbitraryDeduction ?? true;

  // Worst-case deterministic formulas
  const upfrontLockupINR = Math.round(n.monthlyAmountINR * n.depositMonths);
  const remainingLockInMonths = Math.max(0, n.lockInMonths - simulatedExitMonth);
  const lockInExposureINR = Math.round(remainingLockInMonths * n.monthlyAmountINR);
  const noticeShortfallINR = Math.round((n.monthlyAmountINR / 30) * n.noticeDays);
  const bondAndWithholdingINR = Math.round(
    n.bondPenaltyINR +
      n.arbitraryDeductionINR +
      (n.hasWageWithholding ? n.monthlyAmountINR : 0)
  );
  const worstCaseExposureINR =
    upfrontLockupINR + lockInExposureINR + noticeShortfallINR + bondAndWithholdingINR;

  // Negotiated What-If scenario
  const negotiatedDepositINR = Math.round(n.monthlyAmountINR * targetDepositMonths);
  const negotiatedLockInINR = Math.round(
    Math.max(0, targetLockInMonths - simulatedExitMonth) * n.monthlyAmountINR
  );
  const negotiatedNoticeINR = Math.round((n.monthlyAmountINR / 30) * targetNoticeDays);
  const negotiatedDeductionINR = waiveArbitraryDeduction ? 0 : n.arbitraryDeductionINR;
  const negotiatedBondINR = Math.round(
    targetBondCapINR +
      negotiatedDeductionINR +
      (waiveWageWithholding ? 0 : n.hasWageWithholding ? n.monthlyAmountINR : 0)
  );
  const negotiatedExposureINR =
    negotiatedDepositINR + negotiatedLockInINR + negotiatedNoticeINR + negotiatedBondINR;
  const potentialSavingsINR = Math.max(0, worstCaseExposureINR - negotiatedExposureINR);

  const worstDepositLockINR = upfrontLockupINR + lockInExposureINR;
  const worstBondDeductINR = Math.round(n.bondPenaltyINR + n.arbitraryDeductionINR);
  const worstNoticeWithheldINR =
    noticeShortfallINR + (n.hasWageWithholding ? Math.round(n.monthlyAmountINR) : 0);

  const negDepositLockINR = negotiatedDepositINR + negotiatedLockInINR;
  const negBondDeductINR = Math.round(targetBondCapINR + negotiatedDeductionINR);
  const negNoticeWithheldINR =
    negotiatedNoticeINR +
    (waiveWageWithholding ? 0 : n.hasWageWithholding ? Math.round(n.monthlyAmountINR) : 0);

  // Deterministic Risk Score (0-100)
  let score = 0;
  const scoreBreakdown: ScoreBreakdownItem[] = [];

  if (contractType === 'rental_lease' && n.depositMonths > 2) {
    score += 25;
    scoreBreakdown.push({
      label: 'Excess Security Deposit',
      labelHi: 'अत्यधिक सिक्योरिटी डिपॉजिट',
      points: 25,
      reason: `Deposit of ${n.depositMonths} months exceeds 2-month residential benchmark`,
      reasonHi: `${n.depositMonths} महीने का डिपॉजिट 2 महीने के आवासीय मानक से अधिक है`,
    });
    if (n.depositMonths >= 6) {
      score += 10;
      scoreBreakdown.push({
        label: 'Severe Deposit Lock-Up',
        labelHi: 'गंभीर डिपॉजिट लॉक-अप',
        points: 10,
        reason: `Deposit is ${n.depositMonths} months (>= 6 months)`,
        reasonHi: `डिपॉजिट ${n.depositMonths} महीने का है (>= 6 महीने)`,
      });
    }
  }

  if (n.lockInMonths >= 6) {
    score += 15;
    scoreBreakdown.push({
      label: 'Extended Lock-In Period',
      labelHi: 'लंबी लॉक-इन अवधि',
      points: 15,
      reason: `${n.lockInMonths}-month lock-in restricts early exit`,
      reasonHi: `${n.lockInMonths} महीने का लॉक-इन समय से पहले निकलने से रोकता है`,
    });
  }

  if (contractType === 'rental_lease' && n.leaseTermMonths > 12 && !n.isRegistered) {
    score += 15;
    scoreBreakdown.push({
      label: 'Unregistered Long Lease',
      labelHi: 'गैर-पंजीकृत लंबा किराया अनुबंध',
      points: 15,
      reason: `Lease term (${n.leaseTermMonths} months) exceeds 12 months without registration`,
      reasonHi: `अनुबंध अवधि (${n.leaseTermMonths} महीने) बिना रजिस्ट्रेशन के 12 महीने से अधिक है`,
    });
  }

  if (n.bondPenaltyINR > 0) {
    score += 20;
    scoreBreakdown.push({
      label: 'Employment / Exit Bond Penalty',
      labelHi: 'रोजगार / एग्जिट बॉन्ड पेनल्टी',
      points: 20,
      reason: `Fixed exit penalty of ₹${Math.round(n.bondPenaltyINR).toLocaleString('en-IN')}`,
      reasonHi: `₹${Math.round(n.bondPenaltyINR).toLocaleString('en-IN')} का तय एग्जिट जुर्माना`,
    });
    if (n.bondPenaltyINR >= 100000) {
      score += 10;
      scoreBreakdown.push({
        label: 'High Bond Threshold',
        labelHi: 'उच्च बॉन्ड सीमा',
        points: 10,
        reason: 'Bond penalty is ₹1,00,000 or higher',
        reasonHi: 'बॉन्ड पेनल्टी ₹1,00,000 या उससे अधिक है',
      });
    }
  }

  if (n.hasPostExitNonCompete) {
    score += 20;
    scoreBreakdown.push({
      label: 'Post-Exit Non-Compete Restraint',
      labelHi: 'नौकरी के बाद नॉन-कम्पीट रोक',
      points: 20,
      reason: 'Restricts livelihood or employment after contract ends',
      reasonHi: 'अनुबंध खत्म होने के बाद आजीविका या दूसरी नौकरी पर रोक लगाता है',
    });
  }

  if (n.hasWageWithholding) {
    score += 20;
    scoreBreakdown.push({
      label: 'Salary / Stipend Withholding',
      labelHi: 'सैलरी / स्टाइपेंड रोकना',
      points: 20,
      reason: 'Permits freezing or forfeiting earned pay on exit',
      reasonHi: 'नौकरी छोड़ने पर कमाई गई सैलरी रोकने या जब्त करने की अनुमति देता है',
    });
  }

  if (n.arbitraryDeductionINR > 0) {
    score += 10;
    scoreBreakdown.push({
      label: 'Flat Arbitrary Deduction',
      labelHi: 'मनमानी एकमुश्त कटौती',
      points: 10,
      reason: `Unconditional deduction of ₹${Math.round(n.arbitraryDeductionINR).toLocaleString('en-IN')}`,
      reasonHi: `₹${Math.round(n.arbitraryDeductionINR).toLocaleString('en-IN')} की बिना शर्त कटौती`,
    });
  }

  if (n.noticeDays > 30) {
    score += 10;
    scoreBreakdown.push({
      label: 'Extended Notice Period',
      labelHi: 'लंबा नोटिस पीरियड',
      points: 10,
      reason: `${n.noticeDays}-day notice exceeds standard 30-day window`,
      reasonHi: `${n.noticeDays} दिन का नोटिस मानक 30 दिन की सीमा से अधिक है`,
    });
  }

  const riskScore = Math.min(100, score);
  const isHighRiskAlert = riskScore >= 85;
  const riskBand: RiskBand =
    riskScore >= 85
      ? 'CRITICAL'
      : riskScore >= 50
        ? 'HIGH'
        : riskScore >= 25
          ? 'MODERATE'
          : 'LOW';

  return {
    upfrontLockupINR,
    remainingLockInMonths,
    lockInExposureINR,
    noticeShortfallINR,
    bondAndWithholdingINR,
    worstCaseExposureINR,
    negotiatedDepositINR,
    negotiatedLockInINR,
    negotiatedNoticeINR,
    negotiatedBondINR,
    negotiatedExposureINR,
    potentialSavingsINR,
    worstDepositLockINR,
    worstBondDeductINR,
    worstNoticeWithheldINR,
    negDepositLockINR,
    negBondDeductINR,
    negNoticeWithheldINR,
    riskScore,
    isHighRiskAlert,
    riskBand,
    scoreBreakdown,
  };
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function getDefaultSlidersForContract(
  contractType: ContractType,
  params: ContractNumbers
): SliderTargets {
  if (contractType === 'rental_lease') {
    return {
      simulatedExitMonth: 3,
      targetDepositMonths: Math.min(2, params.depositMonths),
      targetBondCapINR: 0,
      targetLockInMonths: Math.min(3, params.lockInMonths),
      targetNoticeDays: Math.min(30, params.noticeDays),
      waiveWageWithholding: true,
      waiveArbitraryDeduction: true,
    };
  }
  return {
    simulatedExitMonth: 3,
    targetDepositMonths: 0,
    targetBondCapINR: params.bondPenaltyINR > 0 ? Math.min(15000, params.bondPenaltyINR) : 0,
    targetLockInMonths: Math.min(3, params.lockInMonths),
    targetNoticeDays: Math.min(30, params.noticeDays),
    waiveWageWithholding: true,
    waiveArbitraryDeduction: true,
  };
}
