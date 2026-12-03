import { describe, expect, it } from 'vitest';
import {
  clearAuditCache,
  computeAuditInputHash,
  getCachedAudit,
  setCachedAudit,
} from './auditCache.ts';
import { AuditAIResponseSchema, AuditRequestSchema } from '../types/contract.ts';
import { PRESET_CONTRACTS } from '../data/presets.ts';

describe('auditCache & Zod schema contracts', () => {
  it('validates request and AI response schemas strictly via Zod', () => {
    const validReq = AuditRequestSchema.safeParse({
      maskedText: 'Monthly rent is ₹25,000 [PHONE_1]',
    });
    expect(validReq.success).toBe(true);

    const invalidReq = AuditRequestSchema.safeParse({
      maskedText: 'x'.repeat(30001),
    });
    expect(invalidReq.success).toBe(false);

    for (const preset of PRESET_CONTRACTS) {
      expect(AuditAIResponseSchema.safeParse(preset.fallbackAudit).success).toBe(true);
    }

    expect(AuditAIResponseSchema.safeParse({ contractType: 'unknown' }).success).toBe(false);
  });

  it('memoizes identical inputs deterministically via SHA-256 hash', async () => {
    clearAuditCache();
    const hashA = await computeAuditInputHash('Lease ₹25,000 [PAN_1]');
    const hashB = await computeAuditInputHash('  Lease ₹25,000 [PAN_1]  ');
    const hashC = await computeAuditInputHash('Lease ₹30,000 [PAN_1]');

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(getCachedAudit(hashA)).toBeNull();

    setCachedAudit(hashA, PRESET_CONTRACTS[0].fallbackAudit, {
      mode: 'live',
      latencyMs: 240,
      cacheStatus: 'MISS',
      modelUsed: 'gemini-3.5-flash-lite',
    });

    const hit = getCachedAudit(hashB);
    expect(hit?.meta.mode).toBe('live');
    expect(hit?.audit.contractType).toBe('rental_lease');
  });
});
