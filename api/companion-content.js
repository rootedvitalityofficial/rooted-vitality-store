'use strict';
/**
 * GET /api/companion-content — the gated content bundle (separate request from
 * the gate shell; the shell HTML carries zero prose). Requires the HMAC cookie
 * issued by /api/redeem. Fail-closed on missing secret, gate-off, bad cookie.
 */
const {
  gateEnabled, verifyToken, parseCookies, telemetry, failClosed, COOKIE_NAME,
} = require('./_lib/gate');

const REGISTRY = require('../assets/data/swap_registry.json');
const PROSE = require('./_content/prose.js');

// Fridge top-12 (spec §D order): P01,P03,P06,P07,P09,P11,P13,P15,P17,P02,P12,P16
const FRIDGE_IDS = ['SWAP-P01','SWAP-P03','SWAP-P06','SWAP-P07','SWAP-P09','SWAP-P11',
  'SWAP-P13','SWAP-P15','SWAP-P17','SWAP-P02','SWAP-P12','SWAP-P16'];

// ASCII fractions — parity with PDF v1.0.1 (¼ must render as "1/4").
const FRAC = { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };
function frac(s) {
  let out = String(s);
  for (const [k, v] of Object.entries(FRAC)) out = out.split(k).join(v);
  return out;
}

// Region term pairs + converters (facts; PDF §6 / outlines §C parity).
const REGION_PAIRS = [
  ['Cilantro', 'Coriander leaves', 'Coriander leaves', 'Cilantro / coriander'],
  ['Zucchini', 'Courgette', 'Zucchini', 'Zucchini / courgette'],
  ['Oatmeal', 'Porridge oats', 'Oats (jaee)', 'Rolled oats'],
  ['Yogurt', 'Yoghurt', 'Curd / dahi', 'Plain yogurt'],
  ['Whole-wheat (bread)', 'Wholemeal', 'Whole wheat (atta)', 'Whole-wheat'],
  ['Bell pepper', 'Peppers', 'Capsicum', 'Bell pepper / capsicum'],
  ['Eggplant', 'Aubergine', 'Brinjal', 'Aubergine / brinjal'],
  ['Scallion', 'Spring onion', 'Spring onion', 'Spring onion'],
];
const CONVERTERS = [
  ['g ↔ oz', '÷28.35 · ×0.0353'],
  ['ml ↔ fl oz', '÷29.57 · ×0.0338'],
  ['1 cup', '240 ml'],
  ['1 tbsp', '15 ml'],
  ['1 tsp', '5 ml'],
];

function buildContent() {
  return {
    v: '1.0.1',
    registry: REGISTRY.meta.version,
    verified: REGISTRY.meta.created,
    swaps: REGISTRY.swaps.map((s) => ({
      id: s.id,
      role: s.role,
      category: s.category,
      instead_of: s.instead_of,
      prefer: s.prefer,
      serving_metric: frac(s.serving.metric),
      serving_imperial: frac(s.serving.imperial),
      why: s.why,
      confidence: s.confidence,
    })),
    aliases: REGISTRY.additive_aliases,
    fridge: FRIDGE_IDS,
    region_pairs: REGION_PAIRS,
    converters: CONVERTERS,
    prose: PROSE,
    links: {
      scanner: '/tools/label-scanner/?ref=companion',
      quiz: '/tools/gut-quiz/?ref=companion',
    },
  };
}

module.exports = async function companionContent(req, res) {
  const t0 = Date.now();
  const evt = 'companion.content';

  if (!gateEnabled()) return failClosed(res, 403, evt, t0);
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end();
    telemetry(evt, 405, t0);
    return;
  }

  const secret = process.env.COMPANION_HMAC_SECRET;
  if (!secret || secret.length < 32) return failClosed(res, 403, evt, t0);

  const cookies = parseCookies(req);
  const check = verifyToken(cookies[COOKIE_NAME], secret);
  if (!check.ok) {
    res.statusCode = 401;
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'unauthorized' }));
    telemetry(evt, 401, t0);
    return;
  }

  res.statusCode = 200;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(buildContent()));
  telemetry(evt, 200, t0);
};

module.exports.buildContent = buildContent;
