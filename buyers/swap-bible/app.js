/* Rooted Vitality Co. — buyer companion renderer.
   Loads content from the gated /api/companion-content endpoint only after the
   HMAC cookie exists. Renderer contains NO content data of its own.
   Region/unit state = hash + localStorage (client-side UI state only). */
(function () {
  'use strict';

  var REGION_KEYS = ['US', 'GB', 'IN', 'GLOBAL'];
  var REGION_LABEL = { US: 'US', GB: 'UK-EU', IN: 'IN-CODEX', GLOBAL: 'Global' };
  var state = { region: 'GLOBAL', units: 'both' };
  var data = null;

  var $ = function (sel) { return document.querySelector(sel); };
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- state: hash + localStorage ---------- */
  function loadPrefs() {
    try {
      var saved = JSON.parse(localStorage.getItem('rv_companion_prefs') || '{}');
      if (REGION_KEYS.indexOf(saved.region) >= 0) state.region = saved.region;
      if (['metric', 'imperial', 'both'].indexOf(saved.units) >= 0) state.units = saved.units;
    } catch (e) { /* defaults */ }
    var h = (location.hash || '').replace(/^#/, '');
    h.split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0] === 'region' && REGION_KEYS.indexOf(p[1]) >= 0) state.region = p[1];
      if (p[0] === 'units' && ['metric', 'imperial', 'both'].indexOf(p[1]) >= 0) state.units = p[1];
    });
  }
  function persistPrefs() {
    try { localStorage.setItem('rv_companion_prefs', JSON.stringify(state)); } catch (e) {}
    var hash = '#region=' + state.region + '&units=' + state.units;
    if (location.hash !== hash) history.replaceState(null, '', hash); // pathname never changes
  }

  /* ---------- serving display: verbatim halves, never recomputed ---------- */
  function servingText(s) {
    if (state.units === 'metric') return s.serving_metric;
    if (state.units === 'imperial') return s.serving_imperial;
    return s.serving_metric + ' / ' + s.serving_imperial;
  }

  function scannerLink(label) {
    var a = el('a', { href: data.links.scanner, class: 'scan-link' }, label || 'Verify a label →');
    return a;
  }

  /* ---------- sections ---------- */
  function section(title, lead) {
    var s = el('section', { class: 'cmp-section' });
    s.appendChild(el('h2', null, title));
    if (lead) s.appendChild(el('p', { class: 'lead' }, lead));
    return s;
  }

  function renderMatrix() {
    var s = section('Swap matrix — all 18 swaps',
      'Same registry as the PDF (v1.0.0, last verified ' + data.verified + '). Region chips rename the shelf names only.');
    var t = el('table', { class: 'cmp' });
    var thead = el('thead'); var hr = el('tr');
    ['Code', 'Role', 'Instead of', 'Prefer', 'Serving', 'Confidence', ''].forEach(function (h) {
      hr.appendChild(el('th', null, h));
    });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el('tbody');
    data.swaps.forEach(function (sw) {
      var tr = el('tr');
      tr.appendChild(el('td', null, '')).appendChild(el('span', { class: 'code-pill' }, sw.id));
      var c2 = el('td'); c2.appendChild(el('div', null, sw.role));
      c2.appendChild(el('span', { class: 'conf ' + sw.confidence }, sw.confidence + ' confidence'));
      tr.appendChild(c2);
      tr.appendChild(el('td', null, sw.instead_of[state.region]));
      tr.appendChild(el('td', null, sw.prefer[state.region]));
      tr.appendChild(el('td', null, servingText(sw)));
      tr.appendChild(el('td', null, sw.why));
      var last = el('td'); last.appendChild(scannerLink('Scan →'));
      tr.appendChild(last);
      tb.appendChild(tr);
    });
    t.appendChild(tb); s.appendChild(t);
    return s;
  }

  function renderDecoder() {
    var s = section('Additive decoder — E = INS = US name',
      'All 18 aliases from the registry. Red / Yellow / Green mirrors the scanner’s four-state language.');
    var t = el('table', { class: 'cmp' });
    var thead = el('thead'); var hr = el('tr');
    ['E', 'INS', 'US / common name', 'Canonical code', 'Flag', 'Note'].forEach(function (h) {
      hr.appendChild(el('th', null, h));
    });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el('tbody');
    data.aliases.forEach(function (a) {
      var tr = el('tr');
      tr.appendChild(el('td', null, a.e));
      tr.appendChild(el('td', null, a.ins));
      tr.appendChild(el('td', null, a.us_name));
      tr.appendChild(el('td', null, a.canonical));
      var sev = el('td'); sev.appendChild(el('span', { class: 'sev ' + a.sev }, a.sev === 'bad' ? 'Red' : a.sev === 'warn' ? 'Yellow' : 'Green'));
      tr.appendChild(sev);
      tr.appendChild(el('td', null, a.note));
      var last = el('td'); last.appendChild(scannerLink('Scan →'));
      tr.appendChild(last);
      tb.appendChild(tr);
    });
    t.appendChild(tb); s.appendChild(t);
    return s;
  }

  function renderFridge() {
    var s = section('Fridge Swap Sheet — top 12',
      'Print at 100% scale (black-ink friendly). The full-sheet PDF ships with your purchase.');
    var byId = {};
    data.swaps.forEach(function (sw) { byId[sw.id] = sw; });
    var t = el('table', { class: 'cmp' }); t.id = 'fridge-rows';
    var thead = el('thead'); var hr = el('tr');
    ['Code', 'Instead of', '→', 'Prefer', 'Serving'].forEach(function (h) { hr.appendChild(el('th', null, h)); });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el('tbody');
    data.fridge.forEach(function (id) {
      var sw = byId[id]; if (!sw) return;
      var tr = el('tr');
      tr.appendChild(el('td', null, '')).appendChild(el('span', { class: 'code-pill' }, id));
      tr.appendChild(el('td', null, sw.instead_of[state.region]));
      tr.appendChild(el('td', null, '→'));
      tr.appendChild(el('td', null, sw.prefer[state.region]));
      tr.appendChild(el('td', null, servingText(sw)));
      tb.appendChild(tr);
    });
    t.appendChild(tb); s.appendChild(t);
    return s;
  }

  function renderRegionKey() {
    var s = section('Region & measurement key',
      'One global master PDF — regional names only, no separate country editions. Always read the actual label in front of you.');
    var t = el('table', { class: 'cmp' });
    var thead = el('thead'); var hr = el('tr');
    ['US', 'UK-EU', 'IN-CODEX', 'Global'].forEach(function (h) { hr.appendChild(el('th', null, h)); });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el('tbody');
    data.region_pairs.forEach(function (row) {
      var tr = el('tr');
      row.forEach(function (c) { tr.appendChild(el('td', null, c)); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); s.appendChild(t);
    var note = el('div', { class: 'cmp-note' });
    note.style.marginTop = '12px';
    note.textContent = 'Converters: ' + data.converters.map(function (c) { return c[0] + ' ' + c[1]; }).join(' · ') +
      '. Registry serving strings display exactly as published (dual units, ASCII fractions) — the unit toggle shows or hides halves, it never recalculates them.';
    s.appendChild(note);
    return s;
  }

  function renderBridge() {
    var p = data.prose.bridge;
    var s = section('Label Scanner bridge — verify any product',
      'Deep-links go to the free scanner on rootedvitality.store. Its honest four-state report, including the Incomplete state, is unchanged.');
    var states = [
      ['g', p.state_green, 'No flagged ingredients matched our clean-label database or swap-registry aliases.'],
      ['y', p.state_yellow, 'One or more limit-level ingredients found — see the flagged list for swap ideas.'],
      ['r', p.state_red, 'High-flag ingredients found — check the list and consider a swap above.'],
      ['i', p.state_incomplete, 'Low OCR confidence or truncated text. ' + p.never_false_green + '.'],
    ];
    states.forEach(function (row) {
      var c = el('div', { class: 'state-card ' + row[0] });
      c.appendChild(el('h3', null, row[1]));
      c.appendChild(el('p', null, row[2]));
      c.appendChild(scannerLink('Open the free Label Scanner →'));
      s.appendChild(c);
    });
    var tips = el('div', { class: 'cmp-note' });
    tips.textContent = 'Photo tips: ' + p.flash_tip + ' — ' + p.confirm_edit +
      ' before analyzing. Wrong flag? Use ' + p.report + ' (saved on your device first — nothing is sent without you). ' +
      'Honest scoring: ' + p.score_line;
    s.appendChild(tips);
    return s;
  }

  function renderFaqs() {
    var s = section('FAQs', 'Same answers as rootedvitality.store — the site and this companion never say different things.');
    data.prose.faqs.forEach(function (f) {
      var d = el('div', { class: 'cmp-section' });
      d.style.margin = '16px 0';
      d.appendChild(el('h3', null, f.q));
      var p = el('p', null, f.a); p.style.color = 'var(--muted)'; p.style.fontSize = '.9rem';
      d.appendChild(p);
      s.appendChild(d);
    });
    return s;
  }

  function renderTrust() {
    var pr = data.prose;
    var s = section('Trust & access', null);
    var disc = el('div', { class: 'disclaimer' }, pr.disclaimer);
    s.appendChild(disc);
    var note = el('div', { class: 'cmp-note' });
    note.style.marginTop = '14px';
    note.textContent = pr.refund_line + ' Instant delivery of the PDF via Gumroad. Companion access is tied to your purchase — ' +
      'for a re-send, email ' + pr.support_email + ' with your receipt number. Version v1.0.1 · registry v' +
      data.registry + ' · last verified ' + data.verified + '. USD price; Gumroad is the Merchant of Record and converts to your local currency at checkout.';
    s.appendChild(note);
    return s;
  }

  function renderAll() {
    var body = $('#cmp-body');
    body.textContent = '';
    body.appendChild(renderMatrix());
    body.appendChild(renderDecoder());
    body.appendChild(renderFridge());
    body.appendChild(renderRegionKey());
    body.appendChild(renderBridge());
    body.appendChild(renderFaqs());
    body.appendChild(renderTrust());
    $('#cmp-status').textContent = 'Unlocked on this device for 7 days · Region: ' +
      REGION_LABEL[state.region] + ' · Units: ' + (state.units === 'both' ? 'g/ml + oz/cup' : state.units) +
      ' · All18 swaps · v' + data.v;
  }

  function syncChips() {
    document.querySelectorAll('[data-region]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-region') === state.region));
    });
    document.querySelectorAll('[data-units]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-units') === state.units));
    });
  }

  /* ---------- network ---------- */
  function showGate(msg, isErr) {
    $('#gate-shell').classList.remove('off');
    $('#companion').classList.remove('on');
    var st = $('#gate-status');
    st.textContent = msg || '';
    st.className = 'gate-status' + (isErr ? ' err' : msg ? ' ok' : '');
  }
  function showCompanion() {
    $('#gate-shell').classList.add('off');
    $('#companion').classList.add('on');
    renderAll();
  }

  async function fetchContent() {
    var res = await fetch('/api/companion-content', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 401) return null;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function tryExistingSession() {
    try {
      var d = await fetchContent();
      if (d && d.swaps && d.swaps.length === 18) { data = d; loadPrefs(); syncChips(); persistPrefs(); showCompanion(); return true; }
    } catch (e) { /* fall through to gate */ }
    return false;
  }

  async function redeem(key) {
    var res = await fetch('/api/redeem', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license_key: key }),
      cache: 'no-store',
    });
    if (res.status === 429) throw new Error('Too many attempts — wait a few minutes and try again.');
    if (res.status === 401) throw new Error('That key was not recognized. Check for typos — or email support@rootedvitality.store with your receipt number.');
    if (res.status === 403) throw new Error('Access is temporarily unavailable. Email support@rootedvitality.store with your receipt number and we will help.');
    if (res.status === 400) throw new Error('Keys use letters, numbers, dashes and underscores only.');
    if (!res.ok) throw new Error('Something went wrong (HTTP ' + res.status + '). Please try again.');
    var d = await fetchContent();
    if (!d || !d.swaps) throw new Error('Unlocked, but content failed to load. Please try again.');
    return d;
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadPrefs(); syncChips();

    $('#redeem-form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var btn = $('#unlock-btn'), input = $('#license-key');
      var key = (input.value || '').trim();
      if (key.length < 8) { showGate('Enter the full license key from your Gumroad receipt.', true); return; }
      btn.disabled = true; showGate('Verifying with Gumroad…');
      try {
        data = await redeem(key);
        persistPrefs(); showCompanion();
      } catch (e) {
        showGate(e.message, true);
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelectorAll('[data-region]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.region = b.getAttribute('data-region');
        syncChips(); persistPrefs();
        if (data) renderAll();
      });
    });
    document.querySelectorAll('[data-units]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.units = b.getAttribute('data-units');
        syncChips(); persistPrefs();
        if (data) renderAll();
      });
    });
    $('#print-btn').addEventListener('click', function () { window.print(); });

    // Returning buyer: valid cookie → skip the gate entirely.
    tryExistingSession().then(function (ok) {
      if (!ok) showGate('');
    });
  });
})();
