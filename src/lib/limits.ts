/** Keep these values aligned with the latest Supabase quota migration. */
export const PRACTICE_LIMITS = {
  userDaily: 3,
  globalDaily: 5,
  liveSeconds: 300,
  leaseSeconds: 330,
} as const;

export const LIVE_DURATION_MS = PRACTICE_LIMITS.liveSeconds * 1000;
export const LIVE_DURATION_MINUTES = PRACTICE_LIMITS.liveSeconds / 60;
