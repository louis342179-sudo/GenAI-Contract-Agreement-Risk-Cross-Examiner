import { describe, expect, it } from 'vitest';
import { evaluateMissingProtections } from './missingProtections.ts';
import { PRESET_CONTRACTS } from '../data/presets.ts';

describe('missingProtections — deterministic safeguard gap analysis', () => {
  it('detects missing deposit refund timeline and wear-and-tear in Preset 1 Bengaluru lease', () => {
    const preset1 = PRESET_CONTRACTS[0];
    const missing = evaluateMissingProtections(
      preset1.fallbackAudit.contractType,
      preset1.rawText,
      preset1.fallbackAudit.aiEstimateParams
    );

    expect(missing.some((m) => m.id === 'missing-deposit-timeline')).toBe(true);
    expect(missing.some((m) => m.id === 'missing-wear-tear')).toBe(true);
  });

  it('detects missing wage settlement, relieving letter, and pro-rata bond schedule in employment bonds', () => {
    const preset2 = PRESET_CONTRACTS[1];
    const missing = evaluateMissingProtections(
      preset2.fallbackAudit.contractType,
      preset2.rawText,
      preset2.fallbackAudit.aiEstimateParams
    );

    expect(missing.length).toBeGreaterThanOrEqual(2);
    expect(missing.some((m) => m.id === 'missing-wage-settlement-timeline')).toBe(true);
    expect(missing.some((m) => m.id === 'missing-prorata-bond')).toBe(true);
  });
});
