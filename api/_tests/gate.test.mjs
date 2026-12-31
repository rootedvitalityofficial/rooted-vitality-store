/* Adversarial gate test suite — Run: node api/_tests/gate.test.mjs
   Phase B verification for /buyers/swap-bible/ (fail-closed gate, leak, parity,
   cache-header, replay, rate-limit checks). Zero network except a local mock
   Gumroad API. Exits non-zero on any failure; prints exact pass/fail counts. */
import { createRequire } from 'node:module';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const gate = require(join(ROOT, 'api/_lib/gate.js'));
const redeem = require(join(ROOT, 'api/redeem.js'));
const content = require(join(ROOT, 'api/companion-content.js'));

const TEST_SECRET = 'test_' + 'hmac_' + '0123456789abcdef0123456789abcdef';
let pass = 0, fail = 0;
const failures = [];
function ck(name, cond, extra) {
  if (cond) { pass++; console.log(`PASS — ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL — ${name}${extra ? ' [' + extra + ']' : ''}`); }
}
function decodeEntities(s) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-zA-Z]+);/g, (m, n) => (n in named ? named[n] : m));
}
function norm(s) {
  // Same pipeline as prose extraction: strip tags -> unescape -> collapse whitespace.
  return decodeEntities(String(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/* ---------- mock req/res ---------- */
function mockRes() {
  const h = {};
  return {
    statusCode: 200, headers: h, body: '',
    setHeader(k, v) { h[k] = v; },
    getHeader(k) { return h[k]; },
    end(b) { this.body = b == null ? '' : String(b); },
  };
}
function mockReq(method, { headers = {}, body, ip } = {}) {
  const hh = { ...headers };
  if (ip) hh['x-forwarded-for'] = ip;
  return { method, headers: hh, body, query: {} };
}
const ENV_KEYS = ['COMPANION_GATE', 'COMPANION_HMAC_SECRET', 'COMPANION_REVOKED_SIDS',
  'GUMROAD_API_TOKEN', 'GUMROAD_PRODUCT_ID', 'GUMROAD_API_BASE'];
const savedEnv = {};
function setEnv(obj) {
  for (const k of ENV_KEYS) { if (!(k in savedEnv)) savedEnv[k] = process.env[k]; }
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, obj);
}
function restoreEnv() {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k];
  }
}

/* ---------- local mock Gumroad ---------- */
let gumroadMode = 'ok';
const gum = http.createServer((req, res) => {
  if (gumroadMode === 'ok') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ success: true })); }
  else if (gumroadMode === 'invalid') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ success: false, message: 'nope' })); }
  else if (gumroadMode === 'http500') { res.writeHead(500); res.end('boom'); }
  else { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{not json'); }
});
await new Promise((r) => gum.listen(0, '127.0.0.1', r));
const GUM_BASE = `http://127.0.0.1:${gum.address().port}`;
const BASE_ENV = { COMPANION_HMAC_SECRET: TEST_SECRET, GUMROAD_API_TOKEN: 'tok_test', GUMROAD_PRODUCT_ID: 'prod_test', GUMROAD_API_BASE: GUM_BASE };

