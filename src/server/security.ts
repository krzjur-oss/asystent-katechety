import crypto from 'node:crypto';
import dns from 'node:dns';
import https from 'node:https';
import net from 'node:net';
import ipaddr from 'ipaddr.js';

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 min
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 15;
export const DEFAULT_MAX_CONCURRENT_REQUESTS = 3;
export const DEFAULT_UPSTREAM_TIMEOUT_MS = 45_000;
export const DEFAULT_MAX_UPSTREAM_RESPONSE_BYTES = 512 * 1024; // 512 KB

export function parsePositiveIntEnv(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw || !raw.trim()) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

/**
 * Konfiguruje Express `trust proxy` bez bezwarunkowego ustawiania `true`.
 * Dozwolone: false / 0 (domyślnie), liczba hopów 1..10 lub lista IP/CIDR/presetów.
 */
export function parseTrustProxy(
  raw: string | undefined
): boolean | number | string {
  if (!raw || !raw.trim()) return false;
  const value = raw.trim();
  const lower = value.toLowerCase();
  if (lower === 'false' || lower === '0' || lower === 'off') return false;
  if (lower === 'true') {
    // Bezwarunkowe trust proxy = true pozwala na fałszowanie X-Forwarded-For.
    return false;
  }
  if (/^\d+$/.test(value)) {
    const hops = Number(value);
    if (hops >= 1 && hops <= 10) return hops;
    return false;
  }
  return value;
}

export function parseAllowedOrigins(raw: string | undefined): Set<string> {
  const out = new Set<string>();
  if (!raw || !raw.trim()) return out;
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        out.add(parsed.origin.toLowerCase());
      }
    } catch {
      // ignoruj niepoprawne wpisy
    }
  }
  return out;
}

export function parseAllowedHosts(raw: string | undefined): Set<string> {
  const out = new Set<string>();
  if (!raw || !raw.trim()) return out;
  for (const part of raw.split(',')) {
    const host = part.trim().toLowerCase().replace(/\.$/, '');
    if (host) out.add(host);
  }
  return out;
}

/**
 * Sprawdza adres IP przy użyciu biblioteki `ipaddr.js`.
 * Dozwolone są wyłącznie publiczne adresy routowalne (`unicast`).
 */
export function isIpAddressBlocked(rawIp: string): boolean {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) return true;

  // Odrzuć strefę IPv6 (np. fe80::1%eth0)
  if (cleaned.includes('%')) return true;

  if (!ipaddr.isValid(cleaned)) return true;
  try {
    const parsed = ipaddr.process(cleaned);
    return parsed.range() !== 'unicast';
  } catch {
    return true;
  }
}

export function isBlockedHostnameString(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === 'ip6-localhost' ||
    host === 'ip6-loopback' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.localdomain') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }

  // Jeżeli host jest literałem IP (w tym znormalizowanym IPv4 lub IPv6)
  if (net.isIP(host) !== 0 || ipaddr.isValid(host)) {
    return isIpAddressBlocked(host);
  }

  // Odrzuć nazwy jednoczłonowe bez kropki (np. "redis", "metadata", "db")
  if (!host.includes('.')) {
    return true;
  }

  return false;
}

export function isHostInAllowlist(
  hostname: string,
  allowedHosts: Set<string> | undefined
): boolean {
  if (!allowedHosts || allowedHosts.size === 0) return true;
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return allowedHosts.has(host);
}

/**
 * Waliduje bazowy URL zewnętrznego dostawcy HTTPS.
 * Blokuje: non-HTTPS, dane logowania w URL, query/hash, hosty lokalne/wewnętrzne,
 * wszystkie zakresy IP inne niż publiczny unicast oraz opcjonalnie wymusza allowlistę hostów.
 */
export function validateExternalHttpsBaseUrl(
  raw: string | undefined,
  allowedHosts?: Set<string>
): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.search || parsed.hash) return null;
    if (isBlockedHostnameString(parsed.hostname)) return null;
    const normalizedHost = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (!isHostInAllowlist(normalizedHost, allowedHosts)) return null;
    return parsed.href.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export type DnsLookupFn = (
  hostname: string,
  options: { all: true; verbatim: true }
) => Promise<Array<{ address: string; family: number }>>;

const defaultDnsLookup: DnsLookupFn = (hostname, options) =>
  dns.promises.lookup(hostname, options);

/**
 * Rozwiązuje DNS hosta i potwierdza, że KAŻDY zwrócony adres IP jest publiczny (unicast).
 */
export async function resolveAndVerifyPublicIps(
  hostname: string,
  lookupFn: DnsLookupFn = defaultDnsLookup
): Promise<{ address: string; family: number }[]> {
  const cleanHost = hostname.trim().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isBlockedHostnameString(cleanHost)) {
    throw new Error('SSRF_BLOCKED_HOST');
  }

  if (net.isIP(cleanHost) !== 0) {
    if (isIpAddressBlocked(cleanHost)) {
      throw new Error('SSRF_BLOCKED_IP');
    }
    return [{ address: cleanHost, family: net.isIP(cleanHost) }];
  }

  const records = await lookupFn(cleanHost, { all: true, verbatim: true });
  if (!records || records.length === 0) {
    throw new Error('DNS_RESOLUTION_EMPTY');
  }
  for (const record of records) {
    if (isIpAddressBlocked(record.address)) {
      throw new Error('SSRF_BLOCKED_IP');
    }
  }
  return records;
}

