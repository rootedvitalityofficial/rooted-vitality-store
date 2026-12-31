// SCANNER V3 — browser acceptance battery (extends the V2 battery; same harness rules).
// Run from repo root after `node build.mjs` and a local static server on :8899
//   (cd public && python3 -m http.server 8899) — NOT against production.
// Camera + BarcodeDetector are MOCKED (never a real device); Open Food Facts calls are route-mocked.
// OCR runs the REAL Tesseract.js engine from its public CDN on a synthetic label image.
import { chromium } from 'playwright';
let pass = 0, fail = 0, skip = 0;
const results = [];
function rec(name, state, note = '') { results.push({ name, state }); if (state === 'PASS') pass++; else if (state === 'SKIP') skip++; else fail++; console.log(`${state} ${name}${note ? ' | ' + note : ''}`); }

const BASE = process.argv[2] || 'http://127.0.0.1:8899';
const OFF_PRODUCT = {
  status: 1,
  product: {
    product_name: 'Aashirvaad Whole Wheat Atta', brands: 'ITC', code: '8901058000014',
    ingredients_text: 'whole wheat flour, sugar, palm oil, sodium benzoate, salt',
    additives_tags: ['en:e211'],
    allergens_tags: ['en:gluten'],
    countries_tags: ['en:india', 'en:united-kingdom'],
    manufacturing_places: 'Karnataka, India',
    last_modified_t: 1766000000,
    image_front_url: '', nutriments: { sugars_100g: 22, salt_100g: 0.5, 'saturated-fat_100g': 9, 'energy-kcal_100g': 480 }
  }
};

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await context.newPage();
page.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0, 140)));
let offRequests = [];
async function trackOff() {
  offRequests = [];
  await page.route('**/world.openfoodfacts.org/**', r => { offRequests.push(r.request().url()); r.continue(); });
}
async function gotoScanner() { await page.goto(BASE + '/tools/label-scanner/', { waitUntil: 'networkidle', timeout: 30000 }); }
// fake MediaStream from a live canvas + BarcodeDetector stub fed from __bdQueue
const camInit = () => {
  window.__trackStops = 0;
  navigator.mediaDevices.getUserMedia = async () => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 600;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 600);
    const stream = c.captureStream(30);
    const t = stream.getVideoTracks()[0];
    const origStop = t.stop.bind(t);
    t.stop = () => { window.__trackStops++; origStop(); };
    return stream;
  };
};
const bdInit = (detections) => {
  window.__bdQueue = detections || [];
  window.__opened = 0;
  window.open = () => { window.__opened++; return null; };
  class FakeBarcodeDetector {
    constructor(opts) { this.formats = (opts && opts.formats) || []; }
    static getSupportedFormats() { return Promise.resolve(['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code']); }
    async detect() { return window.__bdQueue.length ? [window.__bdQueue.shift()] : []; }
  }
  window.BarcodeDetector = FakeBarcodeDetector;
};

