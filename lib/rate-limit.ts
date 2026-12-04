interface RateLimitEntry {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitEntry>();
const duplicateGuardStore = new Map<string, number>();

export function checkRateLimit(
  key: string,
  maxRequests: number = 8,
  windowMs: number = 15 * 60 * 1000,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSec?: number } {
  const entry = rateLimitStore.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => nowMs - ts < windowMs);

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    rateLimitStore.set(key, { timestamps: recent });
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  rateLimitStore.set(key, { timestamps: recent });
  return { allowed: true };
}

export function checkDuplicateSubmission(
  fingerprint: string,
  cooldownMs: number = 5 * 60 * 1000,
  nowMs: number = Date.now()
): boolean {
  const lastSubmitted = duplicateGuardStore.get(fingerprint);
  if (lastSubmitted && nowMs - lastSubmitted < cooldownMs) {
    return true;
  }
  duplicateGuardStore.set(fingerprint, nowMs);
  return false;
}

export function clearRateLimitStores(): void {
  rateLimitStore.clear();
  duplicateGuardStore.clear();
}