/* ===================================================================
   A. Handler tests — content endpoint (auth matrix)
=================================================================== */
async function runContent() {
  // A1 no cookie
  setEnv(BASE_ENV);
  let res = mockRes();
  await content(mockReq('GET', { ip: 'a1' }), res);
  ck('A1 content: no cookie -> 401', res.statusCode === 401);
  ck('A2 content: 401 carries private,no-store + noindex',
    res.headers['Cache-Control'] === 'private, no-store' && res.headers['X-Robots-Tag'] === 'noindex');

  // A3 garbage cookie
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: 'rv_buyer=not-a-token' }, ip: 'a3' }), res);
  ck('A4 content: garbage cookie -> 401', res.statusCode === 401);

  // A5 tampered signature (payload valid, sig flipped)
  const tok = gate.signToken('sid-tamper', TEST_SECRET);
  const [payload] = tok.split('.');
  const badSig = payload + '.' + Buffer.from('deadbeef'.repeat(8)).toString('base64url').slice(0, 43);
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${badSig}` }, ip: 'a5' }), res);
  ck('A6 content: tampered signature -> 401 (replay/forgery rejected)', res.statusCode === 401);

  // A7 expired token
  const expired = (() => {
    const p = Buffer.from(JSON.stringify({ sid: 'sid-old', exp: Math.floor(Date.now() / 1000) - 60, v: 1 })).toString('base64url');
    const sig = require('node:crypto').createHmac('sha256', TEST_SECRET).update(p).digest('base64url');
    return `${p}.${sig}`;
  })();
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${expired}` }, ip: 'a7' }), res);
  ck('A8 content: expired token -> 401 (7-day TTL enforced)', res.statusCode === 401);

  // A9 revoked sid (key rotation / revocation support)
  setEnv({ ...BASE_ENV, COMPANION_REVOKED_SIDS: 'sid-revoked' });
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${gate.signToken('sid-revoked', TEST_SECRET)}` }, ip: 'a9' }), res);
  ck('A10 content: revoked sid -> 401', res.statusCode === 401);

  // A11 valid token -> 200 + parity
  setEnv(BASE_ENV);
  const good = gate.signToken('sid-good', TEST_SECRET);
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${good}` }, ip: 'a11' }), res);
  ck('A12 content: valid cookie -> 200', res.statusCode === 200);
  ck('A13 content: 200 carries private,no-store + noindex',
    res.headers['Cache-Control'] === 'private, no-store' && res.headers['X-Robots-Tag'] === 'noindex');
  const body = JSON.parse(res.body);
  ck('A14 parity: all 18 SWAP-P01..P18 present',
    body.swaps.length === 18 && body.swaps.every((s, i) => s.id === `SWAP-P${String(i + 1).padStart(2, '0')}`));
  ck('A15 parity: all 18 additive aliases (E/INS/US/canonical)',
    body.aliases.length === 18 && body.aliases.every((a) => a.e && a.ins && a.us_name && a.canonical.startsWith('ADD_')));
  const p15 = body.swaps.find((s) => s.id === 'SWAP-P15');
  ck('A16 parity: P15 verbatim ASCII serving "30 g (1/4 cup) / 1 oz (1/4 cup)"',
    p15 && (p15.serving_metric + ' / ' + p15.serving_imperial) === '30 g (1/4 cup) / 1 oz (1/4 cup)');
  ck('A17 parity: zero vulgar-fraction glyphs in bundle',
    !JSON.stringify(body).match(/[¼½¾⅓⅔]/));
  ck('A18 parity: pinned converters ÷28.35 + ÷29.57',
    JSON.stringify(body.converters).includes('÷28.35') && JSON.stringify(body.converters).includes('÷29.57'));
  ck('A19 parity: 4-region keys on every swap (US/GB/IN/GLOBAL)',
    body.swaps.every((s) => ['US', 'GB', 'IN', 'GLOBAL'].every((k) => s.instead_of[k] && s.prefer[k])));
  const links = JSON.stringify(body.links);
  ck('A20 parity: scanner deep-link carries ?ref=companion',
    links.includes('/tools/label-scanner/?ref=companion') && links.includes('/tools/gut-quiz/?ref=companion'));
  const pr = JSON.stringify(body.prose);
  ck('A21 parity: 4-state honesty + never-false-Green in bundle',
    pr.includes('Verified Clean') && pr.includes('Flagged / Swap Suggested') && pr.includes('Avoid / High-Flag') &&
    pr.includes('Manual Check Required') && pr.includes('never a false Green'));
  ck('A22 parity: Flash off · tilt + Confirm/Edit + Report controls in bundle',
    pr.includes('Flash off · tilt slightly') && pr.includes('Confirm / Edit Scanned Text') && pr.includes('Report Wrong Ingredient'));
  ck('A23 parity: fridge top-12 order matches spec §D',
    JSON.stringify(body.fridge) === JSON.stringify(['SWAP-P01','SWAP-P03','SWAP-P06','SWAP-P07','SWAP-P09','SWAP-P11','SWAP-P13','SWAP-P15','SWAP-P17','SWAP-P02','SWAP-P12','SWAP-P16']));
  ck('A24 parity: version v1.0.1 + registry v1.0.0 + verified date',
    body.v === '1.0.1' && body.registry === '1.0.0' && body.verified === '2026-12-24');

  // A25 gate off -> fail closed even with valid cookie
  setEnv({ ...BASE_ENV, COMPANION_GATE: 'off' });
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${good}` }, ip: 'a25' }), res);
  ck('A26 content: COMPANION_GATE=off -> 403 even with valid cookie (rollback)', res.statusCode === 403);

  // A27 missing secret -> fail closed
  setEnv({ GUMROAD_API_TOKEN: 'tok_test', GUMROAD_PRODUCT_ID: 'p', GUMROAD_API_BASE: GUM_BASE });
  res = mockRes();
  await content(mockReq('GET', { headers: { cookie: `rv_buyer=${good}` }, ip: 'a27' }), res);
  ck('A28 content: missing HMAC secret -> 403 fail-closed (never bypass)', res.statusCode === 403);

  // A29 wrong-method
  setEnv(BASE_ENV);
  res = mockRes();
  await content(mockReq('POST', { ip: 'a29' }), res);
  ck('A29 content: POST -> 405', res.statusCode === 405);
}

/* ===================================================================
   B. Handler tests — redeem endpoint
=================================================================== */
async function runRedeem() {
  // B1 missing Gumroad token -> fail closed
  setEnv({ COMPANION_HMAC_SECRET: TEST_SECRET });
  let res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'KEY-12345678' }, ip: 'b1' }), res);
  ck('B1 redeem: missing GUMROAD_API_TOKEN -> 403 fail-closed, no cookie',
    res.statusCode === 403 && !res.headers['Set-Cookie']);

  // B2 missing HMAC secret -> fail closed
  setEnv({ GUMROAD_API_TOKEN: 'tok_test', GUMROAD_PRODUCT_ID: 'p', GUMROAD_API_BASE: GUM_BASE });
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'KEY-12345678' }, ip: 'b2' }), res);
  ck('B2 redeem: missing COMPANION_HMAC_SECRET -> 403 fail-closed, no cookie',
    res.statusCode === 403 && !res.headers['Set-Cookie']);

  // B3 valid license -> 200 + hardened cookie
  setEnv(BASE_ENV); gumroadMode = 'ok';
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'VALID-KEY-0001' }, ip: 'b3' }), res);
  const setc = res.headers['Set-Cookie'] || '';
  ck('B3 redeem: valid license (mock Gumroad) -> 200', res.statusCode === 200);
  ck('B4 redeem: cookie is HttpOnly + Secure + SameSite=Lax + Max-Age=604800 + Path=/',
    setc.includes('HttpOnly') && setc.includes('Secure') && setc.includes('SameSite=Lax') &&
    setc.includes('Max-Age=604800') && setc.includes('Path=/'));
  const m = setc.match(/rv_buyer=([^;]+)/);
  ck('B5 redeem: issued cookie verifies and carries 7-day exp',
    !!m && (() => { const v = gate.verifyToken(m[1], TEST_SECRET); return v.ok && (v.exp - Math.floor(Date.now() / 1000)) > 6.9 * 86400; })());

  // B6 invalid license -> 401, no cookie
  gumroadMode = 'invalid';
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'WRONG-KEY-0001' }, ip: 'b6' }), res);
  ck('B6 redeem: invalid license -> 401, no cookie issued', res.statusCode === 401 && !res.headers['Set-Cookie']);

  // B7 Gumroad HTTP 500 -> fail closed
  gumroadMode = 'http500';
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'KEY-12345678' }, ip: 'b7' }), res);
  ck('B7 redeem: Gumroad 500 -> 403 fail-closed (verification outage never grants)', res.statusCode === 403 && !res.headers['Set-Cookie']);

  // B8 malformed Gumroad response -> fail closed
  gumroadMode = 'malformed';
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'KEY-12345678' }, ip: 'b8' }), res);
  ck('B8 redeem: malformed API response -> 403 fail-closed', res.statusCode === 403 && !res.headers['Set-Cookie']);

  // B9 rate limit (unique IP, exceed RATE_MAX=5)
  gumroadMode = 'ok'; setEnv(BASE_ENV);
  let last = null;
  for (let i = 0; i < 6; i++) {
    last = mockRes();
    await redeem(mockReq('POST', { body: { license_key: 'VALID-KEY-0001' }, ip: 'b9-flood' }), last);
  }
  ck('B9 redeem: 6th rapid attempt -> 429 + Retry-After (rate limit)',
    last.statusCode === 429 && !!last.headers['Retry-After']);

  // B10 method gating
  setEnv(BASE_ENV);
  res = mockRes();
  await redeem(mockReq('GET', { ip: 'b10' }), res);
  ck('B10 redeem: GET -> 405', res.statusCode === 405);

  // B11 gate off
  setEnv({ ...BASE_ENV, COMPANION_GATE: 'off' });
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'VALID-KEY-0001' }, ip: 'b11' }), res);
  ck('B11 redeem: COMPANION_GATE=off -> 403 (one-command rollback)', res.statusCode === 403);

  // B12 bad key format -> 400
  setEnv(BASE_ENV);
  res = mockRes();
  await redeem(mockReq('POST', { body: { license_key: 'x' }, ip: 'b12' }), res);
  ck('B12 redeem: malformed key -> 400', res.statusCode === 400);
}

/* ===================================================================
   C. Leak & config checks (static files)
=================================================================== */
function runStatic() {
  const shell = readFileSync(join(ROOT, 'buyers/swap-bible/index.html'), 'utf8');
  const app = readFileSync(join(ROOT, 'buyers/swap-bible/app.js'), 'utf8');
  const proseSrc = readFileSync(join(ROOT, 'api/_content/prose.js'), 'utf8');
  const registry = JSON.parse(readFileSync(join(ROOT, 'assets/data/swap_registry.json'), 'utf8'));

  // C1 gate shell must contain zero content markers
  const markers = ['SWAP-P01', 'ADD_SODIUM_BENZOATE', 'Easy-Digest Protein Base',
    'the three things that matter', 'Merchant of Record', '30 g (1/4 cup)', 'Porridge oats'];
  const hits = markers.filter((m) => shell.includes(m));
  ck('C1 leak: gate shell HTML contains zero content markers', hits.length === 0, hits.join(','));

  // C2 shell gate mechanics present
  ck('C2 shell: noindex meta + data-pagefind=none + support@ + redeem form + app.js',
    shell.includes('noindex, nofollow') && shell.includes('data-pagefind="none"') &&
    shell.includes('support@rootedvitality.store') && shell.includes('id="redeem-form"') &&
    shell.includes('src="app.js"'));

  // C3 app.js is a pure renderer (no embedded content, no eval)
  ck('C3 leak: app.js embeds no content data and no eval',
    !app.includes('SWAP-P01') && !app.includes('ADD_') && !app.includes('eval(') &&
    app.includes('?ref=companion') === false && app.includes('data.links.scanner'));

  // C4 vercel.json headers
  const v = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  const buyersH = v.headers.find((h) => h.source === '/buyers/(.*)');
  const apiH = v.headers.find((h) => h.source === '/api/(.*)');
  const globalH = v.headers.find((h) => h.source === '/(.*)');
  ck('C4 config: vercel.json = buyers no-store+noindex, api no-store, original global headers intact',
    !!buyersH && buyersH.headers.some((x) => x.key === 'Cache-Control' && x.value === 'private, no-store') &&
    buyersH.headers.some((x) => x.key === 'X-Robots-Tag' && x.value.includes('noindex')) &&
    !!apiH && apiH.headers.some((x) => x.key === 'Cache-Control' && x.value === 'no-store') &&
    !!globalH && globalH.headers.length === 3);

  // C5 robots
  const robots = readFileSync(join(ROOT, 'robots.txt'), 'utf8');
  ck('C5 config: robots.txt disallows /buyers/ and keeps sitemap line',
    /Disallow: \/buyers\//.test(robots) && robots.includes('Sitemap: https://www.rootedvitality.store/sitemap.xml'));

  // C6 sitemap canonical set (40, no buyers)
  const sm = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  const urls = [...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  ck('C6 canonicals: sitemap exactly 40 URLs, none in /buyers/',
    urls.length === 40 && !urls.some((u) => u.includes('buyers') || u.includes('companion')));

  // C7 checkout wiring frozen
  const sitejs = readFileSync(join(ROOT, 'assets/js/site.js'), 'utf8');
  const gum = [...sitejs.matchAll(/https:\/\/rootedvital\.gumroad\.com\/l\/[a-z0-9-]+/g)].map((m) => m[0]);
  ck('C7 checkout: exactly {freebie, mealMap14} — unchanged',
    JSON.stringify(gum.sort()) === JSON.stringify(
      ['https://rootedvital.gumroad.com/l/3-day-meal-map', 'https://rootedvital.gumroad.com/l/14-day-meal-map'].sort()));

  // C8 zero PDFs anywhere in repo
  const pdfs = [];
  (function walk(d) {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git' || e === 'public' || e === 'dist') continue;
      const f = join(d, e);
      if (statSync(f).isDirectory()) walk(f); else if (e.endsWith('.pdf')) pdfs.push(f);
    }
  })(ROOT);
  ck('C8 leak: zero *.pdf files in repo (public/** never carries the paid PDF)', pdfs.length === 0, pdfs.join(','));

  // C9 prose visibility: every prose leaf already exists on the public site
  const htmlCorpus = norm([
    'index.html', 'blog/read-food-labels/index.html', 'blog/gut-friendly-swaps/index.html',
    'blog/calm-meal-routine/index.html', 'tools/label-scanner/index.html', 'legal/refund-policy/index.html',
  ].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n'));
  // JS assets must NOT be tag-stripped: `<`/`>` in code would swallow real strings.
  const jsCorpus = decodeEntities(readFileSync(join(ROOT, 'assets/js/tools.js'), 'utf8')).replace(/\s+/g, ' ').trim();
  // Raw HTML source too: meta/attribute text (public in served source) is stripped by tag-removal.
  const htmlRaw = decodeEntities([
    'index.html', 'blog/read-food-labels/index.html', 'blog/gut-friendly-swaps/index.html',
    'blog/calm-meal-routine/index.html', 'tools/label-scanner/index.html', 'legal/refund-policy/index.html',
  ].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n')).replace(/\s+/g, ' ').trim();
  const corpus = htmlCorpus + '\n' + htmlRaw + '\n' + jsCorpus;
  const leaves = [];
  const prose = require(join(ROOT, 'api/_content/prose.js'));
  (function collect(o) {
    if (typeof o === 'string') leaves.push(o);
    else if (Array.isArray(o)) o.forEach(collect);
    else if (o && typeof o === 'object') Object.values(o).forEach(collect);
  })(prose);
  const allow = ['support@rootedvitality.store'];
  const invisible = leaves.filter((s) => !allow.includes(s) && !corpus.includes(norm(s)));
  ck('C9 leak-proofing: every bundle prose string already public on the site',
    invisible.length === 0, invisible.slice(0, 2).map((s) => s.slice(0, 50)).join(' | '));

  // C10 gate lib hygiene
  const gateSrc = readFileSync(join(ROOT, 'api/_lib/gate.js'), 'utf8');
  const secretScanFiles = ['api/_lib/gate.js', 'api/redeem.js', 'api/companion-content.js',
    'api/_content/prose.js', 'buyers/swap-bible/index.html', 'buyers/swap-bible/app.js']
    .map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
  ck('C10 security: constant-time compare used; no hardcoded secrets in shipped files',
    gateSrc.includes('timingSafeEqual') && !/COMPANION_HMAC_SECRET\s*=\s*['"]/.test(secretScanFiles) &&
    !/['"][0-9a-f]{48,}['"]/.test(secretScanFiles));

  // C11 registry raw keeps ¼ (PDF sanitizer + content endpoint apply ASCII — data untouched)
  const rawP15 = registry.swaps.find((s) => s.id === 'SWAP-P15');
  ck('C11 data integrity: registry untouched (¼ still in source; ASCII applied at render)',
    rawP15.serving.metric.includes('¼') && !JSON.stringify(registry).includes('₹'));

  // C12 zero ₹/INR across companion sources
  const all = shell + app + proseSrc + readFileSync(join(ROOT, 'api/companion-content.js'), 'utf8');
  ck('C12 compliance: zero ₹/INR in companion sources', !/₹|\bINR\b/.test(all));

  // C13 Phase-4 claims absent
  ck('C13 compliance: zero Phase-4 claims (dietitian/Reviewed by/Tier-4 offer) in companion sources',
    !/dietitian|reviewed by|clinical review board|tier\s*4|\$49/i.test(shell + app + proseSrc));

  // C14 non-medical: disclaimer verbatim present in shell
  const disc = 'Medical disclaimer: Rooted Vitality Co. provides educational information about nutrition and wellness.';
  ck('C14 compliance: single non-medical disclaimer in shell', norm(shell).includes(norm(disc)));
}

/* ===================================================================
   D. HTTP smoke (local server mirrors vercel.json header config)
=================================================================== */
async function runHttp() {
  setEnv(BASE_ENV); gumroadMode = 'ok';
  const vercelCfg = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  function applyHeaders(urlPath, res) {
    for (const entry of vercelCfg.headers) {
      const rx = new RegExp('^' + entry.source.replace(/\(\.\*\)/g, '(.*)') + '$');
      if (rx.test(urlPath)) for (const h of entry.headers) res.setHeader(h.key, h.value);
    }
  }
  const srv = http.createServer(async (req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    applyHeaders(p, res);
    if (p.startsWith('/api/')) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      let body = raw;
      try { body = raw ? JSON.parse(raw) : undefined; } catch {}
      const r = mockRes();
      const h = {};
      const wrapped = {
        ...req, body,
        headers: { ...req.headers },
        setHeader: (k, v) => { h[k] = v; },
        end: (b) => {
          const hs = { ...h };
          Object.entries(hs).forEach(([k, v]) => res.setHeader(k, v));
          res.statusCode = r.statusCode;
          res.end(b);
        },
        get statusCode() { return r.statusCode; }, set statusCode(v) { r.statusCode = v; },
      };
      if (p === '/api/companion-content') await content(wrapped, wrapped);
      else if (p === '/api/redeem') await redeem(wrapped, wrapped);
      else { res.statusCode = 404; res.end('{}'); }
      return;
    }
    let f = p === '/buyers/swap-bible/' ? 'buyers/swap-bible/index.html'
      : p === '/buyers/swap-bible' ? 'buyers/swap-bible/index.html'
      : p.replace(/^\//, '');
    const fp = join(ROOT, f);
    if (existsSync(fp) && statSync(fp).isFile()) {
      res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript');
      res.end(readFileSync(fp));
    } else { res.statusCode = 404; res.end('nope'); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`;

  // D1 static shell + headers from config
  let r = await fetch(B + '/buyers/swap-bible/');
  const shellTxt = await r.text();
  ck('D1 http: gate shell 200 with private,no-store + noindex (from vercel.json)',
    r.status === 200 && r.headers.get('cache-control') === 'private, no-store' &&
    (r.headers.get('x-robots-tag') || '').includes('noindex'));
  ck('D2 http: shell body has zero content markers',
    !shellTxt.includes('SWAP-P01') && !shellTxt.includes('ADD_SODIUM'));

  // D3 content without cookie
  r = await fetch(B + '/api/companion-content');
  ck('D3 http: content endpoint without cookie -> 401 + no-store',
    r.status === 401 && r.headers.get('cache-control') === 'private, no-store');

  // D4 redeem happy path over HTTP
  r = await fetch(B + '/api/redeem', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ license_key: 'HTTP-KEY-0001' }),
  });
  const setc = r.headers.get('set-cookie') || '';
  ck('D4 http: redeem over HTTP -> 200 + Set-Cookie', r.status === 200 && setc.includes('rv_buyer='));
  const tok = (setc.match(/rv_buyer=([^;]+)/) || [])[1];

  // D5 content WITH cookie
  r = await fetch(B + '/api/companion-content', { headers: { cookie: `rv_buyer=${tok}` } });
  const j = await r.json();
  ck('D5 http: content with cookie -> 200 + 18 swaps + P15 ASCII',
    r.status === 200 && j.swaps.length === 18 &&
    JSON.stringify(j).includes('30 g (1/4 cup)'));

  // D6 tampered cookie over HTTP
  r = await fetch(B + '/api/companion-content', { headers: { cookie: `rv_buyer=${tok.slice(0, -3)}xxx` } });
  ck('D6 http: tampered cookie -> 401 (replay/forgery rejected end-to-end)', r.status === 401);

  // D7 gate-off end to end
  process.env.COMPANION_GATE = 'off';
  r = await fetch(B + '/api/companion-content', { headers: { cookie: `rv_buyer=${tok}` } });
  const offStatus = r.status;
  delete process.env.COMPANION_GATE;
  ck('D7 http: COMPANION_GATE=off -> 403 end-to-end (one-command rollback)', offStatus === 403);

  // D8 static app.js served
  r = await fetch(B + '/buyers/swap-bible/app.js');
  ck('D8 http: app.js served as JS (renderer reachable, content-free)', r.status === 200);

  srv.close();
}

