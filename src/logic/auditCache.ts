import {
  AuditAIResponseSchema,
  type AuditAIResponse,
  type AuditMeta,
} from '../types/contract.ts';

const STORAGE_PREFIX = 'clauseshield:audit:v1:';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per browser session

export interface ClientCacheEntry {
  hash: string;
  createdAt: number;
  expiresAt: number;
  audit: AuditAIResponse;
  meta: AuditMeta;
}

const inMemoryCache = new Map<string, ClientCacheEntry>();

function fnv1a64Hex(input: string): string {
  let h1 = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < input.length; i += 1) {
    h1 ^= BigInt(input.charCodeAt(i));
    h1 = (h1 * prime) & mask;
  }
  return `fnv64-${h1.toString(16).padStart(16, '0')}`;
}

export async function computeAuditInputHash(
  maskedText: string,
  imageBase64?: string,
  imageMimeType?: string
): Promise<string> {
  const normalized = `${maskedText.trim()}|${imageMimeType ?? ''}|${imageBase64 ?? ''}`;
  const subtle = globalThis.crypto?.subtle;
  if (subtle && typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(normalized);
    const digest = await subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256-${hex}`;
  }
  return fnv1a64Hex(normalized);
}

function getSafeSessionStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function getCachedAudit(hash: string, now = Date.now()): ClientCacheEntry | null {
  const memHit = inMemoryCache.get(hash);
  if (memHit) {
    if (memHit.expiresAt > now) {
      return memHit;
    }
    inMemoryCache.delete(hash);
  }

  const storage = getSafeSessionStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(`${STORAGE_PREFIX}${hash}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClientCacheEntry>;
    if (
      !parsed ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt <= now ||
      !parsed.audit ||
      !parsed.meta
    ) {
      storage.removeItem(`${STORAGE_PREFIX}${hash}`);
      return null;
    }
    const validAudit = AuditAIResponseSchema.safeParse(parsed.audit);
    if (!validAudit.success) {
      storage.removeItem(`${STORAGE_PREFIX}${hash}`);
      return null;
    }
    const entry: ClientCacheEntry = {
      hash,
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : now,
      expiresAt: parsed.expiresAt,
      audit: validAudit.data,
      meta: parsed.meta,
    };
    inMemoryCache.set(hash, entry);
    return entry;
  } catch {
    return null;
  }
}

export function setCachedAudit(
  hash: string,
  audit: AuditAIResponse,
  meta: AuditMeta,
  now = Date.now()
): ClientCacheEntry {
  const entry: ClientCacheEntry = {
    hash,
    createdAt: now,
    expiresAt: now + CACHE_TTL_MS,
    audit,
    meta,
  };
  inMemoryCache.set(hash, entry);

  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      storage.setItem(`${STORAGE_PREFIX}${hash}`, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  }
  return entry;
}

export function clearAuditCache(): void {
  inMemoryCache.clear();
  const storage = getSafeSessionStorage();
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}
