export const DEFAULT_BASE_RETRY_DELAY_MS = 30_000;

export const computeNextRetryDate = (
  attemptCount: number,
  baseDelayMs = DEFAULT_BASE_RETRY_DELAY_MS,
  now = new Date()
): Date => {
  const exponent = Math.max(0, attemptCount - 1);
  const delayMs = baseDelayMs * Math.pow(2, exponent);
  return new Date(now.getTime() + delayMs);
};

export const shouldRetryFailure = (params: {
  attempts: number;
  maxAttempts: number;
  isTransient: boolean;
}): boolean => {
  if (!params.isTransient) {
    return false;
  }
  return params.attempts < params.maxAttempts;
};
