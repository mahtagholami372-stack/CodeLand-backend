import type { NextFunction, Request, Response } from 'express';

export interface RateLimitRuleOptions {
  name: string;
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

export function getClientIp(req: Request): string {
  const rawIp =
    (typeof req.ip === 'string' && req.ip.trim()) ||
    (typeof req.socket?.remoteAddress === 'string' && req.socket.remoteAddress.trim()) ||
    'unknown';
  return rawIp;
}

export function parsePositiveIntEnv(envName: string, fallback: number): number {
  const raw = (process.env[envName] || '').trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function createRateLimiter(options: RateLimitRuleOptions) {
  const buckets = new Map<string, BucketEntry>();
  const windowMs = Math.max(1000, options.windowMs);
  const maxRequests = Math.max(1, options.maxRequests);
  let lastPruneMs = Date.now();

  const pruneExpired = (nowMs: number) => {
    if (nowMs - lastPruneMs < Math.min(windowMs, 60_000) && buckets.size < 1000) {
      return;
    }
    lastPruneMs = nowMs;
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAtMs <= nowMs) {
        buckets.delete(key);
      }
    }
  };

  return (req: Request, res: Response, next: NextFunction) => {
    const nowMs = Date.now();
    pruneExpired(nowMs);

    const keySuffix = options.keyGenerator ? options.keyGenerator(req) : getClientIp(req);
    const key = `${options.name}:${keySuffix}`;
    let entry = buckets.get(key);

    if (!entry || entry.resetAtMs <= nowMs) {
      entry = { count: 0, resetAtMs: nowMs + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, maxRequests - entry.count);
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAtMs - nowMs) / 1000));

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAtMs / 1000)));

    if (entry.count > maxRequests) {
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error:
          options.message ||
          `Too many requests for ${options.name}. Please retry after ${retryAfterSeconds} seconds.`,
        retryAfterSeconds,
      });
      return;
    }

    next();
  };
}
