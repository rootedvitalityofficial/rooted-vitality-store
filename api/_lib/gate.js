'use strict';
/**
 * Shared gate primitives for the buyer-only Swap Bible companion.
 * Fail-closed by design: every path that lacks a valid secret or a valid
 * signed cookie refuses access — there is no bypass branch.
 * Zero dependencies (node:crypto only) — per OSS tool policy.
 */
const crypto = require('node:crypto');

const COOKIE_NAME = 'rv_buyer';
const TOKEN_TTL_SECONDS = 7 * 24 * 3600; // 7-day TTL
const RATE_WINDOW_MS = 10 * 60 * 1000;   // 10-minute fixed window
const RATE_MAX = 5;                       // 5 redeems / window / IP

/** Master switch: COMPANION_GATE=off disables /buyers entirely (one-command rollback). */
function gateEnabled() {
  return process.env.COMPANION_GATE !== 'off';
}

function hmac(secret, data) {
  return crypto.createHmac('sha256', secret).update(data).digest();
}

/** Mint `payload_b64url.signature_b64url` (HMAC-SHA256). */
function signToken(sid, secret, ttl = TOKEN_TTL_SECONDS) {
  const payload = Buffer.from(JSON.stringify({
    sid,
    exp: Math.floor(Date.now() / 1000) + ttl,
    v: 1,
  })).toString('base64url');
  const sig = hmac(secret, payload).toString('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verify a token. Constant-time comparison via hash-then-compare
 * (digests are fixed length, so timingSafeEqual is safe to apply).
 * Reasons are logged (never echoed to clients).
 */
function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return { ok: false, reason: 'missing' };
  const i = token.lastIndexOf('.');
  if (i < 1) return { ok: false, reason: 'malformed' };
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  let body;
  try {
    body = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (!body || body.v !== 1 || typeof body.sid !== 'string' || typeof body.exp !== 'number') {
    return { ok: false, reason: 'malformed' };
  }
  let got;
  try {
    got = Buffer.from(sig, 'base64url');
  } catch {
    return { ok: false, reason: 'badsig' };
  }
  if (got.length === 0) return { ok: false, reason: 'badsig' };
  const expectDigest = crypto.createHash('sha256').update(hmac(secret, payload)).digest();
  const gotDigest = crypto.createHash('sha256').update(got).digest();
  if (!crypto.timingSafeEqual(expectDigest, gotDigest)) return { ok: false, reason: 'badsig' };
  if (body.exp * 1000 < Date.now()) return { ok: false, reason: 'expired' };
  const revoked = (process.env.COMPANION_REVOKED_SIDS || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  if (revoked.includes(body.sid)) return { ok: false, reason: 'revoked' };
  return { ok: true, sid: body.sid, exp: body.exp };
}

function parseCookies(req) {
  const header = req.headers && (req.headers.cookie || req.headers.Cookie);
  if (!header) return {};
  const out = {};
  for (const part of String(header).split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) out[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
  }
  return out;
}

function buildCookie(token) {
  // Path=/ so the cookie reaches /api/companion-content (the content endpoint);
  // HttpOnly + Secure + SameSite=Lax keep it non-JS-readable and cross-site-safe.
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${TOKEN_TTL_SECONDS}`;
}

/** Fixed-window in-memory rate limit (per serverless instance — documented caveat). */
function rateLimit(bucketKey) {
  const now = Date.now();
  const store = rateLimit.store || (rateLimit.store = new Map());
  const rec = store.get(bucketKey);
  if (!rec || rec.reset <= now) {
    store.set(bucketKey, { count: 1, reset: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }
  rec.count += 1;
  if (rec.count > RATE_MAX) {
    return { allowed: false, retryAfter: Math.ceil((rec.reset - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

/** Non-PII telemetry: event name, HTTP status, latency. No IP, no keys, no emails. */
function telemetry(evt, status, startedAt) {
  const line = JSON.stringify({
    evt,
    status,
    ms: Math.max(0, Date.now() - startedAt),
    ts: new Date().toISOString(),
  });
  console.log(line); // Vercel log query: evt=companion.* | status
}

function clientIp(req) {
  const fwd = req.headers && (req.headers['x-forwarded-for'] || req.headers['X-Forwarded-For']);
  if (fwd) return String(fwd).split(',')[0].trim();
  return 'unknown';
}

/**
 * Server-side Gumroad license verification.
 * Returns {configured:false} when secrets are missing — callers must fail closed.
 * Any network/API/parse failure throws — callers must fail closed (never grant).
 */
async function verifyGumroadLicense(licenseKey) {
  const token = process.env.GUMROAD_API_TOKEN;
  const productId = process.env.GUMROAD_PRODUCT_ID;
  if (!token || !productId) return { configured: false };
  const base = (process.env.GUMROAD_API_BASE || 'https://api.gumroad.com').replace(/\/$/, '');
  const url = `${base}/v2/license_keys/verify?product_id=${encodeURIComponent(productId)}` +
    `&license_key=${encodeURIComponent(licenseKey)}&access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`gumroad_http_${res.status}`);
  const data = await res.json();
  if (typeof data.success !== 'boolean') throw new Error('gumroad_malformed');
  return { configured: true, ok: data.success === true };
}

function failClosed(res, status, evt, startedAt) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'forbidden' }));
  telemetry(evt, status, startedAt);
}

module.exports = {
  COOKIE_NAME,
  TOKEN_TTL_SECONDS,
  gateEnabled,
  signToken,
  verifyToken,
  parseCookies,
  buildCookie,
  rateLimit,
  telemetry,
  clientIp,
  verifyGumroadLicense,
  failClosed,
};
