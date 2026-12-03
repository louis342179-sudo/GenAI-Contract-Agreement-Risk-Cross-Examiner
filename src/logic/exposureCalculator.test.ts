import { describe, expect, it } from 'vitest';
import {
  calculateExposureAndRisk,
  formatINR,
  getDefaultSlidersForContract,
} from './exposureCalculator.ts';
import type { ContractNumbers, SliderTargets } from '../types/contract.ts';

describe('exposureCalculator — deterministic rupee math & risk scoring', () => {
  it('computes worst-case exposure, negotiated exposure, and What-If savings for Preset 2 bond', () => {
    const params: ContractNumbers = {
      monthlyAmountINR: 30000,
      depositMonths: 0,
      lockInMonths: 24,
      leaseTermMonths: 24,
      noticeDays: 60,
      bondPenaltyINR: 200000,
      arbitraryDeductionINR: 0,
      hasPostExitNonCompete: true,
      hasWageWithholding: true,
      isRegistered: true,
    };

    const sliders: SliderTargets = {
      simulatedExitMonth: 3,
      targetDepositMonths: 0,
      targetBondCapINR: 15000,
      targetLockInMonths: 3,
      targetNoticeDays: 30,
      waiveWageWithholding: true,
    };

    const result = calculateExposureAndRisk('employment_bond', params, sliders);

    // 0 deposit + (24-3)*30000 + (30000/30)*60 + (200000 + 30000) = 920000
    expect(result.worstCaseExposureINR).toBe(920000);
    // 0 + 0 + 30000 + 15000 = 45000
    expect(result.negotiatedExposureINR).toBe(45000);
    expect(result.potentialSavingsINR).toBe(875000);
    expect(result.riskScore).toBe(95);
    expect(result.isHighRiskAlert).toBe(true);
    expect(result.riskBand).toBe('CRITICAL');
  });

  it('scores unregistered high-deposit rental lease accurately and respects slider adjustments', () => {
    const leaseParams: ContractNumbers = {
      monthlyAmountINR: 25000,
      depositMonths: 10,
      lockInMonths: 11,
      leaseTermMonths: 14,
      noticeDays: 30,
      bondPenaltyINR: 0,
      arbitraryDeductionINR: 25000,
      hasPostExitNonCompete: false,
      hasWageWithholding: false,
      isRegistered: false,
    };

    const defaultSliders = getDefaultSlidersForContract('rental_lease', leaseParams);
    const result = calculateExposureAndRisk('rental_lease', leaseParams, defaultSliders);

    // 25 (deposit>2) + 10 (deposit>=6) + 15 (lockIn>=6) + 15 (unregistered >12m) + 10 (deduction) = 75
    expect(result.riskScore).toBe(75);
    expect(result.isHighRiskAlert).toBe(false);
    expect(result.riskBand).toBe('HIGH');
    expect(result.worstCaseExposureINR).toBe(500000);
    expect(result.negotiatedExposureINR).toBe(75000);
    expect(result.potentialSavingsINR).toBe(425000);
  });

  it('scores fair paid internship below 25 with LOW band and formats Indian currency', () => {
    const fairParams: ContractNumbers = {
      monthlyAmountINR: 20000,
      depositMonths: 0,
      lockInMonths: 0,
      leaseTermMonths: 3,
      noticeDays: 15,
      bondPenaltyINR: 0,
      arbitraryDeductionINR: 0,
      hasPostExitNonCompete: false,
      hasWageWithholding: false,
      isRegistered: true,
    };

    const sliders = getDefaultSlidersForContract('internship_agreement', fairParams);
    const result = calculateExposureAndRisk('internship_agreement', fairParams, sliders);

    expect(result.riskScore).toBe(0);
    expect(result.riskBand).toBe('LOW');
    expect(result.isHighRiskAlert).toBe(false);
    expect(formatINR(200000)).toBe('₹2,00,000');
  });

  it('deduplicates rental lease bondPenaltyINR matching deposit/lock-in/arbitrary cut and toggles waiveArbitraryDeduction', () => {
    const leaseParams: ContractNumbers = {
      monthlyAmountINR: 25000,
      depositMonths: 10,
      lockInMonths: 11,
      leaseTermMonths: 14,
      noticeDays: 30,
      bondPenaltyINR: 250000, // accidentally duplicated deposit amount
      arbitraryDeductionINR: 25000,
      hasPostExitNonCompete: false,
      hasWageWithholding: false,
      isRegistered: false,
    };

    const sliders = getDefaultSlidersForContract('rental_lease', leaseParams);
    const waivedResult = calculateExposureAndRisk('rental_lease', leaseParams, sliders);
    expect(waivedResult.worstCaseExposureINR).toBe(500000);
    expect(waivedResult.negotiatedExposureINR).toBe(75000);

    const keptResult = calculateExposureAndRisk('rental_lease', leaseParams, {
      ...sliders,
      waiveArbitraryDeduction: false,
    });
    expect(keptResult.negotiatedExposureINR).toBe(100000);
  });
});
