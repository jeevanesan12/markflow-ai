import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { sendError } from "../utils/apiResponse";

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  message?: string;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const activeCleanupIntervals = new Set<ReturnType<typeof setInterval>>();

export const clearRateLimitTimers = (): void => {
  for (const timer of activeCleanupIntervals) {
    clearInterval(timer);
  }
  activeCleanupIntervals.clear();
};

export const createRateLimiter = (options: RateLimitOptions) => {
  const buckets = new Map<string, BucketEntry>();

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.max(60_000, options.windowMs));
  cleanupInterval.unref();
  activeCleanupIntervals.add(cleanupInterval);

  return (req: Request, res: Response, next: NextFunction): void => {
    if (env.nodeEnv === "test" && req.headers["x-enable-rate-limit"] !== "true") {
      return next();
    }

    const ip =
      req.ip ||
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0].trim()
        : "unknown");
    const bucketKey = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const existing = buckets.get(bucketKey);
    if (!existing || existing.resetAt <= now) {
      buckets.set(bucketKey, {
        count: 1,
        resetAt: now + options.windowMs
      });
      res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(options.maxRequests - 1));
      return next();
    }

    existing.count += 1;
    const remaining = Math.max(0, options.maxRequests - existing.count);
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (existing.count > options.maxRequests) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSec));
      sendError(
        res,
        429,
        options.message || "Too many requests. Please try again later."
      );
      return;
    }

    next();
  };
};

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  keyPrefix: "auth",
  message: "Too many authentication attempts. Please wait before retrying."
});

export const aiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 80,
  keyPrefix: "ai",
  message: "AI studio rate limit reached. Please wait a few minutes."
});

export const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 400,
  keyPrefix: "api"
});
