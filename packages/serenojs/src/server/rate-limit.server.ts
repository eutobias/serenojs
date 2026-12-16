/**
 * In-memory fixed-window rate limiter (per client IP).
 *
 * No dependency or DB write per request; the trade-off is that buckets are
 * process-local (reset on restart, not shared across instances).
 */
import type { ResolvedCmsConfig } from "../config.js";

type RateLimitConfig = ResolvedCmsConfig["rateLimit"];

type Bucket = { count: number; resetAt: number };

type Store = {
  buckets: Map<string, Bucket>;
  lastSweep: number;
};

const MAX_BUCKETS = 10_000;

const globalScope = globalThis as typeof globalThis & {
  [key: symbol]: Store | undefined;
};
const STORE_KEY = Symbol.for("serenojs.rate-limit");
const store: Store = (globalScope[STORE_KEY] ??= {
  buckets: new Map(),
  lastSweep: 0,
});

export type RateLimitResult =
  | { allowed: true }
  | {
      allowed: false;
      retryAfterSeconds: number;
      limit: number;
      resetAt: number;
    };

export function checkRateLimit(
  ip: string,
  config: RateLimitConfig,
): RateLimitResult {
  if (!config.enabled || config.max <= 0) return { allowed: true };

  const now = Date.now();
  const windowMs = Math.max(1, config.windowSeconds) * 1000;

  if (now - store.lastSweep >= windowMs) {
    for (const [key, bucket] of store.buckets) {
      if (bucket.resetAt <= now) store.buckets.delete(key);
    }
    store.lastSweep = now;
  }

  let bucket = store.buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && store.buckets.size >= MAX_BUCKETS) {
      const oldest = store.buckets.keys().next().value;
      if (oldest !== undefined) store.buckets.delete(oldest);
    }
    bucket = { count: 0, resetAt: now + windowMs };
    store.buckets.set(ip, bucket);
  }

  bucket.count += 1;
  if (bucket.count > config.max) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      limit: config.max,
      resetAt: bucket.resetAt,
    };
  }
  return { allowed: true };
}

function normalizeIp(value: string | undefined): string | null {
  const first = value?.split(",")[0]?.trim();
  if (!first) return null;
  return first.slice(0, 64);
}

function socketAddress(env: unknown): string | null {
  if (!env || typeof env !== "object") return null;
  const record = env as {
    incoming?: { socket?: { remoteAddress?: unknown } };
    server?: { incoming?: { socket?: { remoteAddress?: unknown } } };
  };
  const incoming = record.incoming ?? record.server?.incoming;
  const raw = incoming?.socket?.remoteAddress;
  if (typeof raw !== "string" || !raw) return null;
  return raw.startsWith("::ffff:") ? raw.slice(7) : raw;
}

function isLoopback(ip: string): boolean {
  return ip === "127.0.0.1" || ip === "::1" || ip === "0:0:0:0:0:0:0:1";
}

/**
 * Resolve the client IP. Uses the socket address unless configured to trust a
 * reverse proxy, except when the socket is loopback (local proxy).
 */
export function clientIp(
  c: {
    req: { header: (name: string) => string | undefined };
    env?: unknown;
  },
  trustProxy: boolean,
): string {
  const socket = socketAddress(c.env);
  const forwarded =
    normalizeIp(c.req.header("x-forwarded-for")) ??
    normalizeIp(c.req.header("x-real-ip")) ??
    normalizeIp(c.req.header("cf-connecting-ip"));

  if (socket && !trustProxy && !isLoopback(socket)) return socket;
  return forwarded ?? socket ?? "unknown";
}

export function rateLimitResponse(
  result: Extract<RateLimitResult, { allowed: false }>,
): Response {
  return Response.json(
    { message: "Muitas requisições. Tente novamente em instantes." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    },
  );
}
