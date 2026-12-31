/* ============================================================
   Rooted Vitality Co. — tools.js
   Ingredient Label Scanner · Gut Trigger Quiz · Bloating Timer
   All processing is 100% client-side. No personal health data
   leaves the browser. This is an educational heuristic tool, not
   a medical device or diagnostic. See disclaimers in the UI.
   ============================================================ */
(function(){
  "use strict";

  /*SCAN_CORE_START — pure scan core: no DOM here. Unit-tested in node via api/_tests/gate.test.mjs */
  /* ---------------- Ingredient knowledge base ---------------- */
  // sev: "bad" | "warn" | "ok"   (ok = clean / preferred)
  const DB = [
    // Industrial / seed oils
    ["soybean oil","bad","Industrial seed oil linked to omega-6 overload."],
    ["canola oil","bad","Refined seed oil; easy to overconsume."],
    ["rapeseed oil","bad","Refined seed oil."],
    ["sunflower oil","bad","High-linoleic seed oil when refined."],
    ["safflower oil","bad","Refined seed oil."],
    ["corn oil","bad","Refined seed oil."],
    ["cottonseed oil","bad","Refined seed oil, often heavily processed."],
    ["grapeseed oil","bad","Refined seed oil."],
    ["rice bran oil","bad","Refined seed oil."],
    ["palm kernel oil","bad","Saturated, highly processed fat."],
    ["palm oil","warn","Saturated fat; watch total intake."],
    ["partially hydrogenated","bad","Source of artificial trans fat."],
    // Preferred fats (ok)
    ["olive oil","ok","Extra-virgin olive oil is a preferred fat."],
    ["avocado oil","ok","A stable, gut-friendly fat."],
    ["coconut oil","ok","Use in moderation."],
    ["cocoa butter","ok","Preferred fat source."],
    // Added sugars
    ["high fructose corn syrup","bad","Concentrated added sugar."],
    ["corn syrup","bad","Added sugar."],
    ["fructose","bad","Added fruit sugar when isolated."],
    ["dextrose","bad","Added sugar (glucose)."],
    ["maltose","bad","Added sugar."],
    ["glucose syrup","bad","Added sugar."],
    ["maltodextrin","bad","Fast-absorbing starch; spikes blood sugar."],
    ["cane sugar","bad","Added sugar."],
    ["sucrose","bad","Table sugar (added)."],
    ["brown rice syrup","bad","Added sweetener, arsenic-risk concern."],
    ["agave nectar","bad","High in fructose."],
    ["evaporated cane juice","bad","Added sugar by another name."],
    // Artificial sweeteners
    ["aspartame","bad","Artificial sweetener; avoid if sensitive."],
    ["sucralose","bad","Artificial sweetener; may alter gut flora."],
    ["saccharin","bad","Artificial sweetener."],
    ["acesulfame","bad","Artificial sweetener (acesulfame K)."],
    ["acesulfame potassium","bad","Artificial sweetener."],
    ["neotame","bad","Artificial sweetener."],
    ["advantame","bad","Artificial sweetener."],
    // Flavour / enhancers
    ["monosodium glutamate","bad","MSG flavour enhancer."],
    ["msg","bad","MSG flavour enhancer."],
    ["natural flavour","warn","Vague; can hide sugars/oils."],
    ["artificial flavour","bad","Synthetic flavouring."],
    ["artificial color","bad","Synthetic dye."],
    ["red 40","bad","Synthetic dye."],
    ["yellow 5","bad","Synthetic dye."],
    ["yellow 6","bad","Synthetic dye."],
    ["blue 1","bad","Synthetic dye."],
    ["caramel color","warn","Often derived from processed sugars."],
    ["titanium dioxide","warn","Whitening agent; minimising is wise."],
    // Preservatives
    ["bha","bad","Preservative; avoid high intake."],
    ["bht","bad","Preservative; avoid high intake."],
    ["tbhq","bad","Preservative in processed oils."],
    ["tert-butylhydroquinone","bad","Preservative in processed oils."],
    ["sodium benzoate","warn","Preservative; mild concern."],
    ["potassium sorbate","warn","Preservative; mild concern."],
    ["sodium nitrite","bad","Cured-meat preservative."],
    ["sodium nitrate","bad","Cured-meat preservative."],
    // Emulsifiers / gums
    ["carrageenan","bad","Emulsifier linked to gut irritation."],
    ["polysorbate 80","bad","Emulsifier; may disrupt gut barrier."],
    ["carboxymethyl cellulose","bad","Emulsifier (CMC)."],
    ["sodium cmc","bad","Emulsifier (CMC)."],
    ["guar gum","warn","Generally mild emulsifier."],
    ["xanthan gum","warn","Generally mild emulsifier."],
    ["locust bean gum","warn","Generally mild emulsifier."],
    ["gellan gum","warn","Generally mild emulsifier."],
    ["soy lecithin","warn","Emulsifier; usually mild."],
    ["sunflower lecithin","warn","Emulsifier; usually mild."],
    // Gut-friendly positives
    ["psyllium","ok","Soluble fibre that supports regularity."],
    ["inulin","ok","Prebiotic fibre (start small)."],
    ["chia","ok","Omega-3 + fibre."],
    ["flaxseed","ok","Omega-3 + fibre."],
    ["apple cider vinegar","ok","May support glycemic response."],
    ["spirulina","ok","Nutrient-dense algae."],
    ["probiotic","ok","Live cultures support the gut."],
    ["fibre","ok","Dietary fibre is gut-friendly."],
    ["fiber","ok","Dietary fibre is gut-friendly."],
    /* --- v1.1 common-ingredient additions (2026-12-30) ---
       Sources: FSSAI LABeller / Food Safety and Standards (Food Products Standards & Food Additives)
       Regulations ingredient nomenclature; FDA CFR Title 21 ingredient lists; WHO Guideline:
       Sugars intake for adults and children (2015) for added-sugar framing; Codex Alimentarius
       commodity names. Neutral educational descriptions only — a recognised ingredient is not
       automatically healthy, and an unknown ingredient is not automatically harmful.
       Each entry reviewed by RV Agent on 2026-12-30; re-review due with DB v1.2. */
    ["water","ok","Water used in the product; carries no reference flag."],
    ["salt","ok","Table salt; exact sodium content shows on the nutrition panel."],
    ["sea salt","ok","Mineral salt; nutritionally similar to table salt."],
    ["black salt","ok","Kala namak; a mineral salt used in Indian snacks."],
    ["sugar","warn","Added sugar; WHO guidance advises limiting free sugars intake."],
    ["brown sugar","warn","Added sugar; nutritionally similar to white sugar."],
    ["jaggery","warn","Traditional cane sugar; still counts toward added-sugar intake."],
    ["honey","warn","Natural syrup; still counts toward added-sugar intake in guidance."],
    ["wheat flour","ok","Milled wheat; the base flour for most baked goods."],
    ["whole wheat flour","ok","Whole-grain wheat flour; retains the bran and germ."],
    ["maida","warn","Refined wheat flour; the fibre-rich bran and germ are removed in milling."],
    ["rice","ok","Milled rice; a staple grain."],
    ["brown rice","ok","Whole-grain rice; retains the bran layer."],
    ["rice flour","ok","Flour milled from rice; naturally gluten-free grain."],
    ["oats","ok","Whole-grain oats; a source of soluble fibre."],
    ["rolled oats","ok","Steamed and flattened whole oats."],
    ["millet","ok","Small-seeded grain; commonly pearl millet (bajra)."],
    ["sorghum","ok","Whole grain; commonly called jowar."],
    ["finger millet","ok","Whole grain; commonly called ragi."],
    ["quinoa","ok","Pseudocereal grain; cooked and used like a grain."],
    ["buckwheat","ok","Pseudocereal grain; despite the name it is not related to wheat."],
    ["milk","ok","Dairy base; contains lactose and milk proteins."],
    ["milk powder","ok","Dehydrated milk solids."],
    ["butter","ok","Dairy fat; saturated fat appears on the nutrition panel."],
    ["ghee","ok","Clarified butter fat; saturated fat appears on the nutrition panel."],
    ["egg","ok","Whole egg; a major allergen declared on labels."],
    ["lentils","ok","Pulses; a plant source of protein and fibre."],
    ["chana dal","ok","Split chickpea lentil; a pulse."],
    ["toor dal","ok","Split pigeon peas; a pulse."],
    ["moong dal","ok","Split mung beans; a pulse."],
    ["urad dal","ok","Split black gram; a pulse."],
    ["chickpea flour","ok","Ground chickpeas; also called besan or gram flour."],
    ["besan","ok","Ground chickpeas; also called chickpea or gram flour."],
    ["peanut","ok","Legume; a major allergen declared on labels."],
    ["almond","ok","Tree nut; an allergen declared on labels."],
    ["almonds","ok","Tree nut; an allergen declared on labels."],
    ["cashew","ok","Tree nut; an allergen declared on labels."],
    ["cashews","ok","Tree nut; an allergen declared on labels."],
    ["sesame","ok","Seed; an allergen declared on labels."],
    ["tahini","ok","Sesame seed paste."],
    ["mustard","ok","Spice and condiment; declared as an allergen on some labels."],
    ["turmeric","ok","Spice; gives curries their yellow colour."],
    ["cumin","ok","Spice; earthy flavour."],
    ["coriander","ok","Spice or herb; seed and leaf are both used."],
    ["red chilli","ok","Spice; the heat source in many blends."],
    ["chilli","ok","Spice; the heat source in many blends."],
    ["chili","ok","Spice; the heat source in many blends."],
    ["black pepper","ok","Spice; pungent seasoning."],
    ["cinnamon","ok","Spice; warm aroma."],
    ["cardamom","ok","Spice; aromatic."],
    ["clove","ok","Spice; aromatic."],
    ["ginger","ok","Rhizome spice; used fresh, dried, or as powder."],
    ["garlic","ok","Bulb seasoning; often dried as powder."],
    ["onion","ok","Bulb vegetable; often dried as powder."],
    ["tomato","ok","Fruit used as a vegetable; often concentrated into paste."],
    ["potato","ok","Tuber; a starch base for many snacks."],
    ["spinach","ok","Leafy green vegetable."],
    ["banana","ok","Fruit; often dried into chips or powder."],
    ["apple","ok","Fresh fruit; contributes natural sugars and fibre."],
    ["mango","ok","Fruit; often dried into powder (amchur)."],
    ["tamarind","ok","Sour fruit pulp used as an acidulant."],
    ["coconut","ok","Tree nut declared in some regions; oil, milk, and solids are all used."],
    ["vinegar","ok","Fermented acidulant."],
    ["citric acid","ok","Acidulant; occurs in citrus and is made by fermentation."],
    ["lactic acid","ok","Acidulant; produced by fermentation."],
    ["baking powder","ok","Leavening; raises baked goods."],
    ["baking soda","ok","Leavening; raises baked goods."],
    ["yeast","ok","Leavening; ferments dough."],
    ["vanilla","ok","Flavouring from vanilla pods."],
    ["coffee","ok","Seed brew; contains caffeine."],
    ["tea","ok","Leaf brew; contains caffeine."],
    ["cocoa","ok","Seed solids; the bitter base of chocolate."],
    ["tapioca","ok","Cassava starch."],
    ["corn starch","ok","Maize starch; a thickener."],
    ["cornflour","ok","Maize starch; a thickener (UK and India naming)."],
    ["agar","ok","Seaweed gelling agent."]
  ];

  /* ---------------- Sage Scanner ---------------- */
  /* ---- swap_registry cache (Phase 2): localStorage → network, per SSOT §5/§6 ---- */
    let REG = null;
    const REG_DEFAULT_W = { bad: 30, warn: 12, ok: 0 }; // mirrors swap_registry.json scoring.weights
    async function loadRegistry(){
      try{
        const raw = localStorage.getItem("rv_swap_registry");
        if(raw){
          const c = JSON.parse(raw);
          if(c && c.data && c.data.swaps && (Date.now() - (c.t||0) < 7*24*3600*1000)){ REG = c.data; return REG; }
        }
      }catch(e){}
      try{
        const r = await fetch("/assets/data/swap_registry.json", {cache:"force-cache"});
        if(!r.ok) throw new Error("registry http "+r.status);
        const data = await r.json();
        if(data && data.swaps) REG = data;
        try{ localStorage.setItem("rv_swap_registry", JSON.stringify({t:Date.now(), data})); }catch(e){}
      }catch(e){ /* keep REG null → default weights still mirror the registry */ }
      return REG;
    }
    function regWeights(){
      if(REG && REG.scoring && REG.scoring.weights) return REG.scoring.weights;
      return REG_DEFAULT_W;
    }
    function regMult(key, fallback){
      if(REG && REG.scoring && REG.scoring.multipliers && REG.scoring.multipliers[key]) return REG.scoring.multipliers[key];
      return fallback;
    }
    /* alias index: "e211" / "ins 211" / "sodium benzoate" → ADD_* canonical + sev (whole-word matched, never substring) */
    function aliasHits(text){
      const out = [];
      if(!REG || !REG.additive_aliases) return out;
      REG.additive_aliases.forEach(a=>{
        const keys = [a.e, a.ins, a.us_name].filter(Boolean).map(k=>String(k).toLowerCase());
        if(keys.some(k=>matchesTerm(text,k))){
          out.push({ name: a.us_name, sev: a.sev || "warn", note: a.note || ("Alias " + (a.e||a.ins||"") + " → " + a.canonical), canonical: a.canonical, src: "alias" });
        }
      });
      return out;
    }
    function setReg(r){ REG = r; } /* test hook (node unit tests) */
    /* ---- honest term matching: whole-word/whole-phrase only ---- */
    function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    function matchesTerm(hay, name){
      const n = String(name||"").toLowerCase().trim();
      if(!hay || n.length < 2) return false;
      return new RegExp("(^|[^a-z0-9])" + escRe(n) + "([^a-z0-9]|$)", "i").test(String(hay));
    }
    /* ---- ingredient term segmentation + recognition coverage ---- */
    function splitTerms(text){
      /* keep parenthetical content: "(contains maltodextrin)" must still be scannable;
         hyphenated compounds normalised to spaces so "high-fructose" matches "high fructose" */
      return (text||"").split(/[,;\u2022\n\r]+/).map(s=>s.replace(/[-\u2010\u2011\u2013\u2014]/g," ").replace(/\s+/g," ").trim()).filter(s=>s.length>1);
    }
    /* completeness gate — never a false Green (SSOT §6 4-state rule) */
    function completenessIssue(raw, mode, ocrConf){
      const t = (raw||"").trim();
      if(mode === "ocr"){
        if(ocrConf != null && ocrConf < 70) return "OCR confidence " + Math.round(ocrConf) + "% is too low to verify the ingredient list.";
        if(t.length < 40) return "OCR captured too little text to verify the full ingredient list.";
      }
      if(t.length < 15) return "Text is too short to verify — paste or scan the complete ingredient list.";
      if(/(\.\.\.|…|,\s*)$/.test(t)) return "Ingredient text looks truncated — confirm the missing tail in the edit box.";
      return null;
    }
    const STATE4 = {
      green:     { cls:"ok",     verdict:"Green — No known flags matched our database" },
      yellow:    { cls:"warn",   verdict:"Yellow — Flagged / Swap Suggested" },
      red:       { cls:"bad",    verdict:"Red — Avoid / High-Flag" },
      incomplete:{ cls:"manual", verdict:"Incomplete / Manual Check Required" }
    };
    /* ---- shared scoring (reused for pasted labels AND scanned products) ---- */
    /* Score = 100 - min(100, sum(w_i * m_i)) per SSOT, + mandatory confidence check.
       HONESTY RULE (v2): a Green result additionally requires EVERY listed ingredient
       to be recognized by the database/registry. Absence of a match is never proof of
       safety — unrecognized terms always cap the result at Yellow. */
    function analyzeText(raw, mode, ocrConf){
      mode = mode || "paste";
      const text = (raw||"");
      const terms = splitTerms(text);
      const found = [];
      const unknown = [];
      const seen = {};
      const aliasList = (REG && REG.additive_aliases) ? REG.additive_aliases : [];
      terms.forEach(term=>{
        /* identity-merge: DB and registry aliases can describe the SAME additive
           (e.g. "sodium benzoate" in DB and as alias E211). One listed ingredient
           must never be counted twice, and the DB entry (authoritative sev/note,
           no unverified-alias multiplier) wins. */
        const termMap = {};
        const identsOf = f => {
          const ids = [];
          if(f.src === "alias"){ if(f.name) ids.push(f.name.toLowerCase()); if(f.canonical) ids.push(String(f.canonical).toLowerCase()); }
          else ids.push(f.name.toLowerCase());
          return ids;
        };
        const register = f => { identsOf(f).forEach(id => { termMap[id] = f; }); };
        DB.forEach(([name,sev,note])=>{
          if(matchesTerm(term,name)){
            const hit = { name, sev, note, src:"db", term };
            if(!termMap[name.toLowerCase()]) register(hit);
          }
        });
        aliasList.forEach(a=>{
          const keys = [a.e, a.ins, a.us_name].filter(Boolean).map(k=>String(k).toLowerCase());
          if(keys.some(k=>matchesTerm(term,k))){
            const hit = { name: a.us_name, sev: a.sev || "warn", note: a.note || ("Alias " + (a.e||a.ins||"") + " → " + a.canonical), canonical: a.canonical, src:"alias", term };
            if(!identsOf(hit).some(id => termMap[id])) register(hit);
          }
        });
        let merged = Object.values(termMap);
        /* longest-match-wins inside one term: "high fructose corn syrup" subsumes generic
           "fructose"/"corn syrup", so one listed ingredient is never counted twice.
           Parenthetical flags (e.g. "(contains maltodextrin)") are caught because the
           parenthetical content stays part of the term. */
        merged.sort((a,b)=> b.name.length - a.name.length);
        const accepted = merged.filter(h => !merged.some(o => o !== h && o.name.length > h.name.length && matchesTerm(o.name, h.name)));
        if(accepted.length === 0){ unknown.push(term); return; }
        accepted.forEach(f=>{
          /* global dedupe: also collapse across terms (e.g. "sodium benzoate, e211") */
          const ids = identsOf(f);
          if(ids.some(id => seen[id])) return;
          ids.forEach(id => { seen[id] = 1; });
          found.push(f);
        });
      });
      const W = regWeights();
      let penalty = 0;
      found.forEach(f=>{
        const w = f.sev === "bad" ? (W.bad||30) : f.sev === "warn" ? (W.warn||12) : 0;
        const m = f.src === "alias" ? regMult("unverified_alias", 1.2) : 1;
        penalty += w * m;
      });
      const issue = completenessIssue(text, mode, ocrConf);
      if(issue) penalty *= regMult("truncated_text", 1.5);
      let score = Math.max(0, Math.round(100 - Math.min(100, penalty)));
      if(unknown.length > 0 && !issue) score = Math.min(score, 79); /* honest ceiling: unrecognized terms can never read as a strong pass */
      const totalTerms = terms.length;
      const knownCount = totalTerms - unknown.length;
      const aliasOnlyMatch = found.some(f=>f.src==="alias");
      let state;
      if(issue) state = "incomplete";
      else if(totalTerms > 0 && unknown.length === 0 && !aliasOnlyMatch && score >= 80) state = "green";
      else if(score >= 50) state = "yellow";
      else state = "red";
      let verdict = STATE4[state].verdict;
      if(state === "yellow" && unknown.length > 0){
        verdict = found.length
          ? "Yellow — Flagged items matched, and some ingredients are not in our reference database"
          : "Yellow — No known flags matched, and some ingredients are not in our reference database";
      }
      if(state === "yellow" && aliasOnlyMatch && unknown.length === 0){
        verdict = "Yellow — Flagged / Swap Suggested (one match came from our registry alias index, not the core database)";
      }
      const order = {bad:0, warn:1, ok:2};
      found.sort((a,b)=>order[a.sev]-order[b.sev]);
      return { score, verdict, cls: STATE4[state].cls, state, incompleteReason: issue, found, terms: totalTerms, known: knownCount, unknown: unknown.slice() };
    }
    if (typeof module !== "undefined" && module && module.exports) {
      module.exports = { analyzeText, splitTerms, matchesTerm, completenessIssue, aliasHits, setReg, regWeights, regMult, STATE4, DB };
    }
    /*SCAN_CORE_END*/
    function initScanner(){
    const box = document.getElementById("sage-input");
    if(!box) return;
    const go = document.getElementById("sage-go");
    const out = document.getElementById("sage-result");
    const chips = document.querySelector(".sage-chips");
    function sageFlagsHTML(found){
      if(!found.length) return '<li><span>No flagged ingredients matched our database.</span><span class="tag tag-ok">good</span></li>';
      return found.map(f=>'<li><span>'+escapeHtml(f.name)+'<br><span class="muted" style="font-size:.82rem">'+escapeHtml(f.note)+'</span></span><span class="tag tag-'+f.sev+'">'+(f.sev==="bad"?"avoid":f.sev==="warn"?"limit":"good")+'</span></li>').join("");
    }
    /* v2: customer-useful breakdown — what was recognised, flagged, unknown, coverage, next steps */
    function sageSummaryHTML(r){
      const flagged = r.found.filter(f=>f.sev!=="ok").length;
      let lis = '';
      lis += '<li>Recognised: <b>'+r.known+' of '+r.terms+'</b> listed ingredients.</li>';
      if(r.unknown.length){
        lis += '<li><b>'+r.unknown.length+' ingredient'+(r.unknown.length>1?'s were':' was')+' not found in our reference database</b> (listed above). An unknown ingredient is never automatically harmful — we simply have no neutral reference entry for it yet.</li>';
      }
      if(flagged){
        lis += '<li><b>'+flagged+' listed ingredient'+(flagged>1?'s carry':' carries')+' reference flags</b> — each with a neutral explanation above.</li>';
      } else {
        lis += '<li>No reference flags matched for the recognised ingredients.</li>';
      }
      if(r.state==='incomplete'){
        lis += '<li>The input appears incomplete, so no full verdict is given — complete the text above and scan again.</li>';
      }
      lis += '<li>Next steps: fix any OCR misreads in the text, report a missing ingredient via “Report Wrong Ingredient”, and always read the full pack label.</li>';
      lis += '<li>Database matching is not a certification of food safety. Nothing here says a food is medically safe or unsafe for you.</li>';
      return '<div class="scan-summary"><b>What this result means</b><ul>'+lis+'</ul></div>';
    }
    function renderPaste(opts){
      opts = (opts && typeof opts === "object" && !opts.type) ? opts : {};
      const r = analyzeText(box.value, opts.mode || "paste", opts.conf);
      if((box.value||"").trim().length < 4){ out.innerHTML = '<p class="muted">Paste an ingredient list to begin.</p>'; return; }
      out.dataset.live = "1";
      out.className = "result "+r.cls;
      const capBanner = (r.state !== "incomplete" && r.unknown && r.unknown.length)
        ? '<div class="state-banner" role="status">⚠ <b>Not fully recognized</b> — '+r.unknown.length+' ingredient(s) are not in our reference database ('+escapeHtml(r.unknown.slice(0,4).join(", "))+(r.unknown.length>4?"…":"")+'). No Green result is possible until every listed ingredient is recognized.</div>'
        : '';
      const banner = (r.state === "incomplete"
        ? '<div class="state-banner" role="status">⚠ <b>Incomplete / Manual Check Required</b> — '+escapeHtml(r.incompleteReason||"The ingredient text could not be fully verified.")+' Nothing is marked Green until the full list is readable.</div>'
        : '') + capBanner;
      out.innerHTML =
        banner+
        '<div class="score-ring"><div class="score-num">'+(r.state==="incomplete"?'<span role="img" aria-label="score withheld until the list is readable">–</span>':r.score)+'<span style="font-size:1rem;color:var(--muted)">/100</span></div>'+
        '<div><strong style="font-family:var(--serif);font-size:1.3rem;color:var(--deep-sage)">'+escapeHtml(r.verdict)+'</strong>'+
        '<p class="muted" style="margin:.2em 0 0">'+(r.state === "incomplete"
          ? 'Edit the text above until the full ingredient list is readable, then scan again.'
          : 'Recognized <b>'+r.known+'</b> of <b>'+r.terms+'</b> listed ingredients against our reference database + swap-registry aliases.'+(r.unknown.length ? ' Not recognized: <b>'+escapeHtml(r.unknown.slice(0,4).join(", "))+(r.unknown.length>4?"…":"")+'</b>.' : ' Every listed ingredient was recognized.'))+'</p></div></div>'+
        '<ul class="flag-list">'+(r.state==="incomplete"
          ? '<li><span>Full verdict pending a readable ingredient list — edit the text above and scan again.</span><span class="tag tag-manual">manual check</span></li>'
          : sageFlagsHTML(r.found))+'</ul>'+
        sageSummaryHTML(r)+
        '<p class="muted" style="font-size:.8rem;margin-top:14px">Educational heuristic only — not medical advice and never a safety certification. A Green result means no database flags matched with full coverage; it is not proof of safety. Results depend on the label you pasted.</p>'+
        '<div class="tool-actions"><button class="btn btn-gold btn-sm" id="sage-save">Save my scan</button>'+
        '<button class="btn btn-ghost btn-sm" id="sage-share">Share result</button></div>'+
        '<div class="report-wrap"><button type="button" class="report-link" id="sage-report">Report Wrong Ingredient</button>'+
        '<div class="report-box" id="report-box" hidden>'+
          '<div id="report-fields">'+
            '<label class="field-label" for="report-reason">What is wrong?</label>'+
            '<select id="report-reason">'+
              '<option value="wrong-flag-ok">Flagged here, but it should be fine</option>'+
              '<option value="missing-flag">Missed — this ingredient should be flagged</option>'+
              '<option value="wrong-name">Ingredient name looks wrong (OCR misread?)</option>'+
              '<option value="other">Something else</option>'+
            '</select>'+
            '<label class="field-label" for="report-note">Note (optional)</label>'+
            '<input type="text" id="report-note" maxlength="140" placeholder="e.g. the correct ingredient name" />'+
          '</div>'+
          '<div class="tool-actions" id="report-actions">'+
            '<button class="btn btn-primary btn-sm" id="report-save">Save report</button>'+
            '<button class="btn btn-ghost btn-sm" id="report-cancel">Cancel</button></div>'+
          '<div id="report-done" hidden></div>'+
        '</div></div>';
      document.getElementById("sage-save").addEventListener("click",()=>{
        saveLocal("sage_scan",{score:r.score,verdict:r.verdict,found:r.found.map(f=>f.name)});
        toast("Scan saved on this device");
      });
      document.getElementById("sage-share").addEventListener("click",()=>{
        const txt = SITE_CONFIG.brandName+" Ingredient Scan → "+r.verdict+" ("+r.score+"/100). Check your labels at "+SITE_CONFIG.domain;
        shareCard("Ingredient Label Scan", txt);
      });
      const rBtn=document.getElementById("sage-report"), rBox=document.getElementById("report-box");
      if(rBtn && rBox){
        rBtn.addEventListener("click",()=>{
          rBox.hidden=!rBox.hidden;
          const done=document.getElementById("report-done");
          if(done){ done.hidden=true; done.innerHTML=""; }
          const fld=document.getElementById("report-fields"), act=document.getElementById("report-actions");
          if(fld) fld.hidden=false;
          if(act) act.hidden=false;
        });
        const rCancel=document.getElementById("report-cancel");
        if(rCancel) rCancel.addEventListener("click",()=>{ rBox.hidden=true; });
        const rSave=document.getElementById("report-save");
        if(rSave) rSave.addEventListener("click",()=>{
          const sel=document.getElementById("report-reason");
          const noteEl=document.getElementById("report-note");
          const reason=(sel&&sel.value)||"other";
          const note=((noteEl&&noteEl.value)||"").trim().slice(0,140);
          const rec={ts:new Date().toISOString(),mode:(opts&&opts.mode)||"paste",
                     verdict:r.verdict,score:r.score,reason:reason,note:note,
                     snippet:(box.value||"").trim().replace(/\s+/g," ").slice(0,200),
                     flags:r.found.map(f=>f.name).slice(0,12)};
          let list=[];
          try{ list=JSON.parse(localStorage.getItem("rv_ing_reports")||"[]"); if(!Array.isArray(list)) list=[]; }catch(e){ list=[]; }
          list.unshift(rec); list=list.slice(0,20);
          try{ localStorage.setItem("rv_ing_reports",JSON.stringify(list)); }catch(e){}
          const labels={"wrong-flag-ok":"Flagged here, but should be fine","missing-flag":"Missed — should be flagged","wrong-name":"Ingredient name wrong / OCR misread","other":"Other"};
          const txt="[Rooted Vitality — Ingredient Report]\nSaved: "+rec.ts+"\nMode: "+rec.mode+
                    "\nVerdict: "+rec.verdict+" ("+rec.score+"/100)\nIssue: "+(labels[reason]||reason)+
                    "\nNote: "+(rec.note||"—")+"\nFlags: "+(rec.flags.join(", ")||"none")+"\nText: "+rec.snippet;
          const fld=document.getElementById("report-fields"), act=document.getElementById("report-actions"), done=document.getElementById("report-done");
          if(fld) fld.hidden=true;
          if(act) act.hidden=true;
          if(done){
            done.hidden=false;
            done.innerHTML='<p class="scan-note" style="margin:6px 0">Saved on this device only — nothing was sent. Copy it or email it whenever you like:</p>'+
              '<div class="tool-actions"><button type="button" class="btn btn-ghost btn-sm" id="report-copy">Copy report</button>'+
              '<a class="btn btn-ghost btn-sm" href="mailto:hello@rootedvitality.store?subject='+encodeURIComponent("Ingredient report — rootedvitality.store")+'&body='+encodeURIComponent(txt)+'">Email report</a></div>';
            const cp=document.getElementById("report-copy");
            if(cp) cp.addEventListener("click",()=>{
              if(navigator.clipboard && navigator.clipboard.writeText){
                navigator.clipboard.writeText(txt).then(()=>toast("Report copied — paste it into an email or note")).catch(()=>toast("Copy blocked by browser"));
              } else { toast("Copy not available in this browser"); }
            });
          }
          toast("Report saved on this device");
        });
      }
      if(window.RV && window.RV.showLead){ const sl=document.getElementById("sage-lead"); if(sl) window.RV.showLead(sl); }
    }

    const samples = ["Enriched wheat flour, sugar, palm oil, high fructose corn syrup, salt, natural flavour, sodium benzoate, BHT.",
                     "Whole wheat flour, oats, olive oil, apple, almonds, sea salt, cinnamon."];
    if(chips){
      chips.innerHTML = "";
      samples.forEach((s,i)=>{
        const b=document.createElement("button"); b.type="button"; b.className="chip";
        b.textContent = i===0 ? "Paste a processed label (example)" : "Paste a clean label (example)";
        b.setAttribute("aria-label", (i===0?"Load example of a heavily processed ingredient list":"Load example of a simple whole-food ingredient list")+" and analyze it");
        b.addEventListener("click",()=>{ box.value=s; renderPaste(); });
        chips.appendChild(b);
      });
    }
    if(go) go.addEventListener("click", renderPaste);
    box.addEventListener("input", ()=>{ if(out.dataset.live) renderPaste(); });

    /* ============ Camera + Open Food Facts (real, open data) ============ */
    const prodOut = document.getElementById("product-result");
    const cmpTray = document.getElementById("compare-tray");
      const cmpBody = document.getElementById("compare-body");
      let compareList = [];
      let camStream=null, camTimer=null;
      let ocrCamStop=null; /* set by the OCR module — stops the OCR camera on tab switch */

    function setCamStatus(t){ const s=document.getElementById("cam-status"); if(s) s.textContent=t; }
    function stopCam(){
      if(camTimer){ clearInterval(camTimer); camTimer=null; }
      if(camStream){ camStream.getTracks().forEach(t=>t.stop()); camStream=null; }
      const v=document.getElementById("cam-video"); if(v) v.srcObject=null;
      const snap=document.getElementById("cam-snap"), stop=document.getElementById("cam-stop");
      if(snap) snap.hidden=true; if(stop) stop.hidden=true;
    }
    function ensureZXing(cb){
      if(window.ZXing) return cb();
      if(window.__zxFail) return cb();
      const s=document.createElement("script");
      s.src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
      s.onload=cb; s.onerror=()=>{ window.__zxFail=true; cb(); };
      document.head.appendChild(s);
    }
    const BD_FORMATS=["ean_13","ean_8","upc_a","upc_e","code_128","code_39","qr_code"];
    /* V3: classify a detection — QR content is NEVER fed to barcode lookup; it gets a safe card */
    function classifyDetection(rawValue, format){
      const value=(rawValue||"").trim();
      const fmt=(format||"").toLowerCase();
      const looksNumeric=/^[0-9\s-]{6,}$/.test(value);
      const isQR = fmt.indexOf("qr")>=0 || (!looksNumeric && fmt.indexOf("ean")<0 && fmt.indexOf("upc")<0 && fmt.indexOf("code_")<0);
      if(isQR) return { type:"qr", value };
      return { type:"barcode", value:value.replace(/[^0-9]/g,"") };
    }
    function renderQrCard(content){
      if(!prodOut) return;
      const trimmed=content.slice(0,500);
      let isUrl=/^https?:\/\//i.test(trimmed), urlHost="", urlPath="";
      if(isUrl){ try{ const u=new URL(trimmed); urlHost=u.host; urlPath=(u.pathname||"/")+(u.search||""); }catch(e){ isUrl=false; } }
      prodOut.innerHTML =
        '<div class="product-card"><div class="product-body">'+
        '<div style="margin:0 0 8px"><b style="font-size:.95rem">QR code detected</b> <span class="tag tag-manual">not opened automatically</span></div>'+
        '<p class="muted" style="font-size:.85rem;word-break:break-all">'+escapeHtml(trimmed)+(content.length>500?"…":"")+'</p>'+
        (isUrl
          ? '<p class="muted" style="font-size:.82rem">Destination: <b>'+escapeHtml(urlHost)+'</b>'+escapeHtml(urlPath.slice(0,80))+(urlPath.length>80?"…":"")+'</p>'+
            '<div class="tool-actions"><a class="btn btn-ghost btn-sm" href="'+escapeHtml(trimmed)+'" target="_blank" rel="noopener noreferrer nofollow">Open this link in a new tab</a></div>'+
            '<p class="muted" style="font-size:.78rem;margin:6px 0 0">Nothing is opened or loaded until you press that button.</p>'
          : '<p class="muted" style="font-size:.82rem">This QR is not a web link. If it contains a product barcode number, type it into the barcode box below.</p>')+
        '<p class="scan-note" style="margin-top:10px">QR scanning is separate from product barcodes — a QR is only displayed, and opened only by explicit choice. Only a product barcode number triggers a database lookup.</p>'+
        '</div></div>';
      setCamStatus("QR detected — content shown above; nothing was opened automatically.");
    }
    /* V3-challenge fix (C2): on the ZXing fallback path the format is unknown —
       a numeric read could be a barcode OR a QR encoding one. Never auto-lookup;
       show the number and let the user decide with one explicit button. */
    function renderNumericConfirmCard(value){
      if(!prodOut) return;
      prodOut.innerHTML =
        '<div class="product-card"><div class="product-body">'+
        '<div style="margin:0 0 8px"><b style="font-size:.95rem">Code read: '+escapeHtml(value)+'</b></div>'+
        '<p class="muted" style="font-size:.85rem;margin:0 0 8px">This camera path cannot tell whether that number came from a product barcode or from a QR that encodes one — so nothing was looked up automatically.</p>'+
        '<div class="tool-actions"><button type="button" class="btn btn-primary btn-sm" id="nc-lookup">Look up this barcode number</button></div>'+
        '<p class="scan-note" style="margin-top:8px">Only when you press the button is the number sent to Open Food Facts.</p>'+
        OFF_ATTRIBUTION+
        '</div></div>';
      const b=document.getElementById("nc-lookup");
      if(b) b.addEventListener("click",()=>lookupBarcode(value, undefined, {source:"camera"}));
      setCamStatus("Code read — choose “Look up this barcode number”, or keep scanning.");
    }
    async function startCam(){
      const v=document.getElementById("cam-video"); if(!v) return;
      if(!window.isSecureContext){ setCamStatus("Camera needs a secure (https) connection — type the barcode number below instead."); return; }
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ setCamStatus("Camera not supported here — type the barcode number below."); return; }
      try{
        camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}, width:{ideal:1280}, height:{ideal:720}}});
        v.srcObject=camStream; await v.play();
        const snap=document.getElementById("cam-snap"), stop=document.getElementById("cam-stop");
        if(snap) snap.hidden=false; if(stop) stop.hidden=false;
        setCamStatus("Scanning continuously for barcodes (EAN-8/13, UPC-A/E) and QR codes…");
        if(window.BarcodeDetector){
          const bd=new BarcodeDetector({formats:BD_FORMATS});
          let scans=0;
          camTimer=setInterval(async()=>{ try{ const cs=await bd.detect(v); if(cs&&cs.length){ const c=classifyDetection(cs[0].rawValue, cs[0].format); stopCam(); if(c.type==="qr") renderQrCard(c.value); else lookupBarcode(c.value, undefined, {source:"camera"}); } else if(++scans===10){ setCamStatus("No code detected yet — move closer, hold steady, or tap Snap & decode."); } }catch(e){} },450);
        } else {
          ensureZXing(()=>{
            if(!window.ZXing){ setCamStatus("Barcode engine unavailable — type the barcode number below."); return; }
            try{
              const reader=new ZXing.BrowserMultiFormatReader();
              reader.decodeFromVideoElement(v,(res,err,controls)=>{ if(res){ const c=classifyDetection(res.getText(), ""); if(controls) controls.stop(); stopCam(); if(c.type==="qr") renderQrCard(c.value); else renderNumericConfirmCard(c.value); } });
            }catch(e){ setCamStatus("Barcode engine error — type the barcode number below."); }
          });
        }
      }catch(e){
        const n=(e&&e.name)||"";
        if(n==="NotAllowedError"||n==="SecurityError") setCamStatus("Camera permission denied — allow camera access in your browser settings, or type the barcode number below.");
        else if(n==="NotFoundError"||n==="OverconstrainedError") setCamStatus("No camera found on this device — type the barcode number below.");
        else if(n==="NotReadableError") setCamStatus("Camera busy (another app may be using it) — or type the barcode number below.");
        else setCamStatus("Camera could not start — type the barcode number below.");
      }
    }
    async function snapDecode(){
      const v=document.getElementById("cam-video"), c=document.getElementById("cam-canvas");
      if(!v||!v.videoWidth){ setCamStatus("Start the camera first."); return; }
      c.width=v.videoWidth; c.height=v.videoHeight; c.getContext("2d").drawImage(v,0,0);
      if(window.BarcodeDetector){
        try{ const cs=await new BarcodeDetector({formats:BD_FORMATS}).detect(c); if(cs&&cs.length){ const d=classifyDetection(cs[0].rawValue, cs[0].format); stopCam(); if(d.type==="qr") renderQrCard(d.value); else lookupBarcode(d.value, undefined, {source:"camera"}); return; } }catch(e){}
      }
      ensureZXing(()=>{
        if(!window.ZXing){ setCamStatus("No barcode in photo — try again or use the barcode box."); return; }
        try{
          new ZXing.BrowserMultiFormatReader().decodeFromImage(c).then(res=>{ const d=classifyDetection(res.getText(), ""); stopCam(); if(d.type==="qr") renderQrCard(d.value); else renderNumericConfirmCard(d.value); })
            .catch(()=>setCamStatus("No barcode found in that photo."));
        }catch(e){ setCamStatus("Decode failed — try again."); }
      });
    }
    function normalizeProduct(p, code, matchType){
      const n=p.nutriments||{};
      const g=k=>{ const v=n[k]; return (typeof v==="number")? v : parseFloat(v); };
      const sugar=g("sugars_100g"), sodium=g("sodium_100g"), salt=g("salt_100g");
      const satfat=g("saturated-fat_100g"), energy=g("energy-kcal_100g");
      const servingQ=parseFloat((p.serving_quantity)||"");
      const lm = p.last_modified_t ? new Date(p.last_modified_t*1000) : null;
      return {
        code, name:p.product_name||"Unknown product", brand:p.brands||"",
        img:p.image_front_url||p.image_url||"",
        ingredients:p.ingredients_text||"",
        additives:(p.additives_tags||[]).map(a=>a.replace(/^en:/,"").toUpperCase()),
        allergens:(p.allergens_tags||[]).map(a=>a.replace(/^en:/,"").replace(/-/g," ")),
        markets:(p.countries_tags||[]).slice(0,6).map(a=>a.replace(/^en:/,"").replace(/-/g," ")),
        manufacturing:(p.manufacturing_places||"").slice(0,120),
        lastModified: lm ? lm.toISOString().slice(0,10) : "",
        matchType: matchType||"exact",
        nutri:{ sugar, salt:(salt!=null?salt:(sodium!=null?sodium*2.5:null)), satfat, energy },
        servingQ: isNaN(servingQ)?null:servingQ, servingSize:p.serving_size||""
      };
    }
    function rag(v,type){
      if(v==null||isNaN(v)) return null;
      if(type==="sugar") return v<=5?"green":v<=22.5?"amber":"red";
      if(type==="salt") return v<=0.3?"green":v<=1.5?"amber":"red";
      if(type==="satfat") return v<=1.5?"green":v<=5?"amber":"red";
      return null;
    }
    /* V3: unified product lookup — exact GTIN first; name+brand search as the confirmable fallback;
       a failed lookup never ends the workflow (fallback card) */
    const OFF_ATTRIBUTION='<p class="scan-note" style="margin-top:10px">Product data: <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> contributors — <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener noreferrer">ODbL</a> licence. Contains data from Open Food Facts, available under the Open Database License. Only the barcode number or search words are sent; no personal data or photos are ever uploaded.</p>';
    function renderNotFoundCard(code){
      if(!prodOut) return;
      prodOut.innerHTML =
        '<div class="product-card"><div class="product-body">'+
        '<div style="margin:0 0 8px"><b style="font-size:.95rem">Barcode detected: '+escapeHtml(code)+'</b></div>'+
        '<div class="result warn" style="margin:0 0 10px"><p><b>Product not found in the current database.</b> Open Food Facts is community-built — newer and regional products are often missing. This lookup found nothing; it does not say anything about the product itself. Nothing was uploaded anywhere.</p></div>'+
        '<p style="margin:0 0 6px"><b>Keep going — pick any of these:</b></p>'+
        '<div class="tool-actions" style="flex-wrap:wrap">'+
          '<button type="button" class="btn btn-primary btn-sm" id="nf-scanqr">Try a QR code on the pack</button>'+
          '<button type="button" class="btn btn-ghost btn-sm" id="nf-photo">Photograph the ingredient panel</button>'+
          '<button type="button" class="btn btn-ghost btn-sm" id="nf-search">Search by product name &amp; brand</button>'+
          '<button type="button" class="btn btn-ghost btn-sm" id="nf-paste">Paste the ingredient list</button>'+
        '</div>'+
        '<div id="nf-searchbox" hidden style="margin-top:10px">'+
          '<label class="field-label" for="bs-input">Product name and brand (e.g. “tata samosa oats”)</label>'+
          '<div class="inline"><input type="text" id="bs-input" placeholder="name + brand" /><button type="button" class="btn btn-gold btn-sm" id="bs-go">Search</button></div>'+
          '<p class="scan-note">Results come from Open Food Facts. A name search is an <b>approximate match</b> — you confirm the product before any analysis.</p>'+
        '</div>'+ OFF_ATTRIBUTION +'</div></div>';
      const q=id=>document.getElementById(id);
      const goSearch=()=>{ q("nf-searchbox").hidden=false; const i=q("bs-input"); if(i) i.focus(); };
      if(q("nf-scanqr")) q("nf-scanqr").addEventListener("click",()=>{ setCamStatus("Scan mode: point at a QR code on the pack, or use Snap & decode."); startCam(); });
      if(q("nf-photo")) q("nf-photo").addEventListener("click",()=>{ const b=document.querySelector('.scan-mode[data-mode="ocr"]'); if(b) b.click(); window.scrollTo({top:0,behavior:"smooth"}); });
      if(q("nf-search")) q("nf-search").addEventListener("click",goSearch);
      if(q("nf-paste")) q("nf-paste").addEventListener("click",()=>{ const b=document.querySelector('.scan-mode[data-mode="paste"]'); if(b) b.click(); const t=document.getElementById("sage-input"); if(t) t.focus(); });
      const runSearch=()=>{ const v=(q("bs-input").value||"").trim(); if(v.length<3){ toast("Type at least 3 characters"); return; } searchProductsByName(v); };
      if(q("bs-go")) q("bs-go").addEventListener("click",runSearch);
      if(q("bs-input")) q("bs-input").addEventListener("keydown",e=>{ if(e.key==="Enter") runSearch(); });
      setCamStatus("Camera off");
    }
    function searchProductsByName(query){
      if(prodOut) prodOut.innerHTML='<p class="muted">Searching Open Food Facts for “'+escapeHtml(query)+'”…</p>';
      setCamStatus("Searching products…");
      fetch("https://world.openfoodfacts.org/api/v2/search?text="+encodeURIComponent(query)+"&fields=code,product_name,brands,countries_tags&page_size=5")
        .then(r=>r.json())
        .then(d=>{
          const list=((d&&d.products)||[]).filter(p=>p&&p.code);
          if(!list.length){
            if(prodOut) prodOut.innerHTML='<div class="result warn"><p><b>No name matches found</b> for “'+escapeHtml(query)+'”. The analysis works from the label text, not from the database — photograph the ingredient panel or paste the list.</p></div>';
            setCamStatus("Camera off"); return;
          }
          const rows=list.map(p=>'<li class="search-hit"><button type="button" class="btn btn-ghost btn-sm hit-btn" data-code="'+escapeHtml(String(p.code))+'">'+escapeHtml((p.product_name||"Unknown product").slice(0,60))+(p.brands?' <span class="muted">· '+escapeHtml(String(p.brands).slice(0,40))+'</span>':'')+'</button></li>').join("");
          prodOut.innerHTML =
            '<div class="product-card"><div class="product-body">'+
            '<div style="margin:0 0 8px"><b style="font-size:.95rem">Approximate matches for “'+escapeHtml(query)+'”</b> <span class="tag tag-manual">approximate matches — confirm before analysis</span></div>'+
            '<p class="muted" style="font-size:.82rem;margin:0 0 8px">A name search is not an exact product match — open the one you actually have, then confirm.</p>'+
            '<ul class="flag-list" style="list-style:none">'+rows+'</ul>'+ OFF_ATTRIBUTION +'</div></div>';
          prodOut.querySelectorAll(".hit-btn").forEach(btn=>btn.addEventListener("click",()=>lookupBarcode(btn.dataset.code,"approximate",{source:"search"})));
          setCamStatus("Camera off");
        })
        .catch(()=>{ if(prodOut) prodOut.innerHTML='<div class="result bad"><p>Could not reach Open Food Facts for the search. Check your connection, or paste the ingredient list above.</p></div>'; setCamStatus("Camera off"); });
    }
    /* V3.1: GS1 check-digit validation (GTIN-8/12/13/14 all share one algorithm) */
    function gtinCheckDigitValid(code){
      const d=(code||"").split("").map(Number);
      if(d.length<8 || d.length>14 || d.some(isNaN)) return false;
      const check=d.pop();
      let sum=0, w=3;
      for(let i=d.length-1;i>=0;i--){ sum+=d[i]*w; w=(w===3)?1:3; }
      return (10-(sum%10))%10===check;
    }
    /* V3.1: UPC-E (zero-suppressed UPC-A) → UPC-A, per the GS1 zero-suppression table;
       the printed UPC-E check digit is also the UPC-A check digit */
    function expandUpcE(code){
      const d=(code||"").split("");
      if(d.length!==8 || d.some(ch=>ch<"0"||ch>"9")) return "";
      if(d[0]!=="0" && d[0]!=="1") return "";
      const N=d[0], e=d.slice(1,7), e6=e[5];
      let body="";
      if(e6>="5") body=N+e[0]+e[1]+e[2]+e[3]+e[4]+e[5]+"0000";
      else if(e6==="3") body=N+e[0]+e[1]+e[2]+"00000"+e[3]+e[4];
      else if(e6==="4") body=N+e[0]+e[1]+e[2]+e[3]+"00000"+e[4];
      else body=N+e[0]+e[1]+e[5]+"0000"+e[2]+e[3]+e[4];
      return body+d[7];
    }
    function renderChecksumWarnCard(code){
      if(!prodOut) return;
      prodOut.innerHTML =
        '<div class="product-card"><div class="product-body">'+
        '<div style="margin:0 0 8px"><b style="font-size:.95rem">Code entered: '+escapeHtml(code)+'</b></div>'+
        '<div class="result warn" style="margin:0 0 10px"><p><b>This number does not pass the barcode checksum.</b> A real product barcode almost always does — so this is most likely a typo. Re-read the number on the pack once more.</p></div>'+
        '<div class="tool-actions"><button type="button" class="btn btn-primary btn-sm" id="ck-retry">Re-check and correct</button>'+
        '<button type="button" class="btn btn-ghost btn-sm" id="ck-anyway">Search anyway</button></div>'+
        '<p class="scan-note" style="margin-top:8px">Nothing was sent to Open Food Facts yet.</p>'+ OFF_ATTRIBUTION +'</div></div>';
      const r=document.getElementById("ck-retry"), a=document.getElementById("ck-anyway");
      if(r) r.addEventListener("click",()=>{ const i=document.getElementById("bc-input"); if(i){ i.focus(); i.select(); } });
      if(a) a.addEventListener("click",()=>lookupBarcode(code, undefined, {source:"manual", force:true}));
      setCamStatus("Camera off");
    }
    function lookupBarcode(code, matchType, opts){
      opts=opts||{};
      code=(code||"").replace(/[^0-9]/g,"");
      if(code.length<6 || /[^0-9]/.test(code)){ toast("Enter a valid barcode number (digits only)"); return; }
      /* V3.1 checksum policy: a typed number that fails the GS1 check digit is likely a
         typo — warn first, never auto-query. A camera read that fails may be an imperfect
         scan — note it and try anyway. UPC-E codes are expanded to UPC-A first. */
      const checksumOk=gtinCheckDigitValid(code);
      let candidates=[code];
      if(code.length===8 && !checksumOk){
        const ea=expandUpcE(code);
        if(ea && gtinCheckDigitValid(ea)) candidates=[ea, code];
      }
      if(!checksumOk && !opts.force){
        if(opts.source==="camera") setCamStatus("Barcode read, but its check digit looks wrong — trying anyway in case the scan was imperfect.");
        else if(opts.source==="manual"){ renderChecksumWarnCard(code); return; }
        /* source "search": the code came from the OFF database itself — trusted as-is */
      }
      setCamStatus("Barcode detected: "+code);
      // cache-first: local product cache (rv_product_cache) before network
      try{
        const c = JSON.parse(localStorage.getItem("rv_product_cache") || "{}");
        const hit = c[candidates[0]];
        /* name-search picks are context-dependent (approximate) — never served from cache,
           and never written to cache, so a stale match-type can't mislabel a later scan */
        if(hit && hit.p && matchType!=="approximate" && (Date.now() - (hit.t||0) < 30*24*3600*1000)){
          if(prodOut) prodOut.innerHTML = '<p class="muted">Loaded from your on-device cache…</p>';
          renderProduct(hit.p);
          setCamStatus("Camera off");
          return;
        }
      }catch(e){}
      if(prodOut) prodOut.innerHTML='<p class="muted">Looking up real product data from Open Food Facts…</p>';
      const tryCandidate=(i)=>{
        if(i>=candidates.length){ renderNotFoundCard(code); setCamStatus("Camera off"); return; }
        const cd=candidates[i];
        setCamStatus("Looking up product "+cd+"…");
        fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(cd)+".json")
          .then(r=>r.json())
          .then(d=>{
            const p=d.product;
            if(!p || d.status!==1){ tryCandidate(i+1); return; }
            const norm = normalizeProduct(p,cd,matchType||"exact");
            renderProduct(norm);
            try{
              if(matchType!=="approximate"){
                const c = JSON.parse(localStorage.getItem("rv_product_cache") || "{}");
                c[cd] = {p:norm, t:Date.now()};
                const keys = Object.keys(c);
                if(keys.length > 60) keys.slice(0, keys.length-60).forEach(k=>delete c[k]);
                localStorage.setItem("rv_product_cache", JSON.stringify(c));
              }
            }catch(e){}
            setCamStatus("Camera off");
          })
          .catch(e=>{ if(prodOut) prodOut.innerHTML='<div class="result bad"><p>Could not reach Open Food Facts. Check your connection — or use the fallbacks: photograph the ingredient panel, or paste the ingredient list. No photo or personal data is ever uploaded.</p></div>'; setCamStatus("Camera off"); });
      };
      tryCandidate(0);
    }
    function renderProduct(prod){
      const sage=analyzeText(prod.ingredients);
      const N=prod.nutri;
      const metaBits=[];
      if(prod.matchType==="approximate") metaBits.push('<span class="tag tag-manual">approximate match — please confirm</span>');
      else metaBits.push('<span class="tag tag-ok">exact barcode match</span>');
      if(prod.lastModified) metaBits.push('<span class="muted" style="font-size:.78rem">product data last updated '+escapeHtml(prod.lastModified)+'</span>');
      const marketTxt = prod.markets && prod.markets.length ? 'Markets where listed: '+escapeHtml(prod.markets.join(", ")) : "";
      const mfgTxt = prod.manufacturing ? 'Manufacturing place (as declared in the data): '+escapeHtml(prod.manufacturing) : "";
      const allergenTxt = prod.allergens && prod.allergens.length ? 'Declared allergens (from the product data): '+escapeHtml(prod.allergens.join(", ")) : "";
      const rows=[["Sugars",N.sugar,50,"sugar"],["Salt",N.salt,2.3,"salt"],["Saturated fat",N.satfat,20,"satfat"]];
      const trafficRows = rows.map(([label,val,dv,type])=>{
        const r=rag(val,type);
        const perServing = (val!=null&&prod.servingQ)? (val*prod.servingQ/100) : null;
        const dvp = (perServing!=null?perServing:val)!=null ? Math.round((perServing!=null?perServing:val)/dv*100) : null;
        const rcls=r||"amber";
        const valTxt = (val!=null&&!isNaN(val))? val.toFixed(1)+"g" : "n/a";
        return '<div class="traffic-row"><span class="tn">'+label+'</span>'+
          '<span class="traffic-bar"><i class="'+rcls+'" style="width:'+Math.min(100,Math.max(10,dvp||18))+'%"></i></span>'+
          '<span class="rag '+rcls+'"><span class="dot"></span>'+valTxt+(dvp?(' · '+dvp+'% DV'):'')+'</span></div>';
      }).join("");
      const addChips = prod.additives.length? '<div class="scan-note"><b>Additives:</b> '+prod.additives.map(a=>'<span class="tag tag-warn">'+escapeHtml(a)+'</span>').join(" ")+'</div>' : '';
      const imgHtml = prod.img? '<img src="'+escapeHtml(prod.img)+'" alt="'+escapeHtml(prod.name)+'" onerror="this.style.display=\'none\'">' : '<div class="prod-noimg">📦</div>';
      if(!prodOut) return;
      prodOut.innerHTML =
        '<div class="product-card">'+
          '<div class="product-media">'+imgHtml+
            '<div class="pmeta"><h3>'+escapeHtml(prod.name)+'</h3><p>'+(prod.brand?escapeHtml(prod.brand)+' · ':'')+'barcode '+escapeHtml(prod.code)+'</p></div>'+
          '</div>'+
          '<div class="product-body">'+
            '<div style="margin:0 0 8px">'+metaBits.join(' · ')+'</div>'+
            (allergenTxt?'<p class="scan-note" style="margin:0 0 6px">'+allergenTxt+'</p>':'')+
            (marketTxt?'<p class="scan-note" style="margin:0 0 6px">'+marketTxt+'</p>':'')+
            (mfgTxt?'<p class="scan-note" style="margin:0 0 6px">'+mfgTxt+'</p>':'')+
            (prod.ingredients? '<p class="muted" style="font-size:.85rem"><b>Ingredients:</b> '+escapeHtml(prod.ingredients.slice(0,300))+(prod.ingredients.length>300?'…':'')+'</p>' : '')+
            '<div style="margin:10px 0 4px"><b style="font-size:.95rem">Clean-label read</b> <span class="tag tag-'+sage.cls+'">'+(sage.state==="incomplete"?'<span role="img" aria-label="score withheld until the full list is readable">–</span>':sage.score)+'/100 · '+sage.verdict+'</span></div>'+
            '<ul class="flag-list">'+sageFlagsHTML(sage.found)+'</ul>'+
            '<div style="margin-top:14px"><b style="font-size:.95rem">Nutrition vs. Daily Values</b>'+
              '<div class="traffic">'+trafficRows+'</div>'+
              '<p class="scan-note">Per 100g; %DV vs FDA 2,000-kcal Daily Values. Green/amber/red mirrors a dietitian’s front-of-pack read.</p>'+
            '</div>'+ addChips+
            '<div class="tool-actions"><button class="btn btn-gold btn-sm" id="prod-compare">Add to compare</button>'+
              '<button class="btn btn-ghost btn-sm" id="prod-share">Share</button></div>'+
            OFF_ATTRIBUTION+
          '</div>'+
        '</div>';
      document.getElementById("prod-compare").addEventListener("click",()=>addToCompare(prod,sage));
      document.getElementById("prod-share").addEventListener("click",()=>{
        const txt=SITE_CONFIG.brandName+" · "+prod.name+" → clean-label "+(sage.state==="incomplete"?"score pending — full ingredient list needed":sage.score+"/100")+". Scan your food at "+SITE_CONFIG.domain;
        shareCard("Label scan", txt);
      });
    }
    function addToCompare(prod,sage){
      if(compareList.some(c=>c.code===prod.code)){ toast("Already in compare"); return; }
      compareList.push({code:prod.code,name:prod.name,brand:prod.brand,score:sage.state==="incomplete"?null:sage.score,
        sugar:prod.nutri.sugar,salt:prod.nutri.salt,satfat:prod.nutri.satfat,energy:prod.nutri.energy});
      renderCompare();
      if(cmpTray) cmpTray.hidden=false;
      toast(compareList.length<2? "Added — scan another to compare" : "Comparing "+compareList.length+" products");
    }
    function renderCompare(){
      if(!cmpBody) return;
      if(compareList.length<2){ cmpBody.innerHTML='<p class="muted">Scan a second product to see a head-to-head comparison.</p>'; return; }
      const cols=compareList;
      const rowsDef=[["Clean-label score",c=>c.score,false,""],["Sugars /100g",c=>c.sugar,true,"g"],
                     ["Salt /100g",c=>c.salt,true,"g"],["Sat fat /100g",c=>c.satfat,true,"g"],["Energy /100g",c=>c.energy,null," kcal"]];
      let html='<table class="compare-table"><thead><tr><th></th>'+cols.map(c=>'<th>'+escapeHtml(c.name.slice(0,20))+(c.brand?'<br><span class="muted" style="font-weight:400;font-size:.76rem">'+escapeHtml(c.brand.slice(0,20))+'</span>':'')+'</th>').join("")+'</tr></thead><tbody>';
      rowsDef.forEach(([label,getv,lowerBetter,unit])=>{
        let best=null;
        cols.forEach(c=>{ const v=getv(c); if(v==null||isNaN(v)) return; if(best===null||(lowerBetter?v<best:v>best)) best=v; });
        html+='<tr><td>'+label+'</td>'+cols.map(c=>{
          const v=getv(c); const isWin = (v!=null&&!isNaN(v)&&best!==null&&((lowerBetter&&v===best)||(!lowerBetter&&v===best)));
          const txt=(v!=null&&!isNaN(v))? (unit===""? Math.round(v) : v.toFixed(1)+unit) : "n/a";
          return '<td class="'+(isWin?"winner":"")+'">'+txt+'</td>';
        }).join("")+'</tr>';
      });
      html+='</tbody></table><p class="scan-note">Lower sugars / salt / saturated fat and a higher clean-label score are better. Informational only — not medical advice.</p>';
      cmpBody.innerHTML=html;
    }
    const camStart=document.getElementById("cam-start");
    if(camStart){
      camStart.addEventListener("click", startCam);
      const camStop=document.getElementById("cam-stop"); if(camStop) camStop.addEventListener("click", ()=>{ stopCam(); setCamStatus("Camera off"); });
      const camSnap=document.getElementById("cam-snap"); if(camSnap) camSnap.addEventListener("click", snapDecode);
      const bcGo=document.getElementById("bc-go"); if(bcGo) bcGo.addEventListener("click", ()=>lookupBarcode(document.getElementById("bc-input").value, undefined, {source:"manual"}));
      const bcIn=document.getElementById("bc-input"); if(bcIn) bcIn.addEventListener("keydown", e=>{ if(e.key==="Enter") lookupBarcode(e.target.value, undefined, {source:"manual"}); });
      const cmpClear=document.getElementById("compare-clear"); if(cmpClear) cmpClear.addEventListener("click", ()=>{ compareList=[]; if(cmpTray) cmpTray.hidden=true; renderCompare(); });
      document.querySelectorAll(".scan-mode").forEach(btn=>btn.addEventListener("click", ()=>{
        document.querySelectorAll(".scan-mode").forEach(b=>b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const mode=btn.dataset.mode;
        const pp=document.getElementById("paste-pane"), cp=document.getElementById("cam-pane"), op=document.getElementById("ocr-pane");
        if(pp) pp.hidden = mode!=="paste";
        if(cp) cp.hidden = mode!=="camera";
        if(op) op.hidden = mode!=="ocr";
        if(mode!=="camera") stopCam();
        if(mode!=="ocr" && ocrCamStop) ocrCamStop();
      }));

    /* ============ Camera Photo / Upload OCR (Phase 2) ============
       crop to ingredients box → grayscale + contrast → Tesseract (open source, on-device)
       → editable Confirm / Edit Scanned Text → 4-state analysis (never a false Green) */
    (function initOCR(){
      const file = document.getElementById("ocr-file");
      const stage = document.getElementById("ocr-stage");
      const canvas = document.getElementById("ocr-canvas");
      const status = document.getElementById("ocr-status");
      const confirmBox = document.getElementById("ocr-confirm");
      const textarea = document.getElementById("ocr-text");
      const runBtn = document.getElementById("ocr-run");
      const analyzeBtn = document.getElementById("ocr-analyze");
      if(!file || !canvas) return;
      const ctx = canvas.getContext("2d");
      let img = null, crop = null, drag = null, lastConf = null, ocrDone = false;

      function setStatus(t){ if(status) status.textContent = t || ""; }
      function fitCanvas(){
        const maxW = Math.min(560, stage.clientWidth || 560);
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        crop = { x: Math.round(canvas.width*0.06), y: Math.round(canvas.height*0.06),
                 w: Math.round(canvas.width*0.88), h: Math.round(canvas.height*0.88) };
        draw();
      }
      function draw(){
        if(!img) return;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        if(!crop) return;
        ctx.save();
        ctx.fillStyle = "rgba(20,30,24,0.45)";
        ctx.fillRect(0,0,canvas.width,crop.y);
        ctx.fillRect(0,crop.y+crop.h,canvas.width,canvas.height-crop.y-crop.h);
        ctx.fillRect(0,crop.y,crop.x,crop.h);
        ctx.fillRect(crop.x+crop.w,crop.y,canvas.width-crop.x-crop.w,crop.h);
        ctx.strokeStyle = "#C78933"; ctx.lineWidth = 2;
        ctx.strokeRect(crop.x,crop.y,crop.w,crop.h);
        ctx.restore();
      }
      function pos(e){
        const r = canvas.getBoundingClientRect();
        const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
        const cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
        return { x: Math.round(cx * canvas.width / r.width), y: Math.round(cy * canvas.height / r.height) };
      }
      canvas.addEventListener("mousedown", e=>{ if(!img) return; drag = {start: pos(e)}; });
      canvas.addEventListener("mousemove", e=>{ if(!drag || !img) return; const p = pos(e);
        crop = { x: Math.min(drag.start.x,p.x), y: Math.min(drag.start.y,p.y),
                 w: Math.abs(p.x-drag.start.x), h: Math.abs(p.y-drag.start.y) }; draw(); });
      canvas.addEventListener("mouseup", ()=>{ drag = null; });
      canvas.addEventListener("touchstart", e=>{ if(!img) return; drag = {start: pos(e)}; }, {passive:true});
      canvas.addEventListener("touchmove", e=>{ if(!drag || !img) return; const p = pos(e);
        crop = { x: Math.min(drag.start.x,p.x), y: Math.min(drag.start.y,p.y),
                 w: Math.abs(p.x-drag.start.x), h: Math.abs(p.y-drag.start.y) }; draw(); e.preventDefault(); }, {passive:false});
      canvas.addEventListener("touchend", ()=>{ drag = null; });

      /* ---- live camera capture (v2): explicit user action required, environment camera preferred,
         tracks always released; everything stays on-device ---- */
      const camStage = document.getElementById("ocr-cam-stage");
      const video = document.getElementById("ocr-video");
      const camMsg = document.getElementById("ocr-cam-status");
      const startBtn = document.getElementById("ocr-start");
      const captureBtn = document.getElementById("ocr-capture");
      const retakeBtn = document.getElementById("ocr-retake");
      const stopBtn = document.getElementById("ocr-stop");
      let ocrStream = null;
      function setCamMsg(t){ if(camMsg) camMsg.textContent = t || ""; }
      function setBtn(id, show){ const b=document.getElementById(id); if(b) b.hidden = !show; }
      function syncCamButtons(live, captured){
        setBtn("ocr-start", !live && !captured);
        setBtn("ocr-capture", !!live);
        setBtn("ocr-stop", !!live);
        setBtn("ocr-retake", !!captured && !live);
        const cb = document.getElementById("ocr-capture");
        if(cb) cb.disabled = !live;
      }
      function stopOcrCam(msg){
        if(ocrStream){ ocrStream.getTracks().forEach(t=>t.stop()); ocrStream = null; }
        if(video) video.srcObject = null;
        if(camStage) camStage.hidden = true;
        syncCamButtons(false, false);
        setCamMsg(msg || "Camera off");
      }
      async function startOcrCam(){
        if(ocrStream) return;
        if(!window.isSecureContext){ setCamMsg("Camera needs a secure (https) connection — use “Upload existing photo” instead."); return; }
        if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ setCamMsg("This browser does not support live camera capture — use “Upload existing photo”."); return; }
        setCamMsg("Starting camera…");
        syncCamButtons(false, true); setBtn("ocr-start", false);
        try{
          ocrStream = await navigator.mediaDevices.getUserMedia({
            video:{ facingMode:{ ideal:"environment" }, width:{ ideal:1600 }, height:{ ideal:1200 } },
            audio:false
          });
          const tracks = ocrStream.getVideoTracks();
          if(!tracks.length){ stopOcrCam("No video track available — use “Upload existing photo”."); return; }
          if(camStage) camStage.hidden = false;
          video.srcObject = ocrStream;
          await video.play();
          syncCamButtons(true, false);
          setCamMsg("Live — frame the ingredients box, then tap “Capture photo”. (" + ((tracks[0].label || "camera").slice(0, 44)) + ")");
        }catch(e){
          stopOcrCam();
          const n = (e && e.name) || "";
          if(n === "NotAllowedError" || n === "SecurityError") setCamMsg("Camera permission was denied. Allow camera access in your browser settings, or use “Upload existing photo”.");
          else if(n === "NotFoundError" || n === "OverconstrainedError") setCamMsg("No usable camera found on this device — use “Upload existing photo”.");
          else if(n === "NotReadableError") setCamMsg("The camera seems busy (another app may be using it). Close it and tap Start camera again, or upload a photo.");
          else setCamMsg("Camera could not start" + (n ? " (" + n + ")" : "") + " — use “Upload existing photo” instead.");
        }
      }
      function captureOcrPhoto(){
        if(!ocrStream || !video || !video.videoWidth){ setCamMsg("Start the camera first."); return; }
        const c = document.createElement("canvas");
        c.width = video.videoWidth; c.height = video.videoHeight;
        c.getContext("2d").drawImage(video, 0, 0);
        const url = c.toDataURL("image/jpeg", 0.92);
        const im = new Image();
        im.onload = ()=>{
          img = im; ocrDone = false; lastConf = null;
          if(confirmBox) confirmBox.hidden = true;
          stopOcrCam("Photo captured — camera released.");
          stage.hidden = false; fitCanvas();
          setBtn("ocr-start", false);
          setBtn("ocr-retake", true);
          setStatus("Photo captured (stays on this device). Drag to crop to the ingredients box, then tap “Crop & read text”.");
        };
        im.onerror = ()=> setCamMsg("Could not capture that frame — try again.");
        im.src = url;
      }
      function retakeOcr(){
        ocrDone = false; lastConf = null;
        if(confirmBox) confirmBox.hidden = true;
        stage.hidden = true; img = null;
        setBtn("ocr-retake", false);
        setBtn("ocr-start", true);
        setStatus("Ready — tap Start camera to try again, or upload an existing photo.");
      }
      if(startBtn) startBtn.addEventListener("click", startOcrCam);
      if(captureBtn) captureBtn.addEventListener("click", captureOcrPhoto);
      if(retakeBtn) retakeBtn.addEventListener("click", retakeOcr);
      if(stopBtn) stopBtn.addEventListener("click", ()=> stopOcrCam("Camera off"));
      ocrCamStop = stopOcrCam;
      document.addEventListener("visibilitychange", ()=>{ if(document.hidden && ocrStream) stopOcrCam("Camera paused — page hidden. Tap Start camera to resume."); });
      window.addEventListener("pagehide", ()=>{ if(ocrStream) stopOcrCam(); });

      file.addEventListener("change", ()=>{
        const f = file.files && file.files[0];
        if(!f) return;
        ocrDone = false; lastConf = null;
        if(confirmBox) confirmBox.hidden = true;
        const url = URL.createObjectURL(f);
        const im = new Image();
        im.onload = ()=>{
          img = im; URL.revokeObjectURL(url);
          stage.hidden = false; fitCanvas();
          setStatus("Photo loaded. Drag to crop to the ingredients box, then tap “Crop & read text”.");
        };
        im.onerror = ()=>{ setStatus("Could not read that image — try another photo."); };
        im.src = url;
      });

      function preprocessCrop(){
        /* crop coords live in DISPLAY-canvas space; the source image is larger —
           convert to image space or the OCR only sees the top-left portion of the crop */
        const sx = img.width / canvas.width, sy = img.height / canvas.height;
        const ix = crop.x * sx, iy = crop.y * sy, iw = crop.w * sx, ih = crop.h * sy;
        const c = document.createElement("canvas");
        /* V3: dynamic upscale — small real-device frames need ~1000px on the long side */
        const s = Math.min(4, Math.max(1, 1000 / Math.max(iw, ih))); /* V3.1: only upscale when actually below 1000px */
        c.width = Math.max(1, Math.round(iw * s)); c.height = Math.max(1, Math.round(ih * s));
        const cx = c.getContext("2d");
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
        cx.drawImage(img, ix, iy, iw, ih, 0, 0, c.width, c.height);
        // grayscale + contrast (SSOT §6 preprocessing)
        const d = cx.getImageData(0,0,c.width,c.height);
        const px = d.data;
        for(let i=0;i<px.length;i+=4){
          let g = 0.299*px[i] + 0.587*px[i+1] + 0.114*px[i+2];
          g = (g - 128) * (contrastBoost?2.2:1.6) + 128;   // contrast (toggleable for glare/shadow)
          g = g < 0 ? 0 : g > 255 ? 255 : g;        // clamp
          px[i] = px[i+1] = px[i+2] = g;
        }
        cx.putImageData(d,0,0);
        return c;
      }
      function loadTesseract(){
        if(window.Tesseract) return Promise.resolve(true);
        return new Promise(res=>{
          const s = document.createElement("script");
          s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
          s.onload = ()=>res(true);
          s.onerror = ()=>res(false);
          document.head.appendChild(s);
        });
      }
      let ocrWorker = null, contrastBoost = false;
      async function getOcrWorker(){
        if(ocrWorker) return ocrWorker;
        if(window.Tesseract.createWorker){
          ocrWorker = await window.Tesseract.createWorker("eng", 1, {
            logger: m=>{ if(m.status==="recognizing text") setStatus("Reading text… "+Math.round((m.progress||0)*100)+"%"); }
          });
          await ocrWorker.setParameters({ tessedit_pageseg_mode: "6" }); /* single uniform text block */
          return ocrWorker;
        }
        return null;
      }
      function rotateImage90(dir){
        const c = document.createElement("canvas");
        c.width = img.height; c.height = img.width;
        const cx = c.getContext("2d");
        cx.translate(c.width/2, c.height/2);
        cx.rotate((dir>0?1:-1)*Math.PI/2);
        cx.drawImage(img, -img.width/2, -img.height/2);
        img = c; ocrDone = false; lastConf = null;
        if(confirmBox) confirmBox.hidden = true;
        stage.hidden = false; fitCanvas();
        setStatus("Rotated. Adjust the crop if needed, then tap “Crop & read text”.");
      }
      function extractIngredients(t){
        t = (t||"").replace(/\r/g,"");
        const m = t.match(/ingredients?\s*[:\-–]\s*([\s\S]+)/i);
        let body = m ? m[1] : t;
        const cut = body.search(/\b(?:nutrition(?:al)?\s*(?:information|facts|data)?|allergens?|allergy advice|per\s*100\s*g|serving size)\b/i);
        if(cut > 20) body = body.slice(0, cut);
        return { text: body.replace(/\s+/g," ").trim(), foundKeyword: !!m };
      }
      if(runBtn) runBtn.addEventListener("click", async ()=>{
        if(!img || !crop || crop.w < 30 || crop.h < 30){ setStatus("Drag a crop around the ingredients box first."); return; }
        setStatus("Loading OCR engine…");
        const ok = await loadTesseract();
        if(!ok){ setStatus("OCR engine unavailable (offline or blocked). Use Paste label instead."); toast("OCR unavailable — paste the text instead"); return; }
        setStatus("Reading text… (0%)");
        try{
          const pre = preprocessCrop();
          let res = null;
          const worker = await getOcrWorker().catch(()=>null);
          if(worker) res = await worker.recognize(pre);
          else res = await window.Tesseract.recognize(pre, "eng", {
            logger: m=>{ if(m.status==="recognizing text") setStatus("Reading text… "+Math.round((m.progress||0)*100)+"%"); }
          });
          const conf = res && res.data ? res.data.confidence : 0;
          const ex = extractIngredients(res && res.data ? res.data.text : "");
          if(!ex.text){ setStatus("No readable text in that crop — retake with better light, rotate the image, boost contrast, or paste the text."); return; }
          lastConf = ex.foundKeyword ? conf : Math.min(conf, 59); // no "Ingredients:" anchor → cap confidence, forces review
          if(textarea){ textarea.value = ex.text; }
          if(confirmBox) confirmBox.hidden = false;
          ocrDone = false;
          const words = (res && res.data && res.data.words) || [];
          const lowWords = words.filter(w=>w && (w.confidence||100) < 60 && (w.text||"").trim().length>1).map(w=>w.text).slice(0,6);
          setStatus("Scanned at "+Math.round(lastConf)+"% confidence."
            + (lastConf<70 ? " That is too low to verify the list — the text below is unverified. Fix it by hand, or retake sharper: rotate if the pack was sideways, boost contrast against glare." : " Uncertain characters may appear — fix anything wrong below.")
            + (lowWords.length ? " Double-check these words: “"+lowWords.join("”, “")+"”." : ""));
          if(confirmBox) confirmBox.scrollIntoView({behavior:"smooth", block:"center"});
        }catch(e){
          setStatus("OCR failed on this image — try Retake, rotate the image, boost contrast, or paste the text.");
        }
      });
      const rotBtn = document.getElementById("ocr-rotate");
      if(rotBtn) rotBtn.addEventListener("click", ()=>{ if(img) rotateImage90(1); });
      const conBtn = document.getElementById("ocr-contrast");
      if(conBtn) conBtn.addEventListener("click", ()=>{
        contrastBoost = !contrastBoost;
        conBtn.textContent = contrastBoost ? "Contrast: strong ✓" : "Contrast: boost (for glare)";
        setStatus(contrastBoost ? "Strong contrast will be applied on the next OCR run — useful against glare and faint print." : "Standard contrast will be applied on the next OCR run.");
      });
      const rerunBtn = document.getElementById("ocr-rerun");
      if(rerunBtn) rerunBtn.addEventListener("click", ()=>{ if(runBtn && !runBtn.hidden) runBtn.click(); });
      if(analyzeBtn) analyzeBtn.addEventListener("click", ()=>{
        const val = (textarea && textarea.value || "").trim();
        if(val.length < 4){ toast("Confirm or type the ingredient text first"); return; }
        // edited text travels through the shared paste path with OCR confidence attached
        if(box) box.value = val;
        if(document.getElementById("ocr-result")){
          // route result into the shared result area
          const sharedOut = document.getElementById("sage-result");
          if(sharedOut){
            const pane = document.getElementById("paste-pane");
            if(pane) pane.hidden = false;
            document.querySelectorAll(".scan-mode").forEach(b=>b.classList.toggle("is-active", b.dataset.mode==="paste"));
            const op = document.getElementById("ocr-pane"); if(op) op.hidden = true;
          }
        }
        renderPaste({ mode: "ocr", conf: lastConf });
        const outEl = document.getElementById("sage-result");
        if(outEl) outEl.scrollIntoView({behavior:"smooth", block:"center"});
      });
    })();

    // preload swap registry cache (fire-and-forget) — first scan is registry-aware
    loadRegistry();
  }
  }

  /* ---------------- Gut Trigger Quiz ---------------- */
  const QUIZ = [
    {q:"How often do you feel bloated, gassy, or heavy after eating?",
     o:[["Rarely — my digestion is steady",0],["A few times a week",1],["Most days",2],["Daily, and it's exhausting",3]]},
    {q:"What's your #1 gut goal right now?",
     o:[["Just stop the bloating",1],["Steady energy, fewer sugar crashes",2],["Calmer digestion + mood",2],["All of the above",3]]},
    {q:"When you read a food label, how confident are you?",
     o:[["Confident — I know what to avoid",0],["Sort of — I recognize a few names",1],["Not sure what's bad",2],["I skip labels entirely",3]]},
    {q:"Have you tried a gut supplement or plan before?",
     o:[["Yes, and it actually worked",0],["Yes, but it didn't stick",2],["No, but I'm curious",2],["No, and I'm skeptical",3]]}
  ];
  function initQuiz(){
    const form = document.getElementById("gut-quiz");
    if(!form) return;
    const wrap = document.getElementById("quiz-questions");
    wrap.innerHTML = QUIZ.map((item,qi)=>
      '<div class="quiz-q reveal"><p class="q">'+(qi+1)+'. '+escapeHtml(item.q)+'</p>'+
      item.o.map((opt,oi)=>
        '<label class="opt"><input type="radio" name="q'+qi+'" value="'+oi+'"><span>'+escapeHtml(opt[0])+'</span></label>'
      ).join("")+'</div>'
    ).join("");

    form.addEventListener("submit",(e)=>{
      e.preventDefault();
      let total=0, picks=[];
      for(let i=0;i<QUIZ.length;i++){
        const sel=form.querySelector('input[name="q'+i+'"]:checked');
        if(!sel){ toast("Please answer question "+(i+1)); return; }
        const v=+sel.value; total+=v; picks.push(QUIZ[i].o[v][0]);
      }
      const kit = total>=7;
      const rec = kit
        ? {title:"Your gut likely needs a system, not another guess.", plan:"14-Day Meal Map", price:"$12",
           body:"Based on your answers, random tweaks probably won't stick. The 14-Day Meal Map gives you a staged meal framework, a clean-label grocery list, and the label scanner to decode any product in seconds."}
        : {title:"Start simple — you don't need the full kit yet.", plan:"Free 3-Day Meal Map", price:"$0",
           body:"You're closer than you think. Grab the free 3-Day Meal Map: 3 days of done-for-you meals, a clean-label grocery list, and a printable plan. Upgrade to the 14-Day Meal Map only when you're ready."};
      const ARCHETYPES = [
        {max:3,  name:"The Steady Starter",      line:"Your digestion looks steady and your label instincts are solid — keep the habits that are already working."},
        {max:6,  name:"The Curious Label-Reader",line:"You've got early signals and growing awareness — a little structure goes a long way from here."},
        {max:9,  name:"The System Seeker",       line:"Frequent discomfort plus label uncertainty is a pattern, not a coincidence — you'll do best with a full framework."},
        {max:12, name:"The All-In Rebuilder",    line:"Your answers say you're ready for a complete reset — go all-in on the system and give it the nine days."}
      ];
      const arch = ARCHETYPES.find(a=>total<=a.max) || ARCHETYPES[ARCHETYPES.length-1];
      const res = document.getElementById("quiz-result");
      res.innerHTML =
        '<p class="eyebrow" style="margin:0 0 6px">Your Gut Archetype: <b style="color:var(--deep-sage)">'+escapeHtml(arch.name)+'</b></p>'+
        '<p class="muted" style="margin:0 0 10px;font-size:.92rem">'+escapeHtml(arch.line)+'</p>'+
        '<h3>'+escapeHtml(rec.title)+'</h3>'+
        '<p>'+escapeHtml(rec.body)+'</p>'+
        '<div class="tool-actions">'+
        '<a class="btn btn-gold" href="'+cfgCheckout(kit?"mealMap14":"freebie")+'">Get the '+escapeHtml(rec.plan)+' ('+rec.price+')</a>'+
        '<button class="btn btn-ghost" id="quiz-share">Share my result</button></div>';
      res.scrollIntoView({behavior:"smooth",block:"center"});
      document.getElementById("quiz-share").addEventListener("click",()=>{
        const txt = "My Gut Archetype: "+arch.name+" → recommended: "+rec.plan+" ("+rec.price+"). "+SITE_CONFIG.domain;
        shareCard("Gut Trigger Quiz", txt);
      });
      saveLocal("gut_quiz",{total,kit,picks,archetype:arch.name});
      if(window.RV && window.RV.showLead){ const ql=document.getElementById("quiz-lead"); if(ql) window.RV.showLead(ql); }
    });
  }

  /* ---------------- Bloating Reset Timer ---------------- */
  function initTimer(){
    const root = document.getElementById("bloat-timer");
    if(!root) return;
    const TOTAL=180; // 3 minutes
    const ring = root.querySelector("#timer-ring circle:last-child");
    const num = root.querySelector("#timer-num");
    const stage = root.querySelector("#timer-stage");
    const startBtn = root.querySelector("#timer-start");
    const resetBtn = root.querySelector("#timer-reset");
    const C = 2*Math.PI*104;
    ring.style.strokeDasharray = C;
    let remaining=TOTAL, running=false, raf=null, last=0, cycle=0;

    function fmt(s){ const m=Math.floor(s/60), ss=Math.floor(s%60); return m+":"+(ss<10?"0":"")+ss; }
    function paint(){
      num.textContent = fmt(remaining);
      ring.style.strokeDashoffset = C*(1-remaining/TOTAL);
      // 4-4-6 breathing cycle (14s)
      const inCycle = cycle % 14;
      stage.textContent = inCycle<4 ? "Breathe in" : inCycle<8 ? "Hold" : "Breathe out";
    }
    function tick(t){
      if(!running) return;
      if(!last) last=t;
      const dt=(t-last)/1000; last=t;
      remaining -= dt; cycle += dt;
      if(remaining<=0){
        remaining=0; running=false; paint();
        stage.textContent="Done";
        const tr=document.getElementById("timer-result");
        if(tr){ tr.hidden=false; tr.className="result ok"; tr.innerHTML='<strong>You completed a 3-minute reset.</strong><p class="muted" style="margin:.3em 0 0">A calmer nervous system helps digestion. Try this after meals when you feel full or tight.</p>'; }
        if(window.RV && window.RV.showLead){ const tl=document.getElementById("timer-lead"); if(tl) window.RV.showLead(tl); }
        toast("Done — notice how you feel."); return;
      }
      paint(); raf=requestAnimationFrame(tick);
    }
    startBtn.addEventListener("click",()=>{
      if(running){ running=false; cancelAnimationFrame(raf); startBtn.textContent="Resume"; return; }
      running=true; last=0; startBtn.textContent="Pause"; raf=requestAnimationFrame(tick);
    });
    resetBtn.addEventListener("click",()=>{
      running=false; cancelAnimationFrame(raf); remaining=TOTAL; cycle=0; paint(); startBtn.textContent="Start";
    });
    paint();
  }

  function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  /* ---- Boot (resilient: one tool failing must not break the others) ---- */
  function boot(){
    try { initScanner(); } catch(e){ console.error("initScanner failed:", e); }
    try { initQuiz(); }     catch(e){ console.error("initQuiz failed:", e); }
    try { initTimer(); }    catch(e){ console.error("initTimer failed:", e); }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
