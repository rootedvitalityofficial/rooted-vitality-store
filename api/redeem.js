'use strict';
/**
 * POST /api/redeem — single-step license unlock for the Swap Bible companion.
 * Fail-closed: missing secrets, gate-off, verification outage => 403, never a cookie.
 */
const crypto = require('node:crypto');
const {
  gateEnabled, signToken, buildCookie, rateLimit, telemetry, clientIp,
  verifyGumroadLicense, failClosed,
} = require('./_lib/gate');

module.exports = async function redeem(req, res) {
  const t0 = Date.now();
  const evt = 'companion.redeem';

  if (!gateEnabled()) return failClosed(res, 403, evt, t0);
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end();
    telemetry(evt, 405, t0);
    return;
  }

  // Fail-closed configuration checks — a missing secret can never open the gate.
  const secret = process.env.COMPANION_HMAC_SECRET;
  if (!secret || secret.length < 32) return failClosed(res, 403, evt, t0);

  const rl = rateLimit(`redeem:${clientIp(req)}`);
  if (!rl.allowed) {
    res.statusCode = 429;
    res.setHeader('Retry-After', String(rl.retryAfter));
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'slow_down' }));
    telemetry(evt, 429, t0);
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const key = body && (body.license_key || body.code);
  if (typeof key !== 'string' || key.length < 8 || key.length > 128 || !/^[A-Za-z0-9_-]+$/.test(key)) {
    res.statusCode = 400;
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'bad_request' }));
    telemetry(evt, 400, t0);
    return;
  }

  let verdict;
  try {
    verdict = await verifyGumroadLicense(key);
  } catch {
    // Verification outage / malformed response: fail closed, never grant.
    return failClosed(res, 403, evt, t0);
  }
  if (!verdict.configured) return failClosed(res, 403, evt, t0);
  if (!verdict.ok) {
    res.statusCode = 401;
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'invalid_key' }));
    telemetry(evt, 401, t0);
    return;
  }

  const sid = crypto.randomUUID();
  const token = signToken(sid, secret);
  res.statusCode = 200;
  res.setHeader('Set-Cookie', buildCookie(token));
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ ok: true, expires_in: 604800 }));
  telemetry(evt, 200, t0);
};
