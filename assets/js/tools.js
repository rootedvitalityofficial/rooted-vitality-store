/* ============================================================
   Rooted Vitality Co. — tools.js
   Ingredient Label Scanner · Gut Trigger Quiz · Bloating Timer
   All processing is 100% client-side. No personal health data
   leaves the browser. This is an educational heuristic tool, not
   a medical device or diagnostic. See disclaimers in the UI.
   ============================================================ */
(function(){
  "use strict";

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
    ["fiber","ok","Dietary fibre is gut-friendly."]
  ];

  /* ---------------- Sage Scanner ---------------- */
  function initScanner(){
    const box = document.getElementById("sage-input");
    if(!box) return;
    const go = document.getElementById("sage-go");
    const out = document.getElementById("sage-result");
    const chips = document.querySelector(".sage-chips");

    /* ---- shared scoring (reused for pasted labels AND scanned products) ---- */
    function analyzeText(raw){
      raw = (raw||"").toLowerCase();
      const found = [];
      DB.forEach(([name,sev,note])=>{ if(raw.includes(name)) found.push({name,sev,note}); });
      let score = 100;
      found.forEach(f=>{ if(f.sev==="bad") score-=16; else if(f.sev==="warn") score-=7; });
      score = Math.max(0, score);
      let verdict, cls;
      if(score>=80){ verdict="Looks Clean"; cls="ok"; }
      else if(score>=50){ verdict="Mostly Clean — a few notes"; cls="warn"; }
      else { verdict="Highly Processed — use caution"; cls="bad"; }
      const order={bad:0,warn:1,ok:2};
      found.sort((a,b)=>order[a.sev]-order[b.sev]);
      return {score,verdict,cls,found};
    }
    function sageFlagsHTML(found){
      if(!found.length) return '<li><span>No flagged ingredients matched our database.</span><span class="tag tag-ok">good</span></li>';
      return found.map(f=>'<li><span>'+escapeHtml(f.name)+'<br><span class="muted" style="font-size:.82rem">'+escapeHtml(f.note)+'</span></span><span class="tag tag-'+f.sev+'">'+(f.sev==="bad"?"avoid":f.sev==="warn"?"limit":"good")+'</span></li>').join("");
    }
    function renderPaste(){
      const r = analyzeText(box.value);
      if((box.value||"").trim().length < 4){ out.innerHTML = '<p class="muted">Paste an ingredient list to begin.</p>'; return; }
      out.className = "result "+r.cls;
      out.innerHTML =
        '<div class="score-ring"><div class="score-num">'+r.score+'<span style="font-size:1rem;color:var(--muted)">/100</span></div>'+
        '<div><strong style="font-family:var(--serif);font-size:1.3rem;color:var(--deep-sage)">'+r.verdict+'</strong>'+
        '<p class="muted" style="margin:.2em 0 0">We scanned <b>'+(box.value.split(",").filter(Boolean).length||1)+'</b> items against our clean-label database.</p></div></div>'+
        '<ul class="flag-list">'+sageFlagsHTML(r.found)+'</ul>'+
        '<p class="muted" style="font-size:.8rem;margin-top:14px">Educational heuristic only — not medical advice. Results depend on the label you pasted.</p>'+
        '<div class="tool-actions"><button class="btn btn-gold btn-sm" id="sage-save">Save my scan</button>'+
        '<button class="btn btn-ghost btn-sm" id="sage-share">Share result</button></div>';
      document.getElementById("sage-save").addEventListener("click",()=>{
        saveLocal("sage_scan",{score:r.score,verdict:r.verdict,found:r.found.map(f=>f.name)});
        toast("Scan saved on this device");
      });
      document.getElementById("sage-share").addEventListener("click",()=>{
        const txt = SITE_CONFIG.brandName+" Ingredient Scan → "+r.verdict+" ("+r.score+"/100). Check your labels at "+SITE_CONFIG.domain;
        shareCard("Ingredient Label Scan", txt);
      });
      if(window.RV && window.RV.showLead){ const sl=document.getElementById("sage-lead"); if(sl) window.RV.showLead(sl); }
    }

    const samples = ["Enriched wheat flour, soybean oil, high fructose corn syrup, salt, natural flavour, sucralose, carrageenan, BHT.",
                     "Organic oats, olive oil, psyllium, sea salt, apple cider vinegar, chia."];
    if(chips){
      chips.innerHTML = "";
      samples.forEach((s,i)=>{
        const b=document.createElement("button"); b.type="button"; b.className="chip";
        b.textContent = i===0 ? "Paste a processed label" : "Paste a clean label";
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
    async function startCam(){
      const v=document.getElementById("cam-video"); if(!v) return;
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ setCamStatus("Camera not supported here — use the barcode box."); return; }
      try{
        camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
        v.srcObject=camStream; await v.play();
        const snap=document.getElementById("cam-snap"), stop=document.getElementById("cam-stop");
        if(snap) snap.hidden=false; if(stop) stop.hidden=false;
        setCamStatus("Point at a barcode…");
        if(window.BarcodeDetector){
          const bd=new BarcodeDetector({formats:BD_FORMATS});
          camTimer=setInterval(async()=>{ try{ const cs=await bd.detect(v); if(cs&&cs.length){ const c=cs[0].rawValue; stopCam(); lookupBarcode(c); } }catch(e){} },450);
        } else {
          ensureZXing(()=>{
            if(!window.ZXing){ setCamStatus("Barcode engine unavailable — use the barcode box."); return; }
            try{
              const reader=new ZXing.BrowserMultiFormatReader();
              reader.decodeFromVideoElement(v,(res,err,controls)=>{ if(res){ if(controls) controls.stop(); stopCam(); lookupBarcode(res.getText()); } });
            }catch(e){ setCamStatus("Barcode engine error — use the barcode box."); }
          });
        }
      }catch(e){ setCamStatus("Camera blocked. Allow access or use the barcode box."); }
    }
    async function snapDecode(){
      const v=document.getElementById("cam-video"), c=document.getElementById("cam-canvas");
      if(!v||!v.videoWidth){ setCamStatus("Start the camera first."); return; }
      c.width=v.videoWidth; c.height=v.videoHeight; c.getContext("2d").drawImage(v,0,0);
      if(window.BarcodeDetector){
        try{ const cs=await new BarcodeDetector({formats:BD_FORMATS}).detect(c); if(cs&&cs.length){ stopCam(); lookupBarcode(cs[0].rawValue); return; } }catch(e){}
      }
      ensureZXing(()=>{
        if(!window.ZXing){ setCamStatus("No barcode in photo — try again or use the barcode box."); return; }
        try{
          new ZXing.BrowserMultiFormatReader().decodeFromImage(c).then(res=>{ stopCam(); lookupBarcode(res.getText()); })
            .catch(()=>setCamStatus("No barcode found in that photo."));
        }catch(e){ setCamStatus("Decode failed — try again."); }
      });
    }
    function normalizeProduct(p, code){
      const n=p.nutriments||{};
      const g=k=>{ const v=n[k]; return (typeof v==="number")? v : parseFloat(v); };
      const sugar=g("sugars_100g"), sodium=g("sodium_100g"), salt=g("salt_100g");
      const satfat=g("saturated-fat_100g"), energy=g("energy-kcal_100g");
      const servingQ=parseFloat((p.serving_quantity)||"");
      return {
        code, name:p.product_name||"Unknown product", brand:p.brands||"",
        img:p.image_front_url||p.image_url||"",
        ingredients:p.ingredients_text||"",
        additives:(p.additives_tags||[]).map(a=>a.replace(/^en:/,"").toUpperCase()),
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
    function lookupBarcode(code){
      code=(code||"").replace(/[^0-9]/g,"");
      if(code.length<6){ toast("Enter a valid barcode number"); return; }
      if(prodOut) prodOut.innerHTML='<p class="muted">Looking up real product data from Open Food Facts…</p>';
      setCamStatus("Looking up product…");
      fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json")
        .then(r=>r.json())
        .then(d=>{
          const p=d.product;
          if(!p || d.status!==1){
            if(prodOut) prodOut.innerHTML='<div class="result warn"><p>No Open Food Facts match for barcode <b>'+escapeHtml(code)+'</b>. You can still paste the ingredient list above.</p></div>';
            setCamStatus("Camera off"); return;
          }
          renderProduct(normalizeProduct(p,code));
          setCamStatus("Camera off");
        })
        .catch(e=>{ if(prodOut) prodOut.innerHTML='<div class="result bad"><p>Could not reach Open Food Facts. Check your connection, or paste the ingredient list above.</p></div>'; setCamStatus("Camera off"); });
    }
    function renderProduct(prod){
      const sage=analyzeText(prod.ingredients);
      const N=prod.nutri;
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
            (prod.ingredients? '<p class="muted" style="font-size:.85rem"><b>Ingredients:</b> '+escapeHtml(prod.ingredients.slice(0,300))+(prod.ingredients.length>300?'…':'')+'</p>' : '')+
            '<div style="margin:10px 0 4px"><b style="font-size:.95rem">Clean-label read</b> <span class="tag tag-'+sage.cls+'">'+sage.score+'/100 · '+sage.verdict+'</span></div>'+
            '<ul class="flag-list">'+sageFlagsHTML(sage.found)+'</ul>'+
            '<div style="margin-top:14px"><b style="font-size:.95rem">Nutrition vs. Daily Values</b>'+
              '<div class="traffic">'+trafficRows+'</div>'+
              '<p class="scan-note">Per 100g; %DV vs FDA 2,000-kcal Daily Values. Green/amber/red mirrors a dietitian’s front-of-pack read.</p>'+
            '</div>'+ addChips+
            '<div class="tool-actions"><button class="btn btn-gold btn-sm" id="prod-compare">Add to compare</button>'+
              '<button class="btn btn-ghost btn-sm" id="prod-share">Share</button></div>'+
          '</div>'+
        '</div>';
      document.getElementById("prod-compare").addEventListener("click",()=>addToCompare(prod,sage));
      document.getElementById("prod-share").addEventListener("click",()=>{
        const txt=SITE_CONFIG.brandName+" · "+prod.name+" → clean-label "+sage.score+"/100. Scan your food at "+SITE_CONFIG.domain;
        shareCard("Label scan", txt);
      });
    }
    function addToCompare(prod,sage){
      if(compareList.some(c=>c.code===prod.code)){ toast("Already in compare"); return; }
      compareList.push({code:prod.code,name:prod.name,brand:prod.brand,score:sage.score,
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
      const bcGo=document.getElementById("bc-go"); if(bcGo) bcGo.addEventListener("click", ()=>lookupBarcode(document.getElementById("bc-input").value));
      const bcIn=document.getElementById("bc-input"); if(bcIn) bcIn.addEventListener("keydown", e=>{ if(e.key==="Enter") lookupBarcode(e.target.value); });
      const cmpClear=document.getElementById("compare-clear"); if(cmpClear) cmpClear.addEventListener("click", ()=>{ compareList=[]; if(cmpTray) cmpTray.hidden=true; renderCompare(); });
      document.querySelectorAll(".scan-mode").forEach(btn=>btn.addEventListener("click", ()=>{
        document.querySelectorAll(".scan-mode").forEach(b=>b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const mode=btn.dataset.mode;
        const pp=document.getElementById("paste-pane"), cp=document.getElementById("cam-pane");
        if(pp) pp.hidden = mode!=="paste";
        if(cp) cp.hidden = mode!=="camera";
        if(mode!=="camera") stopCam();
      }));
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
      const res = document.getElementById("quiz-result");
      res.innerHTML =
        '<h3>'+escapeHtml(rec.title)+'</h3>'+
        '<p>'+escapeHtml(rec.body)+'</p>'+
        '<div class="tool-actions">'+
        '<a class="btn btn-gold" href="'+cfgCheckout(kit?"mealMap14":"freebie")+'">Get the '+escapeHtml(rec.plan)+' ('+rec.price+')</a>'+
        '<button class="btn btn-ghost" id="quiz-share">Share my result</button></div>';
      res.scrollIntoView({behavior:"smooth",block:"center"});
      document.getElementById("quiz-share").addEventListener("click",()=>{
        const txt = "My Rooted Vitality gut check → recommended: "+rec.plan+" ("+rec.price+"). "+SITE_CONFIG.domain;
        shareCard("Gut Trigger Quiz", txt);
      });
      saveLocal("gut_quiz",{total,kit,picks});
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