export interface SafeJsonPostOptions {
  url: string;
  headers: Record<string, string>;
  body: string;
  timeoutMs: number;
  maxResponseBytes: number;
  signal?: AbortSignal;
  allowedHosts?: Set<string>;
}

/**
 * Wykonuje żądanie HTTPS POST bez podążania za przekierowaniami,
 * z weryfikacją IP w trakcie nawiązywania połączenia (ochrona przed DNS rebinding)
 * oraz twardym limitem rozmiaru odpowiedzi upstream.
 */
export async function safeHttpsJsonPost(
  options: SafeJsonPostOptions
): Promise<{ status: number; bodyText: string }> {
  const parsed = new URL(options.url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    throw new Error('SSRF_BLOCKED_HOST');
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isBlockedHostnameString(hostname)) {
    throw new Error('SSRF_BLOCKED_HOST');
  }
  if (!isHostInAllowlist(hostname, options.allowedHosts)) {
    throw new Error('SSRF_HOST_NOT_ALLOWED');
  }

  const validatedAddresses = await resolveAndVerifyPublicIps(hostname);
  const pinned = validatedAddresses[0];

  return await new Promise<{ status: number; bodyText: string }>((resolve, reject) => {
    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    const req = https.request(
      {
        protocol: 'https:',
        hostname,
        port: parsed.port ? Number(parsed.port) : 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'POST',
        headers: {
          ...options.headers,
          'Content-Length': Buffer.byteLength(options.body, 'utf8'),
        },
        servername: net.isIP(hostname) === 0 ? hostname : undefined,
        // Przypięcie do wcześniej zweryfikowanego publicznego IP eliminuje TOCTOU/DNS rebinding.
        lookup: (_host, _opts, cb) => {
          cb(null, pinned.address, pinned.family);
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        // Brak podążania za przekierowaniami HTTP (3xx).
        if (status >= 300 && status < 400) {
          res.resume();
          done(() => reject(new Error('UPSTREAM_REDIRECT_BLOCKED')));
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > options.maxResponseBytes) {
            req.destroy();
            done(() => reject(new Error('UPSTREAM_RESPONSE_TOO_LARGE')));
            return;
          }
          chunks.push(chunk);
        });

        res.on('end', () => {
          done(() =>
            resolve({
              status,
              bodyText: Buffer.concat(chunks).toString('utf8'),
            })
          );
        });

        res.on('error', (err) => {
          done(() => reject(err));
        });
      }
    );

    const onAbort = () => {
      req.destroy();
      const err = new Error('REQUEST_ABORTED');
      err.name = 'AbortError';
      done(() => reject(err));
    };

    const timer = setTimeout(() => {
      req.destroy();
      const err = new Error('REQUEST_TIMEOUT');
      err.name = 'TimeoutError';
      done(() => reject(err));
    }, options.timeoutMs);

    if (options.signal) {
      if (options.signal.aborted) {
        clearTimeout(timer);
        onAbort();
        return;
      }
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    req.on('close', () => {
      clearTimeout(timer);
      if (options.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
    });

    req.on('error', (err) => {
      clearTimeout(timer);
      done(() => reject(err));
    });

    req.write(options.body);
    req.end();
  });
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxTrackedClients?: number;
}) {
  const maxTracked = options.maxTrackedClients ?? 2000;
  const buckets = new Map<string, number[]>();

  const prune = (now: number) => {
    const cutoff = now - options.windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
    if (buckets.size > maxTracked) {
      const toDrop = buckets.size - maxTracked;
      let dropped = 0;
      for (const key of buckets.keys()) {
        buckets.delete(key);
        dropped += 1;
        if (dropped >= toDrop) break;
      }
    }
  };

  return {
    check(clientKey: string, now = Date.now()): RateLimitResult {
      prune(now);
      const cutoff = now - options.windowMs;
      const existing = (buckets.get(clientKey) ?? []).filter((ts) => ts > cutoff);

      if (existing.length >= options.maxRequests) {
        const oldest = existing[0] ?? now;
        const retryAfterMs = Math.max(1000, oldest + options.windowMs - now);
        buckets.set(clientKey, existing);
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
          remaining: 0,
        };
      }

      existing.push(now);
      buckets.set(clientKey, existing);
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, options.maxRequests - existing.length),
      };
    },
    reset() {
      buckets.clear();
    },
  };
}

export function createConcurrencyGuard(maxConcurrent: number) {
  let active = 0;
  return {
    tryAcquire(): boolean {
      if (active >= maxConcurrent) return false;
      active += 1;
      return true;
    },
    release() {
      active = Math.max(0, active - 1);
    },
    getActiveCount(): number {
      return active;
    },
  };
}

export function safeEqualToken(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export function redactSensitiveText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [UKRYTO]')
    .replace(/AIza[0-9A-Za-z\-_]{15,}/g, '[UKRYTO_KLUCZ]')
    .replace(/sk-[0-9A-Za-z\-_]{15,}/g, '[UKRYTO_KLUCZ]')
    .replace(/https?:\/\/[^\s]+/gi, '[URL_UKRYTY]')
    .slice(0, 240);
}
