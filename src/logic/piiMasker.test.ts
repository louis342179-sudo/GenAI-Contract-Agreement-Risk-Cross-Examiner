import { describe, expect, it } from 'vitest';
import { maskIndianPii, splitMaskedSegments } from './piiMasker.ts';

describe('piiMasker — Indian PII local redaction', () => {
  it('masks PAN, Aadhaar, +91 phone, UPI, and email while preserving ₹2,00,000 and other rupee sums', () => {
    const sample = `
Landlord: Rajesh Kumar (PAN: BNZPR4412K, Phone: +91 98451 22334, UPI: rajesh.rent@okicici)
Tenant: Meera Sharma (Aadhaar: 4521 8832 1094, Email: meera.sharma@example.com)
Monthly rent is ₹25,000. Security deposit is ₹2,50,000. Training bond is ₹2,00,000 (Rs. 15,000 cap).
    `.trim();

    const result = maskIndianPii(sample);

    expect(result.countsByType).toEqual({
      EMAIL: 1,
      PAN: 1,
      AADHAAR: 1,
      PHONE: 1,
      UPI: 1,
    });
    expect(result.redactionCount).toBe(5);
    expect(result.maskedText).toContain('[PAN_1]');
    expect(result.maskedText).toContain('[PHONE_1]');
    expect(result.maskedText).toContain('[UPI_1]');
    expect(result.maskedText).toContain('[AADHAAR_1]');
    expect(result.maskedText).toContain('[EMAIL_1]');

    expect(result.maskedText).not.toContain('BNZPR4412K');
    expect(result.maskedText).not.toContain('98451 22334');
    expect(result.maskedText).not.toContain('rajesh.rent@okicici');
    expect(result.maskedText).not.toContain('4521 8832 1094');
    expect(result.maskedText).not.toContain('meera.sharma@example.com');

    // Rupee amounts must stay completely unmasked
    expect(result.maskedText).toContain('₹25,000');
    expect(result.maskedText).toContain('₹2,50,000');
    expect(result.maskedText).toContain('₹2,00,000');
    expect(result.maskedText).toContain('Rs. 15,000');
  });

  it('handles 10-digit phones without +91, compact 12-digit Aadhaar, and deduplicates repeats', () => {
    const sample = `Call 9876543210 or 9876543210. Aadhaar: 643291045518. UPI: arjun.pay@ybl.`;
    const result = maskIndianPii(sample);

    expect(result.countsByType.PHONE).toBe(1);
    expect(result.countsByType.AADHAAR).toBe(1);
    expect(result.countsByType.UPI).toBe(1);
    expect(result.maskedText).toBe(
      'Call [PHONE_1] or [PHONE_1]. Aadhaar: [AADHAAR_1]. UPI: [UPI_1].'
    );
  });

  it('splits masked text into highlighted token segments', () => {
    const segments = splitMaskedSegments('PAN [PAN_1] and UPI [UPI_1] for ₹2,00,000');
    expect(segments.filter((s) => s.isToken).map((s) => s.tokenType)).toEqual(['PAN', 'UPI']);
    expect(segments.map((s) => s.text).join('')).toContain('₹2,00,000');
  });

  it('masks compact +919845122334 as PHONE (not Aadhaar), hyphenated/0-prefixed phones, and labeled lowercase PAN', () => {
    const sample =
      'Mobile: +919845122334, alt: +91-98451-11223, zero-prefix: 09876543210, PAN: bnzpr4412k, Aadhaar: 452188321094.';
    const result = maskIndianPii(sample);

    expect(result.countsByType.PHONE).toBe(3);
    expect(result.countsByType.PAN).toBe(1);
    expect(result.countsByType.AADHAAR).toBe(1);
    expect(result.maskedText).toContain('[PHONE_1]');
    expect(result.maskedText).toContain('[PHONE_2]');
    expect(result.maskedText).toContain('[PHONE_3]');
    expect(result.maskedText).toContain('[PAN_1]');
    expect(result.maskedText).toContain('[AADHAAR_1]');
    expect(result.maskedText).not.toContain('9845122334');
    expect(result.maskedText).not.toContain('bnzpr4412k');
  });
});
