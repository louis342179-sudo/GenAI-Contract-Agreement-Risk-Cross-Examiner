import type { MaskingResult, PiiType, RedactedItem } from '../types/contract.ts';

function maskPreview(value: string, type: PiiType): string {
  const clean = value.trim();
  if (type === 'EMAIL') {
    const [user, domain] = clean.split('@');
    if (!domain) return '***';
    return `${user.slice(0, 2)}***@${domain}`;
  }
  if (type === 'UPI') {
    const [handle, provider] = clean.split('@');
    if (!provider) return '***';
    return `${handle.slice(0, 2)}***@${provider}`;
  }
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 2)}${'*'.repeat(Math.max(2, clean.length - 4))}${clean.slice(-2)}`;
}

export function maskIndianPii(inputText: string): MaskingResult {
  if (!inputText) {
    return {
      maskedText: '',
      redactionCount: 0,
      items: [],
      countsByType: { EMAIL: 0, PAN: 0, AADHAAR: 0, PHONE: 0, UPI: 0 },
    };
  }

  let maskedText = inputText;
  const items: RedactedItem[] = [];
  const countsByType: Record<PiiType, number> = {
    EMAIL: 0,
    PAN: 0,
    AADHAAR: 0,
    PHONE: 0,
    UPI: 0,
  };

  const tokenCache = new Map<string, string>();

  const registerToken = (raw: string, type: PiiType): string => {
    const normalized = raw.trim();
    const cacheKey = `${type}:${normalized}`;
    const existing = tokenCache.get(cacheKey);
    if (existing) {
      return existing;
    }
    countsByType[type] += 1;
    const token = `[${type}_${countsByType[type]}]`;
    tokenCache.set(cacheKey, token);
    items.push({
      token,
      type,
      originalPreview: maskPreview(normalized, type),
    });
    return token;
  };

  // 1. Email (run before UPI so domain emails aren't misclassified)
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  maskedText = maskedText.replace(emailRegex, (match) => registerToken(match, 'EMAIL'));

  // 2. PAN Card: strict uppercase OR case-insensitive when explicitly preceded by "PAN"
  const labeledPanRegex = /(\bPAN\b[\s:#-]*)([A-Za-z]{5}[0-9]{4}[A-Za-z])\b/gi;
  maskedText = maskedText.replace(
    labeledPanRegex,
    (_full, prefix: string, pan: string) => `${prefix}${registerToken(pan, 'PAN')}`
  );
  const strictPanRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
  maskedText = maskedText.replace(strictPanRegex, (match) => registerToken(match, 'PAN'));

  // 3. Indian Mobile (+91 / 0 optional, 10 digits starting 6-9; run BEFORE Aadhaar so +919845122334 never becomes Aadhaar)
  const phoneRegex =
    /(^|[^\d])((?:\+91[\s-]?)?0?[6-9](?:[\s-]?\d){9})(?!\d)/g;
  maskedText = maskedText.replace(phoneRegex, (_full, prefix: string, phone: string) => {
    return `${prefix}${registerToken(phone, 'PHONE')}`;
  });

  // 4. Aadhaar (12 digits starting 2-9, optional spaces/hyphens)
  const aadhaarRegex = /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  maskedText = maskedText.replace(aadhaarRegex, (match) => registerToken(match, 'AADHAAR'));

  // 5. UPI ID (handle without dot-TLD, allowing trailing sentence punctuation)
  const upiRegex = /\b[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}\b(?!\.[A-Za-z0-9]{2,})/g;
  maskedText = maskedText.replace(upiRegex, (match) => registerToken(match, 'UPI'));

  return {
    maskedText,
    redactionCount: items.length,
    items,
    countsByType,
  };
}

export interface TextSegment {
  text: string;
  isToken: boolean;
  tokenType?: PiiType;
}

export function splitMaskedSegments(maskedText: string): TextSegment[] {
  if (!maskedText) return [];
  const tokenPattern = /(\[(?:EMAIL|PAN|AADHAAR|PHONE|UPI)_\d+\])/g;
  const parts = maskedText.split(tokenPattern);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const match = /^\[(EMAIL|PAN|AADHAAR|PHONE|UPI)_\d+\]$/.exec(part);
      if (match) {
        return {
          text: part,
          isToken: true,
          tokenType: match[1] as PiiType,
        };
      }
      return { text: part, isToken: false };
    });
}
