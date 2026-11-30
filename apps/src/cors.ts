import { cors } from 'hono/cors';
import type { Context, MiddlewareHandler } from 'hono';

/**
 * Canonical production & local development origins allowed to call the API.
 * These are ALWAYS merged with any additional origins configured via
 * `CORS_ALLOWED_ORIGINS` so a stale or partial Worker env var can never
 * accidentally lock out https://admin.jobexambd.com.
 */
export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = [
  'https://admin.jobexambd.com',
  'https://jobexambd.com',
  'https://www.jobexambd.com',
  'http://localhost:5173',
  'http://localhost:3000',
];

export const CORS_ALLOW_METHODS: string[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
];

export const CORS_ALLOW_HEADERS: string[] = [
  'Accept',
  'Content-Type',
  'Authorization',
  'X-API-Key',
  'X-Internal-API-Key',
  'X-Internal-Service-Key',
  'X-Clerk-User-Id',
  'X-Correlation-ID',
  'X-Requested-With',
  'X-Request-ID',
  'X-Idempotency-Key',
];

export const CORS_EXPOSE_HEADERS: string[] = [
  'Content-Length',
  'X-Total-Count',
  'X-Correlation-ID',
];

export const CORS_MAX_AGE = 600;

/**
 * Builds the combined allowlist from DEFAULT_ALLOWED_ORIGINS plus any
 * comma-separated origins provided in `CORS_ALLOWED_ORIGINS`.
 */
export function buildAllowedOrigins(rawAllowedOrigins?: string | string[]): string[] {
  const envOrigins =
    typeof rawAllowedOrigins === 'string'
      ? rawAllowedOrigins
          .split(',')
          .map((o) => o.trim().replace(/\/+$/, ''))
          .filter(Boolean)
      : Array.isArray(rawAllowedOrigins)
      ? rawAllowedOrigins.map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)
      : [];

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));
}

/**
 * Resolves a single matching Access-Control-Allow-Origin value for an incoming
 * Origin header. Returns `null` when the origin is not permitted (never
 * reflects arbitrary untrusted origins when credentials: true).
 */
export function resolveAllowedOrigin(
  incomingOrigin: string | null | undefined,
  rawAllowedOrigins?: string | string[]
): string | null {
  if (!incomingOrigin) {
    return null;
  }

  const normalizedOrigin = incomingOrigin.trim().replace(/\/+$/, '');
  const allowed = buildAllowedOrigins(rawAllowedOrigins);

  if (allowed.includes(normalizedOrigin)) {
    return normalizedOrigin;
  }

  // Allow Hostinger / Cloudflare Pages / AI Studio preview deployments
  if (
    /^https:\/\/[a-z0-9-]+\.(asia-east1\.run\.app|pages\.dev|hostingersite\.com)$/.test(
      normalizedOrigin
    )
  ) {
    return normalizedOrigin;
  }

  return null;
}

/**
 * Hono CORS middleware using `hono/cors`.
 * Must be registered on `*` BEFORE any auth/JWT or route handlers so
 * `OPTIONS` preflight requests always receive 204 + valid CORS headers.
 */
export function createDynamicCorsMiddleware(): MiddlewareHandler {
  return cors({
    origin: (origin, c) => {
      const envOrigins = (c.env as any)?.CORS_ALLOWED_ORIGINS;
      return resolveAllowedOrigin(origin, envOrigins);
    },
    allowMethods: CORS_ALLOW_METHODS,
    allowHeaders: CORS_ALLOW_HEADERS,
    exposeHeaders: CORS_EXPOSE_HEADERS,
    maxAge: CORS_MAX_AGE,
    credentials: true,
  });
}

/**
 * Re-applies CORS headers onto error responses (e.g. inside `app.onError`)
 * so 4xx/5xx responses never lose their Access-Control-* headers.
 */
export function applyCorsHeaders(c: Context): void {
  const origin = c.req.header('Origin') || c.req.header('origin');
  const envOrigins = (c.env as any)?.CORS_ALLOWED_ORIGINS;
  const allowedOrigin = resolveAllowedOrigin(origin, envOrigins);

  if (allowedOrigin) {
    c.header('Access-Control-Allow-Origin', allowedOrigin);
    c.header('Access-Control-Allow-Credentials', 'true');
    c.header('Access-Control-Expose-Headers', CORS_EXPOSE_HEADERS.join(', '));
    const currentVary = c.res.headers.get('Vary') || '';
    if (!currentVary.toLowerCase().includes('origin')) {
      c.header('Vary', 'Origin');
    }
  }
}

/**
 * Backwards-compatible helper for custom fetch routers.
 */
export function resolveSingleAllowedOrigin(
  incomingOrigin: string | null | undefined,
  rawAllowedOrigins?: string | string[],
  defaultOrigin = 'https://admin.jobexambd.com'
): string {
  return resolveAllowedOrigin(incomingOrigin, rawAllowedOrigins) || defaultOrigin;
}
