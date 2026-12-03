import { describe, expect, it } from 'vitest';
import { evaluateStatutoryRules } from './statutoryRules.ts';
import type { ContractNumbers } from '../types/contract.ts';

const BASE_PARAMS: ContractNumbers = {
  monthlyAmountINR: 25000,
  depositMonths: 0,
  lockInMonths: 0,
  leaseTermMonths: 11,
  noticeDays: 30,
  bondPenaltyINR: 0,
  arbitraryDeductionINR: 0,
  hasPostExitNonCompete: false,
  hasWageWithholding: false,
  isRegistered: true,
};

describe('statutoryRules — Indian statutory rule mapper', () => {
  it('flags SEC_27_ICA, SEC_74_ICA, and CODE_ON_WAGES_2019 for high-risk employment bonds', () => {
    const rules = evaluateStatutoryRules('employment_bond', {
      ...BASE_PARAMS,
      bondPenaltyINR: 200000,
      hasPostExitNonCompete: true,
      hasWageWithholding: true,
    });

    expect(rules.map((r) => r.ruleId)).toEqual([
      'SEC_27_ICA',
      'SEC_74_ICA',
      'CODE_ON_WAGES_2019',
    ]);
  });

  it('flags MODEL_TENANCY_2021 and REG_ACT_SEC_17 for unregistered >12-month leases with high deposit', () => {
    const rules = evaluateStatutoryRules('rental_lease', {
      ...BASE_PARAMS,
      depositMonths: 10,
      leaseTermMonths: 14,
      arbitraryDeductionINR: 25000,
      isRegistered: false,
    });

    expect(rules.map((r) => r.ruleId)).toEqual([
      'CODE_ON_WAGES_2019',
      'MODEL_TENANCY_2021',
      'REG_ACT_SEC_17',
    ]);
  });

  it('returns zero statutory warnings for fair internship terms', () => {
    const rules = evaluateStatutoryRules('internship_agreement', BASE_PARAMS);
    expect(rules).toHaveLength(0);
  });
});
