import { describe, expect, it } from 'vitest';
import { evaluateMissingProtections } from './missingProtections.ts';
import type { ContractNumbers } from '../types/contract.ts';

describe('missingProtections — deterministic safeguard gap analysis', () => {
  it('detects missing deposit timeline, wear-and-tear, and mutual notice in rental leases', () => {
    const params: ContractNumbers = {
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

    const missing = evaluateMissingProtections(
      'rental_lease',
      'Simple residential lease text with zero deposit return schedule or condition clause.',
      params
    );

    expect(missing.length).toBeGreaterThanOrEqual(2);
    expect(missing.some((m) => m.id === 'missing-deposit-timeline')).toBe(true);
    expect(missing.some((m) => m.id === 'missing-wear-tear')).toBe(true);
  });

  it('detects missing wage settlement, relieving letter, and pro-rata bond schedule in employment bonds', () => {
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

    const missing = evaluateMissingProtections(
      'employment_bond',
      'Flat training bond agreement with zero mention of schedule or settlement.',
      params
    );

    expect(missing.length).toBeGreaterThanOrEqual(2);
    expect(missing.some((m) => m.id === 'missing-wage-settlement-timeline')).toBe(true);
    expect(missing.some((m) => m.id === 'missing-prorata-bond')).toBe(true);
  });
});