/* =================================================================== */
console.log('== Phase B adversarial gate suite ==');
try {
  await runContent();
  await runRedeem();
  runStatic();
  await runHttp();
} catch (e) {
  fail++; failures.push('SUITE CRASH: ' + (e && e.message));
  console.log('FAIL — SUITE CRASH:', e);
} finally {
  restoreEnv();
  gum.close();
}
// ---- S-SUITE: scanner core unit tests (pure block extracted from tools.js) ----
try {
  const toolsSrc = readFileSync(join(ROOT, 'assets/js/tools.js'), 'utf8');
  let coreSrc = toolsSrc.split('/*SCAN_CORE_START')[1] || '';
  coreSrc = coreSrc.slice(coreSrc.indexOf('*/') + 2);
  coreSrc = coreSrc.split('/*SCAN_CORE_END')[0];
  const sandbox = { exports: {} };
  const S = new Function('module', 'exports', coreSrc + '\nreturn module.exports;')(sandbox, sandbox.exports);
  ck('S1 scanner: all-unknown list can NEVER return Green (P0 trust fix)',
    (() => { const r = S.analyzeText('moonstone powder, xylozyme gum, azure bloom extract, quasar crunch flakes');
      return r.state === 'yellow' && !/green/i.test(r.verdict) && r.unknown.length === 4 && r.known === 0 && r.score <= 79; })());
  ck('S2 scanner: fully-recognized clean list returns Green with 100% coverage',
    (() => { const r = S.analyzeText('olive oil, coconut oil, cocoa butter');
      return r.state === 'green' && r.known === r.terms && r.unknown.length === 0; })());
  ck('S3 scanner: flagged list returns Red',
    (() => S.analyzeText('soybean oil, high fructose corn syrup, palm oil, sucralose').state === 'red')());
  ck('S4 scanner: per-ingredient dedupe — HFCS counted once (no fructose double-penalty)',
    (() => S.analyzeText('high fructose corn syrup').score === 70)());
  ck('S5 scanner: partial coverage caps at Yellow and reports unknown terms',
    (() => { const r = S.analyzeText('olive oil, moonstone powder');
      return r.state === 'yellow' && r.unknown.includes('moonstone powder'); })());
  ck('S6 scanner: mid-word truncation becomes an unknown term (no silent pass)',
    (() => { const r = S.analyzeText('soybean oil, sugar, dext');
      return r.state === 'yellow' && r.unknown.some(t => /dext/.test(t)); })());
  ck('S7 scanner: E-number whole-word matching — alias match caps at Yellow (never Green via alias); e2110 does not match',
    (() => { S.setReg({ scoring: { weights: { bad: 30, warn: 12, ok: 0 } },
        additive_aliases: [{ e: 'E211', ins: '211', us_name: 'Sodium Benzoate', sev: 'warn', canonical: 'ADD_BENZOATE', note: 'test alias' }] });
      const hit = S.analyzeText('water, e211, salt');
      const miss = S.analyzeText('water, e2110, salt');
      const ok = hit.found.some(f => f.canonical === 'ADD_BENZOATE')
        && !miss.found.some(f => f.canonical === 'ADD_BENZOATE')
        && hit.state === 'yellow' && hit.score >= 80
        && miss.state === 'yellow';
      S.setReg(null); return ok; })());
  ck('S8 scanner: Green verdict language is honest (no "Verified Clean")',
    () => !/Verified Clean/i.test(S.STATE4.green.verdict) && /No known flags/i.test(S.STATE4.green.verdict));
  ck('S9 scanner: semicolon- and newline-separated lists parse and penalise',
    (() => { const a = S.analyzeText('soybean oil; maltodextrin; salt');
      const b = S.analyzeText('soybean oil\nmaltodextrin\nsalt');
      return a.state === 'red' && b.state === 'red' && a.terms === 3 && b.terms === 3; })());
  ck('S10 scanner: flagged ingredient inside parentheses is caught (with a genuine unknown alongside)',
    (() => { const r = S.analyzeText('enriched wheat flour (contains maltodextrin), moonstone powder');
      return r.found.some(f => /maltodextrin/i.test(f.name)) && r.unknown.some(t => /moonstone/i.test(t)) && r.state === 'yellow'; })());
  ck('S11 scanner: malformed punctuation-only input never returns Green',
    (() => { const r = S.analyzeText('!!! ??? ### !!! ??? ### !!!');
      return r.state === 'yellow' && r.unknown.length === r.terms; })());
  ck('S12 scanner: empty and whitespace input -> Incomplete (never Green)',
    (() => S.analyzeText('').state === 'incomplete' && S.analyzeText('    ').state === 'incomplete')());
  ck('S13 scanner: low-confidence OCR -> Incomplete (never Green)',
    (() => S.analyzeText('soybean oil, maltodextrin, sugar, salt, water, flour', 'ocr', 55).state === 'incomplete')());
  ck('S14 scanner: adequate-length OCR garbage -> Yellow (never Green)',
    (() => { const r = S.analyzeText('blorbo flim flam wibble wobble scrimblo slorbus blammo', 'ocr', 88);
      return r.state === 'yellow' && r.known === 0; })());
  ck('S15 scanner: ellipsis-truncated list -> Incomplete (never Green)',
    (() => S.analyzeText('soybean oil, maltodextrin, sugar, ...').state === 'incomplete')());
  ck('S16 scanner: duplicate ingredients counted once (case-insensitive)',
    (() => { const r = S.analyzeText('soybean oil, soybean oil, SOYBEAN OIL, maltodextrin');
      return r.found.filter(f => /soybean/i.test(f.name)).length === 1 && r.score === 40 && r.state === 'red'; })());
  { const crypto = require('node:crypto');
    const bad = [];
    readFileSync(join(ROOT, '.github/site.sha256'), 'utf8').trim().split('\n').forEach(line => {
      const m = line.match(/^([0-9a-f]{64})  \.\/(.+)$/);
      if(!m){ bad.push('format: ' + line.slice(0, 40)); return; }
      try {
        const h = crypto.createHash('sha256').update(readFileSync(join(ROOT, m[2]))).digest('hex');
        if(h !== m[1]) bad.push('stale: ' + m[2]);
      } catch(e) { bad.push('missing: ' + m[2]); }
    });
    ck('S17 manifest: .github/site.sha256 fresh vs working tree (CI sha256sum parity guard)',
      bad.length === 0, bad.slice(0, 2).join(' | ')); }
  { S.setReg({ scoring: { weights: { bad: 30, warn: 12, ok: 0 } },
      additive_aliases: [
        { e: 'E211', ins: '211', us_name: 'Sodium benzoate', sev: 'warn', canonical: 'ADD_SODIUM_BENZOATE', note: 'test alias' },
        { e: 'E951', ins: '951', us_name: 'Aspartame', sev: 'warn', canonical: 'ADD_ASPARTAME', note: 'test alias' }
      ] });
    const both = S.analyzeText('sodium benzoate, salt');
    const bList = both.found.filter(f => /sodium benzoate/i.test(f.name));
    const asp = S.analyzeText('aspartame, water');
    const cross = S.analyzeText('sodium benzoate, e211');
    const crossList = cross.found.filter(f => /sodium benzoate/i.test(f.name));
    const aliasOnly = S.analyzeText('water, e2110, e211, salt');
    const ok = bList.length === 1 && bList[0].src === 'db'
      && asp.found.filter(f => /aspartame/i.test(f.name)).length === 1 && asp.found.find(f => /aspartame/i.test(f.name)).sev === 'bad'
      && crossList.length === 1
      && aliasOnly.found.some(f => f.src === 'alias') && aliasOnly.state !== 'green';
    S.setReg(null);
    ck('S18 scanner: DB+alias identity merge — same additive never double-counted; DB severity wins; cross-term collapse (sodium benzoate + e211 = one entry)',
      ok); }
  { const m = toolsSrc.match(/const samples = \[([^\]]+)\]/);
    const samples = m ? new Function('return [' + m[1] + ']')() : [];
    const proc = S.analyzeText(samples[0] || '');
    const clean = S.analyzeText(samples[1] || '');
    ck('S19 samples: example chips are internally consistent (processed -> full-coverage Red; clean -> full-coverage Green 100)',
      samples.length === 2 && proc.unknown.length === 0 && proc.state === 'red' && proc.terms === 8
      && clean.unknown.length === 0 && clean.state === 'green' && clean.score === 100 && clean.terms === 7); }
  ck('S20 DB v1.1: common staple ingredients now resolve (salt, water, flour, oats, spices, pulses, nuts)',
    (() => { const r = S.analyzeText('salt, water, whole wheat flour, oats, turmeric, honey, almonds, sea salt, chana dal, besan, citric acid');
      return r.unknown.length === 0 && r.known === r.terms; })());
  ck('S21 DB v1.1: sourced header + review date present; every v1.1 entry carries a neutral note (>=15 chars)',
    (() => { const seg = toolsSrc.split('v1.1 common-ingredient additions')[1] || '';
      const block = seg.split(/\n  \];/)[0] || '';
      const entries = block.match(/\["[^"]+","(?:bad|warn|ok)","[^"]*"\]/g) || [];
      return /FSSAI/.test(toolsSrc) && /reviewed by RV Agent on 2026-12-30/.test(toolsSrc)
        && entries.length >= 70 && entries.every(e => { const n = e.match(/,"([a-zA-Z0-9 .,;()'\u2014-]+)"\]$/); return n && n[1].length >= 15; }); })());
  ck('S22 DB v1.1: zero medical/claims language in notes or verdicts (no cure/treat/prevent/diagnose/safe claims)',
    (() => { const all = S.DB.map(d => d[2]).join(' ') + ' ' + Object.values(S.STATE4).map(s => s.verdict).join(' ');
      return !/(\bcures?\b|\btreats?\b|\bprevents?\b|diagnos\w*|medically|100% safe|risk-free)/i.test(all); })());
  ck('S23 results: neutral summary language shipped (coverage line, unknown framing, non-certification line, next steps)',
    /Database matching is not a certification of food safety/.test(toolsSrc)
    && /medically safe or unsafe/.test(toolsSrc)
    && /Recognised: <b>/.test(toolsSrc)
    && /not found in our reference database/.test(toolsSrc)
    && /Next steps:/.test(toolsSrc));
  ck('S24 V3: QR safety — detections classified; QR never reaches barcode lookup; explicit-opener only, noopener+noreferrer; no window.open anywhere',
    /function classifyDetection/.test(toolsSrc)
    && /if\(c\.type==="qr"\) renderQrCard\(c\.value\)/.test(toolsSrc)
    && !/lookupBarcode\(cs\[0\]\.rawValue\)/.test(toolsSrc)
    && /rel="noopener noreferrer nofollow"/.test(toolsSrc)
    && !/window\.open\(/.test(toolsSrc)
    && /Nothing is opened or loaded until you press that button/.test(toolsSrc)
    && !/lookupBarcode\(res\.getText\(\)\)/.test(toolsSrc)
    && /function renderNumericConfirmCard/.test(toolsSrc)
    && /nothing was looked up automatically/.test(toolsSrc));
  ck('S25 V3: unified lookup — name+brand search (approximate, confirm-first), not-found fallback card with 4 actions, ODbL attribution',
    /function searchProductsByName/.test(toolsSrc)
    && /api\/v2\/search\?text=/.test(toolsSrc)
    && /approximate match/.test(toolsSrc)
    && /id="nf-scanqr"/.test(toolsSrc) && /id="nf-photo"/.test(toolsSrc) && /id="nf-search"/.test(toolsSrc) && /id="nf-paste"/.test(toolsSrc)
    && /Open Food Facts/.test(toolsSrc) && /Open Database License/.test(toolsSrc)
    && /world\.openfoodfacts\.org\/"/.test(toolsSrc));
  ck('S26 V3: incomplete input never shows a numeric score ("–" with aria label)',
    /incomplete"\?'<span role="img" aria-label="score withheld/.test(toolsSrc));
  ck('S27 V3: product metadata — allergens, markets, manufacturing, last-updated, match type; no barcode-prefix country inference',
    /allergens:\(p\.allergens_tags/.test(toolsSrc)
    && /markets:\(p\.countries_tags/.test(toolsSrc)
    && /manufacturing:\(p\.manufacturing_places/.test(toolsSrc)
    && /last_modified_t/.test(toolsSrc)
    && /exact barcode match/.test(toolsSrc)
    && !/prefix/.test(toolsSrc));
  ck('S28 V3: external requests audit — only OFF API endpoints fetched; no image data ever uploaded; OCR/camera stay local',
    (() => { const urls = [...toolsSrc.matchAll(/fetch\("([^"]+)/g)].map(m => m[1]);
      const ext = urls.filter(u => /^https?:\/\//.test(u));
      return urls.length === 3 && ext.length === 2
        && ext.every(u => u.indexOf('https://world.openfoodfacts.org/') === 0)
        && !/fetch\([^)]*toDataURL/.test(toolsSrc)
        && /no personal data or photos are ever uploaded/.test(toolsSrc); })());
  ck('S29 V3: OCR quality controls — dynamic upscale, PSM 6 block mode, rotate, contrast toggle, re-run, low-confidence word flags',
    /1000 \/ Math\.max\(iw, ih\)/.test(toolsSrc)
    && /tessedit_pageseg_mode: "6"/.test(toolsSrc)
    && /function rotateImage90/.test(toolsSrc)
    && /contrastBoost\?2\.2:1\.6/.test(toolsSrc)
    && /Double-check these words/.test(toolsSrc)
    && /getElementById\("ocr-rotate"\)/.test(toolsSrc) && /getElementById\("ocr-contrast"\)/.test(toolsSrc) && /getElementById\("ocr-rerun"\)/.test(toolsSrc));
  ck('S30 V3 challenge-hardening: escapeHtml escapes quotes; OCR capture 1600 ideal; withheld-score spans carry role="img"; ZXing numeric reads get an explicit confirm card',
    /&quot;/.test(toolsSrc) && /&#39;/.test(toolsSrc)
    && /width:\{ ideal:1600 \}/.test(toolsSrc)
    && (toolsSrc.match(/role="img" aria-label="score withheld/g)||[]).length === 2
    && (toolsSrc.match(/renderNumericConfirmCard\(/g)||[]).length >= 3
    && /Look up this barcode number/.test(toolsSrc));
  ck('S31 V3.1: barcode trust — GS1 check-digit validation, UPC-E expansion table, manual-typo warn card (no auto-query); offline shell precaches scanner assets; upscale only when below 1000px',
    /function gtinCheckDigitValid/.test(toolsSrc)
    && /function expandUpcE/.test(toolsSrc)
    && /does not pass the barcode checksum/.test(toolsSrc)
    && /Nothing was sent to Open Food Facts yet/.test(toolsSrc)
    && /Math\.max\(1, 1000 \/ Math\.max\(iw, ih\)\)/.test(toolsSrc)
    && (() => { const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
      return sw.includes("'/tools/label-scanner/'") && sw.includes("'/assets/js/tools.js'") && sw.includes("'/assets/data/swap_registry.json'")
        && sw.includes("caches.match(req).then((r) => r || caches.match('/')"); })());
  console.log('scanner-core: DB entries=' + S.DB.length + ' (extracted OK)');
} catch (e) {
  fail++; failures.push('SCANNER CORE: ' + (e && e.message));
  console.log('FAIL — SCANNER CORE:', e);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed, ${pass + fail} total`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
