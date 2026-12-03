import { describe, expect, it } from 'vitest';
import { PRESET_CONTRACTS, buildOfflineFallbackResponse } from '../data/presets.ts';
import { calculateExposureAndRisk } from '../logic/exposureCalculator.ts';
import { maskIndianPii, splitMaskedSegments } from '../logic/piiMasker.ts';
import { evaluateStatutoryRules } from '../logic/statutoryRules.ts';
import { AuditAIResponseSchema } from '../types/contract.ts';

describe('ClauseShield India — Offline Deterministic & Contract Suite', () => {
  it('masks Phone, Aadhaar, PAN, UPI, and Email without corrupting rupee amounts', () => {
    const sample = `Landlord: Suresh Rao (PAN: BNZPR4412K, Mobile: +91 98451 22334, UPI: suresh.rent@okicici)
Tenant: Ananya Verma (Aadhaar: 4521 8832 1094, Email: ananya.v@example.com)
Monthly rent is ₹25,000 and bond penalty is ₹2,00,000 or Rs. 15,000.`;

    const result = maskIndianPii(sample);

    expect(result.countsByType.EMAIL).toBe(1);
    expect(result.countsByType.PAN).toBe(1);
    expect(result.countsByType.AADHAAR).toBe(1);
    expect(result.countsByType.PHONE).toBe(1);
    expect(result.countsByType.UPI).toBe(1);
    expect(result.redactionCount).toBe(5);

    expect(result.maskedText).toContain('[EMAIL_1]');
    expect(result.maskedText).toContain('[PAN_1]');
    expect(result.maskedText).toContain('[AADHAAR_1]');
    expect(result.maskedText).toContain('[PHONE_1]');
    expect(result.maskedText).toContain('[UPI_1]');

    // Rupee amounts must remain completely intact
    expect(result.maskedText).toContain('₹25,000');
    expect(result.maskedText).toContain('₹2,00,000');
    expect(result.maskedText).toContain('Rs. 15,000');

    const segments = splitMaskedSegments(result.maskedText);
    expect(segments.some((s) => s.isToken && s.tokenType === 'PAN')).toBe(true);
  });

  it('computes exact worstCaseExposureINR and potentialSavingsINR across slider changes', () => {
    const preset2 = PRESET_CONTRACTS[1];
    const params = preset2.fallbackAudit.aiEstimateParams;

    // Default demo sliders: exit month 3, target bond 15000, target lockIn 3, target notice 30, waive withholding true
    const initial = calculateExposureAndRisk('employment_bond', params, preset2.defaultSliders);

    // Worst-case breakdown:
    // upfrontLockup = 30000 * 0 = 0
    // lockInExposure = (24 - 3) * 30000 = 630000
    // noticeShortfall = (30000 / 30) * 60 = 60000
    // bondAndWithholding = 200000 + 0 + 30000 = 230000
    // total worstCase = 920000
    expect(initial.worstCaseExposureINR).toBe(920000);

    // Negotiated breakdown:
    // negotiatedDeposit = 0, negotiatedLockIn = 0, negotiatedNotice = 30000, negotiatedBond = 15000
    // total negotiated = 45000 -> savings = 875000
    expect(initial.negotiatedExposureINR).toBe(45000);
    expect(initial.potentialSavingsINR).toBe(875000);

    // Move Bond Cap slider back up to 200000 and uncheck Waive Withholding -> negotiated increases
    const unwaived = calculateExposureAndRisk('employment_bond', params, {
      ...preset2.defaultSliders,
      targetBondCapINR: 200000,
      waiveWageWithholding: false,
    });
    expect(unwaived.negotiatedExposureINR).toBe(260000);
    expect(unwaived.potentialSavingsINR).toBe(660000);
  });

  it('triggers >= 85 CRITICAL alert and SEC_27_ICA, SEC_74_ICA, CODE_ON_WAGES_2019 on Preset 2 (Hinglish IT Bond)', () => {
    const preset2 = PRESET_CONTRACTS[1];
    const exposure = calculateExposureAndRisk(
      preset2.fallbackAudit.contractType,
      preset2.fallbackAudit.aiEstimateParams,
      preset2.defaultSliders
    );
    const rules = evaluateStatutoryRules(
      preset2.fallbackAudit.contractType,
      preset2.fallbackAudit.aiEstimateParams
    );

    expect(exposure.riskScore).toBeGreaterThanOrEqual(85);
    expect(exposure.isHighRiskAlert).toBe(true);
    expect(exposure.riskBand).toBe('CRITICAL');

    const ruleIds = rules.map((r) => r.ruleId);
    expect(ruleIds).toContain('SEC_27_ICA');
    expect(ruleIds).toContain('SEC_74_ICA');
    expect(ruleIds).toContain('CODE_ON_WAGES_2019');
  });

  it('triggers MODEL_TENANCY_2021 and REG_ACT_SEC_17 on Preset 1 (Bengaluru Lease Trap)', () => {
    const preset1 = PRESET_CONTRACTS[0];
    const exposure = calculateExposureAndRisk(
      preset1.fallbackAudit.contractType,
      preset1.fallbackAudit.aiEstimateParams,
      preset1.defaultSliders
    );
    const rules = evaluateStatutoryRules(
      preset1.fallbackAudit.contractType,
      preset1.fallbackAudit.aiEstimateParams
    );

    expect(exposure.riskScore).toBe(75);
    expect(exposure.riskBand).toBe('HIGH');
    expect(exposure.isHighRiskAlert).toBe(false);

    const ruleIds = rules.map((r) => r.ruleId);
    expect(ruleIds).toContain('MODEL_TENANCY_2021');
    expect(ruleIds).toContain('REG_ACT_SEC_17');
  });

  it('confirms Preset 3 (Safe Paid Internship) scores < 25 with zero statutory warnings', () => {
    const preset3 = PRESET_CONTRACTS[2];
    const exposure = calculateExposureAndRisk(
      preset3.fallbackAudit.contractType,
      preset3.fallbackAudit.aiEstimateParams,
      preset3.defaultSliders
    );
    const rules = evaluateStatutoryRules(
      preset3.fallbackAudit.contractType,
      preset3.fallbackAudit.aiEstimateParams
    );

    expect(exposure.riskScore).toBeLessThan(25);
    expect(exposure.riskBand).toBe('LOW');
    expect(exposure.isHighRiskAlert).toBe(false);
    expect(rules).toHaveLength(0);
  });

  it('validates mocked Gemini JSON payloads against AuditAIResponseSchema and offline fallback', () => {
    for (const preset of PRESET_CONTRACTS) {
      const parsed = AuditAIResponseSchema.safeParse(preset.fallbackAudit);
      expect(parsed.success).toBe(true);
    }

    const customOffline = buildOfflineFallbackResponse(
      'Monthly rent is ₹18,000 with security deposit (6 months rent) and 14 months term not be registered.',
      false
    );
    expect(AuditAIResponseSchema.safeParse(customOffline).success).toBe(true);
    expect(customOffline.aiEstimateParams.monthlyAmountINR).toBe(18000);
    expect(customOffline.aiEstimateParams.depositMonths).toBe(6);
    expect(customOffline.aiEstimateParams.isRegistered).toBe(false);

    const invalid = AuditAIResponseSchema.safeParse({ contractType: 'invalid_type' });
    expect(invalid.success).toBe(false);
  });

  it('memoizes identical inputs deterministically via SHA-256 cache', async () => {
    const {
      clearAuditCache,
      computeAuditInputHash,
      getCachedAudit,
      setCachedAudit,
    } = await import('../logic/auditCache.ts');

    clearAuditCache();
    const hashA = await computeAuditInputHash('Rent ₹25,000 [PHONE_1]');
    const hashB = await computeAuditInputHash('  Rent ₹25,000 [PHONE_1]  ');
    const hashC = await computeAuditInputHash('Rent ₹30,000 [PHONE_1]');

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(getCachedAudit(hashA)).toBeNull();

    setCachedAudit(hashA, PRESET_CONTRACTS[0].fallbackAudit, {
      mode: 'live',
      latencyMs: 320,
      cacheStatus: 'MISS',
      modelUsed: 'gemini-3.5-flash-lite',
    });

    const hit = getCachedAudit(hashB);
    expect(hit).not.toBeNull();
    expect(hit?.audit.contractType).toBe('rental_lease');
    expect(hit?.meta.mode).toBe('live');
  });
});