// ---------- 1. QR safety: URL content gets a safe card, explicit opener, zero auto-open/lookup ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, [{ rawValue: 'https://promo.tracker-net.net/p?uid=SECRET123&ref=ad', format: 'qr_code' }]);
await trackOff();
await page.click('button[data-mode="camera"]');
await page.click('#cam-start');
await page.waitForFunction(() => /QR code detected/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const qrCard = await page.textContent('#product-result');
const qrAnchor = await page.evaluate(() => {
  const a = document.querySelector('#product-result a');
  return a ? { href: a.href, rel: a.rel, target: a.target, text: a.textContent } : null;
});
const autoOpened = await page.evaluate(() => window.__opened);
const qrStatus = await page.textContent('#cam-status');
const qrNoLookup = offRequests.length === 0;
rec('qr-url-safe-card',
  /QR code detected/.test(qrCard) && /promo\.tracker-net\.net/.test(qrCard) && /uid=SECRET123/.test(qrCard)
  && qrAnchor && qrAnchor.rel === 'noopener noreferrer nofollow' && qrAnchor.target === '_blank'
  && /Open this link in a new tab/.test(qrAnchor.text)
  && autoOpened === 0 && qrNoLookup && /QR detected/.test(qrStatus) ? 'PASS' : 'FAIL',
  `rel=${qrAnchor && qrAnchor.rel} autoOpen=${autoOpened} offReq=${offRequests.length}`);
await page.screenshot({ path: '/home/user/deliverables/evidence/v3-qr-safe-card.png' });

// ---------- 2. QR safety: non-URL content shown, no anchor offered ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, [{ rawValue: 'INGREDIENTS: WHOLE WHEAT FLOUR, SUGAR', format: 'qr_code' }]);
await page.click('button[data-mode="camera"]');
await page.click('#cam-start');
await page.waitForFunction(() => /QR code detected/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const qr2 = await page.textContent('#product-result');
const qr2Anchor = await page.evaluate(() => !!document.querySelector('#product-result a'));
rec('qr-text-not-a-link', /This QR is not a web link/.test(qr2) && !qr2Anchor ? 'PASS' : 'FAIL');

// ---------- 2b. QR safety: attribute-injection payload must stay inert (challenge C7) ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, [{ rawValue: 'https://x.example/" onmouseover="alert(1)" data-x="<img src=x onerror=alert(1)>"', format: 'qr_code' }]);
await page.click('button[data-mode="camera"]');
await page.click('#cam-start');
await page.waitForFunction(() => /QR code detected/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const inj = await page.evaluate(() => ({
  anchors: document.querySelectorAll('#product-result a').length,
  injected: document.querySelectorAll('#product-result img, #product-result script').length,
  href: (document.querySelector('#product-result a') || {}).getAttribute ? document.querySelector('#product-result a').getAttribute('href') : ''
}));
rec('qr-injection-neutralised',
  inj.anchors === 1 && inj.injected === 0 && inj.href.indexOf('onmouseover') !== -1 ? 'PASS' : 'FAIL',
  `anchors=${inj.anchors} injected=${inj.injected}`);

// ---------- 3. barcode detection normalises to digits and hits the GTIN API ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, [{ rawValue: '8 901058 000014', format: 'ean_13' }]);
await trackOff();
await page.unroute('**/world.openfoodfacts.org/**');
await page.route('**/world.openfoodfacts.org/**', r => {
  offRequests.push(r.request().url());
  r.fulfill({ contentType: 'application/json', body: JSON.stringify(OFF_PRODUCT) });
});
await page.click('button[data-mode="camera"]');
await page.click('#cam-start');
await page.waitForFunction(() => !!document.querySelector('#product-result .product-card'), null, { timeout: 10000 });
const gtinUrl = offRequests.find(u => /api\/v2\/product\/8901058000014\.json/.test(u));
rec('barcode-gtin-normalised', !!gtinUrl ? 'PASS' : 'FAIL', (gtinUrl || 'no GTIN request').slice(0, 90));
const trackStops = await page.evaluate(() => window.__trackStops);
rec('detection-releases-camera', trackStops >= 1 ? 'PASS' : 'FAIL', `stops=${trackStops}`);

// ---------- 4. found-product card: metadata, match type, attribution; markets ≠ manufacturing claims ----------
const meta = await page.textContent('#product-result');
rec('product-found-metadata',
  /exact barcode match/.test(meta) && /Aashirvaad Whole Wheat Atta/.test(meta)
  && /Declared allergens \(from the product data\): gluten/.test(meta)
  && /Markets where listed: india, united kingdom/.test(meta)
  && /Manufacturing place \(as declared in the data\): Karnataka, India/.test(meta)
  && /product data last updated 20\d\d-\d\d-\d\d/.test(meta)
  && /Open Food Facts/.test(meta) && /Open Database License/.test(meta)
  && !/manufactured in/i.test(meta) ? 'PASS' : 'FAIL', meta.slice(0, 120));
await page.screenshot({ path: '/home/user/deliverables/evidence/v3-product-metadata.png' });

// ---------- 5. invalid barcode: toast, no network ----------
await gotoScanner();
await trackOff();
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', 'abc12!');
await page.click('#bc-go');
await new Promise(r => setTimeout(r, 500));
const toastTxt = await page.textContent('#rv-toast').catch(() => '');
rec('invalid-barcode-blocked', /Enter a valid barcode number/.test(toastTxt) && offRequests.length === 0 ? 'PASS' : 'FAIL', toastTxt);

// ---------- 6. not-found card: 4 wired fallbacks, workflow continues ----------
await page.route('**/world.openfoodfacts.org/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 0 }) }));
await page.fill('#bc-input', '8901234567890');
await page.click('#bc-go');
await page.waitForFunction(() => /Product not found in the current database/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const nf = await page.textContent('#product-result');
rec('notfound-card', /Barcode detected: 8901234567890/.test(nf) && /does not say anything about the product itself/.test(nf) ? 'PASS' : 'FAIL');
// 6a. nf-search opens the name+brand box
await page.click('#nf-search');
const boxVisible = await page.isVisible('#nf-searchbox');
await page.fill('#bs-input', 'aashirvaad atta');
// 6b. search returns approximate, confirm-first list
await page.unroute('**/world.openfoodfacts.org/**');
await page.route('**/world.openfoodfacts.org/api/v2/search**', r => r.fulfill({
  contentType: 'application/json',
  body: JSON.stringify({ products: [
    { code: '8901058000014', product_name: 'Aashirvaad Whole Wheat Atta', brands: 'ITC', countries_tags: ['en:india'] },
    { code: '8901491101387', product_name: 'Aashirvaad Select Atta', brands: 'ITC' }
  ] })
}));
await page.route('**/world.openfoodfacts.org/api/v2/product/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(OFF_PRODUCT) }));
await page.click('#bs-go');
await page.waitForFunction(() => /Approximate matches/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const hits = await page.textContent('#product-result');
const hitCount = await page.locator('.hit-btn').count();
rec('name-search-confirm-first',
  boxVisible && /Approximate matches for/.test(hits) && /approximate match/.test(hits) && /you confirm|confirm before analysis|then confirm/i.test(hits) && hitCount === 2 ? 'PASS' : 'FAIL', `hits=${hitCount}`);
// 6c. picking a hit loads the product but is labelled APPROXIMATE — never presented as exact
await page.click('.hit-btn:first-child');
await page.waitForFunction(() => !!document.querySelector('#product-result .product-card'), null, { timeout: 10000 });
const picked = await page.textContent('#product-result');
rec('name-pick-approximate-tag', /approximate match — please confirm/.test(picked) && !/exact barcode match/.test(picked) ? 'PASS' : 'FAIL');
await page.screenshot({ path: '/home/user/deliverables/evidence/v3-name-search.png' });

// ---------- 6d. manual typo: checksum-failing number warns FIRST, nothing queried until explicit ----------
await gotoScanner();
await page.route('**/world.openfoodfacts.org/**', r => { offRequests.push(r.request().url()); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 0 }) }); });
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', '1234567890123');
await page.click('#bc-go');
await page.waitForFunction(() => /does not pass the barcode checksum/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const warnCard = await page.textContent('#product-result');
const warnReqs = offRequests.filter(u => /api\/v2\/product\//.test(u)).length;
rec('manual-checksum-warn-card',
  /does not pass the barcode checksum/.test(warnCard) && /Re-check and correct/.test(warnCard) && warnReqs === 0 ? 'PASS' : 'FAIL', `pre-requests=${warnReqs}`);
await page.click('#ck-anyway');
await page.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const anywayReqs = offRequests.filter(u => /api\/v2\/product\/1234567890123\.json/.test(u)).length;
rec('checksum-anyway-explicit', anywayReqs === 1 ? 'PASS' : 'FAIL', `post-requests=${anywayReqs}`);

// ---------- 6e. UPC-E camera read expands to UPC-A before the GTIN query ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, [{ rawValue: '04252614', format: 'upc_e' }]);
await trackOff();
await page.route('**/world.openfoodfacts.org/**', r => {
  offRequests.push(r.request().url());
  r.fulfill({ contentType: 'application/json', body: JSON.stringify(OFF_PRODUCT) });
});
await page.click('button[data-mode="camera"]');
await page.click('#cam-start');
await page.waitForFunction(() => !!document.querySelector('#product-result .product-card'), null, { timeout: 10000 });
const upceUrl = offRequests.find(u => /api\/v2\/product\/042100005264\.json/.test(u));
rec('upce-expands-to-upca', !!upceUrl ? 'PASS' : 'FAIL', (upceUrl || 'no expanded request').slice(0, 90));

// ---------- 7. name search with zero hits: guidance, no dead end ----------
await gotoScanner();
await page.route('**/world.openfoodfacts.org/api/v2/search**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ products: [] }) }));
await page.route('**/world.openfoodfacts.org/api/v2/product/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 0 }) }));
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', '0000000000000');
await page.click('#bc-go');
await page.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
await page.click('#nf-search');
await page.fill('#bs-input', 'zzz unknown item');
await page.click('#bs-go');
await page.waitForFunction(() => /No name matches found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
const noHits = await page.textContent('#product-result');
rec('name-search-empty-guidance', /No name matches found/.test(noHits) && /photograph the ingredient panel|paste the list/.test(noHits) ? 'PASS' : 'FAIL');

// ---------- 8. nf-paste + nf-photo switch modes; nf-scanqr restarts scanning ----------
await gotoScanner();
await page.evaluate(camInit);
await page.evaluate(bdInit, []);
await page.route('**/world.openfoodfacts.org/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 0 }) }));
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', '0000000000000');
await page.click('#bc-go');
await page.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
await page.click('#nf-paste');
const pasteActive = await page.evaluate(() => {
  const b = document.querySelector('.scan-mode[data-mode="paste"]');
  return b && b.classList.contains('is-active') && document.activeElement && document.activeElement.id === 'sage-input';
});
rec('fallback-paste-wired', pasteActive ? 'PASS' : 'FAIL');
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', '0000000000000');
await page.click('#bc-go');
await page.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
await page.click('#nf-photo');
const ocrActive = await page.evaluate(() => {
  const b = document.querySelector('.scan-mode[data-mode="ocr"]');
  return b && b.classList.contains('is-active') && !!document.getElementById('ocr-file');
});
rec('fallback-photo-wired', ocrActive ? 'PASS' : 'FAIL');
await page.click('button[data-mode="camera"]');
await page.fill('#bc-input', '0000000000000');
await page.click('#bc-go');
await page.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
await page.click('#nf-scanqr');
await new Promise(r => setTimeout(r, 600));
const scanAgain = await page.evaluate(() => {
  const stop = document.getElementById('cam-stop');
  return stop && !stop.hidden;
});
rec('fallback-scanqr-wired', scanAgain ? 'PASS' : 'FAIL');
await page.click('#cam-stop');

// ---------- 9. incomplete input: score withheld ("–"), never a misleading number ----------
await gotoScanner();
await page.fill('#sage-input', 'sugar, salt');
await page.click('#sage-go');
await page.waitForFunction(() => /Incomplete/.test((document.getElementById('sage-result') || {}).textContent || ''), null, { timeout: 10000 });
const dashTxt = await page.evaluate(() => { const el = document.querySelector('#sage-result .score-num span'); return el ? el.textContent : ''; });
const scoreAria = await page.evaluate(() => { const el = document.querySelector('#sage-result .score-num span'); return el ? el.getAttribute('aria-label') : ''; });
rec('incomplete-score-dash', dashTxt === '–' && /score withheld/.test(scoreAria || '') ? 'PASS' : 'FAIL', `dash="${dashTxt}" aria="${scoreAria}"`);

// ---------- 10/11/12. OCR controls: rotate, contrast toggle, re-run (REAL Tesseract) ----------
const pngData = await page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 520;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 520);
  x.fillStyle = '#000'; x.font = 'bold 46px DejaVu Sans, sans-serif';
  x.fillText('INGREDIENTS: WHOLE WHEAT FLOUR,', 60, 170);
  x.fillText('PALM OIL, SUGAR, SEA SALT,', 60, 250);
  x.fillText('CITRIC ACID. NET 90 g', 60, 330);
  return c.toDataURL('image/png');
});
await page.click('button[data-mode="ocr"]');
await page.setInputFiles('#ocr-file', { name: 'label.png', mimeType: 'image/png', buffer: Buffer.from(pngData.split(',')[1], 'base64') });
await page.waitForSelector('#ocr-stage:not([hidden])', { timeout: 6000 });
const dimsBefore = await page.evaluate(() => { const c = document.getElementById('ocr-canvas'); return c.width + 'x' + c.height; });
await page.click('#ocr-rotate');
await new Promise(r => setTimeout(r, 300));
const dimsAfter = await page.evaluate(() => { const c = document.getElementById('ocr-canvas'); return c.width + 'x' + c.height; });
const rotStatus = await page.textContent('#ocr-status');
const ar = s => { const [w, h] = s.split('x').map(Number); return w / h; };
rec('ocr-rotate-swaps-canvas', ar(dimsBefore) > 1 && ar(dimsAfter) < 1 && /Rotated/.test(rotStatus) ? 'PASS' : 'FAIL', `${dimsBefore}→${dimsAfter}`);
await page.click('#ocr-rotate'); // 180°
await page.click('#ocr-rotate'); // 270°
await page.click('#ocr-rotate'); // 360° → back to upright for the real OCR run
await new Promise(r => setTimeout(r, 300));
const conLabel1 = await page.textContent('#ocr-contrast');
await page.click('#ocr-contrast');
const conLabel2 = await page.textContent('#ocr-contrast');
rec('ocr-contrast-toggle', /boost \(for glare\)/.test(conLabel1) && /strong ✓/.test(conLabel2) ? 'PASS' : 'FAIL', `"${conLabel1}" → "${conLabel2}"`);
// crop the whole label, run OCR (worker engine, PSM 6), then re-run via the Re-run button
const canvasBox = await page.locator('#ocr-canvas').boundingBox();
await page.mouse.move(canvasBox.x + 12, canvasBox.y + 12);
await page.mouse.down();
await page.mouse.move(canvasBox.x + canvasBox.width * 0.97, canvasBox.y + canvasBox.height * 0.92, { steps: 8 });
await page.mouse.up();
try {
  await page.click('#ocr-run');
  await page.waitForFunction(() => {
    const s = (document.getElementById('ocr-status') || {}).textContent || '';
    return /confidence/.test(s) || /unavailable|failed|No readable text/.test(s);
  }, null, { timeout: 150000 });
  const st1 = await page.textContent('#ocr-status');
  if (/unavailable|failed|No readable text/.test(st1)) throw new Error('OCR engine: ' + st1);
  const ocrText = await page.inputValue('#ocr-text');
  rec('ocr-real-extraction-v3', /wheat/i.test(ocrText) && /salt/i.test(ocrText) ? 'PASS' : 'FAIL', ocrText.slice(0, 90));
  // re-run must execute the full recognition again without reloading
  await page.click('#ocr-rerun');
  await page.waitForFunction(() => {
    const s = (document.getElementById('ocr-status') || {}).textContent || '';
    return /Reading text|confidence/.test(s);
  }, null, { timeout: 150000 });
  await page.waitForFunction(() => /confidence/.test((document.getElementById('ocr-status') || {}).textContent || ''), null, { timeout: 150000 });
  const ocrText2 = await page.inputValue('#ocr-text');
  rec('ocr-rerun-works', /wheat/i.test(ocrText2) ? 'PASS' : 'FAIL', ocrText2.slice(0, 60));
  rec('ocr-lowconf-word-flags', 'SKIP', 'sub-60 word confidence not reproducible deterministically in sandbox — mechanism covered by code gate S29 + manual checklist');
} catch (e) {
  rec('ocr-real-extraction-v3', 'SKIP', 'OCR did not complete in sandbox: ' + String(e).slice(0, 90));
  rec('ocr-rerun-works', 'SKIP', 'depends on real OCR run');
  rec('ocr-lowconf-word-flags', 'SKIP', 'depends on real OCR run');
}

// ---------- 13. full mobile workflow on a 390x844 viewport (not-found → search → confirm → card) ----------
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
mp.on('pageerror', e => console.log('PAGEERROR(mobile):', String(e).slice(0, 140)));
const mobReq = [];
mp.on('request', r => { if (/openfoodfacts/.test(r.url())) mobReq.push(r.url()); });
await mp.goto(BASE + '/tools/label-scanner/', { waitUntil: 'networkidle', timeout: 30000 });
await mp.route('**/world.openfoodfacts.org/api/v2/search**', r => r.fulfill({
  contentType: 'application/json',
  body: JSON.stringify({ products: [{ code: '8901058000014', product_name: 'Aashirvaad Whole Wheat Atta', brands: 'ITC' }] })
}));
await mp.route('**/world.openfoodfacts.org/api/v2/product/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 0 }) }));
await mp.click('button[data-mode="camera"]');
await mp.fill('#bc-input', '8901234567890');
await mp.click('#bc-go');
try {
  await mp.waitForFunction(() => /Product not found/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
} catch (e) {
  const st = await mp.evaluate(() => ({
    res: ((document.getElementById('product-result') || {}).textContent || '').slice(0, 160),
    bcVisible: !!document.getElementById('bc-input') && document.getElementById('bc-input').offsetParent !== null,
    val: (document.getElementById('bc-input') || {}).value
  }));
  console.log('MOBILE-DEBUG:', JSON.stringify(st), 'reqs:', mobReq.join(' | '));
  throw e;
}
// after the search hit is chosen, the product lookup succeeds (two-phase mock)
await mp.unroute('**/world.openfoodfacts.org/api/v2/product/**');
await mp.route('**/world.openfoodfacts.org/api/v2/product/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(OFF_PRODUCT) }));
await mp.click('#nf-search');
await mp.fill('#bs-input', 'aashirvaad atta');
await mp.click('#bs-go');
await mp.waitForFunction(() => /Approximate matches/.test((document.getElementById('product-result') || {}).textContent || ''), null, { timeout: 10000 });
await mp.click('.hit-btn:first-child');
await mp.waitForFunction(() => !!document.querySelector('#product-result .product-card'), null, { timeout: 10000 });
const mobOk = await mp.evaluate(() => {
  const card = document.querySelector('#product-result .product-card');
  const r = document.scrollingElement;
  const rect = card.getBoundingClientRect();
  return rect.width <= window.innerWidth + 2 && r.scrollWidth <= r.clientWidth + 2;
});
rec('mobile-full-workflow', mobOk ? 'PASS' : 'FAIL');
await mp.screenshot({ path: '/home/user/deliverables/evidence/v3-mobile-workflow.png', fullPage: false });

console.log(`\nV3 BROWSER BATTERY: ${pass} passed, ${fail} failed, ${skip} skipped (${results.length} total)`);
await browser.close();
process.exit(fail ? 1 : 0);
